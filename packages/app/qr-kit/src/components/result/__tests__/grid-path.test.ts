import { gridPath } from '../grid-path';

const grid = (size: number, cells: number[]) => ({
  size,
  modules: Uint8Array.from(cells),
});

describe('gridPath', () => {
  it('is empty for a grid with no dark modules', () => {
    expect(gridPath(grid(2, [0, 0, 0, 0]))).toBe('');
  });

  it('draws one square per lone dark module', () => {
    expect(gridPath(grid(2, [0, 1, 1, 0]))).toBe('M1 0h1v1h-1zM0 1h1v1h-1z');
  });

  it('merges a horizontal run into one rectangle', () => {
    expect(gridPath(grid(3, [1, 1, 1, 0, 0, 0, 0, 1, 1]))).toBe(
      'M0 0h3v1h-3zM1 2h2v1h-2z',
    );
  });

  it('keeps runs in the same row apart', () => {
    expect(gridPath(grid(3, [1, 0, 1, 0, 0, 0, 0, 0, 0]))).toBe(
      'M0 0h1v1h-1zM2 0h1v1h-1z',
    );
  });

  it('never joins a run across rows', () => {
    expect(gridPath(grid(2, [1, 1, 1, 1]))).toBe('M0 0h2v1h-2zM0 1h2v1h-2z');
  });
});
