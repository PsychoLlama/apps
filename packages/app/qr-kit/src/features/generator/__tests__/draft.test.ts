import { flush } from 'solid-js';
import { constant, task, type ValueOf } from '@lib/effects';
import { createTestController } from '@lib/effects/testing';
import type { Navigator } from '@solidjs/router';
import { createFakeDecoder } from '../../decoder/__tests__/fake-decoder';
import { $decoder } from '../../decoder/decoder';
import { $recordCode } from '../../history/history';
import {
  $draft,
  $draftFieldChanged,
  $draftKindChanged,
  $generateCode,
} from '../draft';

const decoder = createFakeDecoder();
const recordCode = vi.fn<ValueOf<typeof $recordCode>>();
const navigate = vi.fn() as unknown as Navigator;

/** A controller whose decoder and history are fakes. */
const createEffects = () => {
  const effects = createTestController();
  effects.replace(
    $decoder,
    task(async () => decoder.connection),
  );
  effects.replace($recordCode, constant(recordCode));

  return effects;
};

beforeEach(() => {
  vi.resetAllMocks();
  decoder.compose.mockReturnValue('https://example.com');
  decoder.encode.mockReturnValue({ size: 1, modules: Uint8Array.of(1) });
});

describe('$generateCode', () => {
  it('goes to the result page for what the worker spelled', async () => {
    await using effects = createEffects();
    const generate = await effects.use($generateCode);

    await generate(navigate);

    flush();
    expect(navigate).toHaveBeenCalledExactlyOnceWith(
      '/result?from=generate#text=https%3A%2F%2Fexample.com',
    );
  });

  it('spells the content of the form that is showing', async () => {
    await using effects = createEffects();
    const pickKind = effects.use($draftKindChanged);
    const edit = effects.use($draftFieldChanged);
    const generate = await effects.use($generateCode);
    edit('url', 'example.com');
    pickKind('tel');
    edit('number', '555 0100');
    flush();

    await generate(navigate);

    expect(decoder.compose).toHaveBeenCalledExactlyOnceWith({
      content: { kind: 'tel', number: '555 0100' },
    });
  });

  it('draws what was spelled, to check that it fits', async () => {
    await using effects = createEffects();
    const generate = await effects.use($generateCode);

    await generate(navigate);

    flush();
    expect(decoder.encode).toHaveBeenCalledExactlyOnceWith({
      text: 'https://example.com',
    });
  });

  it('records the code in the history as generated', async () => {
    await using effects = createEffects();
    const generate = await effects.use($generateCode);

    await generate(navigate);

    flush();
    expect(recordCode).toHaveBeenCalledWith({
      origin: 'generated',
      text: 'https://example.com',
      format: 'QR_CODE',
    });
  });

  it('refuses a code too long to draw, and stays put', async () => {
    decoder.encode.mockImplementation(() => {
      throw new Error('too long');
    });
    await using effects = createEffects();
    const draft = effects.use($draft);
    const generate = await effects.use($generateCode);

    await generate(navigate);

    flush();
    expect(draft.tooLong).toBe(true);
    expect(navigate).not.toHaveBeenCalled();
    expect(recordCode).not.toHaveBeenCalled();
  });

  it('forgets the refusal on the next edit', async () => {
    decoder.encode.mockImplementation(() => {
      throw new Error('too long');
    });
    await using effects = createEffects();
    const draft = effects.use($draft);
    const edit = effects.use($draftFieldChanged);
    const generate = await effects.use($generateCode);
    await generate(navigate);

    edit('url', 'shorter');

    flush();
    expect(draft.tooLong).toBe(false);
  });

  it('keeps each kind its own values', async () => {
    await using effects = createEffects();
    const draft = effects.use($draft);
    const pickKind = effects.use($draftKindChanged);
    const edit = effects.use($draftFieldChanged);
    edit('url', 'example.com');

    pickKind('text');
    edit('text', 'hello');
    pickKind('url');

    flush();
    expect(draft.kind).toBe('url');
    expect(draft.values.url.url).toBe('example.com');
    expect(draft.values.text.text).toBe('hello');
  });
});
