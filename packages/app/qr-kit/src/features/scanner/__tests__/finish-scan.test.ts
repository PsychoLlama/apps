import { flush } from 'solid-js';
import { constant, type ValueOf } from '@lib/effects';
import { createTestController } from '@lib/effects/testing';
import type { Navigator } from '@solidjs/router';
import { $openExternalLink, $vibrate } from '../device';
import { $recordCode } from '../../history/history';
import { $readOpenLinks } from '../../preferences/open-links';
import { $camera, $cameraOpened } from '../camera/camera';
import type { ScanResult } from '../../../decoder-worker/rpc';
import { $finishScan } from '../finish-scan';

const result: ScanResult = {
  text: 'https://example.com',
  format: 'QR_CODE',
  payload: { kind: 'url', url: 'https://example.com' },
};

const recordCode = vi.fn<ValueOf<typeof $recordCode>>();
const readOpenLinks = vi.fn<ValueOf<typeof $readOpenLinks>>();
const vibrate = vi.fn<ValueOf<typeof $vibrate>>();
const openExternalLink = vi.fn<ValueOf<typeof $openExternalLink>>();
const navigate = vi.fn() as unknown as Navigator;

/** A controller whose history, settings, and device are fakes. */
const createEffects = () => {
  const effects = createTestController();
  effects.replace($recordCode, constant(recordCode));
  effects.replace($readOpenLinks, constant(readOpenLinks));
  effects.replace($vibrate, constant(vibrate));
  effects.replace($openExternalLink, constant(openExternalLink));

  return effects;
};

beforeEach(() => {
  vi.resetAllMocks();
  readOpenLinks.mockResolvedValue(false);
});

const RESULT_PAGE = '/result?from=scan#text=https%3A%2F%2Fexample.com';

describe('$finishScan', () => {
  it('buzzes, ends the session, and goes to the result page', async () => {
    await using effects = createEffects();
    const camera = effects.use($camera);
    const cameraOpened = effects.use($cameraOpened);
    const finishScan = effects.use($finishScan);
    cameraOpened({ torch: true, zoom: null });

    await finishScan(result, navigate);

    flush();
    expect(vibrate).toHaveBeenCalledOnce();
    expect(camera.status).toBe('idle');
    expect(navigate).toHaveBeenCalledExactlyOnceWith(RESULT_PAGE);
    expect(openExternalLink).not.toHaveBeenCalled();
  });

  it('opens a link from the result page when links open on their own', async () => {
    readOpenLinks.mockResolvedValue(true);
    await using effects = createEffects();
    const finishScan = effects.use($finishScan);

    await finishScan(result, navigate);

    flush();
    expect(navigate).toHaveBeenCalledExactlyOnceWith(RESULT_PAGE);
    expect(openExternalLink).toHaveBeenCalledExactlyOnceWith(
      'https://example.com',
      RESULT_PAGE,
    );
  });

  it('routes a link into our own pages in place of the result', async () => {
    readOpenLinks.mockResolvedValue(true);
    const href = `${window.location.origin}/history`;
    await using effects = createEffects();
    const finishScan = effects.use($finishScan);

    await finishScan(
      { text: href, format: 'QR_CODE', payload: { kind: 'url', url: href } },
      navigate,
    );

    flush();
    expect(navigate).toHaveBeenCalledExactlyOnceWith('/history');
    expect(openExternalLink).not.toHaveBeenCalled();
  });

  it('never opens a code that is not a link', async () => {
    readOpenLinks.mockResolvedValue(true);
    await using effects = createEffects();
    const finishScan = effects.use($finishScan);

    await finishScan(
      { text: 'Locker 14', format: 'QR_CODE', payload: { kind: 'text' } },
      navigate,
    );

    flush();
    expect(navigate).toHaveBeenCalledExactlyOnceWith(
      '/result?from=scan#text=Locker+14',
    );
    expect(openExternalLink).not.toHaveBeenCalled();
  });

  it('leaves the link alone when the setting cannot be read', async () => {
    readOpenLinks.mockRejectedValue(new Error('blocked'));
    await using effects = createEffects();
    const finishScan = effects.use($finishScan);

    await finishScan(result, navigate);

    flush();
    expect(openExternalLink).not.toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledExactlyOnceWith(RESULT_PAGE);
  });

  it('records the code in the history', async () => {
    await using effects = createEffects();
    const finishScan = effects.use($finishScan);

    await finishScan(result, navigate);

    flush();
    expect(recordCode).toHaveBeenCalledWith({
      origin: 'scanned',
      text: 'https://example.com',
      format: 'QR_CODE',
    });
  });
});
