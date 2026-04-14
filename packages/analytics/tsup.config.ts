import { defineConfig } from 'tsup';

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    'adapters/posthog': 'src/adapters/posthog.ts',
    'adapters/noop': 'src/adapters/noop.ts',
    'tracking/index': 'src/tracking/index.ts',
  },
  format: ['cjs', 'esm'],
  dts: true,
  sourcemap: true,
  clean: true,
  external: ['react', 'react-dom', 'next', 'posthog-js'],
  treeshake: true,
  splitting: false,
  minify: false,
});
