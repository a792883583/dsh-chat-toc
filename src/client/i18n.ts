/**
 * 三语文案（中 / 英 / 西）。语言自动检测：优先跟随 DSH 平台语言（zh → 简体中文），
 * 其次浏览器语言（es → 西班牙语），其余默认简体中文。
 * @module dsh-chat-toc/client/i18n
 */

import { useSyncExternalStore } from 'react'

export type Lang = 'zh' | 'en' | 'es'

type Dict = Record<string, string>

export const DICTS: Record<Lang, Dict> = {
  zh: {
    'card.notLoaded': '该轮对话尚未加载',
    'card.notLoadedHint': '向下滚动或点击该刻度即可加载',
    'toc.title': '对话目录',
    'toc.empty': '暂无对话消息',
    'toc.search': '搜索消息…',
    'toc.starOnly': '仅看收藏',
    'toc.starAdd': '收藏此消息',
    'toc.starRemove': '取消收藏',
    'toc.starEmpty': '暂无收藏消息',
    'toc.export': '复制对话大纲为 Markdown',
    'toc.exported': '已复制',
    'toc.searchEmpty': '无匹配消息',
    'toc.jump': '跳转到此消息',
    'toc.pin': '固定展开',
    'toc.unpin': '解除固定',
    'toc.shortcut': '快捷键：Cmd/Ctrl + Shift + O',
    'toc.filter.all': '全部',
    'toc.filter.code': '仅代码 💻',
    'toc.filter.tool': '仅工具 ⚙️',
    'menu.search': '搜索对话内容…',
    'menu.searchPlaceholder': '搜索本页对话…（Enter 深度回溯）',
    'menu.searchDeep': '正在深度回溯历史对话…',
    'menu.searchFound': '已定位到匹配项',
    'menu.searchNotFound': '未在历史对话中找到',
    'menu.star': '仅高亮已收藏轮次',
    'menu.starActive': '✓ 仅高亮已收藏轮次（点击取消）',
    'menu.code': '仅高亮代码 / 工具轮次',
    'menu.codeActive': '✓ 仅高亮代码 / 工具轮次（点击取消）',
    'menu.export': '复制对话大纲为 Markdown',
  },
  en: {
    'card.notLoaded': 'This turn is not loaded yet',
    'card.notLoadedHint': 'Scroll or click the mark to load it',
    'toc.title': 'Table of contents',
    'toc.empty': 'No messages yet',
    'toc.search': 'Search messages…',
    'toc.starOnly': 'Starred only',
    'toc.starAdd': 'Star this message',
    'toc.starRemove': 'Unstar',
    'toc.starEmpty': 'No starred messages',
    'toc.export': 'Copy outline as Markdown',
    'toc.exported': 'Copied',
    'toc.searchEmpty': 'No matches',
    'toc.jump': 'Jump to this message',
    'toc.pin': 'Pin open',
    'toc.unpin': 'Unpin',
    'toc.shortcut': 'Shortcut: Cmd/Ctrl + Shift + O',
    'toc.filter.all': 'All',
    'toc.filter.code': 'Code 💻',
    'toc.filter.tool': 'Tools ⚙️',
    'menu.search': 'Search this conversation…',
    'menu.searchPlaceholder': 'Search messages… (Enter: deep history)',
    'menu.searchDeep': 'Searching earlier history…',
    'menu.searchFound': 'Match located',
    'menu.searchNotFound': 'Not found in earlier history',
    'menu.star': 'Highlight starred turns only',
    'menu.starActive': '✓ Highlight starred turns only (click to clear)',
    'menu.code': 'Highlight code / tool turns only',
    'menu.codeActive': '✓ Highlight code / tool turns only (click to clear)',
    'menu.export': 'Copy conversation outline as Markdown',
  },
  es: {
    'card.notLoaded': 'Este turno aún no está cargado',
    'card.notLoadedHint': 'Desplázate o haz clic en la marca para cargarlo',
    'toc.title': 'Índice de la conversación',
    'toc.empty': 'Aún no hay mensajes',
    'toc.search': 'Buscar mensajes…',
    'toc.starOnly': 'Solo destacados',
    'toc.starAdd': 'Destacar mensaje',
    'toc.starRemove': 'Quitar destacado',
    'toc.starEmpty': 'Sin mensajes destacados',
    'toc.export': 'Copiar índice como Markdown',
    'toc.exported': 'Copiado',
    'toc.searchEmpty': 'Sin resultados',
    'toc.jump': 'Ir a este mensaje',
    'toc.pin': 'Fijar panel',
    'toc.unpin': 'Desfijar panel',
    'toc.shortcut': 'Atajo: Cmd/Ctrl + Shift + O',
    'toc.filter.all': 'Todos',
    'toc.filter.code': 'Código 💻',
    'toc.filter.tool': 'Herramientas ⚙️',
    'menu.search': 'Buscar en esta conversación…',
    'menu.searchPlaceholder': 'Buscar mensajes… (Enter: historial profundo)',
    'menu.searchDeep': 'Buscando en el historial…',
    'menu.searchFound': 'Coincidencia encontrada',
    'menu.searchNotFound': 'No se encontró en el historial',
    'menu.star': 'Resaltar solo turnos destacados',
    'menu.starActive': '✓ Solo turnos destacados (clic para quitar)',
    'menu.code': 'Resaltar solo turnos de código / herramientas',
    'menu.codeActive': '✓ Solo turnos de código / herramientas (clic para quitar)',
    'menu.export': 'Copiar índice de conversación como Markdown',
  },
}

/** 平台 locale 服务的结构面孔（见 index.ts）。 */
interface LocaleService {
  getLocale(): { active: string }
  subscribe(fn: () => void): () => void
}

let locale: LocaleService | null = null
let lang: Lang = 'zh'
let revision = 0
const listeners = new Set<() => void>()

function notify(): void {
  revision += 1
  for (const fn of listeners) fn()
}

/** 按平台语言与浏览器语言解析界面语言。 */
export function resolveLang(active: string | undefined, navLanguage: string): Lang {
  if (active === 'zh') return 'zh'
  const nav = navLanguage.toLowerCase()
  if (nav.startsWith('es')) return 'es'
  if (active === 'en') return 'en'
  if (nav.startsWith('zh')) return 'zh'
  return 'zh'
}

function detectLang(): Lang {
  return resolveLang(locale?.getLocale().active, navigator.language || '')
}

/** 接入平台 locale 服务；从 client 入口调用一次。 */
export function initI18n(service: LocaleService): void {
  if (locale === service) return
  locale = service
  lang = detectLang()
  service.subscribe(() => {
    const next = detectLang()
    if (next !== lang) {
      lang = next
      notify()
    }
  })
}

const subscribe = (fn: () => void): (() => void) => {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

const getSnapshot = (): number => revision

/** 翻译；缺失的 key 回退到中文。 */
export function t(key: string): string {
  return DICTS[lang][key] ?? DICTS.zh[key] ?? key
}

/** React hook：语言切换时触发重渲染；返回的 t() 为模块级稳定引用。 */
export function useT(): (key: string) => string {
  useSyncExternalStore(subscribe, getSnapshot)
  return t
}
