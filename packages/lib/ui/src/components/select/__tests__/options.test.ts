import { flattenEntries, toSections, type SelectOption } from '../options';

const option = (value: string): SelectOption => ({ value, label: value });
const [any, apple, leek, other] = ['any', 'apple', 'leek', 'other'].map(option);

describe('flattenEntries', () => {
  it('opens groups up in place', () => {
    const entries = [any, { label: 'Fruit', options: [apple, leek] }, other];

    expect(flattenEntries(entries)).toEqual([any, apple, leek, other]);
  });
});

describe('toSections', () => {
  it('keeps plain options together', () => {
    expect(toSections([any, apple])).toEqual([
      { label: undefined, start: 0, options: [any, apple] },
    ]);
  });

  it('splits around each group', () => {
    const entries = [
      any,
      { label: 'Fruit', options: [apple] },
      { options: [leek] },
      other,
    ];

    expect(toSections(entries)).toEqual([
      { label: undefined, start: 0, options: [any] },
      { label: 'Fruit', start: 1, options: [apple] },
      { label: undefined, start: 2, options: [leek] },
      { label: undefined, start: 3, options: [other] },
    ]);
  });

  it('leaves empty groups out', () => {
    expect(toSections([{ label: 'Fruit', options: [] }])).toEqual([]);
  });
});
