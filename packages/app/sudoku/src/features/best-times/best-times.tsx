import { For, Show, type Component } from 'solid-js';
import {
  Badge,
  Button,
  Dialog,
  Flex,
  Inset,
  TableBody,
  TableCell,
  TableColumnHeaderCell,
  TableHeader,
  TableRoot,
  TableRow,
} from '@lib/ui';
import { formatTime } from '../game/format-time';
import type { RankedGame, Ranking } from './ranking';
import * as css from './best-times.css';

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

/** Milliseconds, written out as a time. */
const formatElapsed = (elapsed: number) =>
  formatTime(Math.floor(elapsed / 1000));

interface RowProps {
  /** The game's place, from 1. */
  place: number;

  /** The game. */
  game: RankedGame;

  /** Whether it's the one that was just solved. */
  current: boolean;
}

const Row: Component<RowProps> = (props) => (
  <TableRow
    class={{ [css.current]: props.current }}
    aria-current={props.current ? 'true' : undefined}
  >
    <TableCell selectable={false}>{props.place}</TableCell>
    <TableCell selectable={false}>
      {formatElapsed(props.game.elapsed)}
    </TableCell>
    <TableCell selectable={false} justify="end">
      {dateFormat.format(props.game.solvedAt)}
    </TableCell>
  </TableRow>
);

interface BestTimesProps {
  /** The game that was solved, and the ones to show it with. */
  ranking: Ranking;

  /** Whether it's showing. */
  open: boolean;

  /** Fires when the player puts it away. */
  onClose: () => void;
}

/**
 * The fastest games like the one just solved. That one is highlighted, and
 * goes at the end with its place when it's too slow for the list.
 */
export const BestTimes: Component<BestTimesProps> = (props) => {
  /** How many places are skipped to get from the list to this game. */
  const skipped = () => props.ranking.place - props.ranking.top.length - 1;

  return (
    <Dialog
      testId="best-times"
      open={props.open}
      onOpenChange={() => props.onClose()}
      title={
        <>
          Best times
          <Show when={props.ranking.hints > 0}>
            <Badge
              size={2}
              variant="outline"
              color="neutral"
              radius="full"
              class={css.hints}
            >
              Hints: {props.ranking.hints}
            </Badge>
          </Show>
        </>
      }
      maxWidth="24rem"
    >
      <Flex as="div" direction="column" gap={4}>
        <Inset as="div" side="x" pad={false}>
          <TableRoot size={1} class={css.table}>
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
                {(game, index) => (
                  <Row
                    place={index() + 1}
                    game={game}
                    current={game.id === props.ranking.game.id}
                  />
                )}
              </For>

              <Show when={skipped() > 0}>
                <TableRow aria-hidden="true">
                  <TableCell selectable={false} colspan={3} justify="center">
                    ⋯
                  </TableCell>
                </TableRow>
              </Show>

              <Show when={skipped() >= 0}>
                <Row
                  place={props.ranking.place}
                  game={props.ranking.game}
                  current
                />
              </Show>
            </TableBody>
          </TableRoot>
        </Inset>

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
};
