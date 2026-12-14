import { defaults } from '../defaults';
import { spreadProps } from './spread-props';

interface Props {
  size?: number;
  label?: string | null;
  id?: string;
}

describe('defaults', () => {
  it('fills in a prop that was never passed', () => {
    const raw: Props = { id: 'a' };
    const props = defaults(raw, { size: 2 });

    expect(props.size).toBe(2);
    expect(props.id).toBe('a');
  });

  it('fills in a prop passed as undefined', () => {
    const raw: Props = { size: undefined };
    const props = defaults(raw, { size: 2 });

    expect(props.size).toBe(2);
  });

  it('keeps a value that was passed, falsy or not', () => {
    const raw: Props = { size: 0, label: null };
    const props = defaults(raw, { size: 2, label: 'fallback' });

    expect(props.size).toBe(0);
    expect(props.label).toBeNull();
  });

  it('lists fallback keys alongside the passed ones', () => {
    const raw: Props = { id: 'a' };
    const props = defaults(raw, { size: 2 });

    expect(Object.keys(props).sort()).toEqual(['id', 'size']);
    expect('size' in props).toBe(true);
  });

  it('follows a dynamic prop in and out of undefined', () => {
    let size: number | undefined;
    const raw: Props = {
      get size() {
        return size;
      },
    };

    const props = defaults(raw, { size: 2 });

    expect(props.size).toBe(2);
    size = 5;
    expect(props.size).toBe(5);
    size = undefined;
    expect(props.size).toBe(2);
  });

  it('follows props that arrive through a spread', () => {
    let current: Props = {};
    const props = defaults(
      spreadProps(() => current),
      { size: 2 },
    );

    expect(props.size).toBe(2);
    current = { size: 5 };
    expect(props.size).toBe(5);
    current = { size: undefined };
    expect(props.size).toBe(2);
  });
});
