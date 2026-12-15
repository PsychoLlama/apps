import { flush } from 'solid-js';
import { createTestController } from '@lib/effects-next/testing';
import { $previewDropped, $previewLoaded, $previews } from '../previews';

describe('$previews', () => {
  it('starts with none', async () => {
    await using effects = createTestController();

    expect(effects.run($previews)).toEqual({});
  });

  it('holds a picture by the item that carries it', async () => {
    await using effects = createTestController();
    const previews = effects.run($previews);
    const loaded = effects.run($previewLoaded);

    loaded('photo', 'blob:photo');
    flush();

    expect(previews).toEqual({ photo: 'blob:photo' });
  });

  it('lets one go and keeps the rest', async () => {
    await using effects = createTestController();
    const previews = effects.run($previews);
    const loaded = effects.run($previewLoaded);
    const dropped = effects.run($previewDropped);

    loaded('photo', 'blob:photo');
    loaded('scan', 'blob:scan');
    dropped('photo');
    flush();

    expect(previews).toEqual({ scan: 'blob:scan' });
  });
});
