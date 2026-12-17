import { For, Show } from 'solid-js';
import { flip, shift, type Middleware, type Placement } from '@floating-ui/dom';
import { useAction, useClientValue, useValue } from '@lib/effects/solid';
import { FrameBody, SiteHeader } from '@kit/shell';
import {
  Button,
  Checkbox,
  CheckboxCardsItem,
  CheckboxCardsRoot,
  Flex,
  Grid,
  Heading,
  RadioCardsItem,
  RadioCardsRoot,
  Text,
} from '@lib/ui';
import {
  FloatingBody,
  FloatingRoot,
  FloatingWindow,
  type FloatingAlignment,
  type FloatingRootDisplay,
  type FloatingSide,
  type FloatingTether,
} from '@lib/ui/_internal/floating-ui';
import { AppearanceToggle } from '@kit/settings/components';
import {
  $resetControls,
  $setTetherEnabled,
  $tetherEnabled,
  defaultTetherEnabled,
} from '../effects/floating-ui';
import {
  $alignChanged,
  $alignOffsetChanged,
  $arrowBaseChanged,
  $arrowDepthChanged,
  $arrowVisibilityChanged,
  $displayChanged,
  $flipModeChanged,
  $floatingControls,
  $middlewareChanged,
  $pointChanged,
  $radiusChanged,
  $sideChanged,
  $sideOffsetChanged,
  TETHER_MIDDLEWARE,
  type FlipMode,
  type TetherMiddleware,
} from '../state/floating-ui';
import { ChoiceControl } from '../components/choice-control';
import { ControlGroup } from '../components/control-group';
import { ControlLabel } from '../components/control-label';
import { ControlSubgroup } from '../components/control-subgroup';
import { NumberControl } from '../components/number-control';
import { RadiusControl } from '../components/radius-control';
import { ToggleControl } from '../components/toggle-control';
import * as controlCss from '../components/control.css';
import * as css from './floating-ui.css';

const DISPLAYS = ['block', 'inline'] as const satisfies FloatingRootDisplay[];
const SIDES = [
  'top',
  'right',
  'bottom',
  'left',
] as const satisfies FloatingSide[];
const ALIGNMENTS = [
  'start',
  'center',
  'end',
] as const satisfies FloatingAlignment[];

/**
 * The chain the `chain` mode walks — a deliberately odd order so it's
 * obvious the tether follows the list rather than flipping to the
 * opposite side on its own.
 */
const FALLBACK_CHAIN = ['right', 'left', 'top'] as const satisfies Placement[];

/**
 * The flip-mode cards. Cards over a segmented control because the mode
 * names are bare words borrowed from the library's vocabulary — `auto`
 * and `chain` say nothing on their own, and the sentence explaining the
 * difference has to sit with the option rather than beneath the group.
 */
const FLIP_MODE_CARDS = [
  {
    value: 'auto',
    label: 'auto',
    hint: 'Try the opposite side first, then whatever else fits.',
  },
  {
    value: 'chain',
    label: 'chain',
    hint: `Walk a fixed list in order: ${FALLBACK_CHAIN.join(', ')}.`,
  },
] as const satisfies { value: FlipMode; label: string; hint: string }[];

/**
 * The middleware cards. Cards over bare checkboxes because each needs a
 * sentence to be meaningful — the label alone ("shift") says nothing
 * about what turning it off costs.
 */
const TETHER_MIDDLEWARE_CARDS = [
  {
    value: 'flip',
    label: 'flip',
    hint: 'Move the window to another side when its own would overflow the boundary.',
  },
  {
    value: 'shift',
    label: 'shift',
    hint: 'Slide the window along its bound edge to keep it inside the boundary.',
  },
] as const satisfies { value: TetherMiddleware; label: string; hint: string }[];

/** The `flip` middleware a mode stands for. */
const flipFor = (mode: FlipMode): Middleware => {
  switch (mode) {
    case 'auto':
      return flip();
    case 'chain':
      return flip({ fallbackPlacements: [...FALLBACK_CHAIN] });
  }
};

/**
 * Parks a fresh scrollport in the middle of its canvas so the target —
 * centered there — starts in view, with a full port's worth of travel in
 * every direction. Deferred a frame because a `ref` fires before the
 * browser has laid the canvas out, when the scroll extent is still zero.
 */
const centerScroll = (element: HTMLElement) => {
  requestAnimationFrame(() => {
    element.scrollLeft = (element.scrollWidth - element.clientWidth) / 2;
    element.scrollTop = (element.scrollHeight - element.clientHeight) / 2;
  });
};

/**
 * The floating-UI experiment at `/scratchpad/floating-ui`: a hatched
 * target (or, inline, a word in a paragraph) with a floating window
 * bound to it, sitting in a scrolling
 * viewport so the anchor can be dragged toward a clipping edge, plus
 * controls for every placement input the container takes. Change one and
 * watch the window re-place live.
 */
const FloatingUiScratchpad = () => {
  const controls = useValue($floatingControls);
  const [chooseDisplay] = useAction($displayChanged);
  const [chooseSide] = useAction($sideChanged);
  const [chooseAlign] = useAction($alignChanged);
  const [chooseRadius] = useAction($radiusChanged);
  const [chooseSideOffset] = useAction($sideOffsetChanged);
  const [chooseAlignOffset] = useAction($alignOffsetChanged);
  const [choosePoint] = useAction($pointChanged);
  const [chooseTetherEnabled] = useAction($setTetherEnabled);
  const [chooseMiddleware] = useAction($middlewareChanged);
  const [chooseFlipMode] = useAction($flipModeChanged);
  const [chooseArrowVisible] = useAction($arrowVisibilityChanged);
  const [chooseArrowBase] = useAction($arrowBaseChanged);
  const [chooseArrowDepth] = useAction($arrowDepthChanged);
  const [resetControls] = useAction($resetControls);

  // OPFS is client-only, so the persisted toggle loads after mount. Until
  // then the build-environment default places the window, so prerender and
  // first paint agree without a suspended page, and the checkbox shows as
  // a skeleton rather than claiming a value it doesn't have. Writes echo back
  // through the subscription, making it the single source of truth. A
  // failed read reaches the error boundary.
  const persistedTether = useClientValue($tetherEnabled);
  const tetherEnabled = () =>
    persistedTether()?.enabled ?? defaultTetherEnabled;

  /** The middleware cards currently checked, as the group reads them. */
  const enabledMiddleware = (): TetherMiddleware[] =>
    TETHER_MIDDLEWARE.filter((name) => controls().middleware[name]);

  /**
   * The tether as the controls configure it, or nothing while it's stood
   * down. Each card is one `@floating-ui/dom` middleware, in the order
   * the library recommends: `flip` decides the side, then `shift` slides
   * along it.
   */
  const tether = (): FloatingTether | undefined => {
    if (!tetherEnabled()) return undefined;

    const { flipMode, middleware } = controls();
    const passes: (Middleware | undefined)[] = [
      middleware.flip ? flipFor(flipMode) : undefined,
      middleware.shift ? shift() : undefined,
    ];

    return { middleware: passes.filter((pass) => pass !== undefined) };
  };

  /** Re-place the bound point wherever the target box is clicked. */
  const placePoint = (event: MouseEvent & { currentTarget: HTMLElement }) => {
    if (!controls().point) return;

    // Measured against the target's border box, which is exactly the
    // box `FloatingRoot` wraps — so the coordinates the window places
    // against are the ones read here.
    //
    // Rounded to whole pixels. The target sits at a fractional layout
    // position, so the raw difference carries its remainder — and the
    // tether snaps its measurement to the pixel grid while CSS placement
    // pins the fraction verbatim, so a fractional point shows up as a
    // 1px jump when the tether toggles. Whole pixels keep the two modes
    // reading the same number.
    const bounds = event.currentTarget.getBoundingClientRect();
    choosePoint({
      x: Math.round(event.clientX - bounds.left),
      y: Math.round(event.clientY - bounds.top),
    });
  };

  /**
   * The window under test. A render function rather than an element,
   * since each anchor's root needs a window of its own.
   */
  const floatingWindow = () => (
    <FloatingWindow
      testId="window"
      side={controls().side}
      align={controls().align}
      radius={controls().radius}
      sideOffset={controls().sideOffset}
      alignOffset={controls().alignOffset}
      point={controls().point ?? undefined}
      tether={tether()}
      arrow={
        controls().arrowVisible
          ? {
              base: controls().arrowBase,
              depth: controls().arrowDepth,
              class: css.arrow,
            }
          : undefined
      }
    >
      <FloatingBody
        testId="surface"
        direction="column"
        gap={1}
        py={3}
        px={4}
        class={css.surface}
      >
        <Heading as="h3" size={3} selectable={false}>
          Floating Window
        </Heading>
        <Text as="p" size={2} selectable={false}>
          A taller surface so the arrow has room to sit mid-height when the
          window binds to the left or right edge.
        </Text>
      </FloatingBody>
    </FloatingWindow>
  );

  return (
    <>
      <SiteHeader
        trail={[
          { label: 'Scratchpad', href: '/scratchpad' },
          { label: 'Floating UI' },
        ]}
        actions={<AppearanceToggle />}
      />
      <FrameBody>
        <Flex as="div" direction="column" gap={7} class={css.column}>
          <Flex as="div" ref={centerScroll} class={css.stage}>
            <Flex as="div" align="center" justify="center" class={css.canvas}>
              <Show
                when={controls().display === 'inline'}
                fallback={
                  <FloatingRoot display="block" class={css.anchorSlot}>
                    <Flex
                      as="section"
                      class={[css.target, controls().point && css.pointArmed]}
                      onClick={placePoint}
                    />
                    {floatingWindow()}
                  </FloatingRoot>
                }
              >
                <Text as="p" size={3} selectable={false} class={css.copy}>
                  A floating window can bind to a single{' '}
                  <FloatingRoot display="inline">
                    <Text
                      as="span"
                      selectable={false}
                      class={[css.word, controls().point && css.pointArmed]}
                      onClick={placePoint}
                    >
                      word
                    </Text>
                    {floatingWindow()}
                  </FloatingRoot>{' '}
                  in a run of copy, the way a tooltip on a term or a link would,
                  with the lines around it wrapping as usual.
                </Text>
              </Show>
            </Flex>
          </Flex>

          <Grid as="div" class={css.configs}>
            <ControlGroup label="Window props">
              <ChoiceControl
                label="Display"
                name="display"
                value={controls().display}
                options={DISPLAYS}
                onValueChange={chooseDisplay}
              />
              <ChoiceControl
                label="Side"
                name="side"
                value={controls().side}
                options={SIDES}
                onValueChange={chooseSide}
              />
              <ChoiceControl
                label="Align"
                name="align"
                value={controls().align}
                options={ALIGNMENTS}
                onValueChange={chooseAlign}
              />
              <RadiusControl
                value={controls().radius}
                onValueChange={chooseRadius}
              />
              <NumberControl
                label="Side offset"
                name="side-offset"
                value={controls().sideOffset}
                min={0}
                onValueChange={chooseSideOffset}
              />
              <NumberControl
                label="Align offset"
                name="align-offset"
                value={controls().alignOffset}
                onValueChange={chooseAlignOffset}
              />
              <ToggleControl
                label="Point mode"
                name="point"
                hint="Click the target to move the point."
                checked={controls().point !== null}
                onCheckedChange={(checked) =>
                  choosePoint(checked ? { x: 96, y: 64 } : null)
                }
              />
              <ControlSubgroup label="Arrow">
                <ToggleControl
                  label="Visible"
                  ariaLabel="Arrow visible"
                  name="arrow"
                  checked={controls().arrowVisible}
                  onCheckedChange={chooseArrowVisible}
                />
                <NumberControl
                  label="Base"
                  ariaLabel="Arrow base"
                  name="arrow-base"
                  value={controls().arrowBase}
                  min={0}
                  onValueChange={chooseArrowBase}
                />
                <NumberControl
                  label="Depth"
                  ariaLabel="Arrow depth"
                  name="arrow-depth"
                  value={controls().arrowDepth}
                  min={0}
                  onValueChange={chooseArrowDepth}
                />
              </ControlSubgroup>
            </ControlGroup>

            <ControlGroup label="Tether config">
              <Flex as="div" direction="column" gap={2}>
                <Checkbox
                  testId="control-tether-enabled"
                  checked={tetherEnabled()}
                  skeleton={persistedTether() === undefined}
                  onCheckedChange={chooseTetherEnabled}
                >
                  Enable tether
                </Checkbox>
                <Text
                  as="p"
                  size={1}
                  selectable={false}
                  class={controlCss.hint}
                >
                  Take over CSS-based positioning to avoid overflow clipping.
                </Text>
              </Flex>
              <Flex as="div" direction="column" gap={2}>
                <ControlLabel label="Tether middleware" />
                <CheckboxCardsRoot
                  testId="control-middleware"
                  name="middleware"
                  columns={1}
                  gap={2}
                  value={enabledMiddleware()}
                  onValueChange={(enabled) =>
                    chooseMiddleware(enabled as readonly TetherMiddleware[])
                  }
                >
                  <For each={TETHER_MIDDLEWARE_CARDS}>
                    {(card) => (
                      <CheckboxCardsItem
                        testId={`middleware-${card.value}`}
                        value={card.value}
                      >
                        <Flex as="div" direction="column" gap={1}>
                          <Text
                            as="p"
                            size={2}
                            weight="medium"
                            selectable={false}
                          >
                            {card.label}
                          </Text>
                          <Text
                            as="p"
                            size={1}
                            selectable={false}
                            class={controlCss.hint}
                          >
                            {card.hint}
                          </Text>
                        </Flex>
                      </CheckboxCardsItem>
                    )}
                  </For>
                </CheckboxCardsRoot>
              </Flex>
              <Flex as="div" direction="column" gap={2}>
                <ControlLabel label="Flip fallbacks" />
                <RadioCardsRoot
                  testId="control-flip"
                  name="flip"
                  columns={1}
                  gap={2}
                  value={controls().flipMode}
                  onValueChange={(mode) => chooseFlipMode(mode as FlipMode)}
                  aria-label="Flip fallbacks"
                >
                  <For each={FLIP_MODE_CARDS}>
                    {(card) => (
                      <RadioCardsItem
                        testId={`flip-${card.value}`}
                        value={card.value}
                      >
                        <Flex as="div" direction="column" gap={1} grow>
                          <Text
                            as="p"
                            size={2}
                            weight="medium"
                            selectable={false}
                          >
                            {card.label}
                          </Text>
                          <Text
                            as="p"
                            size={1}
                            selectable={false}
                            class={controlCss.hint}
                          >
                            {card.hint}
                          </Text>
                        </Flex>
                      </RadioCardsItem>
                    )}
                  </For>
                </RadioCardsRoot>
              </Flex>
            </ControlGroup>

            <Button
              testId="control-reset"
              color="danger"
              variant="outline"
              class={css.reset}
              onClick={resetControls}
            >
              Reset controls
            </Button>
          </Grid>
        </Flex>
      </FrameBody>
    </>
  );
};

export default FloatingUiScratchpad;
