import test from 'node:test'
import assert from 'node:assert/strict'
import { buildChatOutlineMarkdown, buildTocMarkdown, filterTocItems } from '../src/client/logic.ts'

const items = [
  { key: 'u1', kind: 'user', text: 'Explain the release pipeline', tag: 'code', preview: 'const steps = []' },
  { key: 'a1', kind: 'assistant', text: 'Reading files', tag: 'tool', preview: '[tool] list_files' },
  { key: 'a2', kind: 'assistant', text: 'The plain answer', preview: 'plain prose only' },
  { key: 'u2', kind: 'user', text: 'Make a dashboard', preview: 'function render() { return null }' },
  { key: 'a3', kind: 'assistant', text: 'Tool result', preview: 'Tool call: search' },
]

const filter = (overrides = {}) =>
  filterTocItems(items, { starOnly: false, typeFilter: 'all', query: '', starred: new Set(), ...overrides })

test('filterTocItems: no filters returns all items in order without mutating input', () => {
  const snapshot = JSON.stringify(items)
  const result = filter()
  assert.deepEqual(result.map((item) => item.key), ['u1', 'a1', 'a2', 'u2', 'a3'])
  assert.equal(JSON.stringify(items), snapshot)
  assert.deepEqual(filter({ query: '   ' }).map((item) => item.key), ['u1', 'a1', 'a2', 'u2', 'a3'])
})

test('filterTocItems: starOnly keeps starred keys', () => {
  const result = filter({ starOnly: true, starred: new Set(['a2', 'u1']) })
  assert.deepEqual(result.map((item) => item.key), ['u1', 'a2'])
  assert.deepEqual(filter({ starOnly: true, starred: new Set() }), [])
})

test('filterTocItems: code filter matches tags and code-like previews', () => {
  assert.deepEqual(filter({ typeFilter: 'code' }).map((item) => item.key), ['u1', 'u2'])
  const keywords = ['```ts', 'function run()', 'import x', 'class Box', 'const x', 'let x', 'var x', 'def run']
  for (const preview of keywords) {
    const list = [{ key: 'k', kind: 'assistant', text: 'n', preview }]
    assert.deepEqual(
      filterTocItems(list, { starOnly: false, typeFilter: 'code', query: '', starred: new Set() }).map((i) => i.key),
      ['k'],
      preview,
    )
  }
  const tagged = [{ key: 'only-tag', kind: 'assistant', text: 'n', tag: 'code' }]
  assert.equal(
    filterTocItems(tagged, { starOnly: false, typeFilter: 'code', query: '', starred: new Set() }).length,
    1,
  )
  assert.deepEqual(filter({ typeFilter: 'code' }).map((item) => item.key).includes('a1'), false)
})

test('filterTocItems: tool filter matches tags and tool-like previews', () => {
  assert.deepEqual(filter({ typeFilter: 'tool' }).map((item) => item.key), ['a1', 'a3'])
  for (const preview of ['[tool] x', '工具调用：读取文件', 'A Tool Call happened']) {
    const list = [{ key: 'k', kind: 'assistant', text: 'n', preview }]
    assert.equal(
      filterTocItems(list, { starOnly: false, typeFilter: 'tool', query: '', starred: new Set() }).length,
      1,
      preview,
    )
  }
  const tagged = [{ key: 'only-tag', kind: 'assistant', text: 'n', tag: 'tool' }]
  assert.equal(
    filterTocItems(tagged, { starOnly: false, typeFilter: 'tool', query: '', starred: new Set() }).length,
    1,
  )
})

test('filterTocItems: query is trimmed, case-insensitive, and checks text or preview', () => {
  assert.deepEqual(filter({ query: '  PIPELINE  ' }).map((item) => item.key), ['u1'])
  assert.deepEqual(filter({ query: 'LIST_FILES' }).map((item) => item.key), ['a1'])
  assert.deepEqual(filter({ query: 'PROSE' }).map((item) => item.key), ['a2'])
  assert.deepEqual(filter({ query: 'does not exist' }), [])
})

test('filterTocItems: combines star, type, and query filters', () => {
  const result = filter({
    starOnly: true,
    starred: new Set(['u1', 'a2', 'u2']),
    typeFilter: 'code',
    query: 'dashboard',
  })
  assert.deepEqual(result.map((item) => item.key), ['u2'])
  assert.deepEqual(
    filter({ starOnly: true, starred: new Set(['a1']), typeFilter: 'code' }),
    [],
  )
})

test('buildTocMarkdown: formats roles, stars, and key fallback', () => {
  const list = [
    { key: 'k1', kind: 'user', text: 'Hello' },
    { key: 'k2', kind: 'assistant', text: 'World' },
    { key: 'k3', kind: 'system', text: '' },
  ]
  const expected = [
    '# 对话大纲目录',
    '',
    '共 3 条记录：',
    '',
    '1. **👤 User** ⭐: Hello',
    '2. **🤖 Assistant**: World',
    '3. **💬 Message** ⭐: k3',
    '',
  ].join('\n')
  assert.equal(buildTocMarkdown(list, new Set(['k1', 'k3'])), expected)
  assert.match(buildTocMarkdown(list, new Set()), /1\. \*\*👤 User\*\*: Hello/)
})

test('buildChatOutlineMarkdown: keeps original row numbers and skips empty rows', () => {
  const entries = [
    { user: true, text: 'Question one' },
    { user: false, text: '' },
    { user: false, text: 'Answer one' },
  ]
  const expected = [
    '# 对话结构大纲',
    '',
    '共 2 轮消息：',
    '',
    '1. **👤 User**: Question one',
    '3. **🤖 Assistant**: Answer one',
    '',
  ].join('\n')
  assert.equal(buildChatOutlineMarkdown(entries), expected)
  assert.equal(buildChatOutlineMarkdown([]), '# 对话结构大纲\n\n共 0 轮消息：\n\n\n')
})
