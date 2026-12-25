/**
 * The movement as numbers: tooth counts, pivot positions and how each arbor
 * turns. Pure maths, no rendering. Lengths are millimetres.
 *
 * Coordinates are the movement's own frame, seen from the back of the watch:
 * +z rises from the main plate toward the bridges, +y points at the crown.
 * From here the hands turn counter-clockwise, which is positive.
 */

import type { Point } from './geometry';

const TAU = Math.PI * 2;

/** 18,000 vibrations an hour: five beats, or 2.5 full swings, each second. */
export const BEATS_PER_SECOND = 5;

/** Hours a full wind lasts. */
export const RESERVE_HOURS = 40;

export const TEETH = {
  barrel: 78,
  centrePinion: 12,
  centre: 80,
  thirdPinion: 10,
  third: 75,
  fourthPinion: 10,
  fourth: 80,
  escapePinion: 8,
  escape: 15,

  cannonPinion: 12,
  minute: 36,
  minutePinion: 10,
  hour: 40,

  ratchet: 34,
  crown: 20,
} as const;

export const MODULE = {
  barrel: 0.24,
  centre: 0.2,
  third: 0.17,
  fourth: 0.14,
  cannon: 0.25,
  hour: 0.24,
  winding: 0.3,
} as const;

/** Where each arbor stands. Distances match the sum of meshing pitch radii. */
const CENTRE: Point = [0, 0];
const THIRD: Point = [-6.361, -6.367];
const FOURTH: Point = [0, -9.8];
const ESCAPE: Point = [6.14, -9.3];

/** The line of centres: escape wheel, pallet fork and balance in a row. */
const LINE_ANGLE = (55.3 * Math.PI) / 180;
const along = (distance: number): Point => [
  ESCAPE[0] + Math.cos(LINE_ANGLE) * distance,
  ESCAPE[1] + Math.sin(LINE_ANGLE) * distance,
];

export const ESCAPEMENT = {
  lineAngle: LINE_ANGLE,

  /** Radius to the escape wheel's locking corners. */
  tipRadius: 3.2,

  /** Escape arbor to pallet arbor, for pallets spanning 2.5 teeth. */
  palletDistance: 3.2 / Math.cos(Math.PI / 6),

  /** Pallet arbor to balance staff. */
  leverDistance: 5.2,

  /** Balance staff to impulse jewel. */
  rollerRadius: 1.1,

  /** Half the arc over which the jewel is engaged with the fork. */
  liftHalf: (26 * Math.PI) / 180,
} as const;

export const PIVOT = {
  barrel: [-5.07, 9.536],
  centre: CENTRE,
  third: THIRD,
  fourth: FOURTH,
  escape: ESCAPE,
  pallet: along(ESCAPEMENT.palletDistance),
  balance: along(ESCAPEMENT.palletDistance + ESCAPEMENT.leverDistance),
  minute: [4.243, 4.243],
  crownWheel: [0, 15.853],
} as const satisfies Record<string, Point>;

/**
 * Angle of a driven gear, given its driver's. Both have a tooth centred at
 * angle zero; this puts a gap of one opposite a tooth of the other at the
 * point of contact, so they interlock at any angle.
 */
export const mesh = (
  driver: number,
  driverTeeth: number,
  drivenTeeth: number,
  from: Point,
  to: Point,
): number => {
  const heading = Math.atan2(to[1] - from[1], to[0] - from[0]);
  return (
    heading +
    Math.PI -
    Math.PI / drivenTeeth +
    ((heading - driver) * driverTeeth) / drivenTeeth
  );
};

/** Fork angle while the impulse jewel sits at `theta`. */
const forkAngle = (theta: number): number => {
  const { rollerRadius, leverDistance, liftHalf } = ESCAPEMENT;
  const engaged = Math.min(liftHalf, Math.max(-liftHalf, theta));
  return -Math.atan2(
    rollerRadius * Math.sin(engaged),
    leverDistance - rollerRadius * Math.cos(engaged),
  );
};

/** The fork's rest angle against either banking pin. */
export const FORK_BANK = Math.abs(forkAngle(ESCAPEMENT.liftHalf));

/**
 * How far the escape wheel has moved through one 12° step, 0 to 1, as the fork
 * crosses from one bank (-1) to the other (1): held on the locking face, then
 * sliding down the impulse face, then a short free drop onto the other pallet.
 */
const escapeAdvance = (cross: number): number => {
  if (cross < -0.65) return 0;
  if (cross < 0.7) return ((cross + 0.65) / 1.35) * 0.76;
  return 0.76 + Math.min(1, (cross - 0.7) / 0.25) * 0.24;
};

export interface Pose {
  balance: number;
  fork: number;
  escape: number;
  fourth: number;
  third: number;
  centre: number;
  barrel: number;
}

/**
 * Every arbor's angle after `beats` beats, with the balance swinging to
 * `amplitude` radians. The balance is the only free-running part. The rest
 * follows from where it is.
 */
export const poseAt = (beats: number, amplitude: number): Pose => {
  const balance = amplitude * Math.sin(Math.PI * beats);
  const fork = forkAngle(balance);

  const beat = Math.round(beats);
  const cross = (fork / FORK_BANK) * (beat % 2 === 0 ? -1 : 1);
  const steps = beat + escapeAdvance(cross);

  const escape =
    ESCAPEMENT.lineAngle + Math.PI / 6 - (steps * Math.PI) / TEETH.escape;
  const fourth = mesh(
    escape,
    TEETH.escapePinion,
    TEETH.fourth,
    PIVOT.escape,
    PIVOT.fourth,
  );
  const third = mesh(
    fourth,
    TEETH.fourthPinion,
    TEETH.third,
    PIVOT.fourth,
    PIVOT.third,
  );
  const centre = mesh(
    third,
    TEETH.thirdPinion,
    TEETH.centre,
    PIVOT.third,
    PIVOT.centre,
  );
  const barrel = mesh(
    centre,
    TEETH.centrePinion,
    TEETH.barrel,
    PIVOT.centre,
    PIVOT.barrel,
  );
  return { balance, fork, escape, fourth, third, centre, barrel };
};

/** Seconds shown after `beats` beats, stepping as the escape wheel does. */
export const secondsAt = (beats: number, amplitude: number): number => {
  const { escape } = poseAt(beats, amplitude);
  const start = ESCAPEMENT.lineAngle + Math.PI / 6;
  return (((start - escape) / Math.PI) * TEETH.escape) / BEATS_PER_SECOND;
};

/** Balance amplitude for a given state of wind: healthy, then fading. */
export const amplitudeAt = (reserve: number): number => {
  const degrees = 170 + 115 * Math.sqrt(Math.max(0, reserve));
  return (degrees / 360) * TAU;
};
