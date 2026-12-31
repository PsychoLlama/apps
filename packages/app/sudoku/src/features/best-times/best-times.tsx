import { For, type Component } from 'solid-js';
import {
  Button,
  Dialog,
  Flex,
  TableBody,
  TableCell,
  TableColumnHeaderCell,
  TableHeader,
  TableRoot,
  TableRow,
} from '@lib/ui';
import { formatTime } from '../game/format-time';
import type { Ranking } from './ranking';
import * as css from './best-times.css';

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
const pluralRules = new Intl.PluralRules('en', { type: 'ordinal' });

const SUFFIXES: Readonly<Partial<Record<Intl.LDMLPluralRule, string>>> = {
  one: 'st',
  two: 'nd',
  few: 'rd',
};

/** Writes out a place: `1st`, `12th`, or `223rd`. */
export const formatPlace = (place: number): string =>
  `${place}${SUFFIXES[pluralRules.select(place)] ?? 'th'}`;

/** Milliseconds, written out as a time. */
const formatElapsed = (elapsed: number) =>
  formatTime(Math.floor(elapsed / 1000));

/** Says where a game placed, and among which games. */
const describe = ({ place, total, difficulty, hinted }: Ranking) => {
  const hints = hinted ? 'with' : 'without';
  return total === 1
    ? `Your first ${difficulty} game ${hints} hints.`
    : `${formatPlace(place)} out of ${total} ${difficulty} games ${hints} hints.`;
};

interface BestTimesProps {
  /** The game that was solved, and the ones to show it with. */
  ranking: Ranking;

  /** Whether it's showing. */
  open: boolean;

  /** Fires when the player puts it away. */
  onClose: () => void;
}

/** The fastest games like the one just solved, and where that one placed. */
export const BestTimes: Component<BestTimesProps> = (props) => (
  <Dialog
    testId="best-times"
    open={props.open}
    onOpenChange={() => props.onClose()}
    title={`Solved in ${formatElapsed(props.ranking.game.elapsed)}`}
    description={describe(props.ranking)}
    maxWidth="24rem"
  >
    <Flex as="div" direction="column" gap={4}>
      <TableRoot size={1} aria-label="Best times" class={css.table}>
        <TableHeader>
          <TableRow>
            <TableColumnHeaderCell selectable={false}>
              Place
            </TableColumnHeaderCell>
            <TableColumnHeaderCell selectable={false}>
              Time
            </TableColumnHeaderCell>
            <TableColumnHeaderCell selectable={false} justify="end">
              Date
            </TableColumnHeaderCell>
          </TableRow>
        </TableHeader>

        <TableBody>
          <For each={props.ranking.top}>
            {(game, index) => {
              const isCurrent = () => game.id === props.ranking.game.id;

              return (
                <TableRow
                  class={{ [css.current]: isCurrent() }}
                  aria-current={isCurrent() ? 'true' : undefined}
                >
                  <TableCell selectable={false}>{index() + 1}</TableCell>
                  <TableCell selectable={false}>
                    {formatElapsed(game.elapsed)}
                  </TableCell>
                  <TableCell selectable={false} justify="end">
                    {dateFormat.format(game.solvedAt)}
                  </TableCell>
                </TableRow>
              );
            }}
          </For>
        </TableBody>
      </TableRoot>

      <Button
        testId="best-times-close"
        variant="outline"
        color="neutral"
        onClick={() => props.onClose()}
      >
        Close
      </Button>
    </Flex>
  </Dialog>
);
