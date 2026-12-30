import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'

const pkg = JSON.parse(await readFile('package.json', 'utf8'))
const target = 'dist/package'

// Keep the same paths as the source manifest for both public entry points.
for (const file of [...pkg.files, 'README.md', 'LICENSE']) {
  const dest = join(target, file)
  await mkdir(dirname(dest), { recursive: true })
  await copyFile(file, dest)
}

// Only expose package identity, supported entry points and runtime requirements.
const manifest = {
  name: pkg.name,
  version: pkg.version,
  license: pkg.license,
  repository: pkg.repository,
  exports: pkg.exports,
  main: pkg.main,
  module: pkg.module,
  types: pkg.types,
  peerDependencies: pkg.peerDependencies,
  peerDependenciesMeta: pkg.peerDependenciesMeta,
}
await writeFile(join(target, 'package.json'), JSON.stringify(manifest) + '\n')
