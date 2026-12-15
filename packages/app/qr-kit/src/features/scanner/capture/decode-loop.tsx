import { createEffect, type Component } from 'solid-js';
import { useClientValue } from '@lib/effects-next/solid';
import { startCaptureLoop } from './capture-loop';
import { $decoder } from '../../decoder/decoder';
import type { ScanResult } from '../../../decoder-worker/rpc';

interface DecodeLoopProps {
  /** The playing feed to sample frames from. */
  video: HTMLVideoElement;

  /** Invoked once, with the first code recognized. */
  onHit: (result: ScanResult) => void;
}

/**
 * Runs the decode loop against a feed while mounted, starting once the
 * decoder worker is live. Renders nothing. A worker that fails to start
 * reaches the error boundary.
 */
export const DecodeLoop: Component<DecodeLoopProps> = (props) => {
  const decoder = useClientValue($decoder);

  createEffect(
    () => ({ connection: decoder(), video: props.video }),
    ({ connection, video }) => {
      if (!connection) return;

      return startCaptureLoop(video, connection, (result) =>
        props.onHit(result),
      );
    },
  );

  return null;
};
