import { type Component } from 'solid-js';
import { Button } from '@lib/ui';
import { Message } from '../../components/layout/message';
import { ReaderPage } from '../../components/layout/reader-page';

interface LandingProps {
  /** Whether a camera request is in flight — disables the start control. */
  requesting: boolean;

  /** Opens the camera feed. */
  onStart: () => void;
}

/** The home page: what the app does, and the button that opens the camera. */
export const Landing: Component<LandingProps> = (props) => (
  <ReaderPage
    align="centered"
    action={
      <Button
        testId="start-scanning"
        size={3}
        variant="soft"
        color="neutral"
        disabled={props.requesting}
        onClick={() => props.onStart()}
      >
        {props.requesting ? 'Opening camera…' : 'Open camera'}
      </Button>
    }
  >
    <Message title="Scan a QR code">Hold a code up to the camera.</Message>
  </ReaderPage>
);
