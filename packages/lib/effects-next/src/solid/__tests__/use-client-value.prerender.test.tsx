import { renderToString } from '@solidjs/web';
import { task } from '../../index';
import { EffectsRoot, useClientValue } from '../index';

describe('useClientValue in a prerender', () => {
  it('renders the initial value and never requests the plan', () => {
    const measure = vi.fn(() => 320);
    const $width = task(measure);
    const Width = () => {
      const width = useClientValue($width, 'measuring');
      return <p>{width()}</p>;
    };

    const html = renderToString(() => (
      <EffectsRoot>
        <Width />
      </EffectsRoot>
    ));

    expect(html).toContain('measuring');
    expect(measure).not.toHaveBeenCalled();
  });
});
