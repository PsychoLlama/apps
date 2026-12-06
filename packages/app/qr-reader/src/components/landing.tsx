import { type Component } from 'solid-js';
import { Button } from '@lib/ui';
import { Message } from './message';
import { ReaderPage } from './reader-page';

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
        size={4}
        variant="soft"
        disabled={props.requesting}
        onClick={() => props.onStart()}
      >
        {props.requesting ? 'Waiting for the camera…' : 'Start scanning'}
      </Button>
    }
  >
    <Message title="Scan a QR code">
      Codes are read on this device. Nothing is uploaded.
    </Message>
  </ReaderPage>
);
