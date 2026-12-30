import { type ParentComponent } from 'solid-js';
import { IconButton, Tooltip } from '@lib/ui';
import * as css from './tool.css';

interface ToolProps {
  /** Identifies the button in tests. */
  testId: string;

  /** What it does. Names the button, and shows in its tooltip. */
  label: string;

  /** Whether its mode is on. Leave out when it isn't a mode. */
  active?: boolean;

  /** Fires when it's pressed. */
  onPress?: () => void;
}

/** One button of the toolbar. Takes a 20px icon. */
export const Tool: ParentComponent<ToolProps> = (props) => {
  const pressed = () => {
    if (props.active === undefined) return undefined;
    return props.active ? 'true' : 'false';
  };

  return (
    <Tooltip
      testId={`${props.testId}-tooltip`}
      display="block"
      content={props.label}
    >
      {(trigger) => (
        <IconButton
          {...trigger}
          testId={props.testId}
          aria-label={props.label}
          aria-pressed={pressed()}
          size={3}
          m={2}
          variant="ghost"
          color="neutral"
          radius="full"
          class={[css.tool, { [css.active]: props.active === true }]}
          onClick={() => props.onPress?.()}
        >
          {props.children}
        </IconButton>
      )}
    </Tooltip>
  );
};
