import { createTestController } from '@lib/effects/testing';
import type { Navigator } from '@solidjs/router';
import {
  createDecoder,
  requestCompose,
  requestEncode,
  type DecoderConnection,
} from '../../features/decoder/connection';
import { recordCode } from '../../features/history/history-db';
import { $draft, $draftFieldChanged, $draftKindChanged } from '../../state';
import { $generateCode } from '../generate';

// Never spawn the real `?worker` module.
vi.mock('../../features/decoder/connection', () => ({
  createDecoder: vi.fn(),
  terminateDecoder: vi.fn(),
  requestCompose: vi.fn(),
  requestEncode: vi.fn(),
}));
vi.mock('../../features/history/history-db');

const navigate = vi.fn() as unknown as Navigator;

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(createDecoder).mockResolvedValue({} as DecoderConnection);
  vi.mocked(requestCompose).mockResolvedValue('https://example.com');
  vi.mocked(requestEncode).mockResolvedValue({
    size: 1,
    modules: Uint8Array.of(1),
  });
});

describe('$generateCode', () => {
  it('goes to the result page for what the worker spelled', async () => {
    await using effects = createTestController();
    const generate = await effects.run($generateCode);

    await generate(navigate);

    expect(navigate).toHaveBeenCalledExactlyOnceWith(
      '/result?from=generate#text=https%3A%2F%2Fexample.com',
    );
  });

  it('spells the content of the form that is showing', async () => {
    await using effects = createTestController();
    const pickKind = await effects.run($draftKindChanged);
    const edit = await effects.run($draftFieldChanged);
    const generate = await effects.run($generateCode);
    edit('url', 'example.com');
    pickKind('tel');
    edit('number', '555 0100');

    await generate(navigate);

    expect(requestCompose).toHaveBeenCalledExactlyOnceWith(expect.anything(), {
      kind: 'tel',
      number: '555 0100',
    });
  });

  it('draws what was spelled, to check that it fits', async () => {
    await using effects = createTestController();
    const generate = await effects.run($generateCode);

    await generate(navigate);

    expect(requestEncode).toHaveBeenCalledExactlyOnceWith(
      expect.anything(),
      'https://example.com',
    );
  });

  it('records the code in the history as generated', async () => {
    vi.useFakeTimers({ now: 1_700_000_000_000 });
    await using effects = createTestController();
    const generate = await effects.run($generateCode);

    await generate(navigate);

    expect(recordCode).toHaveBeenCalledWith({
      origin: 'generated',
      text: 'https://example.com',
      format: 'QR_CODE',
      createdAt: 1_700_000_000_000,
    });
    vi.useRealTimers();
  });

  it('refuses a code too long to draw, and stays put', async () => {
    vi.mocked(requestEncode).mockRejectedValue(new Error('too long'));
    await using effects = createTestController();
    const draft = await effects.run($draft);
    const generate = await effects.run($generateCode);

    await generate(navigate);

    expect(draft.tooLong).toBe(true);
    expect(navigate).not.toHaveBeenCalled();
    expect(recordCode).not.toHaveBeenCalled();
  });

  it('forgets the refusal on the next edit', async () => {
    vi.mocked(requestEncode).mockRejectedValue(new Error('too long'));
    await using effects = createTestController();
    const draft = await effects.run($draft);
    const edit = await effects.run($draftFieldChanged);
    const generate = await effects.run($generateCode);
    await generate(navigate);

    edit('url', 'shorter');

    expect(draft.tooLong).toBe(false);
  });

  it('keeps each kind its own values', async () => {
    await using effects = createTestController();
    const draft = await effects.run($draft);
    const pickKind = await effects.run($draftKindChanged);
    const edit = await effects.run($draftFieldChanged);
    edit('url', 'example.com');

    pickKind('text');
    edit('text', 'hello');
    pickKind('url');

    expect(draft.kind).toBe('url');
    expect(draft.values.url.url).toBe('example.com');
    expect(draft.values.text.text).toBe('hello');
  });
});
