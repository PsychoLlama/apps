import type { IconRef } from '../../catalog/icons';
import { DEFAULT_ICON_EDITOR_STATE } from '../editor';
import { resolveStyleHydration, shareParamsOf } from '../share-link';

const DEFAULT_STYLE = {
  palette: DEFAULT_ICON_EDITOR_STATE.palette,
  shape: DEFAULT_ICON_EDITOR_STATE.shape,
  padding: DEFAULT_ICON_EDITOR_STATE.padding,
};

const sampleIcon: IconRef = {
  pack: 'mdi',
  name: 'home',
  body: '<path d="M0 0"/>',
  width: 24,
  height: 24,
};

const style = { palette: 'red', shape: 'circle', padding: 20 } as const;

describe('resolveStyleHydration', () => {
  it('returns the canonical defaults for an empty input', () => {
    expect(resolveStyleHydration({})).toEqual(DEFAULT_STYLE);
  });

  it('falls back to the default when an unknown palette name is supplied', () => {
    expect(resolveStyleHydration({ palette: 'mauvelous' }).palette).toBe(
      DEFAULT_STYLE.palette,
    );
  });

  it('falls back to the default when an unknown shape is supplied', () => {
    expect(resolveStyleHydration({ shape: 'pentagon' }).shape).toBe(
      DEFAULT_STYLE.shape,
    );
  });

  it('clamps the padding into the slider range and floors fractionals', () => {
    expect(resolveStyleHydration({ padding: -10 }).padding).toBe(0);
    expect(resolveStyleHydration({ padding: 9999 }).padding).toBe(40);
    expect(resolveStyleHydration({ padding: 18.7 }).padding).toBe(18);
  });

  it('rejects non-finite padding values rather than poisoning the store', () => {
    expect(resolveStyleHydration({ padding: Number.NaN }).padding).toBe(
      DEFAULT_STYLE.padding,
    );
    expect(
      resolveStyleHydration({ padding: Number.POSITIVE_INFINITY }).padding,
    ).toBe(DEFAULT_STYLE.padding);
  });

  it('applies a fully-specified valid input verbatim', () => {
    expect(
      resolveStyleHydration({
        palette: 'mint',
        shape: 'circle',
        padding: 8,
      }),
    ).toEqual({ palette: 'mint', shape: 'circle', padding: 8 });
  });
});

describe('shareParamsOf', () => {
  const settled = { pending: 0, requestId: undefined };

  it('drops every key sitting at its default so a resting link stays clean', () => {
    expect(shareParamsOf(DEFAULT_ICON_EDITOR_STATE, settled)).toEqual({
      icon: null,
      palette: null,
      shape: null,
      pad: null,
    });
  });

  it('encodes the icon and the non-default style fields', () => {
    expect(shareParamsOf({ ...style, icon: sampleIcon }, settled)).toEqual({
      icon: 'mdi:home',
      palette: 'red',
      shape: 'circle',
      pad: '20',
    });
  });

  it('omits the icon key entirely while a resolve is pending, so the URL keeps the param it already had', () => {
    const params = shareParamsOf(
      { ...style, icon: sampleIcon },
      { pending: 1, requestId: 7 },
    );

    expect(params).not.toHaveProperty('icon');
  });
});
