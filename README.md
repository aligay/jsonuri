# jsonuri

English | [简体中文](https://github.com/aligay/jsonuri/blob/master/docs/README.zh_CN.md)

jsonuri uses a URI to locate a node in nested objects and arrays. For example, `users/0/name` selects the first user's name.

[AI quick reference](llms.txt) · Prefer the copy shipped with your installed version at `node_modules/jsonuri/llms.txt`.

[![npm](https://img.shields.io/npm/v/jsonuri.svg)](https://www.npmjs.com/package/jsonuri)
[![codecov](https://codecov.io/gh/aligay/jsonuri/branch/master/graph/badge.svg)](https://app.codecov.io/gh/aligay/jsonuri/blob/master/dist%2Findex.js)
[![contributors](https://img.shields.io/github/contributors/aligay/jsonuri)](https://github.com/aligay/jsonuri/graphs/contributors)
[![LICENSE](https://img.shields.io/npm/l/jsonuri)](https://github.com/aligay/jsonuri/blob/master/LICENSE)
[![Size](https://img.shields.io/bundlephobia/minzip/jsonuri.svg)](https://cdn.jsdelivr.net/npm/jsonuri/+esm)

---

## Install

```bash
npm i jsonuri
# or pnpm add jsonuri / yarn add jsonuri
```

Usage:

```ts
// Recommended on-demand import (helps with tree-shaking)
import {
  get,
  set,
  rm,
  insert,
  mv,
  swap,
  up,
  down,
  normalizeUri,
  parseUri,
  parent,
  parents,
  isCircular,
  walk,
  walkTopDownDFS,
  walkTopDownBFS,
  walkBottomUpDFS,
  walkBottomUpBFS,
} from 'jsonuri'

// Or import everything
import * as jsonuri from 'jsonuri'
```

---

## Immutable updates with Immer

Inside an existing Immer `produce` callback, use `jsonuri` to edit the draft. To get the next state directly, use `jsonuri/immer`, which requires Immer 10 or later.

```bash
npm install jsonuri immer
```

### Using jsonuri inside Immer’s produce

Import writes from the main entry and pass `draft` as the first argument. You can mix URI operations and direct assignments in one callback.

```ts
import { produce } from 'immer'
import { rm, set } from 'jsonuri'

const state = { user: { name: 'Neo' }, list: ['a', 'b'], version: 1 }
const next = produce(state, draft => {
  set(draft, 'user/name', 'Tom')
  rm(draft, 'list/0')
  draft.version += 1
})

state.user.name // 'Neo'
next.user.name // 'Tom'
next.list // ['b']
next.version // 2
```

Use the main entry in this callback. Writes from `jsonuri/immer` start a separate `produce` call, so ignoring their return value loses that update.

### Single and batched writes with jsonuri/immer

```ts
import { get } from 'jsonuri'
import { set, update } from 'jsonuri/immer'

const state = { user: { name: 'Neo' }, list: ['a', 'b', 'c'] }
const renamed = set(state, 'user/name', 'Tom')

get(state, 'user/name') // 'Neo'
get(renamed, 'user/name') // 'Tom'
renamed.list === state.list // true

const next = update(renamed, ({ rm, insert, swap }) => {
  rm('list/0') // ['b', 'c']
  insert('list/1', 'd', 'after') // ['b', 'c', 'd']
  swap('list/0', 'list/2') // ['d', 'c', 'b']
})
next.user === renamed.user // true
```

The seven writes `set`, `rm`, `insert`, `mv`, `swap`, `up` and `down` accept the same arguments as the main entry and return the updated root object or array. Import reads and traversal from `jsonuri`.

`update(data, callback)` calls `produce` once. Bound methods omit the first data argument, return `void` and edit one draft in order. Later calls see the updated indices. Run the callback synchronously and use the methods only during that callback. Thrown errors propagate and discard the draft. Errors that core methods only log do not trigger rollback.

### React state updates

Use a functional state updater to work with the latest state. This example uses the state shape above.

```tsx
setState(prev =>
  update(prev, ({ set, up }) => {
    set('user/name', 'Tom')
    up('list/1')
  }),
)
```

Use a tree of plain objects and arrays. Immer shares unchanged branches and can return the original reference when nothing is written. Auto-freezing is enabled by default and can freeze shared branches of the input. Newly supplied objects are not automatically drafted. Copy them first if you plan to edit them in the same batch. TypeScript preserves the input type, so dynamic key additions and deletions do not change the inferred shape.

---

## URI rules

- A URI identifies a node. Use `uri` for the whole location and `key` for the current key. `parseUri('users/0/name')` returns three segments, `['users', '0', 'name']`.
- `get(data, '/')` reads the root. `get(data, '')` returns `undefined`. Parsing skips `.` and moves up one level for `..`. Going above the root gives `[]` from `parseUri`.
- Escape a slash in a key as `\/`. In JavaScript, use `get({ 'a/b': 1 }, 'a\\/b')` to read that key.
- Array indices start at zero. Reads support `@first`, `@last` and `@length-N` with N starting at 1. Prefer numeric indices for writes.
- `jsonuri` mutates data in place. `jsonuri/immer` returns the next state and requires Immer 10 or later.

---

## Example data

```json
{
  "menu": {
    "id": 123,
    "list": [0, 1, 2, 3, 4],
    "popup": {
      "menuitem": [
        { "value": "New", "onclick": "CreateNewDoc()" },
        { "value": "Open", "onclick": "OpenDoc()" },
        { "value": "Close", "onclick": "CloseDoc()" }
      ]
    }
  }
}
```

The following examples assume the variable `data` is the JSON above.

---

## API

### `get(data, uri)`

Read value by URI.

```ts
get(data, 'menu/id') // 123
get(data, 'menu/popup/menuitem/0/value') // "New"
get(data, 'menu/popup/menuitem/0/value/..') // { value: "New", onclick: "CreateNewDoc()" }
get(data, 'menu/popup/menuitem/@last/value') // "Close"
get([10, 11, 12], '@length-2') // 11
get(data, '/') // entire data
```

> If `null/undefined` is encountered along the way, return that value directly; invalid URI returns `undefined`.

---

### `set(data, uri, value)`

Write value by URI. Missing intermediate levels will be created as objects.
For arrays, `splice` will be used; writing key name `length` will shrink/expand array length.

```ts
set(data, 'menu/id', 789)
get(data, 'menu/id') // 789

set(data, 'menu/list/7', 999) // auto expand to index 7
get(data, 'menu/list') // [0,1,2,3,4, undefined, undefined, 999]

// directly change length (simple key)
const arr = [0, 1, 2, 3]
set(arr, 'length', 2)
arr // [0,1]
```

---

### `rm(data, uri)`

Delete value/item by URI (`delete` for objects, `splice` for arrays).

```ts
rm(data, 'menu/id')
get(data, 'menu/id') // undefined

rm(data, 'menu/list/1')
get(data, 'menu/list') // [0,2,3,4]
```

---

### `insert(data, uri, value, direction = 'before')`

**Only effective for arrays**: insert an element **before/after** the index pointed by `uri`.
`direction` only supports `'before' | 'after'`.

```ts
// insert 9999 before index 0
insert(data, 'menu/list/0', 9999, 'before') // [9999,0,1,2,3,4]

// insert -1 after index 2
insert(data, 'menu/list/2', -1, 'after') // [9999,0,1,2,-1,3,4]
```

> If index `< 0` or `> length` will throw “Index Out of Bounds”.
> Source code contains an `'inside'` branch but only prints TODO; **not provided**.
> Text constant contains `'append'` but implementation does **not support** `'append'`.

---

### `mv(data, fromUri, toUri, direction = 'before')`

Move node. Common usage is moving **array elements** across/same level to target index before/after.

```ts
set(data, 'menu/list', [0, 1, 2, 3, 4])
mv(data, 'menu/list/0', 'menu/list/3') // default 'before'
get(data, 'menu/list') // [1,2,3,0,4]

set(data, 'menu/list', [0, 1, 2, 3, 4])
mv(data, 'menu/list/0', 'menu/list/3', 'before')
get(data, 'menu/list') // [1,2,0,3,4]
```

Moving into an object preserves the full source URI. Moving `a/x` into object `b` creates `b/a/x`. A missing source, invalid index, occupied destination field or move into a descendant throws.

---

### `swap(data, uriA, uriB)`

Swap values of two URIs (non-existent sources will log error and keep original).

```ts
set(data, 'menu/list', [0, 1, 2, 3, 4])
swap(data, 'menu/list/0', 'menu/list/4')
get(data, 'menu/list') // [4,1,2,3,0]
```

---

### `up(data, uri, gap = 1)` / `down(data, uri, gap = 1)`

Move an **array** element up/down by `gap`; out-of-bounds will be clamped to the edge.

```ts
set(data, 'menu/list', [0, 1, 2, 3, 4])

up(data, 'menu/list/3') // move up 1
get(data, 'menu/list') // [0,1,3,2,4]

down(data, 'menu/list/1', 2) // move down 2
get(data, 'menu/list') // [0,3,2,1,4]
```

---

### `normalizeUri(...parts)`

Combine and normalize URI segments (handle `.`, `..`, and array/nested arguments).

```ts
normalizeUri('a', 'b') // 'a/b'
normalizeUri(['a', 'b', '../'], 'c') // 'a/c'
```

Related helpers:

- `parseUri(input)` → returns **segment array** (with escape and `..` handled)
- `parent(uri)` → returns parent URI or `null`
- `parents(uri)` → returns all parent URIs from near to far (excluding self), e.g., `a/b/c` → `['a/b','a']`

---

### Traversal (with stop capability)

All traversal callback signatures are the same:
`(value, key, parent, { uri, stop }) => void | Promise<void>`

- `walk` / `walkTopDownDFS` (same implementation)
  Top-down **DFS-preorder**; callback is **not** invoked on root node, only on root’s children and below.

- `walkTopDownBFS`
  Top-down **BFS-preorder**; callback **is** invoked on root node.

- `walkBottomUpDFS`
  Bottom-up **DFS-postorder**; callback **is** invoked on root node (last).

- `walkBottomUpBFS`
  Collect BFS first, then callback bottom-up; callback **is** invoked on root node (last).

Example (DFS-preorder):

```ts
await walk({ a: { a1: 'x' } }, (val, key, parent, { uri, stop }) => {
  // callback not triggered at root {a:{a1:'x'}}
  // First:  val={a1:'x'}, key='a',   uri='a'
  // Second: val='x',      key='a1',  uri='a/a1'
  if (uri === 'a/a1') return stop() // can stop further traversal
})
```

> Use `return stop()` to end the callback and prevent further callbacks. DFS checks for cycles as it visits nodes and skips unread values after stopping. BFS checks the whole input before callbacks. Call `isCircular(obj)` first if you need full validation before DFS.

---

### `isCircular(obj)`

Detect circular references.

```ts
isCircular({}) // false

const a: any = {}
set(a, '/b/c', a)
isCircular(a) // true
```

---

## Exceptions and boundaries

- `insert` requires an array. An index equal to its length appends. Invalid indices throw.
- `swap` rejects ancestor and descendant pairs. Check that both nodes exist before swapping.
- `set(arr, 'length', n)` requires a valid nonnegative integer length. Invalid array indices are ignored by `set`.
- Use trusted URIs for writes. Avoid `__proto__`, `prototype` and `constructor`.

---

## License

MIT
