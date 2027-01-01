import { type Component } from 'solid-js';
import { useValue } from '@lib/effects/solid';
import { Text } from '@lib/ui';
import { $preview } from '../preview/preview';
import * as css from './page.css';

/** The default style. Shows the source until there's a renderer. */
export const ReaderPage: Component = () => {
  const preview = useValue($preview);

  const text = () => {
    const current = preview();
    return current.status === 'live' ? current.document.text : '';
  };

  return (
    <Text as="pre" testId="source" size={2} selectable class={css.source}>
      {text()}
    </Text>
  );
};
