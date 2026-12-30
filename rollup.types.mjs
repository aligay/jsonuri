import { dts } from 'rollup-plugin-dts'

export default ['index', 'immer'].map((name) => ({
  input: `dist/types/${name}.d.ts`,
  output: { file: `dist/${name}.d.ts`, format: 'es' },
  plugins: [dts()],
}))
