/** What each part is, for the hover label and the detail card. */

export interface PartInfo {
  name: string;
  note: string;
}

export const PARTS = {
  crystal: {
    name: 'Crystal',
    note: 'Domed glass, pressed into the bezel.',
  },
  bezel: {
    name: 'Bezel',
    note: 'Snaps over the case band and holds the crystal down.',
  },
  hands: {
    name: 'Hands',
    note: 'Flame-blued steel. The seconds hand rides directly on the fourth wheel, so it steps five times a second.',
  },
  dial: {
    name: 'Dial',
    note: 'Fired enamel. The seconds register is a separate sunken disc.',
  },
  hourWheel: {
    name: 'Hour wheel',
    note: '40 teeth, one turn every 12 hours. Its pipe carries the hour hand.',
  },
  minuteWheel: {
    name: 'Minute wheel',
    note: 'Steps the cannon pinion down 12:1 to drive the hour wheel.',
  },
  cannonPinion: {
    name: 'Cannon pinion',
    note: 'A friction fit on the centre arbor. It slips when you set the time, so the train never notices.',
  },
  plate: {
    name: 'Main plate',
    note: 'Everything pivots in this. The overlapping spots are perlage, struck one at a time.',
  },
  barrel: {
    name: 'Mainspring barrel',
    note: '78 teeth driving a 12-leaf pinion. One turn every six and a half hours.',
  },
  mainspring: {
    name: 'Mainspring',
    note: 'Coils around the arbor when wound, then relaxes against the wall as it runs down.',
  },
  centre: {
    name: 'Centre wheel',
    note: '80 teeth, one turn an hour. Its arbor runs through the dial to the minute hand.',
  },
  third: {
    name: 'Third wheel',
    note: '75 teeth, eight turns an hour. It steps the speed up between centre and fourth.',
  },
  fourth: {
    name: 'Fourth wheel',
    note: '80 teeth, one turn a minute. The seconds hand is on the other end of it.',
  },
  escape: {
    name: 'Escape wheel',
    note: '15 club-shaped teeth. The pallets let half a tooth past on every beat.',
  },
  pallet: {
    name: 'Pallet fork',
    note: 'Locks the train, then passes on a push. The two ruby pallets catch and release the escape wheel.',
  },
  balance: {
    name: 'Balance wheel',
    note: 'The timekeeper: 18,000 vibrations an hour. The rim is cut brass on steel, so it curls to compensate for heat.',
  },
  hairspring: {
    name: 'Hairspring',
    note: 'Pulls the balance back to centre. Its length sets the rate.',
  },
  palletBridge: {
    name: 'Pallet bridge',
    note: 'Carries the upper pivot of the pallet fork, tucked beneath the balance.',
  },
  trainBridge: {
    name: 'Finger bridge',
    note: 'One for each wheel of the train, with its jewel in a gold setting.',
  },
  barrelBridge: {
    name: 'Barrel bridge',
    note: 'Holds the barrel against the full pull of the mainspring. Finished in Geneva stripes.',
  },
  ratchet: {
    name: 'Ratchet wheel',
    note: 'Square on the barrel arbor. Turning it winds the mainspring.',
  },
  crownWheel: {
    name: 'Crown wheel',
    note: 'Turns the crown’s rotation through a right angle.',
  },
  click: {
    name: 'Click',
    note: 'The pawl that stops the mainspring unwinding. It makes the winding sound.',
  },
  cock: {
    name: 'Balance cock',
    note: 'Supports the balance from one side only. Engraved by hand on watches that could afford it.',
  },
  regulator: {
    name: 'Regulator',
    note: 'Slides along the hairspring to shorten it. The swan-neck spring and screw move it in tiny steps.',
  },
  crown: {
    name: 'Crown and stem',
    note: 'Winds the mainspring. Press Wind and follow the motion inward.',
  },
  band: {
    name: 'Case band',
    note: 'The body of the case, with the pendant and bow.',
  },
  back: {
    name: 'Display back',
    note: 'A second crystal, so the movement can be seen running.',
  },
} as const satisfies Record<string, PartInfo>;

export type PartId = keyof typeof PARTS;
