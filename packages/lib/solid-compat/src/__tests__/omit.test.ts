import { omit } from '../omit';
import { spreadProps } from './spread-props';

interface Props {
  size?: number;
  class?: string;
  id?: string;
}

describe('omit', () => {
  it('hides the listed keys and keeps the others', () => {
    const props: Props = { size: 2, class: 'a', id: 'b' };
    const rest: Props = omit(props, 'size', 'class');

    expect(Object.keys(rest)).toEqual(['id']);
    expect(rest.id).toBe('b');
    expect('size' in rest).toBe(false);
    expect(rest.size).toBeUndefined();
  });

  it('leaves the source untouched', () => {
    const props: Props = { size: 2, id: 'b' };

    omit(props, 'size');

    expect(props.size).toBe(2);
  });

  it('follows a dynamic prop it keeps', () => {
    let id = 'a';
    const props: Props = {
      size: 2,
      get id() {
        return id;
      },
    };

    const rest = omit(props, 'size');

    expect(rest.id).toBe('a');
    id = 'b';
    expect(rest.id).toBe('b');
  });

  it('hides keys from props that arrive through a spread', () => {
    let current: Props = { size: 2 };
    const rest: Props = omit(
      spreadProps(() => current),
      'size',
    );

    expect(Object.keys(rest)).toEqual([]);
    current = { size: 3, id: 'b' };
    expect(Object.keys(rest)).toEqual(['id']);
    expect(rest.id).toBe('b');
    expect(rest.size).toBeUndefined();
  });
});
