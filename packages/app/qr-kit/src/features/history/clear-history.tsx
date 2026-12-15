import { type Component } from 'solid-js';
import { useAction, useValue } from '@lib/effects-next/solid';
import { AlertDialog, Button } from '@lib/ui';
import { $clearAsked, $clearAskedChanged, $clearHistory } from './history';

/**
 * The button that erases the history, and the question it asks first.
 * Asked twice because nothing brings a cleared history back.
 */
export const ClearHistory: Component = () => {
  const asked = useValue($clearAsked);
  const ask = useAction($clearAskedChanged);
  const clear = useAction($clearHistory);

  return (
    <>
      <Button
        testId="clear-history"
        variant="ghost"
        color="neutral"
        onClick={() => void ask(true)}
      >
        Clear all
      </Button>

      <AlertDialog
        testId="clear-history-confirm"
        open={asked()}
        onOpenChange={() => void ask(false)}
        title="Clear history?"
        description="Every saved code is erased from this device. This can't be undone."
        actionText="Clear all"
        color="danger"
        onAction={() => void clear()}
      />
    </>
  );
};
