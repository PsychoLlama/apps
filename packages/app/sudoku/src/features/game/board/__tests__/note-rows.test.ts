import { noteRowsOf } from '../note-rows';

describe('noteRowsOf', () => {
  it('puts a lone note in the bottom row', () => {
    expect(noteRowsOf([2])).toEqual([[], [], [2]]);
  });

  it('fills the middle row once the bottom is full', () => {
    expect(noteRowsOf([1, 3, 5, 7, 9])).toEqual([[], [1, 3, 5], [7, 9]]);
  });

  it('holds eight as two, four, and two', () => {
    expect(noteRowsOf([1, 2, 3, 4, 5, 6, 7, 8])).toEqual([
      [1, 2],
      [3, 4, 5, 6],
      [7, 8],
    ]);
  });

  it('reads in order, however the notes were added', () => {
    expect(noteRowsOf([9, 1, 4])).toEqual([[], [1], [4, 9]]);
  });
});
