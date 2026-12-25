/**
 * Procedural geometry for flat, machined parts. Nearly everything in a watch
 * is a 2D outline cut from sheet and chamfered, so this is built from two
 * steps: describe an outline (analytically, or as a signed distance field),
 * then {@link extrude} it with crisp bevels.
 */

import {
  BufferGeometry,
  Float32BufferAttribute,
  LatheGeometry,
  ShapeUtils,
  Vector2,
} from 'three';

export type Point = [number, number];
export type Loop = Point[];

/** Signed distance to a 2D shape: negative inside. */
export type Field = (x: number, y: number) => number;

const TAU = Math.PI * 2;

export const polar = (radius: number, angle: number): Point => [
  Math.cos(angle) * radius,
  Math.sin(angle) * radius,
];

export const circle = (
  radius: number,
  cx = 0,
  cy = 0,
  segments = Math.max(24, Math.ceil(24 * Math.sqrt(radius) + radius * 4)),
): Loop =>
  Array.from({ length: segments }, (_, i) => {
    const [x, y] = polar(radius, (i / segments) * TAU);
    return [x + cx, y + cy];
  });

export const rotateLoop = (loop: Loop, angle: number): Loop => {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return loop.map(([x, y]) => [x * cos - y * sin, x * sin + y * cos]);
};

// ---------------------------------------------------------------------------
// Signed distance fields
// ---------------------------------------------------------------------------

/** Union with a filleted inside corner of roughly `blend` mm. */
export const union =
  (blend: number, ...fields: Field[]): Field =>
  (x, y) =>
    fields.reduce((acc, field) => {
      const next = field(x, y);
      const h = Math.max(blend - Math.abs(acc - next), 0) / blend;
      return Math.min(acc, next) - h * h * blend * 0.25;
    }, 1e3);

export const invert =
  (field: Field): Field =>
  (x, y) =>
    -field(x, y);

/** Intersection with a rounded outside corner of roughly `blend` mm. */
export const intersect = (blend: number, ...fields: Field[]): Field =>
  invert(union(blend, ...fields.map(invert)));

export const subtract = (blend: number, base: Field, ...cuts: Field[]): Field =>
  intersect(blend, base, ...cuts.map(invert));

export const disc =
  (cx: number, cy: number, radius: number): Field =>
  (x, y) =>
    Math.hypot(x - cx, y - cy) - radius;

/** A line segment whose half-width runs from `ra` to `rb`. */
export const taper =
  ([ax, ay]: Point, ra: number, [bx, by]: Point, rb: number): Field =>
  (x, y) => {
    const dx = bx - ax;
    const dy = by - ay;
    const h = Math.min(
      1,
      Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)),
    );
    return Math.hypot(x - ax - dx * h, y - ay - dy * h) - (ra + (rb - ra) * h);
  };

/** A tapered stroke through a quadratic curve. */
export const curve = (
  start: Point,
  ra: number,
  control: Point,
  end: Point,
  rb: number,
  steps = 14,
): Field => {
  const at = (t: number): Point => [
    (1 - t) ** 2 * start[0] + 2 * t * (1 - t) * control[0] + t * t * end[0],
    (1 - t) ** 2 * start[1] + 2 * t * (1 - t) * control[1] + t * t * end[1],
  ];
  const parts = Array.from({ length: steps }, (_, i) =>
    taper(
      at(i / steps),
      ra + ((rb - ra) * i) / steps,
      at((i + 1) / steps),
      ra + ((rb - ra) * (i + 1)) / steps,
    ),
  );
  return (x, y) => {
    let best = 1e3;
    for (const part of parts) best = Math.min(best, part(x, y));
    return best;
  };
};

export const box =
  (cx: number, cy: number, halfW: number, halfH: number, angle = 0): Field =>
  (x, y) => {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const px = Math.abs((x - cx) * cos + (y - cy) * sin) - halfW;
    const py = Math.abs(-(x - cx) * sin + (y - cy) * cos) - halfH;
    return (
      Math.hypot(Math.max(px, 0), Math.max(py, 0)) +
      Math.min(Math.max(px, py), 0)
    );
  };

const simplify = (loop: Loop, tolerance: number): Loop => {
  const keep = new Uint8Array(loop.length);
  const half = Math.floor(loop.length / 2);
  const stack: [number, number][] = [
    [0, half],
    [half, loop.length],
  ];
  keep[0] = 1;
  keep[half] = 1;
  while (stack.length > 0) {
    const [from, to] = stack.pop()!;
    const [ax, ay] = loop[from];
    const [bx, by] = loop[to % loop.length];
    const length = Math.hypot(bx - ax, by - ay) || 1;
    let worst = tolerance;
    let index = -1;
    for (let i = from + 1; i < to; i++) {
      const [px, py] = loop[i];
      const gap = Math.abs((bx - ax) * (ay - py) - (ax - px) * (by - ay));
      if (gap / length > worst) {
        worst = gap / length;
        index = i;
      }
    }

    // Long arcs still need intermediate points for smooth shading.
    if (index < 0 && length > 1.2 && to - from > 3) {
      index = (from + to) >> 1;
    }
    if (index > 0) {
      keep[index] = 1;
      stack.push([from, index], [index, to]);
    }
  }
  return loop.filter((_, i) => keep[i] === 1);
};

/** Trace the zero line of a field with marching squares. */
export const trace = (
  field: Field,
  [minX, minY, maxX, maxY]: [number, number, number, number],
  step = 0.1,
): Loop[] => {
  // Nudged off round numbers so samples rarely land exactly on an edge.
  const x0 = minX + step * 0.137;
  const y0 = minY + step * 0.219;
  const cols = Math.ceil((maxX - minX) / step) + 1;
  const rows = Math.ceil((maxY - minY) / step) + 1;
  const grid = new Float64Array(cols * rows);
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++)
      grid[j * cols + i] = field(x0 + i * step, y0 + j * step);

  const points = new Map<number, Point>();
  const next = new Map<number, number>();

  // Edges are keyed by their lower-left node: even = horizontal, odd = vertical.
  const crossing = (i: number, j: number, vertical: boolean): number => {
    const a = j * cols + i;
    const b = vertical ? a + cols : a + 1;
    const key = a * 2 + (vertical ? 1 : 0);
    if (!points.has(key)) {
      const t = grid[a] / (grid[a] - grid[b]);
      let x = x0 + (i + (vertical ? 0 : t)) * step;
      let y = y0 + (j + (vertical ? t : 0)) * step;
      const e = step * 0.05;
      for (let k = 0; k < 2; k++) {
        const d = field(x, y);
        const gx = (field(x + e, y) - field(x - e, y)) / (2 * e);
        const gy = (field(x, y + e) - field(x, y - e)) / (2 * e);
        const g2 = Math.max(gx * gx + gy * gy, 0.25);
        x -= (d * gx) / g2;
        y -= (d * gy) / g2;
      }
      points.set(key, [x, y]);
    }
    return key;
  };

  for (let j = 0; j < rows - 1; j++) {
    for (let i = 0; i < cols - 1; i++) {
      const a = j * cols + i;
      const code =
        (grid[a] < 0 ? 1 : 0) |
        (grid[a + 1] < 0 ? 2 : 0) |
        (grid[a + cols + 1] < 0 ? 4 : 0) |
        (grid[a + cols] < 0 ? 8 : 0);
      if (code === 0 || code === 15) continue;
      const bottom = () => crossing(i, j, false);
      const top = () => crossing(i, j + 1, false);
      const left = () => crossing(i, j, true);
      const right = () => crossing(i + 1, j, true);

      // Each segment keeps the inside on its left, so outer loops run CCW.
      const link = (from: number, to: number) => next.set(from, to);
      switch (code) {
        case 1:
          link(bottom(), left());
          break;
        case 2:
          link(right(), bottom());
          break;
        case 3:
          link(right(), left());
          break;
        case 4:
          link(top(), right());
          break;
        case 5:
          link(bottom(), right());
          link(top(), left());
          break;
        case 6:
          link(top(), bottom());
          break;
        case 7:
          link(top(), left());
          break;
        case 8:
          link(left(), top());
          break;
        case 9:
          link(bottom(), top());
          break;
        case 10:
          link(left(), bottom());
          link(right(), top());
          break;
        case 11:
          link(right(), top());
          break;
        case 12:
          link(left(), right());
          break;
        case 13:
          link(bottom(), right());
          break;
        case 14:
          link(left(), bottom());
          break;
      }
    }
  }

  const loops: Loop[] = [];
  while (next.size > 0) {
    const [start] = next.keys();
    const loop: Loop = [];
    let key: number | undefined = start;
    while (key !== undefined && next.has(key)) {
      const point = points.get(key)!;
      const last = loop.at(-1);
      if (
        !last ||
        Math.hypot(point[0] - last[0], point[1] - last[1]) > step * 0.2
      )
        loop.push(point);
      const following: number = next.get(key)!;
      next.delete(key);
      key = following;
    }
    if (loop.length > 8) loops.push(simplify(loop, step * 0.02));
  }
  return loops;
};

// ---------------------------------------------------------------------------
// Extrusion
// ---------------------------------------------------------------------------

const area = (loop: Loop): number => {
  let sum = 0;
  for (let i = 0; i < loop.length; i++) {
    const [ax, ay] = loop[i];
    const [bx, by] = loop[(i + 1) % loop.length];
    sum += ax * by - bx * ay;
  }
  return sum / 2;
};

const contains = (loop: Loop, [x, y]: Point): boolean => {
  let inside = false;
  for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
    const [ax, ay] = loop[i];
    const [bx, by] = loop[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax)
      inside = !inside;
  }
  return inside;
};

/** One ring of an extrusion: how far it steps in from the outline, and where. */
export interface Ring {
  inset: number;
  z: number;
}

interface ExtrudeOptions {
  z0: number;
  z1: number;

  /** Chamfer width on both faces. */
  bevel?: number;

  /** Replaces the chamfered box section with an explicit one, top to bottom. */
  profile?: Ring[];

  /** Blend normals between rings instead of leaving hard edges. */
  smooth?: boolean;
}

/**
 * Sweep outlines through a section. Nested loops become holes. The result has
 * two material groups: `0` for the flat faces, `1` for edges and chamfers.
 */
export const extrude = (
  input: Loop | Loop[],
  { z0, z1, bevel = 0, profile, smooth = false }: ExtrudeOptions,
): BufferGeometry => {
  const loops = (typeof input[0]?.[0] === 'number' ? [input] : input) as Loop[];
  const rings: Ring[] =
    profile ??
    (bevel > 0
      ? [
          { inset: bevel, z: z1 },
          { inset: 0, z: z1 - bevel },
          { inset: 0, z: z0 + bevel },
          { inset: bevel, z: z0 },
        ]
      : [
          { inset: 0, z: z1 },
          { inset: 0, z: z0 },
        ]);

  const depth = loops.map(
    (loop, i) =>
      loops.filter((other, j) => i !== j && contains(other, loop[0])).length,
  );
  const oriented = loops.map((loop, i) =>
    area(loop) > 0 === (depth[i] % 2 === 0) ? loop : [...loop].reverse(),
  );

  const position: number[] = [];
  const normal: number[] = [];
  const uv: number[] = [];
  const caps: number[] = [];
  const sides: number[] = [];

  // Outward normals of the segments either side of each vertex.
  const edges = oriented.map((loop) => {
    const segment = loop.map(([ax, ay], i): Point => {
      const [bx, by] = loop[(i + 1) % loop.length];
      const length = Math.hypot(bx - ax, by - ay) || 1;
      return [(by - ay) / length, -(bx - ax) / length];
    });
    return loop.map((_, i) => {
      const before = segment[(i + loop.length - 1) % loop.length];
      const after = segment[i];
      const dot = before[0] * after[0] + before[1] * after[1];
      const scale = 1 / Math.max(1 + dot, 0.35);
      const miter: Point = [
        (before[0] + after[0]) * scale,
        (before[1] + after[1]) * scale,
      ];
      return { before, after, miter, crease: dot < 0.86 };
    });
  });

  const insetLoop = (index: number, inset: number): Loop =>
    oriented[index].map(([x, y], i) => {
      const { miter } = edges[index][i];
      return [x - miter[0] * inset, y - miter[1] * inset];
    });

  // Flat faces.
  oriented.forEach((_, index) => {
    if (depth[index] % 2 !== 0) return;
    const holes = oriented
      .map((_loop, i) => i)
      .filter(
        (i) =>
          depth[i] === depth[index] + 1 &&
          contains(oriented[index], oriented[i][0]),
      );
    for (const [ring, up] of [
      [rings[0], true],
      [rings.at(-1)!, false],
    ] as const) {
      const outline = insetLoop(index, ring.inset);
      const cuts = holes.map((i) => insetLoop(i, ring.inset));
      const base = position.length / 3;
      for (const [x, y] of [outline, ...cuts].flat()) {
        position.push(x, y, ring.z);
        normal.push(0, 0, up ? 1 : -1);
        uv.push(x, y);
      }
      const toVectors = (loop: Loop) => loop.map(([x, y]) => new Vector2(x, y));
      for (const [a, b, c] of ShapeUtils.triangulateShape(
        toVectors(outline),
        cuts.map(toVectors),
      )) {
        if (up) caps.push(base + a, base + b, base + c);
        else caps.push(base + a, base + c, base + b);
      }
    }
  });

  // Edge bands.
  const slopes = rings.slice(1).map((ring, i): Point => {
    const out = rings[i].inset - ring.inset;
    const down = rings[i].z - ring.z;
    const length = Math.hypot(out, down) || 1;
    return [down / length, out / length];
  });
  const slopeAt = (band: number, end: 0 | 1): Point => {
    const neighbour = slopes[band + (end === 0 ? -1 : 1)];
    if (!smooth || !neighbour) return slopes[band];
    const sum: Point = [
      slopes[band][0] + neighbour[0],
      slopes[band][1] + neighbour[1],
    ];
    const length = Math.hypot(...sum) || 1;
    return [sum[0] / length, sum[1] / length];
  };

  oriented.forEach((loop, index) => {
    slopes.forEach((_, band) => {
      const upper = insetLoop(index, rings[band].inset);
      const lower = insetLoop(index, rings[band + 1].inset);
      const top = slopeAt(band, 0);
      const bottom = slopeAt(band, 1);
      const push = (i: number, side: 'before' | 'after'): number => {
        const edge = edges[index][i];
        let [nx, ny] = edge.crease
          ? edge[side]
          : [edge.before[0] + edge.after[0], edge.before[1] + edge.after[1]];
        const length = Math.hypot(nx, ny) || 1;
        nx /= length;
        ny /= length;
        const at = position.length / 3;
        position.push(
          ...upper[i],
          rings[band].z,
          ...lower[i],
          rings[band + 1].z,
        );
        normal.push(nx * top[0], ny * top[0], top[1]);
        normal.push(nx * bottom[0], ny * bottom[0], bottom[1]);
        uv.push(...upper[i], ...lower[i]);
        return at;
      };
      const firsts: number[] = [];
      const seconds: number[] = [];
      for (let i = 0; i < loop.length; i++) {
        const before = push(i, 'before');
        seconds.push(before);
        firsts.push(edges[index][i].crease ? push(i, 'after') : before);
      }
      for (let i = 0; i < loop.length; i++) {
        const a = firsts[i];
        const b = seconds[(i + 1) % loop.length];
        sides.push(a, a + 1, b, b, a + 1, b + 1);
      }
    });
  });

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(normal, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  geometry.setIndex([...caps, ...sides]);
  geometry.addGroup(0, caps.length, 0);
  geometry.addGroup(caps.length, sides.length, 1);
  return geometry;
};

/**
 * Revolve a `[radius, z]` section about the z axis. Hard corners stay hard:
 * points are doubled wherever the section turns sharply.
 */
export const lathe = (
  section: Point[],
  segments = 128,
  start = 0,
  sweep = TAU,
): BufferGeometry => {
  const points: Vector2[] = [];
  section.forEach(([radius, z], i) => {
    const point = new Vector2(radius, z);
    const prev = section[i - 1];
    const next = section[i + 1];
    points.push(point);
    if (!prev || !next) return;
    const inward = new Vector2(radius - prev[0], z - prev[1]).normalize();
    const outward = new Vector2(next[0] - radius, next[1] - z).normalize();
    if (inward.dot(outward) < 0.8) {
      // A hair of separation is enough for LatheGeometry to split the normal.
      points.push(point.clone().addScaledVector(outward, 1e-3));
      points.splice(-2, 1, point.clone().addScaledVector(inward, -1e-3));
    }
  });
  const geometry = new LatheGeometry(points, segments, start, sweep);

  // LatheGeometry revolves about y; stand it up along z.
  geometry.rotateX(Math.PI / 2);
  return geometry;
};

// ---------------------------------------------------------------------------
// Gears
// ---------------------------------------------------------------------------

interface ToothOptions {
  teeth: number;
  module: number;

  /** Pinion leaves are thinner and round-topped. */
  pinion?: boolean;
}

/** A toothed outline with one tooth centred on +x. */
export const gearLoop = ({ teeth, module, pinion }: ToothOptions): Loop => {
  const pitch = (teeth * module) / 2;
  const root = pitch - module * (pinion ? 1.25 : 1.35);
  const rise = module * (pinion ? 0.8 : 1.1);
  const half = (Math.PI / teeth) * (pinion ? 0.42 : 0.47);
  const loop: Loop = [];
  for (let k = 0; k < teeth; k++) {
    const centre = (k / teeth) * TAU;
    const side: Point[] = [[root, half * 1.02]];
    const steps = 5;
    for (let i = 0; i < steps; i++) {
      const t = i / steps;
      side.push([pitch + rise * t, half * Math.sqrt(1 - t ** 1.9)]);
    }
    for (const [radius, angle] of side)
      loop.push(polar(radius, centre - angle));
    loop.push(polar(pitch + rise, centre));
    for (const [radius, angle] of side.toReversed())
      loop.push(polar(radius, centre + angle));
    loop.push(polar(root - module * 0.12, centre + Math.PI / teeth));
  }
  return loop;
};

/** Windows between a wheel's spokes, leaving curved corners. */
export const crossings = (
  spokes: number,
  hub: number,
  rim: number,
  width: number,
): Loop[] => {
  const half = Math.PI / spokes;
  const edge = (angle: number): Field => {
    const [dx, dy] = polar(1, angle);
    return (x, y) => {
      const along = x * dx + y * dy;

      // Spokes swell slightly toward the hub.
      const swell = width * (1.25 - (0.35 * along) / rim);
      return swell - Math.abs(-x * dy + y * dx);
    };
  };
  const window = intersect(
    Math.min(0.5, rim * 0.12),
    (x, y) => Math.hypot(x, y) - rim,
    (x, y) => hub - Math.hypot(x, y),
    edge(-half),
    edge(half),
    // Discard everything outside this sector.
    (x, y) => (Math.abs(Math.atan2(y, x)) - half) * Math.hypot(x, y),
  );
  const [loop] = trace(
    window,
    [-0.5, -rim - 0.2, rim + 0.3, rim + 0.2],
    Math.max(0.03, rim / 150),
  ).sort((a, b) => b.length - a.length);
  return Array.from({ length: spokes }, (_, i) =>
    rotateLoop(loop, (i / spokes) * TAU + half),
  );
};
