import { For, onSettled, Show } from 'solid-js';
import { useAction, useValue } from '@lib/effects/solid';
import { SiteHeader } from '@kit/shell';
import {
  Button,
  Card,
  Flex,
  Heading,
  SegmentedControlItem,
  SegmentedControlRoot,
  Slider,
  Switch,
  Text,
} from '@lib/ui';
import { PARTS, type PartId } from './parts';
import type { Stage, ViewId } from './stage';
import { $pocketWatch, $pocketWatchChanged } from './state';
import type { LayerId } from './watch';
import * as css from './page.css';

const VIEWS: ReadonlyArray<{ id: ViewId; label: string }> = [
  { id: 'dial', label: 'Dial' },
  { id: 'movement', label: 'Movement' },
  { id: 'escapement', label: 'Escapement' },
  { id: 'exploded', label: 'Apart' },
];

const RATES: ReadonlyArray<{ rate: number; label: string }> = [
  { rate: 0.04, label: '1/25×' },
  { rate: 0.25, label: '1/4×' },
  { rate: 1, label: '1×' },
  { rate: 60, label: '60×' },
];

/** Layers named when the watch is apart, front to back. */
const LABELS: ReadonlyArray<{ id: LayerId; label: string }> = [
  { id: 'bezel', label: 'Crystal' },
  { id: 'hands', label: 'Hands' },
  { id: 'dial', label: 'Dial' },
  { id: 'motion', label: 'Motion work' },
  { id: 'plate', label: 'Main plate' },
  { id: 'train', label: 'Going train' },
  { id: 'balance', label: 'Balance' },
  { id: 'bridges', label: 'Bridges' },
  { id: 'winding', label: 'Winding work' },
  { id: 'cock', label: 'Balance cock' },
  { id: 'band', label: 'Case' },
  { id: 'back', label: 'Display back' },
];

/**
 * A mechanical pocket watch, running live. Every wheel turns at its true
 * ratio from one escapement, and keeps turning while the watch comes apart.
 */
export const PocketWatchPage = () => {
  const state = useValue($pocketWatch);
  const [change] = useAction($pocketWatchChanged);

  let canvas!: HTMLCanvasElement;
  let hover!: HTMLElement;
  const labels = new Map<LayerId, HTMLElement>();
  let stage: Stage | undefined;

  onSettled(() => {
    let left = false;
    const selectPart = (part: PartId | undefined) => {
      stage?.select(part);
      change({ part });
    };

    // three.js is large and browser-only, so it loads after first paint.
    import('./stage')
      .then(({ createStage }) => {
        if (left) return;
        stage = createStage(canvas, labels, {
          onSelect: selectPart,
          onHover: (part, atX, atY) => {
            hover.style.visibility = part ? 'visible' : 'hidden';
            if (!part) return;
            hover.textContent = PARTS[part].name;
            hover.style.transform = `translate(${atX + 14}px, ${atY + 14}px)`;
          },
          onReserve: (reserve) => change({ reserve }),
        });
        change({ status: 'ready' });
      })
      .catch((error: unknown) => {
        change({ status: 'failed' });
        throw error;
      });

    return () => {
      left = true;
      stage?.dispose();
    };
  });

  const showView = (view: string) => {
    const apart = stage?.setView(view as ViewId) ?? 0;
    change({ view: view as ViewId, apart: apart * 100 });
  };
  const pullApart = ([apart]: number[]) => {
    stage?.setApart(apart / 100);
    change({ apart, view: null });
  };
  const setRate = (value: string) => {
    const rate = Number(value);
    stage?.setRate(rate);
    change({ rate });
  };
  const setToNow = () => {
    stage?.setRate(1);
    stage?.syncTime();
    change({ rate: 1 });
  };
  const setSound = (sound: boolean) => {
    stage?.setSound(sound);
    change({ sound });
  };
  const closeDetails = () => {
    stage?.select(undefined);
    change({ part: undefined });
  };
  const wind = (winding: boolean) => () => stage?.setWinding(winding);
  const windByKey = (winding: boolean) => (event: KeyboardEvent) => {
    if (event.key === ' ' || event.key === 'Enter') stage?.setWinding(winding);
  };

  return (
    <>
      <SiteHeader
        trail={[
          { label: 'Scratchpad', href: '/scratchpad' },
          { label: 'Pocket watch' },
        ]}
      />
      <Flex as="section" class={css.stage}>
        <canvas
          ref={canvas}
          class={css.canvas}
          tabindex="0"
          role="img"
          aria-label="A running pocket watch in 3D. Drag or use the arrow keys to turn it."
        />
        <For each={LABELS}>
          {(entry) => (
            <Text
              as="span"
              size={1}
              selectable={false}
              class={css.label}
              aria-hidden="true"
              ref={(element: HTMLElement) => labels.set(entry.id, element)}
            >
              {entry.label}
            </Text>
          )}
        </For>
        <Text
          as="span"
          size={1}
          selectable={false}
          ref={hover}
          class={css.hover}
          aria-hidden="true"
        />
        <Show when={state().status !== 'ready'}>
          <Text as="p" size={2} selectable={false} class={css.status}>
            {state().status === 'failed'
              ? 'The 3D scene could not start. It needs WebGL 2.'
              : 'Assembling…'}
          </Text>
        </Show>
        <Show when={state().part}>
          {(part) => (
            <Card as="aside" class={css.details} testId="part-details">
              <Flex as="div" direction="column" gap={2} align="start">
                <Heading as="h2" size={3} selectable>
                  {PARTS[part()].name}
                </Heading>
                <Text as="p" size={2} selectable>
                  {PARTS[part()].note}
                </Text>
                <Button
                  testId="close-details"
                  size={1}
                  variant="soft"
                  color="neutral"
                  onClick={closeDetails}
                >
                  Close
                </Button>
              </Flex>
            </Card>
          )}
        </Show>
      </Flex>
      <Flex
        as="section"
        wrap="wrap"
        align="center"
        class={css.controls}
        aria-label="Watch controls"
      >
        <Flex as="div" class={css.views}>
          <SegmentedControlRoot
            testId="view"
            name="view"
            value={state().view}
            onValueChange={showView}
          >
            <For each={VIEWS}>
              {(view) => (
                <SegmentedControlItem
                  testId={`view-${view.id}`}
                  value={view.id}
                >
                  {view.label}
                </SegmentedControlItem>
              )}
            </For>
          </SegmentedControlRoot>
        </Flex>
        <Flex as="div" align="center" gap={3} class={css.slider}>
          <Text as="span" size={2} selectable={false}>
            Disassemble
          </Text>
          <Slider
            testId="apart"
            aria-label="Disassemble"
            value={[state().apart]}
            onValueChange={pullApart}
          />
        </Flex>
        <SegmentedControlRoot
          testId="rate"
          name="rate"
          aria-label="Speed"
          value={String(state().rate)}
          onValueChange={setRate}
        >
          <For each={RATES}>
            {(entry) => (
              <SegmentedControlItem
                testId={`rate-${entry.rate}`}
                value={String(entry.rate)}
              >
                {entry.label}
              </SegmentedControlItem>
            )}
          </For>
        </SegmentedControlRoot>
        <Flex as="div" align="center" gap={3}>
          <Button
            testId="set-to-now"
            variant="soft"
            color="neutral"
            onClick={setToNow}
          >
            Set to now
          </Button>
          <Button
            testId="wind"
            variant="soft"
            onPointerDown={wind(true)}
            onPointerUp={wind(false)}
            onPointerLeave={wind(false)}
            onPointerCancel={wind(false)}
            onKeyDown={windByKey(true)}
            onKeyUp={windByKey(false)}
            onBlur={wind(false)}
          >
            Hold to wind
          </Button>
          <Text as="span" size={2} selectable={false}>
            {Math.round(state().reserve * 40)} h left
          </Text>
        </Flex>
        <Flex as="div" align="center" gap={2}>
          <Switch
            testId="sound"
            aria-label="Sound"
            checked={state().sound}
            onCheckedChange={setSound}
          />
          <Text as="span" size={2} selectable={false}>
            Sound
          </Text>
        </Flex>
      </Flex>
    </>
  );
};
