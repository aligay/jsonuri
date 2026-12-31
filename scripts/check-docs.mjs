import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

// Run from the staged npm package so self-references use its exports.
const cwd = new URL('../dist/package/', import.meta.url)
const guide = readFileSync(new URL('llms.txt', cwd), 'utf8')
const examples = [...guide.matchAll(/^```js\n([\s\S]*?)^```$/gm)]
assert.ok(examples.length, 'Missing llms.txt examples')
for (const [i, [, code]] of examples.entries()) {
  test(`llms.txt example ${i + 1}`, () => {
    execFileSync(process.execPath, ['--input-type=module', '--eval', code], {
      cwd,
    })
  })
}
