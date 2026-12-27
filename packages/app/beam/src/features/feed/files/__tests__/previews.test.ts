import { flush } from 'solid-js';
import { createTestController } from '@lib/effects/testing';
import { $previewDropped, $previewLoaded, $previews } from '../previews';

describe('$previews', () => {
  it('starts with none', async () => {
    await using effects = createTestController();

    expect(effects.use($previews)).toEqual({});
  });

  it('holds a picture by the item that carries it', async () => {
    await using effects = createTestController();
    const previews = effects.use($previews);
    const loaded = effects.use($previewLoaded);

    loaded('photo', 'blob:photo');
    flush();

    expect(previews).toEqual({ photo: 'blob:photo' });
  });

  it('lets one go and keeps the rest', async () => {
    await using effects = createTestController();
    const previews = effects.use($previews);
    const loaded = effects.use($previewLoaded);
    const dropped = effects.use($previewDropped);

    loaded('photo', 'blob:photo');
    loaded('scan', 'blob:scan');
    dropped('photo');
    flush();

    expect(previews).toEqual({ scan: 'blob:scan' });
  });
});
