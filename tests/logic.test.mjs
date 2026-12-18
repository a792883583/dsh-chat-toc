import test from 'node:test'
import assert from 'node:assert/strict'
import {
  cardPlacementForRail,
  parseTurnFromAriaLabel,
  parseTurns,
  pickTurnPreview,
  sessionIdFromLocation,
  textOf,
} from '../src/client/logic.ts'

const content = (...texts) => texts.map((text) => ({ type: 'text', text }))
const event = (type, data) => ({ event: { type, data } })

test('parseTurnFromAriaLabel: reads the turn number from localized aria-labels', () => {
  assert.equal(parseTurnFromAriaLabel('跳转到第 381 轮'), 381)
  assert.equal(parseTurnFromAriaLabel('Jump to turn 42'), 42)
  assert.equal(parseTurnFromAriaLabel('Ir al turno 7'), 7)
  assert.equal(parseTurnFromAriaLabel('Turn 007'), 7)
})

test('parseTurnFromAriaLabel: returns 0 for missing or numberless labels', () => {
  assert.equal(parseTurnFromAriaLabel(null), 0)
  assert.equal(parseTurnFromAriaLabel(undefined), 0)
  assert.equal(parseTurnFromAriaLabel(''), 0)
  assert.equal(parseTurnFromAriaLabel('Jump to turn'), 0)
  assert.equal(parseTurnFromAriaLabel('turn 0'), 0)
})

test('textOf: joins trimmed text blocks and skips non-text content', () => {
  assert.equal(textOf(null), '')
  assert.equal(textOf('not-an-array'), '')
  assert.equal(textOf([]), '')
  assert.equal(
    textOf([
      { type: 'text', text: '  hello  ' },
      { type: 'tool-call', text: 'ignored' },
      { type: 'text', text: '   ' },
      { type: 'text', text: 42 },
      { type: 'text', text: 'world' },
    ]),
    'hello world',
  )
  assert.equal(textOf([{ type: 'text', text: 'one' }, { type: 'text', text: 'two' }]), 'one two')
})

test('parseTurns: maps user prompts and assistant replies by turn with gaps', () => {
  const map = parseTurns([
    event('turn/start', { turn: 1 }),
    event('user/message', { content: [...content('Hello'), { type: 'tool-call', text: 'nope' }] }),
    event('assistant/message', { turn: 1, message: { content: content('Hi', 'there') } }),
    event('turn/start', { turn: 5 }),
    event('user/message', { content: content('How are you?') }),
    event('assistant/message', { turn: 5, message: { content: content('Fine.') } }),
  ])
  assert.deepEqual([...map.keys()], [1, 5])
  assert.deepEqual(map.get(1), { prompt: 'Hello', response: 'Hi there' })
  assert.deepEqual(map.get(5), { prompt: 'How are you?', response: 'Fine.' })
})

test('parseTurns: joins multiple user and assistant messages of one turn', () => {
  const map = parseTurns([
    event('turn/start', { turn: 2 }),
    event('user/message', { content: content('first') }),
    event('user/message', { content: content('second') }),
    event('assistant/message', { turn: 2, message: { content: content('part one') } }),
    event('assistant/message', { turn: 2, message: { content: content('part two') } }),
  ])
  assert.deepEqual(map.get(2), { prompt: 'first\nsecond', response: 'part one part two' })
})

test('parseTurns: accepts explicit turn fields without a turn/start event', () => {
  const map = parseTurns([
    event('assistant/message', { turn: 7, message: { content: content('only answer') } }),
    event('user/message', { turn: 8, content: content('question 8') }),
    event('assistant/message', { turn: 8, message: { content: content('answer 8') } }),
  ])
  assert.deepEqual(map.get(7), { prompt: '', response: 'only answer' })
  assert.deepEqual(map.get(8), { prompt: 'question 8', response: 'answer 8' })
})

test('parseTurns: keeps user-only turns when the assistant reply never arrives', () => {
  const map = parseTurns([
    event('turn/start', { turn: 3 }),
    event('user/message', { content: content('first question') }),
    event('user/message', { content: content('second question') }),
  ])
  assert.deepEqual(map.get(3), { prompt: 'first question\nsecond question', response: '' })
})

test('parseTurns: ignores orphan events, empty text, and malformed records', () => {
  const map = parseTurns([
    null,
    undefined,
    42,
    {},
    { event: {} },
    event('turn/start', {}),
    event('user/message', { content: content('orphan user') }),
    event('assistant/message', { message: { content: content('orphan assistant') } }),
    event('turn/start', { turn: 0 }),
    event('user/message', { content: content('turn zero') }),
    event('assistant/message', { turn: 0, message: { content: content('turn zero reply') } }),
    event('turn/start', { turn: 4 }),
    event('user/message', { content: [{ type: 'tool-call', text: 'no text' }] }),
    event('assistant/message', { turn: 4, message: { content: [{ type: 'reasoning', text: 'thought' }] } }),
    event('unknown/event', { turn: 4 }),
  ])
  assert.equal(map.size, 0)
})

test('sessionIdFromLocation: prefers pathname, then hash, then legacy href', () => {
  assert.equal(
    sessionIdFromLocation({
      pathname: '/chat/session/abc-123',
      hash: '#/session/from-hash',
      href: 'http://host/session-from-href',
    }),
    'abc-123',
  )
  assert.equal(
    sessionIdFromLocation({ pathname: '/', hash: '#/session/from-hash', href: 'http://host/session-from-href' }),
    'from-hash',
  )
  assert.equal(sessionIdFromLocation({ pathname: '/', hash: '', href: 'http://host/session-foo_1' }), 'foo_1')
  assert.equal(sessionIdFromLocation({ pathname: '/', hash: '', href: 'http://host/' }), 'default-session')
  assert.equal(sessionIdFromLocation({ pathname: '/session/', hash: '', href: 'http://host/' }), 'default-session')
})

test('pickTurnPreview: merges each field independently in priority order', () => {
  const dom = { promptText: 'dom prompt', responseText: 'dom response' }
  const official = { prompt: 'official prompt', response: 'official response' }

  assert.deepEqual(
    pickTurnPreview({ prompt: 'log prompt', response: 'log response' }, dom, official, 'stream'),
    { prompt: 'log prompt', response: 'log response' },
  )
  assert.deepEqual(
    pickTurnPreview({ prompt: 'log prompt' }, dom, official, 'stream'),
    { prompt: 'log prompt', response: 'dom response' },
  )
  assert.deepEqual(pickTurnPreview(undefined, dom, official, 'stream'), {
    prompt: 'dom prompt',
    response: 'dom response',
  })
  assert.deepEqual(pickTurnPreview(undefined, undefined, official, 'stream'), official)
  assert.deepEqual(pickTurnPreview(undefined, undefined, { prompt: 'only prompt' }, 'stream'), {
    prompt: 'only prompt',
    response: 'stream',
  })
  assert.deepEqual(pickTurnPreview({ prompt: '', response: '' }, undefined, {}, 'stream'), {
    prompt: '',
    response: 'stream',
  })
  assert.equal(pickTurnPreview(undefined, undefined, {}, ''), null)
})

test('cardPlacementForRail: new left-side rail places card to its right', () => {
  assert.deepEqual(cardPlacementForRail({ left: 292, right: 320, width: 28 }, 1920, 364), { top: 364, right: null, left: 330 })
})

test('cardPlacementForRail: legacy right-side rail keeps distance from right edge', () => {
  assert.deepEqual(cardPlacementForRail({ left: 1860, right: 1888, width: 28 }, 1920, 200), { top: 200, right: 72, left: null })
})

test('cardPlacementForRail: left-half rail in narrow viewport still places card right of it', () => {
  const placement = cardPlacementForRail({ left: 100, right: 128, width: 28 }, 600, 80)
  assert.equal(placement.left, 138)
  assert.equal(placement.right, null)
})
