import { For, type Component, type JSX } from 'solid-js';
import { RadioCardsItem, RadioCardsRoot } from '@lib/ui';
import IconContact from 'virtual:icons/mdi/account-outline';
import IconCalendar from 'virtual:icons/mdi/calendar-outline';
import IconEmail from 'virtual:icons/mdi/email-outline';
import IconLink from 'virtual:icons/mdi/link-variant';
import IconGeo from 'virtual:icons/mdi/map-marker-outline';
import IconSms from 'virtual:icons/mdi/message-text-outline';
import IconPhone from 'virtual:icons/mdi/phone-outline';
import IconText from 'virtual:icons/mdi/text';
import IconWifi from 'virtual:icons/mdi/wifi';
import { CODE_KINDS, type CodeKind } from '../../generate/forms';
import { KIND_LABELS } from '../../features/viewer/details';
import * as css from './generate-page.css';

const KIND_ICONS: Record<
  CodeKind,
  Component<JSX.SvgSVGAttributes<SVGSVGElement>>
> = {
  url: IconLink,
  text: IconText,
  wifi: IconWifi,
  contact: IconContact,
  email: IconEmail,
  sms: IconSms,
  tel: IconPhone,
  geo: IconGeo,
  calendar: IconCalendar,
};

interface KindPickerProps {
  /** The kind of code being made. */
  value: CodeKind;

  /** Called with the kind that was picked. */
  onChange: (kind: CodeKind) => void;

  /** The id of the element that names the group. */
  labelledBy: string;
}

/** Picks the kind of code to generate. One card per kind. */
export const KindPicker: Component<KindPickerProps> = (props) => (
  <RadioCardsRoot
    testId="code-kind"
    name="kind"
    size={1}
    gap={2}
    value={props.value}
    onValueChange={(kind) => props.onChange(kind as CodeKind)}
    aria-labelledby={props.labelledBy}
  >
    <For each={CODE_KINDS}>
      {(kind) => {
        const Icon = KIND_ICONS[kind];

        return (
          <RadioCardsItem
            testId={`code-kind-${kind}`}
            value={kind}
            class={css.kind}
          >
            <Icon class={css.kindIcon} aria-hidden="true" />
            {KIND_LABELS[kind]}
          </RadioCardsItem>
        );
      }}
    </For>
  </RadioCardsRoot>
);
