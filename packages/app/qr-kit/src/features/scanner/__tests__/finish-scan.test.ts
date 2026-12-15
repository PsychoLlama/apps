import { flush } from 'solid-js';
import { createTestController } from '@lib/effects-next/testing';
import type { Navigator } from '@solidjs/router';
import { openExternalLink, vibrate } from '../device';
import { recordCode } from '../../history/history-db';
import { readOpenLinks } from '../../preferences/open-links';
import { $camera, $cameraOpened } from '../camera/camera';
import type { ScanResult } from '../../../decoder-worker/rpc';
import { $finishScan } from '../finish-scan';

vi.mock('../device');
vi.mock('../../history/history-db');
vi.mock('../../preferences/open-links');

const result: ScanResult = {
  text: 'https://example.com',
  format: 'QR_CODE',
  payload: { kind: 'url', url: 'https://example.com' },
};

const navigate = vi.fn() as unknown as Navigator;

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(readOpenLinks).mockResolvedValue(false);
});

const RESULT_PAGE = '/result?from=scan#text=https%3A%2F%2Fexample.com';

describe('$finishScan', () => {
  it('buzzes, ends the session, and goes to the result page', async () => {
    await using effects = createTestController();
    const camera = effects.run($camera);
    const cameraOpened = effects.run($cameraOpened);
    const finishScan = effects.run($finishScan);
    cameraOpened({ torch: true, zoom: null });

    await finishScan(result, navigate);

    flush();
    expect(vibrate).toHaveBeenCalledOnce();
    expect(camera.status).toBe('idle');
    expect(navigate).toHaveBeenCalledExactlyOnceWith(RESULT_PAGE);
    expect(openExternalLink).not.toHaveBeenCalled();
  });

  it('opens a link from the result page when links open on their own', async () => {
    vi.mocked(readOpenLinks).mockResolvedValue(true);
    await using effects = createTestController();
    const finishScan = effects.run($finishScan);

    await finishScan(result, navigate);

    flush();
    expect(navigate).toHaveBeenCalledExactlyOnceWith(RESULT_PAGE);
    expect(openExternalLink).toHaveBeenCalledExactlyOnceWith(
      'https://example.com',
      RESULT_PAGE,
    );
  });

  it('routes a link into our own pages in place of the result', async () => {
    vi.mocked(readOpenLinks).mockResolvedValue(true);
    const href = `${window.location.origin}/history`;
    await using effects = createTestController();
    const finishScan = effects.run($finishScan);

    await finishScan(
      { text: href, format: 'QR_CODE', payload: { kind: 'url', url: href } },
      navigate,
    );

    flush();
    expect(navigate).toHaveBeenCalledExactlyOnceWith('/history');
    expect(openExternalLink).not.toHaveBeenCalled();
  });

  it('never opens a code that is not a link', async () => {
    vi.mocked(readOpenLinks).mockResolvedValue(true);
    await using effects = createTestController();
    const finishScan = effects.run($finishScan);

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
    vi.mocked(readOpenLinks).mockRejectedValue(new Error('blocked'));
    await using effects = createTestController();
    const finishScan = effects.run($finishScan);

    await finishScan(result, navigate);

    flush();
    expect(openExternalLink).not.toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledExactlyOnceWith(RESULT_PAGE);
  });

  it('records the code in the history', async () => {
    vi.useFakeTimers({ now: 1_700_000_000_000 });
    await using effects = createTestController();
    const finishScan = effects.run($finishScan);

    await finishScan(result, navigate);

    flush();
    expect(recordCode).toHaveBeenCalledWith({
      origin: 'scanned',
      text: 'https://example.com',
      format: 'QR_CODE',
      createdAt: 1_700_000_000_000,
    });
    vi.useRealTimers();
  });

  it('still goes to the result when the history write fails', async () => {
    vi.mocked(recordCode).mockRejectedValue(new Error('quota'));
    await using effects = createTestController();
    const finishScan = effects.run($finishScan);

    await finishScan(result, navigate);

    flush();
    expect(navigate).toHaveBeenCalledOnce();
  });
});
