//! The compose surface: spell the text of a QR code from structured
//! content. The host fills in fields (a network's name, a contact's
//! phone number) and this module owns how each kind of code is written:
//! its syntax, its escaping, its date formats.
//!
//! rxing reads these formats and has no writers for them, so they live
//! here, and the tests hold them to the reader: every kind is composed
//! and then parsed back with [`classify`](crate::decode), the same path
//! a scan takes.
//!
//! Product codes, ISBNs, and VINs have no content here. Those are read
//! off other symbologies, and the same digits in a QR code are only text.

use chrono::DateTime;
use serde::Deserialize;
use wasm_bindgen::prelude::*;

/// What a generated code should say. Deserialized from a plain JS
/// object tagged by `kind`; see the `Content` union in `index.d.ts`.
///
/// Optional fields may be absent, or present and blank. Both mean the
/// same thing: the field is left out of the code.
#[derive(Deserialize)]
#[serde(
    tag = "kind",
    rename_all = "camelCase",
    rename_all_fields = "camelCase"
)]
pub(crate) enum Content {
    /// A web link. Given no scheme, it gets `https://`.
    Url { url: String },
    /// Plain text, spelled exactly as given.
    Text { text: String },
    /// Credentials for joining a Wi-Fi network.
    Wifi {
        ssid: String,
        security: WifiSecurity,
        /// Ignored on an open network.
        password: Option<String>,
        #[serde(default)]
        hidden: bool,
    },
    /// A contact card.
    Contact {
        first_name: String,
        last_name: Option<String>,
        phone: Option<String>,
        email: Option<String>,
        organization: Option<String>,
        /// Job title.
        title: Option<String>,
        website: Option<String>,
        /// A postal address, free-form.
        address: Option<String>,
        note: Option<String>,
    },
    /// A draft email.
    Email {
        to: String,
        subject: Option<String>,
        body: Option<String>,
    },
    /// A draft text message.
    Sms {
        number: String,
        body: Option<String>,
    },
    /// A phone number to dial.
    Tel { number: String },
    /// A geographic coordinate, in decimal degrees.
    Geo {
        latitude: f64,
        longitude: f64,
        /// A name to search for at the coordinate.
        place: Option<String>,
    },
    /// A calendar event. Times are epoch milliseconds.
    Calendar {
        summary: String,
        start: f64,
        end: Option<f64>,
        location: Option<String>,
        description: Option<String>,
    },
}

/// How a Wi-Fi network is secured, as the code names it.
#[derive(Deserialize, Clone, Copy, PartialEq)]
pub(crate) enum WifiSecurity {
    #[serde(rename = "WPA")]
    Wpa,
    #[serde(rename = "WEP")]
    Wep,
    /// An open network.
    #[serde(rename = "nopass")]
    None,
}

/// Spell the text of the QR code that carries `content`: a plain object
/// tagged by `kind`. Throws when the content is malformed, or names
/// something no code can say, such as a coordinate off the globe.
#[wasm_bindgen]
pub fn compose(content: JsValue) -> Result<String, JsError> {
    // `JsError::new` traps off the wasm target, so the error mapping is
    // the only wasm-bound step. The work lives in `compose_text`, which
    // the native unit tests exercise directly.
    let content: Content =
        serde_wasm_bindgen::from_value(content).map_err(|e| JsError::new(&e.to_string()))?;

    compose_text(&content).map_err(|e| JsError::new(&e))
}

/// Spell `content` as a code's text, returning a plain `String` on
/// failure so it stays callable off the wasm target.
pub(crate) fn compose_text(content: &Content) -> Result<String, String> {
    match content {
        Content::Url { url } => Ok(web_address(url)),
        Content::Text { text } => Ok(text.clone()),
        Content::Wifi {
            ssid,
            security,
            password,
            hidden,
        } => Ok(wifi(ssid, *security, filled(password), *hidden)),
        Content::Contact {
            first_name,
            last_name,
            phone,
            email,
            organization,
            title,
            website,
            address,
            note,
        } => {
            let first = card_text(first_name);
            let last = filled(last_name).map(card_text).unwrap_or_default();
            let full = [first.as_str(), last.as_str()]
                .into_iter()
                .filter(|name| !name.is_empty())
                .collect::<Vec<_>>()
                .join(" ");

            // vCard 3.0, the version readers agree on. The address goes
            // in the street component whole: it's free-form here, and
            // readers show the components joined.
            let mut lines = vec![
                "BEGIN:VCARD".to_owned(),
                "VERSION:3.0".to_owned(),
                format!("N:{last};{first}"),
                format!("FN:{full}"),
            ];
            lines.extend(card_line("ORG", organization));
            lines.extend(card_line("TITLE", title));
            lines.extend(card_line("TEL", phone));
            lines.extend(card_line("EMAIL", email));
            lines.extend(card_line("URL", website));
            lines.extend(filled(address).map(|a| format!("ADR:;;{};;;;", card_text(a))));
            lines.extend(card_line("NOTE", note));
            lines.push("END:VCARD".to_owned());

            Ok(lines.join("\n"))
        }
        Content::Email { to, subject, body } => Ok(format!(
            "mailto:{}{}",
            to.trim(),
            query(&[("subject", filled(subject)), ("body", filled(body))]),
        )),
        Content::Sms { number, body } => Ok(match body.as_deref().filter(|b| !b.is_empty()) {
            // The message is everything past the second colon, so it
            // goes in as written.
            Some(body) => format!("SMSTO:{}:{body}", dialed(number)),
            None => format!("SMSTO:{}", dialed(number)),
        }),
        Content::Tel { number } => Ok(format!("tel:{}", dialed(number))),
        Content::Geo {
            latitude,
            longitude,
            place,
        } => {
            if !(-90.0..=90.0).contains(latitude) {
                return Err(format!("latitude {latitude} is out of range"));
            }
            if !(-180.0..=180.0).contains(longitude) {
                return Err(format!("longitude {longitude} is out of range"));
            }

            Ok(format!(
                "geo:{latitude},{longitude}{}",
                query(&[("q", filled(place))]),
            ))
        }
        Content::Calendar {
            summary,
            start,
            end,
            location,
            description,
        } => {
            let mut lines = vec![
                "BEGIN:VCALENDAR".to_owned(),
                "VERSION:2.0".to_owned(),
                "BEGIN:VEVENT".to_owned(),
                format!("SUMMARY:{}", card_text(summary)),
                format!("DTSTART:{}", utc_stamp(*start)?),
            ];
            if let Some(end) = end {
                lines.push(format!("DTEND:{}", utc_stamp(*end)?));
            }
            lines.extend(card_line("LOCATION", location));
            lines.extend(card_line("DESCRIPTION", description));
            lines.push("END:VEVENT".to_owned());
            lines.push("END:VCALENDAR".to_owned());

            Ok(lines.join("\n"))
        }
    }
}

/// An optional field's value, unless it's absent or blank.
fn filled(value: &Option<String>) -> Option<&str> {
    value.as_deref().filter(|value| !value.trim().is_empty())
}

/// A web address with its scheme. One written without (`example.com`)
/// is taken for a web page. A port (`localhost:3000`) isn't a scheme.
fn web_address(url: &str) -> String {
    let url = url.trim();
    let has_scheme = url.split_once("://").is_some_and(|(scheme, _)| {
        scheme.starts_with(|c: char| c.is_ascii_alphabetic())
            && scheme
                .chars()
                .all(|c| c.is_ascii_alphanumeric() || "+.-".contains(c))
    });

    if has_scheme {
        url.to_owned()
    } else {
        format!("https://{url}")
    }
}

/// A Wi-Fi code: `WIFI:T:WPA;S:name;P:password;H:true;;`.
fn wifi(ssid: &str, security: WifiSecurity, password: Option<&str>, hidden: bool) -> String {
    let kind = match security {
        WifiSecurity::Wpa => "WPA",
        WifiSecurity::Wep => "WEP",
        WifiSecurity::None => "nopass",
    };

    let mut code = format!("WIFI:T:{kind};S:{};", wifi_text(ssid));
    if security != WifiSecurity::None
        && let Some(password) = password
    {
        code.push_str(&format!("P:{};", wifi_text(password)));
    }
    if hidden {
        code.push_str("H:true;");
    }
    code.push(';');
    code
}

/// Backslash-escape the characters in `reserved`.
fn escape(value: &str, reserved: &str) -> String {
    let mut escaped = String::with_capacity(value.len());
    for c in value.chars() {
        if reserved.contains(c) {
            escaped.push('\\');
        }
        escaped.push(c);
    }
    escaped
}

/// Wi-Fi codes reserve their separators and the quote.
fn wifi_text(value: &str) -> String {
    escape(value, "\\;,:\"")
}

/// vCard and iCalendar reserve their separators, and fold line breaks.
fn card_text(value: &str) -> String {
    escape(value.trim(), "\\;,")
        .replace("\r\n", "\\n")
        .replace('\n', "\\n")
}

/// A `PROPERTY:value` line, or nothing when the value is absent.
fn card_line(property: &str, value: &Option<String>) -> Option<String> {
    filled(value).map(|value| format!("{property}:{}", card_text(value)))
}

/// A percent-encoded query string from the pairs that have a value.
fn query(pairs: &[(&str, Option<&str>)]) -> String {
    let filled: Vec<String> = pairs
        .iter()
        .filter_map(|(key, value)| {
            value.map(|value| format!("{key}={}", urlencoding::encode(value)))
        })
        .collect();

    if filled.is_empty() {
        String::new()
    } else {
        format!("?{}", filled.join("&"))
    }
}

/// A number as dialed: its digits and symbols, without the spaces,
/// dashes, dots, and brackets it's written with.
fn dialed(number: &str) -> String {
    number
        .chars()
        .filter(|c| !c.is_whitespace() && !"().-".contains(*c))
        .collect()
}

/// Epoch milliseconds as iCalendar's UTC form (`20261207T200000Z`), so
/// an event lands at the same moment in whatever time zone it's scanned.
fn utc_stamp(epoch_millis: f64) -> Result<String, String> {
    if !epoch_millis.is_finite() {
        return Err("an event time is not a number".to_owned());
    }

    DateTime::from_timestamp_millis(epoch_millis as i64)
        .map(|time| time.format("%Y%m%dT%H%M%SZ").to_string())
        .ok_or_else(|| format!("event time {epoch_millis} is out of range"))
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::decode::{Payload, Timestamp, classify};

    fn text(value: &str) -> Option<String> {
        Some(value.to_owned())
    }

    /// Compose `content`, then read it back the way a scan would.
    fn round_trip(content: &Content) -> Payload {
        classify(&compose_text(content).expect("should compose"), "QR_CODE")
    }

    #[test]
    fn keeps_a_link_that_names_its_scheme() {
        let content = Content::Url {
            url: " http://a.test/p?q=1 ".to_owned(),
        };

        assert_eq!(compose_text(&content).unwrap(), "http://a.test/p?q=1");
    }

    #[test]
    fn takes_a_link_without_a_scheme_for_a_web_page() {
        let content = Content::Url {
            url: "example.com/menu".to_owned(),
        };

        assert_eq!(
            round_trip(&content),
            Payload::Url {
                url: "https://example.com/menu".to_owned(),
                title: None,
            }
        );
    }

    #[test]
    fn does_not_mistake_a_port_for_a_scheme() {
        let content = Content::Url {
            url: "localhost:3000".to_owned(),
        };

        assert_eq!(compose_text(&content).unwrap(), "https://localhost:3000");
    }

    #[test]
    fn spells_text_exactly_as_given() {
        let content = Content::Text {
            text: " Locker 14\n".to_owned(),
        };

        assert_eq!(compose_text(&content).unwrap(), " Locker 14\n");
    }

    #[test]
    fn wifi_survives_the_characters_the_format_reserves() {
        let content = Content::Wifi {
            ssid: "Corner; Cafe".to_owned(),
            security: WifiSecurity::Wpa,
            password: text("c:d\\e,\"f\""),
            hidden: true,
        };

        assert_eq!(
            round_trip(&content),
            Payload::Wifi {
                ssid: "Corner; Cafe".to_owned(),
                security: text("WPA"),
                password: text("c:d\\e,\"f\""),
                hidden: true,
                identity: None,
                anonymous_identity: None,
                eap_method: None,
                phase2_method: None,
            }
        );
    }

    #[test]
    fn an_open_network_has_no_password() {
        let content = Content::Wifi {
            ssid: "Guest".to_owned(),
            security: WifiSecurity::None,
            password: text("left over"),
            hidden: false,
        };

        assert_eq!(compose_text(&content).unwrap(), "WIFI:T:nopass;S:Guest;;");
    }

    #[test]
    fn a_full_contact_reads_back() {
        let content = Content::Contact {
            first_name: "Ada".to_owned(),
            last_name: text("Lovelace"),
            phone: text("+1 555 0100"),
            email: text("ada@example.com"),
            organization: text("Engines, Ltd"),
            title: text("Mathematician"),
            website: text("https://example.com"),
            address: text("12 St James Square, London"),
            note: text("Line one\nLine two"),
        };

        assert_eq!(
            round_trip(&content),
            Payload::Contact {
                names: vec!["Ada Lovelace".to_owned()],
                nicknames: vec![],
                title: text("Mathematician"),
                organization: text("Engines, Ltd"),
                phones: vec!["+1 555 0100".to_owned()],
                emails: vec!["ada@example.com".to_owned()],
                addresses: vec!["12 St James Square, London".to_owned()],
                urls: vec!["https://example.com".to_owned()],
                birthday: None,
                note: text("Line one\nLine two"),
            }
        );
    }

    #[test]
    fn a_contact_leaves_out_what_is_blank() {
        let content = Content::Contact {
            first_name: "Ada".to_owned(),
            last_name: None,
            phone: text("  "),
            email: None,
            organization: None,
            title: None,
            website: None,
            address: None,
            note: None,
        };

        assert_eq!(
            compose_text(&content).unwrap(),
            "BEGIN:VCARD\nVERSION:3.0\nN:;Ada\nFN:Ada\nEND:VCARD",
        );
    }

    #[test]
    fn an_email_reads_back_with_its_subject_and_body() {
        let content = Content::Email {
            to: "ada@example.com".to_owned(),
            subject: text("Tea & notes"),
            body: text("At four?"),
        };

        assert_eq!(
            round_trip(&content),
            Payload::Email {
                to: vec!["ada@example.com".to_owned()],
                cc: vec![],
                bcc: vec![],
                subject: text("Tea & notes"),
                body: text("At four?"),
            }
        );
    }

    #[test]
    fn a_bare_email_is_only_its_address() {
        let content = Content::Email {
            to: "ada@example.com".to_owned(),
            subject: None,
            body: None,
        };

        assert_eq!(compose_text(&content).unwrap(), "mailto:ada@example.com");
    }

    #[test]
    fn an_sms_reads_back_with_a_message_that_has_colons() {
        let content = Content::Sms {
            number: "+1 (555) 010-0100".to_owned(),
            body: text("On my way: now"),
        };

        assert_eq!(
            round_trip(&content),
            Payload::Sms {
                numbers: vec!["+15550100100".to_owned()],
                subject: None,
                body: text("On my way: now"),
            }
        );
    }

    #[test]
    fn a_phone_number_is_spelled_as_dialed() {
        let content = Content::Tel {
            number: "+1 555.010.0100".to_owned(),
        };

        assert_eq!(
            round_trip(&content),
            Payload::Tel {
                number: "+15550100100".to_owned(),
                title: None,
            }
        );
    }

    #[test]
    fn a_coordinate_reads_back() {
        let content = Content::Geo {
            latitude: 40.6892,
            longitude: -74.0445,
            place: None,
        };

        assert_eq!(
            round_trip(&content),
            Payload::Geo {
                latitude: 40.6892,
                longitude: -74.0445,
                altitude: None,
                query: None,
            }
        );
    }

    #[test]
    fn a_coordinate_carries_its_place_name() {
        let content = Content::Geo {
            latitude: 40.6892,
            longitude: -74.0445,
            place: text("Liberty Island"),
        };

        assert_eq!(
            compose_text(&content).unwrap(),
            "geo:40.6892,-74.0445?q=Liberty%20Island",
        );
    }

    #[test]
    fn a_coordinate_off_the_globe_is_refused() {
        let content = Content::Geo {
            latitude: 91.0,
            longitude: 0.0,
            place: None,
        };

        assert!(compose_text(&content).is_err());
    }

    #[test]
    fn an_event_reads_back_at_the_same_moment() {
        // 2026-12-07T20:00:00Z and 22:30:00Z.
        let start = 1_796_673_600_000_i64;
        let end = start + 9_000_000;
        let content = Content::Calendar {
            summary: "Launch; party".to_owned(),
            start: start as f64,
            end: Some(end as f64),
            location: text("Pier 9"),
            description: text("Bring a coat"),
        };

        assert!(
            compose_text(&content)
                .unwrap()
                .contains("DTSTART:20261207T200000Z")
        );
        assert_eq!(
            round_trip(&content),
            Payload::Calendar {
                summary: text("Launch; party"),
                start: Some(Timestamp {
                    epoch_millis: start,
                    all_day: false,
                }),
                end: Some(Timestamp {
                    epoch_millis: end,
                    all_day: false,
                }),
                location: text("Pier 9"),
                organizer: None,
                attendees: vec![],
                description: text("Bring a coat"),
            }
        );
    }

    #[test]
    fn an_event_without_an_end_writes_none() {
        let content = Content::Calendar {
            summary: "Lunch".to_owned(),
            start: 0.0,
            end: None,
            location: None,
            description: None,
        };

        assert!(!compose_text(&content).unwrap().contains("DTEND"));
    }

    #[test]
    fn an_event_time_that_is_not_a_number_is_refused() {
        let content = Content::Calendar {
            summary: "Lunch".to_owned(),
            start: f64::NAN,
            end: None,
            location: None,
            description: None,
        };

        assert!(compose_text(&content).is_err());
    }
}
