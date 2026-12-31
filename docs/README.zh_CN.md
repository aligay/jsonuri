# jsonuri

[English](../README.md) | 简体中文

jsonuri 用 URI 定位嵌套对象或数组中的节点。例如，`users/0/name` 指向第一个用户的名字。

[AI 速查](../llms.txt) · 安装后可读取 `node_modules/jsonuri/llms.txt`。请优先查看项目所用版本随附的文档。

[![npm](https://img.shields.io/npm/v/jsonuri.svg)](https://www.npmjs.com/package/jsonuri)
[![codecov](https://codecov.io/gh/aligay/jsonuri/branch/master/graph/badge.svg)](https://app.codecov.io/gh/aligay/jsonuri/blob/master/dist%2Findex.js)
[![contributors](https://img.shields.io/github/contributors/aligay/jsonuri)](https://github.com/aligay/jsonuri/graphs/contributors)
[![LICENSE](https://img.shields.io/npm/l/jsonuri)](https://github.com/aligay/jsonuri/blob/master/LICENSE)
[![Size](https://img.shields.io/bundlephobia/minzip/jsonuri.svg)](https://cdn.jsdelivr.net/npm/jsonuri/+esm)

## 安装

```bash
npm i jsonuri
# 或 pnpm add jsonuri / yarn add jsonuri
```

使用方式：

```ts
// 推荐按需导入（便于 tree-shaking）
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

// 或整体导入
import * as jsonuri from 'jsonuri'
```

---

## 使用 Immer 进行不可变更新

已有 Immer 的 `produce` 回调时，直接用 `jsonuri` 修改草稿。希望直接得到新状态时，使用 `jsonuri/immer`。这个子入口需要 Immer 10 或更高版本。

```bash
npm install jsonuri immer
```

### 在 Immer 的 produce 中使用 jsonuri

从主入口导入写操作，将 `draft` 作为第一个参数。 URI 操作和普通赋值可以写在同一个回调中。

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

在这个回调里使用主入口即可。`jsonuri/immer` 的写操作会单独调用 `produce`，忽略返回值会丢失这次更新。

### 使用 jsonuri/immer 进行单次或批量更新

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

七个写操作 `set`、`rm`、`insert`、`mv`、`swap`、`up`、`down` 与主入口参数一致，返回更新后的根对象或数组。读取和遍历仍从 `jsonuri` 导入。

`update(data, callback)` 只调用一次 `produce`。回调中的方法省略首个数据参数，返回 `void`，按调用顺序操作同一份草稿。后续操作使用更新后的索引。请同步执行回调，不要在回调结束后调用这些方法。抛出的异常会传递给调用方，草稿会被丢弃。核心方法仅记录错误的情况不会触发回滚。

### 在 React 中更新状态

使用函数式更新读取最新状态。以下示例沿用上面的 `state` 结构。

```tsx
setState(prev =>
  update(prev, ({ set, up }) => {
    set('user/name', 'Tom')
    up('list/1')
  }),
)
```

请使用普通对象和数组组成的树。Immer 会复用未修改的分支，未发生写入时可返回原引用。默认自动冻结结果，原数据中共享的分支也可能被冻结。外部传入的新对象不会自动变成草稿，如果还要在同一批次修改它，请先复制该对象。TypeScript 返回类型沿用输入类型，动态增删字段不会改变推断的类型。

---

## URI 规则

- URI 是节点在数据中的位置。代码用 `uri` 表示完整位置，用 `key` 表示当前键名。`parseUri('users/0/name')` 返回三个片段 `['users', '0', 'name']`。
- `get(data, '/')` 读取根，`get(data, '')` 返回 `undefined`。解析时跳过 `.`，用 `..` 返回上级。越过根时 `parseUri` 返回 `[]`。
- 键名含斜杠时写成 `\/`。在 JavaScript 中用 `get({ 'a/b': 1 }, 'a\\/b')` 读取该键。
- 数组从 0 开始。读取时可用 `@first`、`@last` 或 `@length-N`（N 从 1 开始）。写入时优先使用明确的数字索引。
- `jsonuri` 原地修改数据。`jsonuri/immer` 返回新状态，需要安装 Immer 10 或更高版本。

---

## 示例数据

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

以下示例假设变量 `data` 为上面 JSON。

---

## API

### `get(data, uri)`

按 URI 读取值。

```ts
get(data, 'menu/id') // 123
get(data, 'menu/popup/menuitem/0/value') // "New"
get(data, 'menu/popup/menuitem/0/value/..') // { value: "New", onclick: "CreateNewDoc()" }
get(data, 'menu/popup/menuitem/@last/value') // "Close"
get([10, 11, 12], '@length-2') // 11
get(data, '/') // 整个 data
```

> 若中途遇到 `null/undefined`，直接返回该值；非法 URI 返回 `undefined`。

---

### `set(data, uri, value)`

按 URI 写入。中间缺失层会被创建为对象。
对数组会使用 `splice` 写入；写入键名为 `length` 时会裁剪/扩展数组长度。

```ts
set(data, 'menu/id', 789)
get(data, 'menu/id') // 789

set(data, 'menu/list/7', 999) // 自动扩容至索引 7
get(data, 'menu/list') // [0,1,2,3,4, undefined, undefined, 999]

// 直接改 length（简单键）
const arr = [0, 1, 2, 3]
set(arr, 'length', 2)
arr // [0,1]
```

---

### `rm(data, uri)`

按 URI 删除值/项（对象用 `delete`，数组用 `splice`）。

```ts
rm(data, 'menu/id')
get(data, 'menu/id') // undefined

rm(data, 'menu/list/1')
get(data, 'menu/list') // [0,2,3,4]
```

---

### `insert(data, uri, value, direction = 'before')`

**仅对数组** 生效：在 `uri` 所指索引**之前/之后**插入一个元素。
`direction` 仅支持 `'before' | 'after'`。

```ts
// 在第 0 项之前插入 9999
insert(data, 'menu/list/0', 9999, 'before') // [9999,0,1,2,3,4]

// 在第 2 项之后插入 -1
insert(data, 'menu/list/2', -1, 'after') // [9999,0,1,2,-1,3,4]
```

> 若索引 `< 0` 或 `> length` 会抛出 “Index Out of Bounds”。
> 源码中出现了 `'inside'` 分支，但仅打印 TODO；**不提供**该能力。
> 文本常量包含 `'append'` 字样，但实现**未支持** `'append'`。

---

### `mv(data, fromUri, toUri, direction = 'before')`

移动节点。常见用法为**数组元素**跨/同层级移动到目标索引前后。

```ts
set(data, 'menu/list', [0, 1, 2, 3, 4])
mv(data, 'menu/list/0', 'menu/list/3') // 默认 'before'
get(data, 'menu/list') // [1,2,3,0,4]

set(data, 'menu/list', [0, 1, 2, 3, 4])
mv(data, 'menu/list/0', 'menu/list/3', 'before')
get(data, 'menu/list') // [1,2,0,3,4]
```

移动到对象时保留完整来源 URI。例如，将 `a/x` 移到对象 `b` 后得到 `b/a/x`。来源缺失、目标索引无效、目标字段已存在或移入自身后代时会抛错。

---

### `swap(data, uriA, uriB)`

交换两个 URI 的值（不存在的源会记录错误并保持原值）。

```ts
set(data, 'menu/list', [0, 1, 2, 3, 4])
swap(data, 'menu/list/0', 'menu/list/4')
get(data, 'menu/list') // [4,1,2,3,0]
```

---

### `up(data, uri, gap = 1)` / `down(data, uri, gap = 1)`

将**数组**中某个元素上移/下移 `gap` 步；越界将被钳制到边界。

```ts
set(data, 'menu/list', [0, 1, 2, 3, 4])

up(data, 'menu/list/3') // 上移 1
get(data, 'menu/list') // [0,1,3,2,4]

down(data, 'menu/list/1', 2) // 下移 2
get(data, 'menu/list') // [0,3,2,1,4]
```

---

### `normalizeUri(...parts)`

组合并规范化 URI 片段（处理 `.`、`..` 和数组/嵌套传参）。

```ts
normalizeUri('a', 'b') // 'a/b'
normalizeUri(['a', 'b', '../'], 'c') // 'a/c'
```

相关辅助：

- `parseUri(input)` → 返回**段数组**（含转义与 `..` 处理）
- `parent(uri)` → 返回父 URI 或 `null`
- `parents(uri)` → 返回从近到远所有父 URI（不含自身），如 `a/b/c` → `['a/b','a']`

---

### 遍历（含中止能力）

所有遍历回调签名一致：`(value, key, parent, { uri, stop }) => void | Promise<void>`

- `walk` / `walkTopDownDFS`（同实现）
  自顶向下 **DFS-先序**；**不会**在根节点调用回调，只对根的子节点及以下调用。

- `walkTopDownBFS`
  自顶向下 **BFS-先序**；**会**在根节点调用回调。

- `walkBottomUpDFS`
  自底向上 **DFS-后序**；**会**在根节点调用回调（最后）。

- `walkBottomUpBFS`
  先按 BFS 收集，再自底向上回调；**会**在根节点调用回调（最后）。

示例（DFS-先序）：

```ts
await walk({ a: { a1: 'x' } }, (val, key, parent, { uri, stop }) => {
  // 回调不会在根 {a:{a1:'x'}} 触发
  // 第一次：val={a1:'x'}, key='a',   uri='a'
  // 第二次：val='x',      key='a1',  uri='a/a1'
  if (uri === 'a/a1') return stop() // 可中止后续遍历
})
```

> 用 `return stop()` 结束当前回调并停止后续回调。DFS 在访问节点时检测循环引用，停止后不再读取后续节点的值。BFS 会在回调前预检整个输入。如需在 DFS 前完整检查，请调用 `isCircular(obj)`。

---

### `isCircular(obj)`

检测循环引用。

```ts
isCircular({}) // false

const a: any = {}
set(a, '/b/c', a)
isCircular(a) // true
```

---

## 异常与边界

- `insert` 要求数组和有效索引，等于数组长度时追加。非法索引会抛错。
- `swap` 禁止交换祖先与后代。交换前请确认两个位置都存在。
- `set(arr, 'length', n)` 要求合法的非负整数长度。写入无效数组索引会被忽略。
- 只使用可信的写入 URI。避免使用 `__proto__`、`prototype`、`constructor`。

---

## 许可证

MIT
