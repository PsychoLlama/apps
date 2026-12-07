import { Show, type Component } from 'solid-js';
import { Button } from '@lib/ui';
import { type CameraErrorKind } from '../../state';
import { Message } from '../../components/layout/message';
import { ReaderPage } from '../../components/layout/reader-page';

/** What went wrong and what to do about it, for each failure mode. */
const ERROR_MESSAGES: Record<CameraErrorKind, string> = {
  'permission-denied':
    "Camera access is blocked. Allow it in your browser's site settings, then try again.",
  'no-camera': 'No camera was found. Connect one, then try again.',
  unsupported:
    "This browser can't use the camera. Open the app in another one.",
  unknown: "The camera didn't start. Try again.",
};

interface ReaderErrorProps {
  /** The failure mode that determines the displayed copy. */
  kind: CameraErrorKind;

  /** Retries the camera request. */
  onRetry: () => void;
}

/** The home page when the camera couldn't be opened. */
export const ReaderError: Component<ReaderErrorProps> = (props) => (
  <ReaderPage
    align="centered"
    action={
      // Retrying an unsupported browser is futile, so only offer it when
      // it might help.
      <Show when={props.kind !== 'unsupported'}>
        <Button
          testId="retry-scanning"
          size={3}
          variant="soft"
          color="neutral"
          onClick={() => props.onRetry()}
        >
          Try again
        </Button>
      </Show>
    }
  >
    <Message title="Camera unavailable">{ERROR_MESSAGES[props.kind]}</Message>
  </ReaderPage>
);
