import { For, Show, type Component } from 'solid-js';
import { useNavigate } from '@solidjs/router';
import { useAction, useValue } from '@lib/effects/solid';
import { Frame, FrameBody } from '@lib/shell';
import { Button, Callout, Container, Flex, Heading, Text } from '@lib/ui';
import IconAlert from 'virtual:icons/mdi/alert-outline';
import IconQrcode from 'virtual:icons/mdi/qrcode';
import { visibleFields } from '../../generate/forms';
import { $generateCode } from '../../effects';
import { $draft, $draftFieldChanged, $draftKindChanged } from '../../state';
import { ReaderHeader } from '../layout/reader-header';
import { FormField } from './form-field';
import * as css from './generate-page.css';
import { KindPicker } from './kind-picker';

const headingId = 'generate-heading';

/**
 * The generator: pick a kind of code, fill in its form, and get the code
 * on its result page.
 *
 * The form is the app's draft, not this page's, so leaving and coming
 * back finds it as it was left. The browser checks the required fields
 * before the form submits.
 */
export const GeneratePage: Component = () => {
  const draft = useValue($draft);
  const pickKind = useAction($draftKindChanged);
  const edit = useAction($draftFieldChanged);
  const generate = useAction($generateCode);
  const navigate = useNavigate();

  const values = () => draft().values[draft().kind];
  const fields = () => visibleFields(draft().kind, values());

  return (
    <Frame>
      <ReaderHeader trail={[{ label: 'Generate' }]} />

      <FrameBody>
        <Container as="div" size={2} align="start">
          <Flex
            as="form"
            direction="column"
            gap={5}
            data-testid="generate-form"
            onSubmit={(event) => {
              event.preventDefault();
              generate(navigate);
            }}
          >
            <Heading
              as="h1"
              id={headingId}
              size={6}
              weight="medium"
              selectable={false}
            >
              Generate
            </Heading>

            <KindPicker
              value={draft().kind}
              onChange={pickKind}
              labelledBy={headingId}
            />

            <Flex as="div" class={css.fields}>
              <For each={fields()}>
                {(field) => (
                  <FormField
                    field={field}
                    alone={fields().length === 1}
                    value={values()[field.name] ?? ''}
                    onChange={(value) => edit(field.name, value)}
                  />
                )}
              </For>
            </Flex>

            <Show when={draft().tooLong}>
              <Callout color="danger" icon={<IconAlert />} role="alert">
                <Text as="span" size={2} selectable={false}>
                  That's more than a QR code can hold. Shorten it and try again.
                </Text>
              </Callout>
            </Show>

            <Flex as="footer" direction="column" align="start">
              <Button
                testId="generate-code"
                type="submit"
                size={3}
                disabled={generate.pending}
              >
                <IconQrcode width="20" height="20" aria-hidden="true" />
                Generate
              </Button>
            </Flex>
          </Flex>
        </Container>
      </FrameBody>
    </Frame>
  );
};
