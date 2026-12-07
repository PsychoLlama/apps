//! The decode (scan) surface: read the first barcode out of a canvas
//! `ImageData` RGBA buffer and hand the host a typed payload.
//!
//! Typical flow from the host: take a canvas `ImageData` and hand its
//! RGBA bytes straight to [`decode`] — the RGBA → luma conversion the
//! readers need happens internally, so the host never shuttles an
//! intermediate luma buffer across the wasm boundary.

use rxing::client::result::{ParsedClientResult, parseRXingResult};
use rxing::{BarcodeFormat, RXingResult, helpers};
use serde::Serialize;
use wasm_bindgen::prelude::*;

/// What a decoded code carries, as rxing's result parser classified it.
/// Serialized to a plain JS object so it crosses the wasm boundary as
/// structured-clone-safe data.
///
/// A tagged union on `kind`, one variant per payload shape, each with the
/// fields that shape actually has. The host renders every kind its own
/// way (a Wi-Fi network is not a contact is not an event), so the fields
/// keep their names and types here rather than being flattened to
/// display rows. Absent fields are omitted, and lists drop empty entries.
#[derive(Serialize)]
#[cfg_attr(test, derive(Debug, PartialEq))]
#[serde(
    tag = "kind",
    rename_all = "camelCase",
    rename_all_fields = "camelCase"
)]
pub(crate) enum Payload {
    /// Credentials for joining a Wi-Fi network.
    Wifi {
        ssid: String,
        /// `WPA`, `WEP`, `nopass`, … as written in the code.
        #[serde(skip_serializing_if = "Option::is_none")]
        security: Option<String>,
        #[serde(skip_serializing_if = "Option::is_none")]
        password: Option<String>,
        hidden: bool,
        #[serde(skip_serializing_if = "Option::is_none")]
        identity: Option<String>,
        #[serde(skip_serializing_if = "Option::is_none")]
        anonymous_identity: Option<String>,
        #[serde(skip_serializing_if = "Option::is_none")]
        eap_method: Option<String>,
        #[serde(skip_serializing_if = "Option::is_none")]
        phase2_method: Option<String>,
    },
    /// A URI. Usually a web link, but any scheme rxing recognizes.
    Url {
        url: String,
        #[serde(skip_serializing_if = "Option::is_none")]
        title: Option<String>,
    },
    /// A draft email.
    Email {
        to: Vec<String>,
        cc: Vec<String>,
        bcc: Vec<String>,
        #[serde(skip_serializing_if = "Option::is_none")]
        subject: Option<String>,
        #[serde(skip_serializing_if = "Option::is_none")]
        body: Option<String>,
    },
    /// A draft text message.
    Sms {
        numbers: Vec<String>,
        #[serde(skip_serializing_if = "Option::is_none")]
        subject: Option<String>,
        #[serde(skip_serializing_if = "Option::is_none")]
        body: Option<String>,
    },
    /// A geographic coordinate.
    Geo {
        latitude: f64,
        longitude: f64,
        /// Meters. Omitted when the code gives none.
        #[serde(skip_serializing_if = "Option::is_none")]
        altitude: Option<f64>,
        #[serde(skip_serializing_if = "Option::is_none")]
        query: Option<String>,
    },
    /// A phone number to dial.
    Tel {
        number: String,
        #[serde(skip_serializing_if = "Option::is_none")]
        title: Option<String>,
    },
    /// A calendar event.
    Calendar {
        #[serde(skip_serializing_if = "Option::is_none")]
        summary: Option<String>,
        #[serde(skip_serializing_if = "Option::is_none")]
        start: Option<Timestamp>,
        #[serde(skip_serializing_if = "Option::is_none")]
        end: Option<Timestamp>,
        #[serde(skip_serializing_if = "Option::is_none")]
        location: Option<String>,
        /// A bare address: rxing strips the `mailto:`.
        #[serde(skip_serializing_if = "Option::is_none")]
        organizer: Option<String>,
        attendees: Vec<String>,
        #[serde(skip_serializing_if = "Option::is_none")]
        description: Option<String>,
    },
    /// A contact card (vCard, MECARD, BIZCARD, …).
    Contact {
        names: Vec<String>,
        nicknames: Vec<String>,
        #[serde(skip_serializing_if = "Option::is_none")]
        title: Option<String>,
        #[serde(skip_serializing_if = "Option::is_none")]
        organization: Option<String>,
        phones: Vec<String>,
        emails: Vec<String>,
        addresses: Vec<String>,
        urls: Vec<String>,
        #[serde(skip_serializing_if = "Option::is_none")]
        birthday: Option<String>,
        #[serde(skip_serializing_if = "Option::is_none")]
        note: Option<String>,
    },
    /// A book's ISBN.
    Isbn { isbn: String },
    /// A vehicle identification number.
    Vin {
        vin: String,
        #[serde(skip_serializing_if = "Option::is_none")]
        country: Option<String>,
        #[serde(skip_serializing_if = "Option::is_none")]
        model_year: Option<u32>,
    },
    /// A retail product code.
    Product { product_id: String },
    /// Opaque text, and anything rxing couldn't classify. The raw payload
    /// is the whole story, so there are no fields.
    Text,
}

/// A moment in a calendar event. Crosses as a raw epoch so the host
/// formats it with `Intl` in the viewer's locale and timezone.
#[derive(Serialize)]
#[cfg_attr(test, derive(Debug, PartialEq))]
#[serde(rename_all = "camelCase")]
pub(crate) struct Timestamp {
    /// Epoch milliseconds, UTC.
    pub(crate) epoch_millis: i64,
    /// Date-only: format without a clock time.
    pub(crate) all_day: bool,
}

/// A successfully decoded barcode.
#[wasm_bindgen]
pub struct Scan {
    text: String,
    format: String,
    payload: Payload,
}

#[wasm_bindgen]
impl Scan {
    /// The decoded payload as text (UTF-8, charset-decoded by rxing).
    #[wasm_bindgen(getter)]
    pub fn text(&self) -> String {
        self.text.clone()
    }

    /// The symbology rxing matched, e.g. `"QR_CODE"`.
    #[wasm_bindgen(getter)]
    pub fn format(&self) -> String {
        self.format.clone()
    }

    /// The parsed payload, a plain object tagged by `kind`. See the
    /// `Payload` union in `index.d.ts` for every shape.
    #[wasm_bindgen(getter)]
    pub fn payload(&self) -> JsValue {
        serde_wasm_bindgen::to_value(&self.payload).unwrap_or(JsValue::NULL)
    }
}

/// Decode the first barcode in a `width × height` canvas
/// `ImageData.data` RGBA buffer. Returns `None` when nothing decodes —
/// the common "no code in frame" case, not an error.
///
/// The RGBA → luma conversion the readers need runs internally, so the
/// host hands over the raw frame bytes and never materializes an
/// intermediate luma buffer of its own.
#[wasm_bindgen]
pub fn decode(rgba: &[u8], width: u32, height: u32) -> Option<Scan> {
    let result = helpers::detect_in_luma(rgba_to_luma(rgba), width, height, None).ok()?;
    Some(Scan {
        text: result.getText().to_owned(),
        format: format!("{:?}", result.getBarcodeFormat()),
        payload: parse_payload(&parseRXingResult(&result)),
    })
}

/// Classify a code from its text alone, with no image to decode: the same
/// [`Payload`] [`decode`] would attach to a scan that read `text`. For
/// showing a code that was scanned earlier, e.g. from the scan history.
///
/// `format` is a symbology name as [`Scan::format`] reports it (e.g.
/// `"QR_CODE"`, `"EAN_13"`). It matters for product codes, where the same
/// digits read as an ISBN or a product only under the right symbology. An
/// unrecognized name is treated as a QR code.
#[wasm_bindgen]
pub fn parse(text: &str, format: &str) -> JsValue {
    serde_wasm_bindgen::to_value(&classify(text, format)).unwrap_or(JsValue::NULL)
}

/// Run `text` through rxing's result parser as though a `format` code had
/// just been read.
pub(crate) fn classify(text: &str, format: &str) -> Payload {
    let format = match BarcodeFormat::from(format) {
        BarcodeFormat::UNSUPORTED_FORMAT => BarcodeFormat::QR_CODE,
        known => known,
    };
    let result = RXingResult::new(text, Vec::new(), Vec::new(), format);

    parse_payload(&parseRXingResult(&result))
}

/// Map the typed record rxing's result parser returns onto [`Payload`],
/// dropping empty fields along the way.
fn parse_payload(parsed: &ParsedClientResult) -> Payload {
    match parsed {
        ParsedClientResult::WiFiResult(w) => Payload::Wifi {
            ssid: w.getSsid().to_owned(),
            security: some(w.getNetworkEncryption()),
            password: some(w.getPassword()),
            hidden: w.isHidden(),
            identity: some(w.getIdentity()),
            anonymous_identity: some(w.getAnonymousIdentity()),
            eap_method: some(w.getEapMethod()),
            phase2_method: some(w.getPhase2Method()),
        },
        ParsedClientResult::URIResult(u) => Payload::Url {
            url: u.getURI().to_owned(),
            title: some(u.getTitle()),
        },
        ParsedClientResult::EmailResult(e) => Payload::Email {
            to: each(e.getTos()),
            cc: each(e.getCCs()),
            bcc: each(e.getBCCs()),
            subject: some(e.getSubject()),
            body: some(e.getBody()),
        },
        ParsedClientResult::SMSResult(s) => Payload::Sms {
            numbers: each(s.getNumbers()),
            subject: some(s.getSubject()),
            body: some(s.getBody()),
        },
        ParsedClientResult::GeoResult(g) => Payload::Geo {
            latitude: g.getLatitude(),
            longitude: g.getLongitude(),
            altitude: Some(g.getAltitude()).filter(|altitude| *altitude != 0.0),
            query: some(g.getQuery()),
        },
        ParsedClientResult::TelResult(t) => Payload::Tel {
            number: t.getNumber().to_owned(),
            title: some(t.getTitle()),
        },
        ParsedClientResult::CalendarEventResult(c) => Payload::Calendar {
            summary: some(c.getSummary()),
            start: timestamp(c.getStartTimestamp(), c.isStartAllDay()),
            end: timestamp(c.getEndTimestamp(), c.isEndAllDay()),
            location: some(c.getLocation()),
            organizer: some(c.getOrganizer()),
            attendees: each(c.getAttendees()),
            description: some(c.getDescription()),
        },
        ParsedClientResult::AddressBookResult(a) => Payload::Contact {
            names: each(a.getNames()),
            nicknames: each(a.getNicknames()),
            title: some(a.getTitle()),
            organization: some(a.getOrg()),
            phones: each(a.getPhoneNumbers()),
            emails: each(a.getEmails()),
            addresses: each(a.getAddresses()),
            urls: each(a.getURLs()),
            birthday: some(a.getBirthday()),
            note: some(a.getNote()),
        },
        ParsedClientResult::ISBNResult(i) => Payload::Isbn {
            isbn: i.getISBN().to_owned(),
        },
        ParsedClientResult::VINResult(v) => Payload::Vin {
            vin: v.getVIN().to_owned(),
            country: some(v.getCountryCode()),
            model_year: Some(v.getModelYear()).filter(|year| *year != 0),
        },
        ParsedClientResult::ExpandedProductResult(p) => Payload::Product {
            product_id: p.getProductID().to_owned(),
        },
        ParsedClientResult::TextResult(_) | ParsedClientResult::Other(_) => Payload::Text,
    }
}

/// An optional field: rxing reports an absent one as an empty string.
fn some(value: &str) -> Option<String> {
    (!value.is_empty()).then(|| value.to_owned())
}

/// A repeated field, minus its empty entries.
fn each(values: &[String]) -> Vec<String> {
    values
        .iter()
        .filter(|value| !value.is_empty())
        .cloned()
        .collect()
}

/// A calendar time, or `None` when unset (`-1`). rxing reports epoch
/// *seconds*; we scale to milliseconds so the host gets the JS-native
/// unit.
fn timestamp(seconds: i64, all_day: bool) -> Option<Timestamp> {
    (seconds >= 0).then_some(Timestamp {
        epoch_millis: seconds * 1000,
        all_day,
    })
}

/// Convert a canvas `ImageData.data` RGBA buffer into the 8-bit
/// luminance buffer rxing's readers expect (`width × height` bytes).
///
/// Uses the same integer-approximated `0.299R + 0.587G + 0.114B`
/// weighting rxing uses internally, and treats fully transparent pixels
/// as white. Kept internal — the wasm surface exposes only [`decode`],
/// which folds this conversion in.
fn rgba_to_luma(rgba: &[u8]) -> Vec<u8> {
    let mut luma = Vec::with_capacity(rgba.len() / 4);
    for &[r, g, b, a] in rgba.as_chunks::<4>().0 {
        let (r, g, b) = (r as u32, g as u32, b as u32);
        luma.push(if a == 0 {
            0xFF
        } else {
            // `0x200` rounds; `>> 10` divides by 1024 (≈ the weights).
            ((306 * r + 601 * g + 117 * b + 0x200) >> 10) as u8
        });
    }
    luma
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Classify a QR code's text, exactly as [`decode`] does — minus the
    /// image-decode step.
    fn parse(text: &str) -> Payload {
        classify(text, "QR_CODE")
    }

    #[test]
    fn reads_the_symbology_from_its_name() {
        // The same digits are a book only as an EAN-13.
        let isbn = "9780306406157";
        assert_eq!(
            classify(isbn, "EAN_13"),
            Payload::Isbn {
                isbn: isbn.to_owned()
            }
        );
        assert_ne!(classify(isbn, "QR_CODE"), classify(isbn, "EAN_13"));
    }

    #[test]
    fn treats_an_unknown_symbology_as_a_qr_code() {
        assert_eq!(
            classify("https://example.com", "NOT_A_FORMAT"),
            classify("https://example.com", "QR_CODE"),
        );
    }

    #[test]
    fn luma_treats_transparent_pixels_as_white() {
        // Alpha 0 short-circuits to 0xFF regardless of the color channels.
        assert_eq!(rgba_to_luma(&[10, 20, 30, 0]), vec![0xFF]);
    }

    #[test]
    fn luma_maps_opaque_black_and_white_to_the_extremes() {
        assert_eq!(rgba_to_luma(&[0, 0, 0, 255]), vec![0x00]);
        assert_eq!(rgba_to_luma(&[255, 255, 255, 255]), vec![0xFF]);
    }

    #[test]
    fn luma_weights_green_above_red_above_blue() {
        // The channel weighting means equal-intensity primaries don't
        // produce equal luma: green is brightest, blue darkest.
        let red = rgba_to_luma(&[255, 0, 0, 255])[0];
        let green = rgba_to_luma(&[0, 255, 0, 255])[0];
        let blue = rgba_to_luma(&[0, 0, 255, 255])[0];
        assert!(green > red && red > blue, "{green} > {red} > {blue}");
    }

    #[test]
    fn luma_emits_one_byte_per_rgba_pixel() {
        let two_pixels = [0, 0, 0, 255, 255, 255, 255, 255];
        assert_eq!(rgba_to_luma(&two_pixels), vec![0x00, 0xFF]);
    }

    #[test]
    fn parses_wifi_omitting_absent_fields() {
        assert_eq!(
            parse("WIFI:T:WPA;S:mynet;P:secret;H:true;;"),
            Payload::Wifi {
                ssid: "mynet".to_owned(),
                security: Some("WPA".to_owned()),
                password: Some("secret".to_owned()),
                hidden: true,
                identity: None,
                anonymous_identity: None,
                eap_method: None,
                phase2_method: None,
            }
        );
    }

    #[test]
    fn parses_url() {
        assert_eq!(
            parse("https://example.com"),
            Payload::Url {
                url: "https://example.com".to_owned(),
                title: None,
            }
        );
    }

    #[test]
    fn parses_mailto_with_subject_and_body() {
        assert_eq!(
            parse("mailto:hi@example.com?subject=Hello&body=World"),
            Payload::Email {
                to: vec!["hi@example.com".to_owned()],
                cc: vec![],
                bcc: vec![],
                subject: Some("Hello".to_owned()),
                body: Some("World".to_owned()),
            }
        );
    }

    #[test]
    fn parses_tel() {
        assert_eq!(
            parse("tel:+15551234567"),
            Payload::Tel {
                number: "+15551234567".to_owned(),
                title: None,
            }
        );
    }

    #[test]
    fn parses_sms_with_a_message() {
        assert_eq!(
            parse("smsto:+15551234567:On my way"),
            Payload::Sms {
                numbers: vec!["+15551234567".to_owned()],
                subject: None,
                body: Some("On my way".to_owned()),
            }
        );
    }

    #[test]
    fn parses_geo_coordinates() {
        assert_eq!(
            parse("geo:36.1,-115.2"),
            Payload::Geo {
                latitude: 36.1,
                longitude: -115.2,
                altitude: None,
                query: None,
            }
        );
    }

    #[test]
    fn parses_a_mecard_contact() {
        let Payload::Contact {
            names,
            phones,
            emails,
            ..
        } = parse("MECARD:N:Ada Lovelace;TEL:+15551234567;EMAIL:ada@example.com;;")
        else {
            panic!("expected a contact");
        };
        assert_eq!(names, vec!["Ada Lovelace"]);
        assert_eq!(phones, vec!["+15551234567"]);
        assert_eq!(emails, vec!["ada@example.com"]);
    }

    #[test]
    fn parses_a_calendar_event() {
        let Payload::Calendar {
            summary,
            start,
            end,
            ..
        } = parse(
            "BEGIN:VEVENT\nSUMMARY:Launch\nDTSTART:20240102T030405Z\nDTEND:20240102T040405Z\nEND:VEVENT",
        )
        else {
            panic!("expected an event");
        };
        assert_eq!(summary.as_deref(), Some("Launch"));
        assert_eq!(
            start,
            Some(Timestamp {
                epoch_millis: 1_704_164_645_000,
                all_day: false,
            })
        );
        assert!(end.is_some());
    }

    #[test]
    fn opaque_text_has_no_fields() {
        assert_eq!(parse("just some opaque text"), Payload::Text);
    }

    #[test]
    fn timestamps_scale_seconds_to_millis() {
        assert_eq!(
            timestamp(1_700_000_000, false),
            Some(Timestamp {
                epoch_millis: 1_700_000_000_000,
                all_day: false,
            })
        );
    }

    #[test]
    fn timestamps_skip_unset_times() {
        // rxing reports an absent calendar time as -1.
        assert_eq!(timestamp(-1, false), None);
    }
}
