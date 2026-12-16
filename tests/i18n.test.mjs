import test from 'node:test'
import assert from 'node:assert/strict'
import { DICTS, resolveLang } from '../src/client/i18n.ts'

let freshCount = 0
const importI18n = () => import(`../src/client/i18n.ts?case=${++freshCount}`)

const withNavigatorLanguage = async (language, fn) => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  Object.defineProperty(globalThis, 'navigator', { value: { language }, configurable: true })
  try {
    return await fn()
  } finally {
    if (previous !== undefined) Object.defineProperty(globalThis, 'navigator', previous)
    else delete globalThis.navigator
  }
}

const placeholders = (text) => [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort()

test('i18n dictionaries: zh/en/es share the same keys and non-empty strings', () => {
  const languages = Object.keys(DICTS).sort()
  assert.deepEqual(languages, ['en', 'es', 'zh'])
  const zhKeys = Object.keys(DICTS.zh).sort()
  assert.ok(zhKeys.includes('card.notLoaded'))
  assert.ok(zhKeys.includes('toc.title'))
  assert.ok(zhKeys.includes('toc.filter.all'))
  for (const language of languages) {
    assert.deepEqual(Object.keys(DICTS[language]).sort(), zhKeys, language)
    for (const key of zhKeys) {
      assert.equal(typeof DICTS[language][key], 'string', `${language}:${key}`)
      assert.notEqual(DICTS[language][key].trim(), '', `${language}:${key}`)
    }
  }
})

test('i18n dictionaries: placeholders match across all languages', () => {
  const keys = Object.keys(DICTS.zh)
  for (const key of keys) {
    const expected = placeholders(DICTS.zh[key])
    assert.deepEqual(placeholders(DICTS.en[key]), expected, `en:${key}`)
    assert.deepEqual(placeholders(DICTS.es[key]), expected, `es:${key}`)
  }
})

test('resolveLang: follows the documented precedence', () => {
  assert.equal(resolveLang('zh', 'es-MX'), 'zh')
  assert.equal(resolveLang('en', 'es-ES'), 'es')
  assert.equal(resolveLang('en', 'en-US'), 'en')
  assert.equal(resolveLang(undefined, 'zh-CN'), 'zh')
  assert.equal(resolveLang(undefined, 'fr-FR'), 'zh')
  assert.equal(resolveLang('zh', 'en-US'), 'zh')
})

test('t and initI18n: switches language when the locale service notifies', async () => {
  await withNavigatorLanguage('en-US', async () => {
    const mod = await importI18n()
    let active = 'en'
    const listeners = []
    let subscribeCalls = 0
    const service = {
      getLocale: () => ({ active }),
      subscribe(fn) {
        subscribeCalls += 1
        listeners.push(fn)
        return () => {}
      },
    }

    mod.initI18n(service)
    assert.equal(mod.t('toc.title'), DICTS.en['toc.title'])
    active = 'zh'
    for (const listener of listeners) listener()
    assert.equal(mod.t('toc.title'), DICTS.zh['toc.title'])

    mod.initI18n(service)
    assert.equal(subscribeCalls, 1)
    assert.equal(mod.t('nonexistent.key'), 'nonexistent.key')
  })
})

test('initI18n: Spanish browser language selects es when the platform locale is en', async () => {
  await withNavigatorLanguage('es-ES', async () => {
    const mod = await importI18n()
    const service = { getLocale: () => ({ active: 'en' }), subscribe: () => () => {} }
    mod.initI18n(service)
    assert.equal(mod.t('toc.title'), DICTS.es['toc.title'])
    assert.equal(mod.t('toc.exported'), DICTS.es['toc.exported'])
  })
})

test('t without initI18n: defaults to Chinese dictionary and falls back to the key', async () => {
  await withNavigatorLanguage('en-US', async () => {
    const mod = await importI18n()
    assert.equal(mod.t('toc.title'), DICTS.zh['toc.title'])
    assert.equal(mod.t('missing.key'), 'missing.key')
  })
})
