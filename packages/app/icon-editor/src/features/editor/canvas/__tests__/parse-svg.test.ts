import brandmark from '../../../../branding/brandmark.svg?raw';
import type { IconEditorShape, IconEditorState } from '../../editor';
import { PALETTES } from '../palette';
import { parseSvgFile } from '../parse-svg';
import { renderIconSvg, renderSvgFile } from '../svg';

const state: IconEditorState = {
  icon: { pack: 'mdi', name: 'home', body: '<path/>', width: 24, height: 24 },
  palette: 'red',
  shape: 'circle',
  padding: 20,
};

describe('parseSvgFile', () => {
  it('names the icon', () => {
    expect(parseSvgFile(renderSvgFile(state))?.icon).toEqual({
      pack: 'mdi',
      name: 'home',
    });
  });

  it.each(PALETTES.map((palette) => palette.name))(
    'round-trips the %s palette',
    (palette) => {
      const parsed = parseSvgFile(renderSvgFile({ ...state, palette }));
      expect(parsed?.style.palette).toBe(palette);
    },
  );

  it.each<IconEditorShape>(['square', 'rounded', 'squircle', 'circle'])(
    'round-trips the %s shape',
    (shape) => {
      const parsed = parseSvgFile(renderSvgFile({ ...state, shape }));
      expect(parsed?.style.shape).toBe(shape);
    },
  );

  it.each([
    [24, 24],
    [32, 24],
    [14, 24],
  ])('round-trips padding for a %i×%i glyph', (width, height) => {
    const icon = { ...state.icon!, width, height };

    for (let padding = 0; padding <= 40; padding += 1) {
      const parsed = parseSvgFile(renderSvgFile({ ...state, icon, padding }));
      expect(parsed?.style.padding).toBe(padding);
    }
  });

  it('reads a file that was reformatted after export', () => {
    expect(parseSvgFile(brandmark)).toEqual({
      icon: { pack: 'mdi', name: 'palette' },
      style: { palette: 'blue', shape: 'rounded', padding: 5 },
    });
  });

  it('rejects anything that does not name an icon', () => {
    expect(parseSvgFile(renderIconSvg(state))).toBeUndefined();
    expect(parseSvgFile('not an svg')).toBeUndefined();
    expect(parseSvgFile('')).toBeUndefined();
  });
});
