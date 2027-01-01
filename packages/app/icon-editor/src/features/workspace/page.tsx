import {
  Match,
  Show,
  Switch,
  createEffect,
  createMemo,
  onCleanup,
} from 'solid-js';
import { useLocation, useSearchParams } from '@solidjs/router';
import { useAction, useValue } from '@lib/effects/solid';
import { Frame, SiteHeader } from '@kit/shell';
import { Flex } from '@lib/ui';
import { Favicon } from '../editor/canvas/favicon';
import { MaskOverlay } from '../editor/canvas/mask-overlay';
import { Preview } from '../editor/canvas/preview';
import { $previewPurpose } from '../editor/canvas/preview-purpose';
import {
  $editor,
  $editorReset,
  $iconPicked,
  $loading,
  $packChosen,
  $paddingChanged,
  $paletteChanged,
  $pickerClosed,
  $pickerOpened,
  $rail,
  $shapeChanged,
  $urlHydrated,
} from '../editor/editor';
import { $randomizeIcon, $resolveIconParam } from '../editor/resolve-icon';
import { resolveStyleHydration, shareParamsOf } from '../editor/share-link';
import { IconGrid } from '../picker/icon-grid';
import { $picker, activePackOf } from '../picker/picker';
import { $editorLifetime } from './lifetime';
import { PropertiesPanel } from './properties-panel';
import * as css from './page.css';

/** Recognized search-param keys backing a shareable icon URL. */
type IconSearchParamKey = 'icon' | 'palette' | 'shape' | 'pad';

/** Search-param shape — index signature satisfies router's `SearchParams`. */
type IconSearchParams = Partial<Record<IconSearchParamKey, string>> &
  Record<string, string | string[] | undefined>;

/** Pause before flushing state changes to the URL. */
const URL_DEBOUNCE_MS = 200;

/**
 * The icon editor: a live preview beside a rail that edits it. The URL
 * carries the whole icon, so any state of it can be shared.
 */
export const WorkspacePage = () => {
  useValue($editorLifetime);

  const editor = useValue($editor);
  const load = useValue($loading);
  const rail = useValue($rail);
  const picker = useValue($picker);
  const previewPurpose = useValue($previewPurpose);

  const [urlHydrated] = useAction($urlHydrated);
  const [resolveIconParam] = useAction($resolveIconParam);
  const [randomize] = useAction($randomizeIcon);
  const [pickIcon] = useAction($iconPicked);
  const [choosePack] = useAction($packChosen);
  const [openPicker] = useAction($pickerOpened);
  const [closePicker] = useAction($pickerClosed);
  const [changePalette] = useAction($paletteChanged);
  const [changeShape] = useAction($shapeChanged);
  const [changePadding] = useAction($paddingChanged);
  const [reset] = useAction($editorReset);

  const location = useLocation();
  const [, setSearchParams] = useSearchParams<IconSearchParams>();

  // --- Router bridges ---
  //
  // The router is the one thing outside the state system that both
  // produces events and consumes state, so it gets two adapters. Every
  // decision in between — validating params, superseding stale fetches,
  // choosing which keys the URL should carry — lives in the features'
  // plans; these two effects only move values across the boundary.

  // Parsed from the search string, not read off the router's params
  // object. That makes a memo for a key the first time it is read, under
  // the router, and one made while this page hydrates shifts the ids the
  // rest of the page hydrates by.
  const search = createMemo(() => new URLSearchParams(location.search));
  const readParam = (key: IconSearchParamKey): string | undefined =>
    search().get(key) ?? undefined;

  // URL → state, on mount and on every navigation. Only the params
  // re-run it, never what the handlers read.
  createEffect(
    () => {
      const padParam = readParam('pad');

      return {
        icon: readParam('icon'),
        style: resolveStyleHydration({
          palette: readParam('palette'),
          shape: readParam('shape'),
          padding: padParam !== undefined ? Number(padParam) : undefined,
        }),
      };
    },
    ({ icon, style }) => {
      urlHydrated(style, icon);
      resolveIconParam(icon);
    },
  );

  // State → URL, debounced so a padding drag doesn't write a history
  // entry per frame. `defer: true` skips the post-hydrate flush, where
  // the URL already matches what we just read from it.
  const params = createMemo(() => shareParamsOf(editor(), load()));
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  createEffect(
    params,
    (next) => {
      if (timeoutId !== undefined) clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        setSearchParams(next, { replace: true });
      }, URL_DEBOUNCE_MS);
    },
    { defer: true },
  );
  onCleanup(() => {
    if (timeoutId !== undefined) clearTimeout(timeoutId);
  });

  return (
    <Frame>
      <SiteHeader />
      <Favicon state={editor()} />

      <Flex as="div" direction="column" class={css.workspace}>
        <Flex as="div" class={css.body}>
          <Flex as="section" class={css.canvas} aria-label="Icon preview">
            <Flex as="div" class={css.canvasStage}>
              <Flex as="div" class={css.previewFrame}>
                <Preview
                  state={editor()}
                  size={296}
                  loading={load().pending > 0}
                />
                <Show when={previewPurpose() === 'maskable'}>
                  <MaskOverlay />
                </Show>
              </Flex>
            </Flex>
          </Flex>

          <Flex
            as="aside"
            direction="column"
            class={css.rail}
            aria-label="Editor panel"
          >
            <Switch>
              <Match when={rail() === 'properties'}>
                <PropertiesPanel
                  state={editor()}
                  activePack={activePackOf(picker())}
                  onPalette={changePalette}
                  onShape={changeShape}
                  onPadding={changePadding}
                  onChoosePack={() => openPicker('packs')}
                  onChooseIcon={() => openPicker('pack-detail')}
                  onRandomize={randomize}
                  onReset={reset}
                />
              </Match>
              <Match when={rail() === 'picker'}>
                <IconGrid
                  selected={editor().icon}
                  onSelect={pickIcon}
                  onSelectPack={choosePack}
                  onClose={closePicker}
                />
              </Match>
            </Switch>
          </Flex>
        </Flex>
      </Flex>
    </Frame>
  );
};
