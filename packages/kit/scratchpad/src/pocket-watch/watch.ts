/**
 * The watch itself: builds every part and poses them all from one clock.
 *
 * Parts belong to layers, and a layer moves as one when the watch comes apart.
 * Everything lives in the movement's frame (see `calibre.ts`) except parts
 * that face the dial, which are built in a child frame turned to face it.
 */

import {
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  TorusGeometry,
  CylinderGeometry,
  type Material,
  type Object3D,
} from 'three';
import {
  box,
  circle,
  crossings,
  curve,
  disc,
  extrude,
  gearLoop,
  intersect,
  lathe,
  polar,
  subtract,
  taper,
  trace,
  union,
  type Loop,
  type Point,
} from './geometry';
import {
  ESCAPEMENT,
  FORK_BANK,
  MODULE,
  PIVOT,
  TEETH,
  mesh as interlock,
  poseAt,
} from './calibre';
import type { Materials } from './materials';
import type { PartId } from './parts';
import { DIAL_RADIUS } from './textures';

const TAU = Math.PI * 2;
const PLATE_RADIUS = 20.8;

/**
 * Layers from the dial to the back, with how far each travels when the
 * watch is fully apart. Negative is toward the dial.
 */
export const LAYERS = {
  bezel: { travel: -80 },
  hands: { travel: -62 },
  dial: { travel: -47 },
  motion: { travel: -31 },
  plate: { travel: -15 },
  train: { travel: 0 },
  barrelLid: { travel: 8 },
  palletBridge: { travel: 12 },
  balance: { travel: 22 },
  bridges: { travel: 38 },
  winding: { travel: 51 },
  cock: { travel: 63 },
  crown: { travel: 88 },
  band: { travel: 88 },
  back: { travel: 106 },
} as const;

export type LayerId = keyof typeof LAYERS;

type Layers = Record<LayerId, Group>;

/** Everything needed to pose the watch for one frame. */
export interface WatchState {
  /** Beats since the movement's zero. */
  beats: number;

  /** Balance phase to draw, which may lag `beats` when time is sped up. */
  swing: number;

  /** Balance amplitude in radians. */
  amplitude: number;

  /** Seconds past twelve o'clock shown by the hour and minute hands. */
  shown: number;

  /** Seconds shown by the small hand. */
  seconds: number;

  /** Mainspring wind, 0 to 1. */
  reserve: number;

  /** Total turns put into the ratchet wheel. */
  wound: number;
}

export interface Watch {
  root: Group;
  layers: Layers;
  pose: (state: WatchState) => void;
}

/** Quads swept along a path, for springs that change shape every frame. */
class Ribbon {
  readonly geometry = new BufferGeometry();
  private readonly count: number;
  private readonly positions: Float32BufferAttribute;
  private readonly normals: Float32BufferAttribute;

  constructor(count: number) {
    this.count = count;
    this.positions = new Float32BufferAttribute(count * 8 * 3, 3);
    this.normals = new Float32BufferAttribute(count * 8 * 3, 3);
    const index: number[] = [];
    for (let i = 0; i < count - 1; i++) {
      for (let side = 0; side < 4; side++) {
        const a = i * 8 + side * 2;
        index.push(a, a + 1, a + 8, a + 8, a + 1, a + 9);
      }
    }
    this.geometry.setAttribute('position', this.positions);
    this.geometry.setAttribute('normal', this.normals);
    this.geometry.setIndex(index);
  }

  /** Lay the strip along polar samples, `[radius, angle]` for each index. */
  update(
    sample: (t: number, out: Point) => void,
    thickness: number,
    z0: number,
    z1: number,
  ) {
    const position = this.positions.array;
    const normal = this.normals.array;
    const out: Point = [0, 0];
    const h = thickness / 2;
    let at = 0;
    for (let i = 0; i < this.count; i++) {
      sample(i / (this.count - 1), out);
      const cos = Math.cos(out[1]);
      const sin = Math.sin(out[1]);
      const inX = cos * (out[0] - h);
      const inY = sin * (out[0] - h);
      const outX = cos * (out[0] + h);
      const outY = sin * (out[0] + h);

      // Four faces: outer, top, inner, bottom. Two vertices each.
      const put = (
        x: number,
        y: number,
        z: number,
        nx: number,
        ny: number,
        nz: number,
      ) => {
        position[at] = x;
        normal[at++] = nx;
        position[at] = y;
        normal[at++] = ny;
        position[at] = z;
        normal[at++] = nz;
      };
      put(outX, outY, z1, cos, sin, 0);
      put(outX, outY, z0, cos, sin, 0);
      put(inX, inY, z1, 0, 0, 1);
      put(outX, outY, z1, 0, 0, 1);
      put(inX, inY, z0, -cos, -sin, 0);
      put(inX, inY, z1, -cos, -sin, 0);
      put(outX, outY, z0, 0, 0, -1);
      put(inX, inY, z0, 0, 0, -1);
    }
    this.positions.needsUpdate = true;
    this.normals.needsUpdate = true;
  }
}

/** Build the watch. Takes a few hundred milliseconds; call once. */
export const createWatch = (materials: Materials): Watch => {
  const root = new Group();
  const movement = new Group();
  movement.rotation.y = Math.PI;
  root.add(movement);

  const layers = Object.fromEntries(
    Object.keys(LAYERS).map((id) => {
      const group = new Group();
      group.name = id;
      movement.add(group);
      return [id, group];
    }),
  ) as Layers;

  /** A child frame of a layer facing the dial: +z toward the reader. */
  const facing = (layer: LayerId): Group => {
    const group = new Group();
    group.rotation.y = Math.PI;
    layers[layer].add(group);
    return group;
  };

  const add = (
    parent: Object3D,
    geometry: BufferGeometry,
    material: Material | [face: Material, edge: Material],
    part: PartId,
    { shadow = true, x = 0, y = 0, z = 0 } = {},
  ): Mesh => {
    const object = new Mesh(geometry, material);
    object.position.set(x, y, z);
    object.castShadow = shadow;
    object.receiveShadow = true;
    object.userData.part = part;
    parent.add(object);
    return object;
  };

  /** A group standing on one of the calibre's pivots. */
  const arbor = (parent: Object3D, [x, y]: Point): Group => {
    const group = new Group();
    group.position.set(x, y, 0);
    parent.add(group);
    return group;
  };

  const m = materials;

  // --- Repeated hardware ---------------------------------------------------

  let screwCount = 0;
  const screw = (
    parent: Object3D,
    [x, y]: Point,
    z: number,
    radius: number,
    part: PartId,
    height = radius * 0.5,
  ) => {
    const slot = radius * 0.13;
    const bevel = radius * 0.12;
    const cut = Math.asin(slot / radius);
    const half = (from: number): Loop =>
      Array.from({ length: 25 }, (_, i) =>
        polar(radius, from + cut + ((Math.PI - 2 * cut) * i) / 24),
      );
    const head = new Group();
    head.position.set(x, y, z);
    head.rotation.z = screwCount++ * 2.4;
    parent.add(head);
    add(
      head,
      extrude([half(0), half(Math.PI)], {
        z0: height * 0.4,
        z1: height,
        profile: [
          { inset: bevel, z: height },
          { inset: 0, z: height - bevel },
          { inset: 0, z: height * 0.4 },
        ],
      }),
      [m.bluedCircular, m.bluedPolish],
      part,
      { shadow: false },
    );
    add(
      head,
      extrude(circle(radius, 0, 0, 40), { z0: 0, z1: height * 0.42 }),
      [m.bluedPolish, m.bluedPolish],
      part,
      { shadow: false },
    );
  };

  /** A ruby bearing in a gold setting, with the pivot showing through. */
  const jewel = (
    parent: Object3D,
    [x, y]: Point,
    z: number,
    part: PartId,
    radius = 0.62,
  ) => {
    add(
      parent,
      lathe(
        [
          [radius * 1.02, -0.3],
          [radius * 1.02, 0.02],
          [radius * 1.2, 0.09],
          [radius * 1.5, 0.09],
          [radius * 1.66, 0],
          [radius * 1.66, -0.3],
        ]
          .map(([r, h]): Point => [r, h])
          .reverse(),
        48,
      ),
      m.goldPolish,
      part,
      { x, y, z, shadow: false },
    );
    add(
      parent,
      lathe(
        [
          [radius * 1.05, -0.12],
          [radius * 0.98, 0.0],
          [radius * 0.8, 0.055],
          [radius * 0.55, 0.045],
          [radius * 0.24, -0.08],
          [radius * 0.24, -0.3],
        ],
        40,
      ),
      m.ruby,
      part,
      { x, y, z, shadow: false },
    );
    add(
      parent,
      lathe(
        [
          [radius * 0.21, -0.4],
          [radius * 0.21, -0.06],
          [0, 0.0],
        ],
        20,
      ),
      m.steelPolish,
      part,
      { x, y, z, shadow: false },
    );
  };

  /** A turned steel arbor from `[radius, z]` pairs, bottom to top. */
  const staff = (parent: Object3D, section: Point[], part: PartId) =>
    add(
      parent,
      // Close both ends so the arbor reads as solid.
      lathe([[0, section[0][1]], ...section, [0, section.at(-1)![1]]], 32),
      m.steelPolish,
      part,
    );

  const wheel = (
    parent: Object3D,
    options: {
      teeth: number;
      module: number;
      z0: number;
      z1: number;
      spokes: number;
      hub: number;
      width: number;
      part: PartId;
      steel?: boolean;
    },
  ) => {
    const { teeth, module, spokes, hub, width, z0, z1, part, steel } = options;
    const rim = (teeth * module) / 2 - module * 1.35 - module * 3.4;
    add(
      parent,
      extrude(
        [gearLoop({ teeth, module }), ...crossings(spokes, hub, rim, width)],
        { z0, z1, bevel: 0.035 },
      ),
      steel
        ? [m.steelCircular, m.steelPolish]
        : [m.brassCircular, m.brassPolish],
      part,
    );
    add(
      parent,
      lathe(
        [
          [hub * 0.78, z0 - 0.12],
          [hub * 0.78, z1 + 0.12],
          [hub * 0.4, z1 + 0.18],
          [0.1, z1 + 0.18],
        ],
        40,
      ),
      m.brassPolish,
      part,
    );
  };

  const pinion = (
    parent: Object3D,
    teeth: number,
    module: number,
    z0: number,
    z1: number,
    part: PartId,
  ) =>
    add(
      parent,
      extrude(gearLoop({ teeth, module, pinion: true }), {
        z0,
        z1,
        bevel: 0.04,
      }),
      [m.steelCircular, m.steelPolish],
      part,
    );

  const WHOLE: [number, number, number, number] = [-21.5, -21.5, 21.5, 21.5];
  const inPlate = disc(0, 0, PLATE_RADIUS - 0.4);

  // --- Main plate ----------------------------------------------------------

  const [bx, by] = PIVOT.balance;
  const [px, py] = PIVOT.barrel;
  const [lx, ly] = PIVOT.pallet;

  // Room for the winding pinion, which cuts through the plate's edge.
  const keylessWell = box(0, 21, 4.1, 2.5);

  add(
    layers.plate,
    extrude(
      trace(subtract(0.4, disc(0, 0, PLATE_RADIUS), keylessWell), WHOLE),
      {
        z0: -2,
        z1: -0.8,
        bevel: 0.1,
      },
    ),
    [m.nickelPerlage, m.nickelPolish],
    'plate',
  );
  const raised = subtract(
    0.5,
    disc(0, 0, PLATE_RADIUS - 0.25),
    disc(px, py, 9.95),
    disc(...PIVOT.centre, 8.6),
    disc(...PIVOT.third, 6.9),
    disc(...PIVOT.fourth, 6.15),
    disc(...PIVOT.escape, 3.9),
    disc(bx, by, 8.5),
    disc(lx, ly, 2.6),
    keylessWell,
  );
  add(
    layers.plate,
    extrude(trace(raised, WHOLE), { z0: -0.85, z1: 0, bevel: 0.12 }),
    [m.nickelPerlage, m.nickelPolish],
    'plate',
  );
  for (const [pivot, radius] of [
    [PIVOT.third, 0.6],
    [PIVOT.fourth, 0.6],
    [PIVOT.escape, 0.5],
    [PIVOT.pallet, 0.42],
    [PIVOT.balance, 0.65],
    [PIVOT.centre, 0.9],
  ] as const)
    jewel(layers.plate, pivot, -0.78, 'plate', radius);

  // Banking pins, which stop the fork at each end of its swing.
  for (const side of [-1, 1]) {
    const angle = ESCAPEMENT.lineAngle + side * (FORK_BANK + 0.145);
    const [x, y] = polar(2.7, angle);
    add(
      layers.plate,
      new CylinderGeometry(0.13, 0.13, 2.3, 20).rotateX(Math.PI / 2),
      m.steelPolish,
      'plate',
      { x: lx + x, y: ly + y, z: 0.35, shadow: false },
    );
  }

  // --- Barrel --------------------------------------------------------------

  const barrel = arbor(layers.train, PIVOT.barrel);
  add(
    barrel,
    extrude(
      [gearLoop({ teeth: TEETH.barrel, module: MODULE.barrel }), circle(1.1)],
      { z0: 1.1, z1: 1.75, bevel: 0.05 },
    ),
    [m.brassCircular, m.brassPolish],
    'barrel',
  );
  add(
    barrel,
    lathe(
      [
        [8.62, 1.7],
        [8.62, 3.7],
        [8.5, 3.82],
        [8.2, 3.82],
        [8.2, 1.76],
      ],
      160,
    ),
    m.brassPolish,
    'barrel',
  );
  const lid = arbor(layers.barrelLid, PIVOT.barrel);
  add(
    lid,
    extrude([circle(8.18, 0, 0, 140), circle(1.7)], {
      z0: 3.55,
      z1: 3.86,
      bevel: 0.07,
    }),
    [m.brassSunburst, m.brassPolish],
    'barrel',
  );

  const barrelArbor = arbor(layers.train, PIVOT.barrel);
  staff(
    barrelArbor,
    [
      [0.7, -0.6],
      [0.7, 1.0],
      [1.6, 1.0],
      [1.6, 3.6],
      [1.0, 3.6],
      [1.0, 5.6],
    ],
    'barrel',
  );
  const mainspring = new Ribbon(2200);
  add(barrelArbor, mainspring.geometry, m.mainspring, 'mainspring');

  // --- Going train ---------------------------------------------------------

  const centre = arbor(layers.train, PIVOT.centre);
  wheel(centre, {
    teeth: TEETH.centre,
    module: MODULE.centre,
    z0: 0.35,
    z1: 0.72,
    spokes: 5,
    hub: 1.7,
    width: 0.42,
    part: 'centre',
  });
  pinion(centre, TEETH.centrePinion, MODULE.barrel, 0.95, 2.1, 'centre');
  staff(
    centre,
    [
      [0.55, -4.2],
      [0.55, 0.3],
      [0.95, 0.3],
      [0.95, 3.4],
      [0.45, 3.4],
      [0.45, 4.6],
    ],
    'centre',
  );

  const third = arbor(layers.train, PIVOT.third);
  wheel(third, {
    teeth: TEETH.third,
    module: MODULE.third,
    z0: 1.6,
    z1: 1.93,
    spokes: 5,
    hub: 1.25,
    width: 0.33,
    part: 'third',
  });
  pinion(third, TEETH.thirdPinion, MODULE.centre, 0.1, 1.2, 'third');
  staff(
    third,
    [
      [0.2, -0.9],
      [0.2, -0.1],
      [0.5, -0.1],
      [0.5, 3.6],
      [0.2, 3.6],
      [0.2, 4.6],
    ],
    'third',
  );

  const fourth = arbor(layers.train, PIVOT.fourth);
  wheel(fourth, {
    teeth: TEETH.fourth,
    module: MODULE.fourth,
    z0: 2.7,
    z1: 2.98,
    spokes: 5,
    hub: 1.1,
    width: 0.28,
    part: 'fourth',
  });
  pinion(fourth, TEETH.fourthPinion, MODULE.third, 1.3, 2.3, 'fourth');
  staff(
    fourth,
    [
      [0.19, -4.0],
      [0.19, 0],
      [0.45, 0],
      [0.45, 3.6],
      [0.19, 3.6],
      [0.19, 4.6],
    ],
    'fourth',
  );

  // --- Escapement ----------------------------------------------------------

  const escape = arbor(layers.train, PIVOT.escape);
  {
    const tip = ESCAPEMENT.tipRadius;
    const deg = Math.PI / 180;
    const outline: Loop = [];
    for (let k = 0; k < TEETH.escape; k++) {
      const at = (k * TAU) / TEETH.escape;

      // Leading face undercut so only the locking corner touches the pallet.
      outline.push(polar(tip * 0.79, at + 3.2 * deg));
      outline.push(polar(tip * 0.92, at + 0.9 * deg));
      outline.push(polar(tip, at));
      outline.push(polar(tip * 1.012, at + 2.4 * deg));
      outline.push(polar(tip * 0.95, at + 4.2 * deg));
      outline.push(polar(tip * 0.87, at + 6.8 * deg));
      outline.push(polar(tip * 0.81, at + 10.2 * deg));
      outline.push(polar(tip * 0.78, at + 14 * deg));
      outline.push(polar(tip * 0.772, at + 21 * deg));
    }
    add(
      escape,
      extrude([outline, ...crossings(5, 0.75, tip * 0.64, 0.17)], {
        z0: 1.2,
        z1: 1.5,
        bevel: 0.03,
      }),
      [m.steelCircular, m.steelPolish],
      'escape',
    );
    pinion(escape, TEETH.escapePinion, MODULE.fourth, 2.35, 3.3, 'escape');
    staff(
      escape,
      [
        [0.15, -0.9],
        [0.15, 0],
        [0.34, 0],
        [0.34, 3.7],
        [0.15, 3.7],
        [0.15, 4.6],
      ],
      'escape',
    );
  }

  const fork = arbor(layers.train, PIVOT.pallet);
  {
    const { tipRadius: tip, palletDistance } = ESCAPEMENT;
    const deg = Math.PI / 180;

    // Polar about the escape arbor, expressed from the pallet arbor.
    const onWheel = (radius: number, degrees: number): Point => {
      const [x, y] = polar(radius, degrees * deg);
      return [x - palletDistance, y];
    };
    const entry = onWheel(tip + 0.8, 26.8);
    const exit = onWheel(tip + 0.8, -33.2);
    const body = subtract(
      0.12,
      union(
        0.7,
        disc(0, 0, 0.72),
        taper([0, 0], 0.4, entry, 0.42),
        taper([0, 0], 0.4, exit, 0.42),
        taper([0, 0], 0.42, [3.4, 0], 0.2),
        // Horns either side of the notch.
        curve([3.3, 0], 0.22, [3.55, 0.5], [4.2, 0.46], 0.16, 6),
        curve([3.3, 0], 0.22, [3.55, -0.5], [4.2, -0.46], 0.16, 6),
      ),
      box(4.3, 0, 0.55, 0.2),
    );
    add(
      fork,
      extrude(trace(body, [-2, -3.5, 5, 3.5], 0.04), {
        z0: 1.18,
        z1: 1.52,
        bevel: 0.05,
      }),
      [m.steelStraight, m.steelPolish],
      'pallet',
    );

    // Ruby pallets. The locking corner sits higher than the let-off corner,
    // so a tooth sliding between them pushes the fork across.
    for (const [lock, letOff] of [
      [30, 23.4],
      [-30, -36.6],
    ]) {
      const a = onWheel(tip + 0.13, lock);
      const b = onWheel(tip - 0.13, letOff);
      const [ux, uy] = polar(1, ((lock + letOff) / 2) * deg);
      add(
        fork,
        extrude(
          [
            a,
            b,
            [b[0] + ux * 1.2, b[1] + uy * 1.2],
            [a[0] + ux * 0.94, a[1] + uy * 0.94],
          ],
          { z0: 1.05, z1: 1.68, bevel: 0.03 },
        ),
        m.ruby,
        'pallet',
        { shadow: false },
      );
    }
    staff(
      fork,
      [
        [0.13, -0.9],
        [0.13, 0.2],
        [0.28, 0.2],
        [0.28, 1.9],
        [0.13, 1.9],
        [0.13, 2.5],
      ],
      'pallet',
    );
  }

  // --- Balance -------------------------------------------------------------

  const balance = arbor(layers.balance, PIVOT.balance);
  {
    const arm = union(
      0.8,
      disc(0, 0, 1.25),
      taper([-7, 0], 0.42, [7, 0], 0.42),
    );
    const spider = intersect(0.05, arm, disc(0, 0, 6.35));
    add(
      balance,
      extrude(trace(spider, [-7.5, -2, 7.5, 2], 0.05), {
        z0: 3.35,
        z1: 3.75,
        bevel: 0.06,
      }),
      [m.steelStraight, m.steelPolish],
      'balance',
    );

    // Two half rims, each fixed at one arm and free at the other. The free
    // ends curl inward as brass outgrows steel.
    const sector = (inner: number, outer: number, start: number): Loop => {
      const sweep = Math.PI - 0.13;
      const n = 90;
      const arc = (radius: number, i: number) =>
        polar(radius, start + (sweep * i) / n);
      return [
        ...Array.from({ length: n + 1 }, (_, i) => arc(outer, i)),
        ...Array.from({ length: n + 1 }, (_, i) => arc(inner, n - i)),
      ];
    };
    for (const half of [0, 1]) {
      const start = half * Math.PI - 0.07;
      add(
        balance,
        extrude(sector(6.22, 6.56, start), { z0: 3.05, z1: 4.05, bevel: 0.05 }),
        [m.steelCircular, m.steelPolish],
        'balance',
      );
      add(
        balance,
        extrude(sector(6.56, 7.12, start), { z0: 3.05, z1: 4.05, bevel: 0.08 }),
        [m.brassCircular, m.brassPolish],
        'balance',
      );
      for (let i = 0; i < 8; i++) {
        const angle = start + 0.09 + (i * (Math.PI - 0.36)) / 7;
        const [x, y] = polar(7.1, angle);
        const head = add(
          balance,
          lathe(
            [
              [0.16, -0.1],
              [0.16, 0.12],
              [0.37, 0.12],
              [0.4, 0.17],
              [0.4, 0.58],
              [0.34, 0.65],
              [0, 0.65],
            ],
            24,
          ),
          m.goldPolish,
          'balance',
          { x, y, z: 3.55 },
        );
        head.rotation.set(0, Math.PI / 2, 0);
        head.rotation.order = 'ZYX';
        head.rotation.z = angle;
      }
    }
    staff(
      balance,
      [
        [0.12, -0.75],
        [0.12, 0.3],
        [0.36, 0.5],
        [0.36, 3.2],
        [0.6, 3.2],
        [0.6, 4.7],
        [0.75, 4.7],
        [0.75, 5.2],
        [0.3, 5.2],
        [0.12, 5.5],
        [0.12, 6.7],
      ],
      'balance',
    );

    // Roller table with the ruby impulse jewel hanging into the fork.
    add(
      balance,
      extrude(circle(1.5), { z0: 1.95, z1: 2.25, bevel: 0.05 }),
      [m.steelSunburst, m.steelPolish],
      'balance',
    );
    const [jx, jy] = polar(
      ESCAPEMENT.rollerRadius,
      ESCAPEMENT.lineAngle + Math.PI,
    );
    add(
      balance,
      new CylinderGeometry(0.15, 0.15, 0.9, 20).rotateX(Math.PI / 2),
      m.ruby,
      'balance',
      { x: jx, y: jy, z: 1.6, shadow: false },
    );
  }

  const hairspring = new Ribbon(1100);
  const spring = arbor(layers.balance, PIVOT.balance);
  add(spring, hairspring.geometry, m.spring, 'hairspring');

  // --- Bridges -------------------------------------------------------------

  const [nx, ny] = polar(1, ESCAPEMENT.lineAngle - Math.PI / 2);
  const palletFoot: Point = [lx + nx * 4.6, ly + ny * 4.6];
  add(
    layers.palletBridge,
    extrude(
      trace(
        union(
          1.4,
          disc(lx, ly, 0.95),
          disc(...palletFoot, 1.5),
          taper([lx, ly], 0.62, palletFoot, 1.0),
        ),
        [4, -13, 16, -3],
        0.05,
      ),
      { z0: 2.05, z1: 2.55, bevel: 0.1 },
    ),
    [m.nickelStraight, m.nickelPolish],
    'palletBridge',
  );
  add(
    layers.palletBridge,
    extrude(circle(1.3, ...palletFoot), { z0: -0.8, z1: 2.1 }),
    [m.nickelPolish, m.nickelPolish],
    'palletBridge',
  );
  jewel(layers.palletBridge, PIVOT.pallet, 2.55, 'palletBridge', 0.36);
  screw(layers.palletBridge, palletFoot, 2.55, 0.75, 'palletBridge', 0.3);

  const FLOOR = 4.2;
  const TOP = 5.55;
  const post = (
    layer: LayerId,
    [x, y]: Point,
    radius: number,
    top: number,
    part: PartId,
  ) =>
    add(
      layers[layer],
      extrude(circle(radius, x, y), { z0: 0, z1: top }),
      [m.nickelPolish, m.nickelPolish],
      part,
    );

  const balanceWell = disc(bx, by, 8.35);
  for (const { pivot, foot, bend, radius } of [
    {
      pivot: PIVOT.centre,
      foot: [-17.3, -1.6],
      bend: [-8, 1.2],
      radius: 0.85,
    },
    {
      pivot: PIVOT.third,
      foot: [-14.6, -11.4],
      bend: [-11, -6.8],
      radius: 0.62,
    },
    {
      pivot: PIVOT.fourth,
      foot: [-5.2, -18.0],
      bend: [-4.2, -12],
      radius: 0.62,
    },
    {
      pivot: PIVOT.escape,
      foot: [6.0, -17.9],
      bend: [4.4, -13],
      radius: 0.52,
    },
  ] satisfies { pivot: Point; foot: Point; bend: Point; radius: number }[]) {
    const shape = subtract(
      0.4,
      intersect(
        0.4,
        union(
          2.2,
          disc(...pivot, radius * 1.66 + 0.75),
          disc(...foot, 2.35),
          curve(foot, 1.7, bend, pivot, 1.05),
        ),
        inPlate,
      ),
      balanceWell,
    );
    add(
      layers.bridges,
      extrude(trace(shape, WHOLE), { z0: FLOOR, z1: TOP, bevel: 0.24 }),
      [m.nickelGeneva, m.nickelPolish],
      'trainBridge',
    );
    post('bridges', foot, 1.55, FLOOR + 0.1, 'trainBridge');
    jewel(layers.bridges, pivot, TOP, 'trainBridge', radius);
    screw(layers.bridges, foot, TOP, 1.15, 'trainBridge');
  }

  const crownWheelAt = PIVOT.crownWheel;
  const barrelFeet: Point[] = [
    [-16.4, 3.6],
    [7.6, 9.6],
  ];
  const barrelShape = subtract(
    0.6,
    intersect(
      0.5,
      union(
        3,
        disc(px, py, 8.5),
        disc(...crownWheelAt, 4.4),
        taper([px, py], 5, barrelFeet[0], 2.5),
        taper([px, py], 5, barrelFeet[1], 2.5),
      ),
      inPlate,
    ),
    balanceWell,
    disc(0, 0, 3.6),
    box(0, 21, 3.1, 2.6),
    // Clear of the centre wheel's bridge.
    curve([-17.3, -1.6], 2.9, [-8, 1.2], [0, 0], 2.0),
  );
  add(
    layers.bridges,
    extrude(trace(barrelShape, WHOLE), { z0: FLOOR, z1: TOP, bevel: 0.24 }),
    [m.nickelGeneva, m.nickelPolish],
    'barrelBridge',
  );
  for (const foot of barrelFeet) {
    post('bridges', foot, 1.5, FLOOR + 0.1, 'barrelBridge');
    screw(layers.bridges, foot, TOP, 1.15, 'barrelBridge');
  }
  screw(layers.bridges, [-13.3, 13.2], TOP, 0.75, 'barrelBridge');

  // --- Winding work --------------------------------------------------------

  const ratchet = arbor(layers.winding, PIVOT.barrel);
  add(
    ratchet,
    extrude([gearLoop({ teeth: TEETH.ratchet, module: MODULE.winding })], {
      z0: 5.7,
      z1: 6.3,
      bevel: 0.1,
    }),
    [m.steelSunburst, m.steelPolish],
    'ratchet',
  );
  screw(ratchet, [0, 0], 6.3, 1.7, 'ratchet', 0.55);
  add(
    ratchet,
    lathe(
      [
        [3.1, 6.28],
        [3.1, 6.36],
        [2.9, 6.36],
        [2.9, 6.28],
      ].map(([r, z]): Point => [r, z]),
      90,
    ),
    m.steelPolish,
    'ratchet',
    { shadow: false },
  );

  const crownWheel = arbor(layers.winding, crownWheelAt);
  add(
    crownWheel,
    extrude(gearLoop({ teeth: TEETH.crown, module: MODULE.winding }), {
      z0: 5.7,
      z1: 6.3,
      bevel: 0.1,
    }),
    [m.steelSunburst, m.steelPolish],
    'crownWheel',
  );
  screw(crownWheel, [0, 0], 6.3, 1.15, 'crownWheel', 0.45);

  // The click pivots left of the ratchet and rests its beak between teeth.
  const clickAt: Point = [-13.2, 6.4];
  const click = arbor(layers.winding, clickAt);
  {
    const target: Point = [
      px + Math.cos(3.22) * 5.02 - clickAt[0],
      py + Math.sin(3.22) * 5.02 - clickAt[1],
    ];
    add(
      click,
      extrude(
        trace(
          union(
            0.6,
            disc(0, 0, 0.95),
            taper([0, 0], 0.7, target, 0.12),
            taper([0, 0], 0.6, [-0.7, -1.7], 0.32),
          ),
          [-3, -4, 5, 4],
          0.05,
        ),
        { z0: 5.7, z1: 6.15, bevel: 0.08 },
      ),
      [m.steelStraight, m.steelPolish],
      'click',
    );
    screw(click, [0, 0], 6.15, 0.68, 'click', 0.32);
  }

  // --- Balance cock and regulator -------------------------------------------

  const cockFoot: Point = [14.2, 12.2];
  add(
    layers.cock,
    extrude(
      trace(
        intersect(
          0.5,
          union(
            5,
            disc(bx, by, 3.3),
            disc(...cockFoot, 3.5),
            taper([bx, by], 2.7, cockFoot, 3.2),
            taper([10.6, 14.4], 1.9, [16.9, 9.6], 1.9),
          ),
          inPlate,
        ),
        WHOLE,
      ),
      { z0: 5.75, z1: 6.85, bevel: 0.22 },
    ),
    [m.nickelStraight, m.nickelPolish],
    'cock',
  );
  add(
    layers.cock,
    extrude(
      trace(
        intersect(
          0.4,
          union(
            1.5,
            disc(...cockFoot, 2.9),
            taper([10.9, 14.2], 1.6, [16.7, 9.7], 1.6),
          ),
          inPlate,
        ),
        WHOLE,
      ),
      { z0: 0, z1: 5.8 },
    ),
    [m.nickelPolish, m.nickelPolish],
    'cock',
  );
  screw(layers.cock, cockFoot, 6.85, 1.25, 'cock');

  const regulator = arbor(layers.cock, PIVOT.balance);
  {
    const heading = Math.atan2(cockFoot[1] - by, cockFoot[0] - bx);

    // Cap jewel over the balance pivot.
    jewel(layers.cock, PIVOT.balance, 7.3, 'regulator', 0.72);
    const tip = polar(6.2, heading + 0.12);
    const stub = polar(2.7, heading + Math.PI + 0.12);
    add(
      regulator,
      extrude(
        trace(
          subtract(
            0.1,
            union(
              0.8,
              disc(0, 0, 1.95),
              taper([0, 0], 0.75, tip, 0.13),
              taper([0, 0], 0.7, stub, 0.42),
            ),
            disc(0, 0, 1.24),
          ),
          [-7, -7, 7, 7],
          0.05,
        ),
        { z0: 6.9, z1: 7.2, bevel: 0.07 },
      ),
      [m.steelCircular, m.steelPolish],
      'regulator',
    );

    // Swan-neck spring: one long curl bearing on the index.
    const side = (along: number, off: number): Point => {
      const [ax, ay] = polar(along, heading);
      const [ox, oy] = polar(off, heading + Math.PI / 2);
      return [ax + ox, ay + oy];
    };
    const neck = union(
      0.25,
      disc(...side(9.7, 2.35), 0.85),
      curve(side(9.7, 2.35), 0.4, side(6.6, 4.0), side(4.3, 2.6), 0.24),
      curve(side(4.3, 2.6), 0.24, side(2.7, 1.5), side(4.5, 1.05), 0.17),
      curve(side(4.5, 1.05), 0.17, side(5.1, 0.95), side(5.4, 1.15), 0.12),
    );
    add(
      regulator,
      extrude(trace(neck, [-3, -2, 11, 15], 0.04), {
        z0: 6.88,
        z1: 7.22,
        bevel: 0.07,
      }),
      [m.steelStraight, m.steelPolish],
      'regulator',
    );
    screw(regulator, side(9.7, 2.35), 7.22, 0.5, 'regulator', 0.25);

    // Hairspring stud, clamped under the cock.
    const [sx, sy] = polar(4.45, 2.4);
    add(
      regulator,
      new CylinderGeometry(0.28, 0.28, 1.4, 20).rotateX(Math.PI / 2),
      m.steelPolish,
      'regulator',
      { x: sx, y: sy, z: 5.35, shadow: false },
    );
    add(
      regulator,
      extrude(
        trace(
          taper([sx, sy], 0.42, polar(2.6, 1.9), 0.55),
          [-6, -1, 2, 6],
          0.05,
        ),
        { z0: 5.8, z1: 6.15, bevel: 0.05 },
      ),
      [m.steelStraight, m.steelPolish],
      'regulator',
    );
  }

  // --- Motion work, dial and hands -----------------------------------------

  // Built facing the dial, so pivots mirror in x and clockwise is negative.
  const flip = ([x, y]: Point): Point => [-x, y];

  const motion = facing('motion');
  const cannon = arbor(motion, PIVOT.centre);
  pinion(cannon, TEETH.cannonPinion, MODULE.cannon, 2.2, 3.1, 'cannonPinion');
  staff(
    cannon,
    [
      [0.62, 3.0],
      [0.62, 6.2],
      [0.3, 6.2],
    ],
    'cannonPinion',
  );
  const minute = arbor(motion, flip(PIVOT.minute));
  wheel(minute, {
    teeth: TEETH.minute,
    module: MODULE.cannon,
    z0: 2.45,
    z1: 2.8,
    spokes: 4,
    hub: 1.35,
    width: 0.4,
    part: 'minuteWheel',
  });
  pinion(minute, TEETH.minutePinion, MODULE.hour, 2.9, 3.8, 'minuteWheel');
  const hour = arbor(motion, PIVOT.centre);
  add(
    hour,
    extrude(
      [gearLoop({ teeth: TEETH.hour, module: MODULE.hour }), circle(0.95)],
      { z0: 3.3, z1: 3.62, bevel: 0.04 },
    ),
    [m.brassSunburst, m.brassPolish],
    'hourWheel',
  );
  add(
    hour,
    lathe(
      [
        [1.25, 3.6],
        [1.25, 5.3],
        [0.8, 5.3],
      ],
      40,
    ),
    m.brassPolish,
    'hourWheel',
  );

  const dial = facing('dial');
  const [, registerY] = PIVOT.fourth;
  add(
    dial,
    extrude(
      [
        circle(DIAL_RADIUS, 0, 0, 200),
        circle(1.45),
        circle(4.72, 0, registerY, 120),
      ],
      { z0: 4.0, z1: 4.4, bevel: 0.05 },
    ),
    [m.enamel, m.enamelEdge],
    'dial',
  );
  add(
    dial,
    extrude([circle(4.85, 0, registerY, 120), circle(0.35, 0, registerY)], {
      z0: 3.95,
      z1: 4.2,
    }),
    [m.enamel, m.enamelEdge],
    'dial',
  );

  const hands = facing('hands');
  const hand = (
    pivot: Point,
    outline: Loop[],
    z0: number,
    z1: number,
  ): Group => {
    const group = arbor(hands, pivot);
    add(
      group,
      extrude(outline, { z0, z1, bevel: 0.07 }),
      [m.bluedPolish, m.bluedPolish],
      'hands',
    );
    return group;
  };

  /** Breguet's hand: a slim taper with a hollow eccentric moon near the tip. */
  const breguet = (
    length: number,
    moonAt: number,
    moon: number,
    root: number,
  ) =>
    trace(
      union(
        0.35,
        subtract(
          0.05,
          union(
            0.3,
            disc(0, 0, 1.5),
            taper([0, 0], root, [0, moonAt], root * 0.62),
            disc(0, moonAt, moon),
          ),
          disc(0, moonAt + moon * 0.14, moon * 0.62),
          disc(0, 0, 0.6),
        ),
        taper([0, moonAt + moon * 0.95], root * 0.62, [0, length], 0.05),
      ),
      [-2.5, -2, 2.5, length + 0.5],
      0.045,
    );
  const hourHand = hand(
    PIVOT.centre,
    breguet(11.6, 8.3, 1.25, 0.42),
    5.0,
    5.28,
  );
  const minuteHand = hand(
    PIVOT.centre,
    breguet(17.9, 13.6, 1.0, 0.36),
    5.65,
    5.92,
  );
  add(
    minuteHand,
    lathe(
      [
        [0.9, 5.9],
        [0.9, 6.1],
        [0.7, 6.28],
        [0, 6.34],
      ],
      40,
    ),
    m.steelPolish,
    'hands',
  );
  const secondHand = hand(
    PIVOT.fourth,
    trace(
      union(
        0.3,
        disc(0, 0, 0.5),
        taper([0, 0], 0.16, [0, 3.85], 0.045),
        taper([0, 0], 0.16, [0, -1.0], 0.12),
        disc(0, -1.45, 0.4),
      ),
      [-1, -2.5, 1, 4.3],
      0.03,
    ),
    4.55,
    4.72,
  );

  // --- Case ----------------------------------------------------------------

  const bezel = facing('bezel');
  add(
    bezel,
    lathe(
      [
        [20.75, 4.5],
        [20.75, 5.6],
        [20.35, 6.2],
        [20.45, 6.75],
        [21.0, 7.05],
        [21.9, 6.95],
        [22.9, 6.5],
        [23.7, 5.8],
        [24.1, 5.0],
        [24.15, 4.55],
        [20.75, 4.5],
      ]
        .map(([r, z]): Point => [r, z])
        .reverse(),
      220,
    ),
    m.goldPolish,
    'bezel',
  );
  const glass = (z: number, dome: number): Point[] =>
    Array.from({ length: 24 }, (_, i): Point => {
      const t = 1 - i / 23;
      return [20.5 * t, z + dome * Math.sqrt(1 - (t * 0.96) ** 2)];
    });
  add(bezel, lathe(glass(6.1, 2.3), 120), m.crystal, 'crystal', {
    shadow: false,
  });

  // Case coordinates: z is the movement's, so the dial side is negative.
  const CASE_MIDDLE = 1.6;
  const bandProfile: Point[] = [[21.2, -4.5]];
  for (let i = 0; i <= 22; i++) {
    const t = i / 22;
    const swell = Math.sin(Math.PI * (0.12 + 0.76 * t));
    bandProfile.push([22.9 + 1.75 * swell, -4.45 + t * 12.1]);
  }
  bandProfile.push([21.2, 7.7], [21.2, -4.5]);
  add(layers.band, lathe(bandProfile, 220), m.goldPolish, 'band');

  add(
    layers.back,
    lathe(
      [
        [20.6, 7.75],
        [24.0, 7.75],
        [23.9, 8.3],
        [23.2, 9.1],
        [22.0, 9.75],
        [21.0, 9.9],
        [20.3, 9.6],
        [20.1, 9.0],
        [20.6, 8.6],
        [20.6, 7.75],
      ].map(([r, z]): Point => [r, z]),
      220,
    ),
    m.goldPolish,
    'back',
  );
  add(layers.back, lathe(glass(9.0, 1.3), 120), m.crystal, 'back', {
    shadow: false,
  });

  /** A lathe turned to lie along +y, for parts on the winding axis. */
  const upright = (section: Point[], segments: number) =>
    lathe(section, segments).rotateX(-Math.PI / 2);

  add(
    layers.band,
    upright(
      [
        [2.0, 23.6],
        [3.7, 23.6],
        [3.35, 24.8],
        [2.95, 25.6],
        [2.85, 26.6],
        [3.1, 27.0],
        [3.1, 27.5],
        [2.8, 27.8],
        [1.2, 27.8],
      ],
      72,
    ),
    m.goldPolish,
    'band',
    { z: CASE_MIDDLE },
  );
  {
    // The bow: a ring sprung into the pendant.
    const gap = 0.52;
    const bow = new TorusGeometry(6.9, 0.95, 28, 140, TAU - gap * 2);
    bow.rotateZ(-Math.PI / 2 + gap);
    bow.scale(1, 1.02, 0.86);
    add(layers.band, bow, m.goldPolish, 'band', { y: 32.4, z: CASE_MIDDLE });
    for (const side of [-1, 1]) {
      const cap = lathe(
        [
          [0.95, 0],
          [0.95, 0.4],
          [0.7, 0.75],
          [0, 0.85],
        ],
        32,
      ).rotateY((side * Math.PI) / 2);
      add(layers.band, cap, m.goldPolish, 'band', {
        x: side * 3.35,
        y: 26.35,
        z: CASE_MIDDLE,
      });
    }
  }

  const crown = new Group();
  crown.position.z = CASE_MIDDLE;
  layers.crown.add(crown);
  {
    const flutes: Loop = [];
    const count = 30;
    for (let i = 0; i < count * 8; i++) {
      const angle = (i / (count * 8)) * TAU;
      flutes.push(
        polar(
          3.35 + 0.2 * Math.abs(Math.cos((angle * count) / 2)) ** 0.6,
          angle,
        ),
      );
    }
    const cap = extrude(flutes, {
      z0: 28.1,
      z1: 32,
      smooth: true,
      profile: [
        { inset: 2.6, z: 32.0 },
        { inset: 1.5, z: 31.85 },
        { inset: 0.6, z: 31.45 },
        { inset: 0.12, z: 30.85 },
        { inset: 0, z: 30.3 },
        { inset: 0, z: 28.8 },
        { inset: 0.35, z: 28.3 },
        { inset: 0.9, z: 28.1 },
      ],
    }).rotateX(-Math.PI / 2);
    add(crown, cap, m.goldPolish, 'crown');
    add(
      crown,
      upright(
        [
          [0.5, 17.6],
          [0.8, 17.8],
          [0.8, 28.2],
        ],
        32,
      ),
      m.steelPolish,
      'crown',
    );

    // Winding pinion, biting the crown wheel's edge from below.
    const winder = extrude(
      gearLoop({ teeth: 18, module: 0.42, pinion: true }),
      { z0: 18.75, z1: 20.0, bevel: 0.12 },
    ).rotateX(-Math.PI / 2);
    add(crown, winder, [m.steelSunburst, m.steelPolish], 'crown');
  }

  // --- Posing --------------------------------------------------------------

  const minuteFlipped = flip(PIVOT.minute);
  let drawnReserve = -1;

  const coilMainspring = (reserve: number) => {
    // Wound length hugs the arbor and the rest hugs the wall.
    const RA = 1.75;
    const RB = 8.05;
    const THICK = 0.24;
    const length = 330;
    const wound = 0.06 + 0.88 * reserve;
    let angle = 0;
    let previous = 0;
    mainspring.update(
      (t, out) => {
        const s = t * length;
        const inner = Math.sqrt(RA * RA + (THICK / Math.PI) * s);
        const outer = Math.sqrt(
          Math.max(RA * RA, RB * RB - (THICK / Math.PI) * (length - s)),
        );
        let blend = Math.min(1, Math.max(0, (t - wound) / 0.12 + 0.5));
        blend = blend * blend * (3 - 2 * blend);
        const radius = inner + (outer - inner) * blend;
        angle += (s - previous) / radius;
        previous = s;
        out[0] = radius;
        out[1] = angle;
      },
      0.13,
      1.95,
      3.45,
    );
  };

  const pose = (state: WatchState) => {
    const angles = poseAt(state.beats, state.amplitude);
    barrel.rotation.z = angles.barrel;
    lid.rotation.z = angles.barrel;
    centre.rotation.z = angles.centre;
    third.rotation.z = angles.third;
    fourth.rotation.z = angles.fourth;
    escape.rotation.z = angles.escape;

    const swing = poseAt(state.swing, state.amplitude);
    fork.rotation.z = ESCAPEMENT.lineAngle + swing.fork;
    balance.rotation.z = swing.balance;

    // The collet turns with the balance while the stud holds the outer end,
    // so the coils open and close.
    const theta = swing.balance;
    const COILS = 12.4;
    const stud = 2.4;
    hairspring.update(
      (t, out) => {
        out[0] = 0.8 + 3.65 * t + 0.105 * theta * t * (1 - t) * (1.4 - t);
        out[1] = stud - COILS * TAU * (1 - t) + theta * (1 - t) ** 1.15;
      },
      0.055,
      4.75,
      5.05,
    );

    // Winding work moves only while the crown is turned.
    const turned = -state.wound * TAU;
    ratchet.rotation.z = turned;
    barrelArbor.rotation.z = turned;
    crownWheel.rotation.z = interlock(
      turned,
      TEETH.ratchet,
      TEETH.crown,
      PIVOT.barrel,
      PIVOT.crownWheel,
    );
    crown.rotation.y = (crownWheel.rotation.z * TEETH.crown) / 18;
    const tooth = (state.wound * TEETH.ratchet) % 1;
    click.rotation.z =
      0.1 * tooth ** 2 * (tooth > 0.94 ? (1 - tooth) / 0.06 : 1);

    if (Math.abs(state.reserve - drawnReserve) > 0.001) {
      drawnReserve = state.reserve;
      coilMainspring(state.reserve);
    }

    const minuteAngle = -(state.shown / 3600) * TAU;
    const hourAngle = -(state.shown / 43200) * TAU;
    cannon.rotation.z = minuteAngle;
    minute.rotation.z = interlock(
      minuteAngle,
      TEETH.cannonPinion,
      TEETH.minute,
      PIVOT.centre,
      minuteFlipped,
    );
    hour.rotation.z = interlock(
      minute.rotation.z,
      TEETH.minutePinion,
      TEETH.hour,
      minuteFlipped,
      PIVOT.centre,
    );
    minuteHand.rotation.z = minuteAngle;
    hourHand.rotation.z = hourAngle;
    secondHand.rotation.z = -(state.seconds / 60) * TAU;
  };

  return { root, layers, pose };
};
