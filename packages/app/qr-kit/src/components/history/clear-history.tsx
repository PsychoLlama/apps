import { type Component } from 'solid-js';
import { useAction, useValue } from '@lib/effects/solid';
import { AlertDialog, Button } from '@lib/ui';
import { $clearHistory } from '../../effects';
import { $clearAsked, $clearAskedChanged } from '../../state';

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
        onClick={() => ask(true)}
      >
        Clear all
      </Button>

      <AlertDialog
        testId="clear-history-confirm"
        open={asked()}
        onOpenChange={() => ask(false)}
        title="Clear scan history?"
        description="Every saved scan is erased from this device. This can't be undone."
        actionText="Clear all"
        color="danger"
        onAction={() => void clear()}
      />
    </>
  );
};
