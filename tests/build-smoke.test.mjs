import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import * as React from 'react'
import * as jsxRuntime from 'react/jsx-runtime'

const root = fileURLToPath(new URL('..', import.meta.url))
const clientPath = `${root}/lib/client.js`
const hostPath = `${root}/lib/index.js`
const allowedModules = { react: React, 'react/jsx-runtime': jsxRuntime }
let bundleSequence = 0

const assertBuilt = () => {
  assert.ok(existsSync(clientPath), 'lib/client.js is missing; run npm run build first')
  assert.ok(existsSync(hostPath), 'lib/index.js is missing; run npm run build first')
}

async function loadClientBundle() {
  assertBuilt()
  const definitions = []
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'window')
  globalThis.window = { __ModuleLoader__: { load(def) { definitions.push(def) } } }
  try {
    const url = pathToFileURL(clientPath)
    url.searchParams.set('run', String(++bundleSequence))
    await import(url.href)
  } finally {
    if (previous !== undefined) Object.defineProperty(globalThis, 'window', previous)
    else delete globalThis.window
  }
  assert.equal(definitions.length, 1, 'lib/client.js must call __ModuleLoader__.load exactly once')
  return definitions[0]
}

const requirePlatform = (requested) => (id) => {
  requested.push(id)
  assert.ok(Object.hasOwn(allowedModules, id), `unexpected external module: ${id}`)
  return allowedModules[id]
}

test('host entry: exports a cordis plugin shape and can be imported', async () => {
  assertBuilt()
  const mod = await import(pathToFileURL(hostPath).href)
  assert.equal(typeof mod.apply, 'function')
  assert.ok(Array.isArray(mod.inject))
  assert.deepEqual(mod.inject, [])
  assert.equal(mod.default.apply, mod.apply)
  assert.deepEqual(mod.default.inject, mod.inject)
  assert.equal(mod.apply(), undefined)
})

test('client bundle: __ModuleLoader__ receives a factory returning { apply, inject }', async () => {
  const definition = await loadClientBundle()
  assert.equal(definition.id, 'dsh-chat-toc')
  assert.equal(typeof definition.factory, 'function')

  const requested = []
  const plugin = definition.factory(requirePlatform(requested))
  assert.equal(typeof plugin.apply, 'function')
  assert.ok(Array.isArray(plugin.inject))
  assert.deepEqual(plugin.inject, ['locale', 'remote', 'remote.session', 'sessions', 'slots'])
  assert.equal(typeof plugin.default.apply, 'function')
  assert.equal(plugin.default.apply, plugin.apply)
  assert.ok(requested.every((id) => Object.hasOwn(allowedModules, id)))
})

test('client apply: injects style, registers the probe, and cleans up listeners and timers', async () => {
  const definition = await loadClientBundle()
  const requested = []
  const plugin = definition.factory(requirePlatform(requested))
  const previousWindow = Object.getOwnPropertyDescriptor(globalThis, 'window')
  const previousDocument = Object.getOwnPropertyDescriptor(globalThis, 'document')

  const appendedStyles = []
  const document = {
    head: { appendChild(node) { appendedStyles.push(node) } },
    createElement(tag) { return { tagName: tag, dataset: {}, style: {}, textContent: '' } },
    querySelector() { return null },
    querySelectorAll() { return [] },
  }
  const intervals = new Map()
  const listeners = new Map()
  let nextIntervalId = 1
  const window = {
    location: { pathname: '/', hash: '', href: 'http://localhost/' },
    innerWidth: 1200,
    addEventListener(type, handler) { listeners.set(type, handler) },
    removeEventListener(type, handler) {
      if (listeners.get(type) === handler) listeners.delete(type)
    },
    setInterval(handler, ms) {
      const id = nextIntervalId++
      intervals.set(id, { handler, ms })
      return id
    },
    clearInterval(id) { intervals.delete(id) },
    setTimeout() { return 0 },
    clearTimeout() {},
    localStorage: { getItem() { return null }, setItem() {} },
  }

  globalThis.window = window
  globalThis.document = document
  try {
    let effectFn
    let effectName
    const injectCalls = []
    const slotChannels = []
    const registrations = []
    const ctx = {
      effect(fn, name) { effectFn = fn; effectName = name },
      inject(names, fn) {
        injectCalls.push(names)
        fn({
          slots: {
            inject(name, callback) {
              slotChannels.push(name)
              callback()
            },
            register(options, component) { registrations.push({ options, component }) },
          },
        })
      },
    }

    assert.equal(plugin.apply(ctx), undefined)
    assert.equal(typeof effectFn, 'function')
    assert.equal(effectName, 'dsh-chat-toc: native in-place augment')
    assert.deepEqual(injectCalls, [['slots']])
    assert.deepEqual(slotChannels, ['conversation.input.dock'])
    assert.equal(registrations.length, 1)
    assert.equal(registrations[0].options.name, 'conversation.input.dock')
    assert.equal(registrations[0].options.id, 'chat-toc-session-probe')
    assert.equal(registrations[0].options.order, 90)
    assert.equal(typeof registrations[0].component, 'function')

    assert.equal(appendedStyles.length, 1)
    assert.equal(appendedStyles[0].dataset.plugin, 'dsh-chat-toc-native')
    assert.match(appendedStyles[0].textContent, /\.dsh-enhanced-preview-card/)

    const cleanup = effectFn()
    assert.deepEqual(injectCalls, [['slots'], ['contextMenus']])
    assert.equal(typeof cleanup, 'function')
    assert.equal(listeners.has('mousemove'), true)
    assert.equal(intervals.size, 2)

    cleanup()
    assert.equal(listeners.size, 0)
    assert.equal(intervals.size, 0)
    // fallback path: inject returned no contextMenus in this scope, so capsule mode stays enabled
    assert.equal(typeof window.__dshChatTocDispose, 'undefined')
  } finally {
    if (previousWindow !== undefined) Object.defineProperty(globalThis, 'window', previousWindow)
    else delete globalThis.window
    if (previousDocument !== undefined) Object.defineProperty(globalThis, 'document', previousDocument)
    else delete globalThis.document
  }
})

test('client apply: DSH 0.3+ registers chat-toc actions in the native 更多操作 menu and disposes them', async () => {
  const definition = await loadClientBundle()
  const requested = []
  const plugin = definition.factory(requirePlatform(requested))
  const previousWindow = Object.getOwnPropertyDescriptor(globalThis, 'window')
  const previousDocument = Object.getOwnPropertyDescriptor(globalThis, 'document')

  const document = {
    head: { appendChild() {} },
    createElement(tag) { return { tagName: tag, dataset: {}, style: {}, textContent: '' } },
    body: { appendChild() {}, removeChild() {} },
    querySelector() { return null },
    querySelectorAll() { return [] },
  }
  const intervals = new Map()
  let nextIntervalId = 1
  const window = {
    location: { pathname: '/', hash: '', href: 'http://localhost/' },
    innerWidth: 1200,
    addEventListener() {},
    removeEventListener() {},
    setInterval(handler, ms) { const id = nextIntervalId++; intervals.set(id, { handler, ms }); return id },
    clearInterval(id) { intervals.delete(id) },
    setTimeout() { return 0 },
    clearTimeout() {},
    localStorage: { getItem() { return null }, setItem() {} },
  }
  globalThis.window = window
  globalThis.document = document
  try {
    let effectFn
    let menuRegistration
    let menuDisposed = false
    const ctx = {
      effect(fn) { effectFn = fn },
      inject(names, fn) {
        if (names[0] === 'slots') {
          fn({ slots: { inject(_name, callback) { callback() }, register() { return () => {} } } })
        }
        if (names[0] === 'contextMenus') {
          fn({ contextMenus: { register(input) { menuRegistration = input; return () => { menuDisposed = true } } } })
        }
      },
    }
    plugin.apply(ctx)
    const cleanup = effectFn()
    assert.ok(menuRegistration, 'contextMenus.register should be called')
    assert.equal(menuRegistration.id, 'chat-toc.actions')
    assert.equal(menuRegistration.target, 'sessionHeader')
    assert.equal(typeof menuRegistration.resolve, 'function')
    const items = menuRegistration.resolve({ sessionId: 's1' })
    assert.deepEqual(items.map((item) => item.id), ['chat-toc.search', 'chat-toc.star', 'chat-toc.code', 'chat-toc.export'])
    assert.equal(items[0].separatorBefore, true)
    assert.ok(items.every((item) => typeof item.label === 'string' && item.label.length > 0))

    items[1].run()
    const starred = menuRegistration.resolve({ sessionId: 's1' })[1]
    assert.match(starred.label, /取消/)
    starred.run()
    assert.doesNotMatch(menuRegistration.resolve({ sessionId: 's1' })[1].label, /取消/)
    items[2].run()
    assert.match(menuRegistration.resolve({ sessionId: 's1' })[2].label, /取消/)
    items[2].run()

    cleanup()
    assert.equal(menuDisposed, true)
    assert.equal(intervals.size, 0)
    assert.equal(window.__dshChatTocDispose, undefined)
  } finally {
    if (previousWindow !== undefined) Object.defineProperty(globalThis, 'window', previousWindow)
    else delete globalThis.window
    if (previousDocument !== undefined) Object.defineProperty(globalThis, 'document', previousDocument)
    else delete globalThis.document
  }
})
