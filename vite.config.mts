import { defineConfig } from 'vite'

export default defineConfig(({ mode }) => {
  const immer = mode === 'immer'
  return {
    build: {
      emptyOutDir: !immer,
      lib: immer
        ? {
            entry: './src/immer.ts',
            formats: ['es', 'cjs'],
            fileName: (format) => (format === 'es' ? 'immer.mjs' : 'immer.cjs'),
          }
        : {
            entry: './src/index.ts',
            name: 'jsonuri',
            fileName: (format) =>
              format === 'es' ? 'index.mjs' : 'index.umd.cjs',
          },
      rollupOptions: { external: ['immer'] },
    },
    plugins: [
      immer && {
        name: 'jsonuri-self-reference',
        enforce: 'pre',
        resolveId(id) {
          if (id === './index') return { id: 'jsonuri', external: true }
        },
      },
    ],
  }
})
