import { build, type Rolldown } from 'vite';
import { headers, type HeadersConfig } from '../headers.ts';

const ENTRY = 'virtual:entry';

/** Builds a one-line app and returns its script's path and `_headers`. */
const setup = async (options: {
  assetsDir?: string;
  config?: HeadersConfig;
}) => {
  const { output } = (await build({
    configFile: false,
    logLevel: 'silent',
    build: {
      write: false,
      assetsDir: options.assetsDir,
      rolldownOptions: { input: ENTRY },
    },
    plugins: [
      {
        name: 'test:entry',
        resolveId: (id) => (id === ENTRY ? `\0${ENTRY}` : undefined),
        load: (id) => (id === `\0${ENTRY}` ? 'console.log(1)' : undefined),
      },
      headers(options.config),
    ],
  })) as Rolldown.RolldownOutput;

  const file = output.find((entry) => entry.fileName === '_headers');

  return {
    script: output[0].fileName,
    source: file?.type === 'asset' ? String(file.source) : undefined,
  };
};

describe('headers', () => {
  it.each([undefined, '_build/assets'])(
    'marks the directory the build emits scripts to as immutable (%s)',
    async (assetsDir) => {
      const { script, source } = await setup({ assetsDir });
      const directory = script.slice(0, script.lastIndexOf('/'));

      expect(source).toBe(
        `/${directory}/*\n  Cache-Control: public, immutable, max-age=31536000\n`,
      );
    },
  );

  it('adds configured rules after the defaults', async () => {
    const { source } = await setup({
      config: { rules: [{ pattern: '/a', headers: { 'X-One': '1' } }] },
    });

    expect(source).toMatch(/^\/assets\/\*\n[^]*\n\/a\n {2}X-One: 1\n$/);
  });
});
