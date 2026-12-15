/** Unit tests for the device's lifecycle and reachability. */

import { flush } from 'solid-js';
import { createTestController } from '@lib/effects-next/testing';
import {
  $device,
  $deviceFailed,
  $deviceHeldElsewhere,
  $deviceOpened,
  $relayChanged,
  connectionOf,
} from '../device';

const ID = 'a1b2c3d4e5f6';
const RELAY = 'https://relay.example/';

describe('$device', () => {
  it('starts out opening, with no identity and no relay', async () => {
    await using effects = createTestController();
    const device = effects.run($device);

    expect(device).toEqual({
      status: 'opening',
      id: null,
      relay: null,
      reached: false,
    });
  });
});

describe('$deviceOpened', () => {
  it('records the identity the device opened under', async () => {
    await using effects = createTestController();
    const device = effects.run($device);
    const opened = effects.run($deviceOpened);

    opened(ID);

    flush();
    expect(device).toMatchObject({ status: 'open', id: ID });
  });

  it('takes over from a wait on another tab', async () => {
    await using effects = createTestController();
    const device = effects.run($device);
    const heldElsewhere = effects.run($deviceHeldElsewhere);
    const opened = effects.run($deviceOpened);

    heldElsewhere();
    flush();
    expect(device.status).toBe('elsewhere');

    opened(ID);
    flush();
    expect(device.status).toBe('open');
  });
});

describe('$deviceFailed', () => {
  it('fails the device and forgets the relay', async () => {
    await using effects = createTestController();
    const device = effects.run($device);
    const opened = effects.run($deviceOpened);
    const relayChanged = effects.run($relayChanged);
    const failed = effects.run($deviceFailed);

    opened(ID);
    relayChanged(RELAY);
    failed();

    flush();
    expect(device).toMatchObject({ status: 'failed', relay: null });
  });
});

describe('connectionOf', () => {
  it('is connecting until a relay carries the open device', async () => {
    await using effects = createTestController();
    const device = effects.run($device);
    const opened = effects.run($deviceOpened);
    const relayChanged = effects.run($relayChanged);

    expect(connectionOf(device)).toBe('connecting');

    // The watcher reports having no relay before it reports having one.
    opened(ID);
    relayChanged(null);
    flush();
    expect(connectionOf(device)).toBe('connecting');

    relayChanged(RELAY);
    flush();
    expect(connectionOf(device)).toBe('online');
  });

  it('is offline once a relay it had is gone, and online when one is back', async () => {
    await using effects = createTestController();
    const device = effects.run($device);
    const opened = effects.run($deviceOpened);
    const relayChanged = effects.run($relayChanged);

    opened(ID);
    relayChanged(RELAY);
    relayChanged(null);
    flush();
    expect(connectionOf(device)).toBe('offline');

    relayChanged(RELAY);
    flush();
    expect(connectionOf(device)).toBe('online');
  });

  it('has nothing to say for a device this tab does not have', async () => {
    await using effects = createTestController();
    const device = effects.run($device);
    const heldElsewhere = effects.run($deviceHeldElsewhere);
    const failed = effects.run($deviceFailed);

    heldElsewhere();
    flush();
    expect(connectionOf(device)).toBeNull();

    failed();
    flush();
    expect(connectionOf(device)).toBeNull();
  });
});
