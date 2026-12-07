import { createTestController } from '@lib/effects/testing';
import type { Navigator } from '@solidjs/router';
import { launchScanTarget, vibrate } from '../../platform/device';
import { recordScan } from '../../platform/history-db';
import { $camera, $cameraOpened } from '../../state';
import type { ScanResult } from '../../worker/rpc';
import { $finishScan } from '../scan';

vi.mock('../../platform/device');
vi.mock('../../platform/history-db');

const result: ScanResult = {
  text: 'https://example.com',
  format: 'QR_CODE',
  payload: { kind: 'url', url: 'https://example.com' },
};

const navigate = vi.fn() as unknown as Navigator;

beforeEach(() => {
  vi.resetAllMocks();
});

describe('$finishScan', () => {
  it('buzzes, ends the session, and goes to the result page', async () => {
    await using effects = createTestController();
    const camera = await effects.run($camera);
    const cameraOpened = await effects.run($cameraOpened);
    const finishScan = await effects.run($finishScan);
    cameraOpened(true);

    finishScan(result, navigate);

    expect(vibrate).toHaveBeenCalledOnce();
    expect(camera.status).toBe('idle');
    expect(navigate).toHaveBeenCalledExactlyOnceWith(
      '/result#text=https%3A%2F%2Fexample.com',
    );
  });

  it('stays out of the way of a link that took over navigation', async () => {
    vi.mocked(launchScanTarget).mockReturnValue(true);
    await using effects = createTestController();
    const finishScan = await effects.run($finishScan);

    finishScan(result, navigate);

    expect(launchScanTarget).toHaveBeenCalledWith(result, navigate);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('records the code in the history', async () => {
    vi.useFakeTimers({ now: 1_700_000_000_000 });
    await using effects = createTestController();
    const finishScan = await effects.run($finishScan);

    finishScan(result, navigate);

    expect(recordScan).toHaveBeenCalledWith({
      text: 'https://example.com',
      format: 'QR_CODE',
      scannedAt: 1_700_000_000_000,
    });
    vi.useRealTimers();
  });

  it('still goes to the result when the history write fails', async () => {
    vi.mocked(recordScan).mockRejectedValue(new Error('quota'));
    await using effects = createTestController();
    const finishScan = await effects.run($finishScan);

    finishScan(result, navigate);

    expect(navigate).toHaveBeenCalledOnce();
  });
});
