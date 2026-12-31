import { render, screen } from '@solidjs/testing-library';
import { BestTimes } from '../best-times';
import type { Ranking } from '../ranking';

// What jsdom is missing for a modal dialog with a table in it.
HTMLDialogElement.prototype.showModal = function showModal() {
  this.open = true;
};
vi.stubGlobal(
  'ResizeObserver',
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
);

/** A game that came in at a place. */
const placedAt = (place: number, hints = 0): Ranking => {
  const games = Array.from({ length: 20 }, (_unused, index) => ({
    id: index + 1,
    elapsed: (index + 1) * 1000,
    solvedAt: 0,
  }));

  return {
    game: games[place - 1],
    hints,
    place,
    top: games.slice(0, 10),
  };
};

const show = (ranking: Ranking) => {
  render(() => <BestTimes ranking={ranking} open onClose={() => {}} />);
  return screen
    .getAllByRole('row', { hidden: true })
    .map((row) => row.firstElementChild?.textContent);
};

const TOP = [
  'Place',
  ...Array.from({ length: 10 }, (_unused, index) => String(index + 1)),
];

describe('BestTimes', () => {
  it('highlights a game on the list', () => {
    expect(show(placedAt(3))).toEqual(TOP);

    expect(screen.getByRole('row', { current: true })).toHaveTextContent(
      '0:03',
    );
    expect(screen.queryByText(/^Hints/)).toBeNull();
  });

  it('adds a game that missed the list, after a gap', () => {
    expect(show(placedAt(15))).toEqual([...TOP, '⋯', '15']);

    expect(screen.getByRole('row', { current: true })).toHaveTextContent(
      '0:15',
    );
  });

  it('leaves no gap when nothing was skipped', () => {
    expect(show(placedAt(11))).toEqual([...TOP, '11']);
  });

  it('counts hints when there were some', () => {
    show(placedAt(3, 2));

    expect(screen.getByText('Hints: 2')).toBeVisible();
  });
});
