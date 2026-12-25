/** Artwork drawn at startup: the enamel dial and the bridges' engraving. */

import { CanvasTexture, SRGBColorSpace, type Texture } from 'three';
import { PIVOT } from './calibre';

const TAU = Math.PI * 2;

/** Millimetres the engraving map spans, centred on the movement. */
export const ENGRAVING_SPAN = 44;

export const DIAL_RADIUS = 20.6;

const SERIF =
  'Didot, "Bodoni MT", "Playfair Display", Georgia, "Times New Roman", serif';

/** A square canvas addressed in millimetres, y up, origin at the centre. */
const createSheet = (pixels: number, span: number) => {
  const canvas = document.createElement('canvas');
  canvas.width = pixels;
  canvas.height = pixels;
  const context = canvas.getContext('2d')!;
  const scale = pixels / span;
  context.setTransform(scale, 0, 0, -scale, pixels / 2, pixels / 2);
  return { canvas, context };
};

const toTexture = (canvas: HTMLCanvasElement, anisotropy: number) => {
  const texture = new CanvasTexture(canvas);
  texture.anisotropy = anisotropy;
  return texture;
};

/** Draw text upright despite the sheet's flipped y axis. */
const write = (
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  { angle = 0, font = SERIF, style = '', spacing = 0 } = {},
) => {
  context.save();
  context.translate(x, y);
  context.rotate(angle);

  // Font sizes under a pixel round badly, so lay out large and shrink.
  context.scale(size / 100, -size / 100);
  context.font = `${style} 100px ${font}`;
  context.letterSpacing = `${spacing * 100}px`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(text, (spacing * 100) / 2, 0);
  context.restore();
};

const NUMERALS = [
  'XII',
  'I',
  'II',
  'III',
  'IIII',
  'V',
  'VI',
  'VII',
  'VIII',
  'IX',
  'X',
  'XI',
];

/**
 * A roman numeral as strokes, so the dial doesn't depend on installed fonts.
 * Thick downstrokes, hairline upstrokes, a shared serif top and bottom.
 */
const drawNumeral = (
  context: CanvasRenderingContext2D,
  numeral: string,
  height: number,
) => {
  const thick = height * 0.17;
  const thin = height * 0.05;
  const advance = { I: height * 0.31, V: height * 0.7, X: height * 0.7 };
  const glyphs = [...numeral] as ('I' | 'V' | 'X')[];
  const total = glyphs.reduce((sum, glyph) => sum + advance[glyph], 0);
  const top = height / 2;
  let x = -total / 2;

  const stroke = (x0: number, x1: number, width: number) => {
    context.beginPath();
    context.moveTo(x0 - width / 2, top);
    context.lineTo(x0 + width / 2, top);
    context.lineTo(x1 + width / 2, -top);
    context.lineTo(x1 - width / 2, -top);
    context.fill();
  };

  for (const glyph of glyphs) {
    const width = advance[glyph];
    const left = x + width * 0.2;
    const right = x + width * 0.8;
    const middle = x + width / 2;
    if (glyph === 'I') stroke(middle, middle, thick);
    if (glyph === 'V') {
      stroke(left, middle + thick * 0.18, thick);
      stroke(right, middle + thick * 0.5, thin);
    }
    if (glyph === 'X') {
      stroke(left, right, thick);
      stroke(right, left, thin);
    }
    x += width;
  }
  for (const y of [top, -top])
    context.fillRect(-total / 2, y - thin / 2, total, thin);
};

/** The enamel dial, printed in black with a blued minute accent. */
export const createDialTexture = (anisotropy: number): Texture => {
  const { canvas, context } = createSheet(4096, DIAL_RADIUS * 2);
  const ink = '#14120f';
  const [, seconds] = PIVOT.fourth;

  context.fillStyle = '#f3eee1';
  context.fillRect(
    -DIAL_RADIUS,
    -DIAL_RADIUS,
    DIAL_RADIUS * 2,
    DIAL_RADIUS * 2,
  );

  // Fired enamel is never perfectly even.
  for (let i = 0; i < 90; i++) {
    const angle = i * 2.39996;
    const radius = Math.sqrt(i / 90) * DIAL_RADIUS;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    const blotch = context.createRadialGradient(x, y, 0, x, y, 5);
    const tone = i % 2 === 0 ? '255,252,242' : '222,212,190';
    blotch.addColorStop(0, `rgba(${tone},0.13)`);
    blotch.addColorStop(1, `rgba(${tone},0)`);
    context.fillStyle = blotch;
    context.fillRect(x - 5, y - 5, 10, 10);
  }

  context.fillStyle = ink;
  context.strokeStyle = ink;
  const ring = (radius: number, width: number, cy = 0) => {
    context.lineWidth = width;
    context.beginPath();
    context.arc(0, cy, radius, 0, TAU);
    context.stroke();
  };
  const tick = (
    angle: number,
    from: number,
    to: number,
    width: number,
    cy = 0,
  ) => {
    context.save();
    context.translate(0, cy);
    context.rotate(-angle);
    context.fillRect(-width / 2, from, width, to - from);
    context.restore();
  };

  // Railway minute track.
  ring(19.3, 0.07);
  ring(18.35, 0.07);
  for (let i = 0; i < 60; i++) {
    const angle = (i / 60) * TAU;
    if (i % 5 === 0) tick(angle, 18.35, 19.3, 0.36);
    else tick(angle, 18.35, 19.3, 0.08);
  }

  NUMERALS.forEach((numeral, i) => {
    // The seconds register takes six o'clock's place.
    if (i === 6) return;
    const angle = (i / 12) * TAU;
    context.save();
    context.rotate(-angle);
    context.translate(0, 15.45);
    drawNumeral(context, numeral, 4.1);
    context.restore();
  });

  // Seconds register.
  ring(4.5, 0.06, seconds);
  ring(3.95, 0.05, seconds);
  for (let i = 0; i < 60; i++) {
    const angle = (i / 60) * TAU;
    const major = i % 5 === 0;
    tick(angle, 3.95, major ? 4.5 : 4.28, major ? 0.13 : 0.05, seconds);
  }
  for (const value of [60, 15, 30, 45]) {
    const angle = (value / 60) * TAU;
    write(
      context,
      String(value),
      Math.sin(angle) * 3.05,
      seconds + Math.cos(angle) * 3.05,
      1.15,
    );
  }

  write(context, 'Psychollama', 0, 7.5, 2.1, { style: 'italic' });
  write(context, 'CHRONOMETER', 0, 5.6, 0.72, { spacing: 0.32 });

  const texture = toTexture(canvas, anisotropy);
  texture.colorSpace = SRGBColorSpace;
  texture.repeat.setScalar(1 / (DIAL_RADIUS * 2));
  texture.offset.setScalar(0.5);
  return texture;
};

/** Red is engraved depth; green marks cuts filled with gilt. */
export const createEngravingTexture = (anisotropy: number): Texture => {
  const { canvas, context } = createSheet(4096, ENGRAVING_SPAN);
  context.fillStyle = '#000';
  context.fillRect(-22, -22, 44, 44);

  // Gilt lettering on the barrel bridge.
  context.fillStyle = '#ff0';
  const [bx, by] = PIVOT.barrel;
  const letter = (
    text: string,
    radius: number,
    middle: number,
    size: number,
    spacing: number,
  ) => {
    // Set along an arc about the barrel, reading clockwise.
    const step = (size * spacing) / radius;
    [...text].forEach((character, i) => {
      const angle = middle - (i - (text.length - 1) / 2) * step;
      write(
        context,
        character,
        bx + Math.cos(angle) * radius,
        by + Math.sin(angle) * radius,
        size,
        { angle: angle - Math.PI / 2 },
      );
    });
  };
  const inverse = (
    text: string,
    radius: number,
    middle: number,
    size: number,
    spacing: number,
  ) => {
    // Along the underside, reading left to right.
    const step = (size * spacing) / radius;
    [...text].forEach((character, i) => {
      const angle = middle + (i - (text.length - 1) / 2) * step;
      write(
        context,
        character,
        bx + Math.cos(angle) * radius,
        by + Math.sin(angle) * radius,
        size,
        { angle: angle + Math.PI / 2 },
      );
    });
  };
  letter('PSYCHOLLAMA', 6.55, 2.17, 1.15, 0.86);
  inverse('No 1225', 6.35, 4.3, 0.8, 0.72);

  // And along the centre wheel's bridge.
  write(context, 'FIFTEEN JEWELS', -9.4, 0.12, 0.82, {
    angle: 0.1,
    spacing: 0.08,
  });

  // Hand-cut scrollwork over the balance cock.
  context.strokeStyle = '#f00';
  context.fillStyle = '#f00';
  context.lineCap = 'round';
  let seed = 7;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const scroll = (
    x: number,
    y: number,
    heading: number,
    size: number,
    turn: 1 | -1,
    level: number,
  ) => {
    let angle = heading;
    let px = x;
    let py = y;
    const steps = 46;
    for (let i = 0; i < steps; i++) {
      const t = i / steps;

      // Curvature tightens along the stroke, winding it into a volute.
      angle += turn * (0.045 + 0.2 * t * t);
      const pace = size * 0.075 * (1 - 0.55 * t);
      const nx = px + Math.cos(angle) * pace;
      const ny = py + Math.sin(angle) * pace;
      context.lineWidth =
        0.07 +
        0.2 *
          Math.sin(Math.PI * Math.min(1, t * 1.15)) *
          Math.min(1, size / 2.2);
      context.beginPath();
      context.moveTo(px, py);
      context.lineTo(nx, ny);
      context.stroke();
      px = nx;
      py = ny;
      if (level > 0 && (i === 8 || i === 17 || i === 26))
        scroll(
          px,
          py,
          angle - turn * (0.7 + random() * 0.3),
          size * (0.5 + random() * 0.12),
          turn === 1 ? -1 : 1,
          level - 1,
        );

      // Leaf cuts along the outside of the stem.
      if (i > 3 && i < 34 && i % 5 === 0) {
        context.save();
        context.translate(px, py);
        context.rotate(angle - turn * 0.95);
        context.beginPath();
        context.ellipse(size * 0.09, 0, size * 0.09, size * 0.026, 0, 0, TAU);
        context.fill();
        context.restore();
      }
    }
    context.beginPath();
    context.arc(px, py, 0.05 + size * 0.025, 0, TAU);
    context.fill();
  };

  const [cx, cy] = PIVOT.balance;
  const foot = [14, 12] as const;
  for (let i = 0; i <= 7; i++) {
    const t = -0.12 + (i / 7) * 1.26;
    const x = cx + (foot[0] - cx) * t;
    const y = cy + 2 + (foot[1] - cy - 2) * t;
    scroll(x, y, 1.1 + i * 1.3, 2.3, i % 2 === 0 ? 1 : -1, 2);
    scroll(x, y, 4.1 + i * 1.3, 2.0, i % 2 === 0 ? -1 : 1, 1);
  }

  return toTexture(canvas, anisotropy);
};
