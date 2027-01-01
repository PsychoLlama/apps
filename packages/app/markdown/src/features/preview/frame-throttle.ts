/** Delivers the newest of many values, at most once a frame. */
export interface FrameThrottle<Value> {
  /** Deliver this on the next frame, in place of anything waiting. */
  push: (value: Value) => void;

  /** Deliver what's waiting now. */
  flush: () => void;

  /** Drop what's waiting. */
  cancel: () => void;
}

/**
 * Throttle a callback that's too slow to run for every value. Skips the
 * values it can't keep up with, and pauses while the tab is hidden.
 */
export const throttleToFrame = <Value>(
  deliver: (value: Value) => void,
): FrameThrottle<Value> => {
  let waiting: { value: Value; frame: number } | undefined;

  const cancel = () => {
    if (waiting) cancelAnimationFrame(waiting.frame);
    waiting = undefined;
  };

  const flush = () => {
    if (!waiting) return;
    const { value } = waiting;
    cancel();
    deliver(value);
  };

  return {
    push: (value) => {
      if (waiting) waiting.value = value;
      else waiting = { value, frame: requestAnimationFrame(flush) };
    },
    flush,
    cancel,
  };
};
