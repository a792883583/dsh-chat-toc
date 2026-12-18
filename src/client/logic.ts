/** DOM 无关的纯逻辑：轮次日志解析、预览合并、目录过滤与 Markdown 导出。 */

export type TurnContent = { prompt: string; response: string }

export type TocFilter = 'all' | 'code' | 'tool'

export interface TocItemLike {
  key: string
  kind: string
  text: string
  tag?: 'code' | 'tool' | 'error'
  preview?: string
}

export interface ChatOutlineEntry {
  user: boolean
  text: string
}

/** 取 content 数组中的纯文本，跳过 tool-call 等非文本块。 */
export function textOf(content: unknown): string {
  if (!Array.isArray(content)) return ''
  const parts: string[] = []
  for (const part of content) {
    const p = part as { type?: string; text?: unknown }
    if (p?.type === 'text' && typeof p.text === 'string' && p.text.trim() !== '') parts.push(p.text.trim())
  }
  return parts.join(' ').trim()
}

/** 从 aria-label 末尾取轮次数字，未命中返回 0。 */
export function parseTurnFromAriaLabel(label: string | null | undefined): number {
  if (label == null) return 0
  const m = label.match(/(\d+)(?!.*\d)/)
  return m === null ? 0 : Number(m[1])
}

/** 把 session 日志记录解析为「轮次 → 提问/回复」。 */
export function parseTurns(records: unknown[]): Map<number, TurnContent> {
  const map = new Map<number, TurnContent>()
  const pending = new Map<number, string[]>()
  const pendingOrder: number[] = []
  let lastTurn = 0

  const takePending = (t: number): string => {
    const queue = pending.get(t)
    if (queue === undefined || queue.length === 0) return ''
    const joined = queue.join('\n')
    pending.set(t, [])
    return joined
  }

  for (const raw of records) {
    const ev = (raw as { event?: { type?: string; data?: Record<string, unknown> } })?.event
    if (ev?.type === undefined) continue
    const d = ev.data ?? {}
    if (ev.type === 'turn/start') {
      if (typeof d.turn === 'number') lastTurn = d.turn
      continue
    }
    if (ev.type === 'user/message') {
      const text = textOf(d.content)
      if (text === '') continue
      const t = typeof d.turn === 'number' ? d.turn : lastTurn
      if (t === 0) continue
      const queue = pending.get(t) ?? []
      queue.push(text)
      pending.set(t, queue)
      if (!pendingOrder.includes(t)) pendingOrder.push(t)
      continue
    }
    if (ev.type === 'assistant/message') {
      const t = typeof d.turn === 'number' ? d.turn : lastTurn
      if (t === 0) continue
      const text = textOf((d.message as { content?: unknown })?.content)
      if (text === '') continue
      const cur = map.get(t) ?? { prompt: '', response: '' }
      if (cur.prompt === '') cur.prompt = takePending(t)
      cur.response = cur.response === '' ? text : `${cur.response} ${text}`
      map.set(t, cur)
      lastTurn = t
    }
  }
  // 兜底：把没等到助手回复的 user 文本也落到轮次上。
  for (const t of pendingOrder) {
    const queue = pending.get(t)
    if (queue !== undefined && queue.length > 0 && !map.has(t)) {
      map.set(t, { prompt: queue.join('\n'), response: '' })
    }
  }
  return map
}

/** 从 location 取会话 id，取不到时回退到 default-session。 */
export function sessionIdFromLocation(location: { pathname: string; hash: string; href: string }): string {
  const match = location.pathname.match(/\/session\/([^/]+)/) ||
    location.hash.match(/session\/([^/]+)/) ||
    location.href.match(/session-([a-zA-Z0-9_-]+)/)
  return match ? match[1] : 'default-session'
}

/** 按「日志 → DOM → 官方预览 → 流式增量」逐字段合并预览内容。 */
export function pickTurnPreview(
  logged: Partial<TurnContent> | undefined,
  dom: { promptText: string; responseText: string } | undefined,
  official: Partial<TurnContent>,
  streaming: string,
): TurnContent | null {
  const prompt = logged?.prompt || dom?.promptText || official.prompt || ''
  const response = logged?.response || dom?.responseText || official.response || streaming
  if (prompt === '' && response === '') return null
  return { prompt, response }
}

/** 生成顶栏「复制大纲」的 Markdown（序号沿用原始行号）。 */
export function buildChatOutlineMarkdown(entries: readonly ChatOutlineEntry[]): string {
  const lines: string[] = []
  entries.forEach((entry, index) => {
    if (!entry.text) return
    const role = entry.user ? '👤 User' : '🤖 Assistant'
    lines.push(`${index + 1}. **${role}**: ${entry.text}`)
  })
  return `# 对话结构大纲\n\n共 ${lines.length} 轮消息：\n\n${lines.join('\n')}\n`
}

/** 按收藏、类型与关键词过滤目录条目。 */
export function filterTocItems<T extends TocItemLike>(
  items: T[],
  options: { starOnly: boolean; typeFilter: TocFilter; query: string; starred: ReadonlySet<string> },
): T[] {
  let list = items
  if (options.starOnly) {
    list = list.filter((it) => options.starred.has(it.key))
  }
  if (options.typeFilter === 'code') {
    list = list.filter(
      (it) => it.tag === 'code' || Boolean(it.preview && /```|function|import|class|const|let|var|def\s/i.test(it.preview)),
    )
  } else if (options.typeFilter === 'tool') {
    list = list.filter(
      (it) => it.tag === 'tool' || Boolean(it.preview && /\[tool|工具调用|tool call/i.test(it.preview)),
    )
  }
  if (options.query.trim()) {
    const q = options.query.trim().toLowerCase()
    list = list.filter((it) => it.text.toLowerCase().includes(q) || (it.preview ?? '').toLowerCase().includes(q))
  }
  return list
}

/** 生成目录面板「复制大纲」的 Markdown。 */
export function buildTocMarkdown(
  items: readonly Pick<TocItemLike, 'key' | 'kind' | 'text'>[],
  starred: ReadonlySet<string>,
): string {
  const lines = items.map((item, idx) => {
    const role = item.kind === 'user' ? '👤 User' : item.kind === 'assistant' ? '🤖 Assistant' : '💬 Message'
    const star = starred.has(item.key) ? ' ⭐' : ''
    return `${idx + 1}. **${role}**${star}: ${item.text || item.key}`
  })
  return `# 对话大纲目录\n\n共 ${items.length} 条记录：\n\n${lines.join('\n')}\n`
}

/** 预览卡相对 TurnRail 的位置：0.3 起轨道在左侧，旧版在右侧，按轨道中心落在视口哪半边决定。 */
export interface PreviewCardPlacement { top: number; right: number | null; left: number | null }
export function cardPlacementForRail(rail: { left: number; right: number; width: number }, viewportWidth: number, top: number): PreviewCardPlacement {
  const onRight = rail.left + rail.width / 2 >= viewportWidth / 2
  return {
    top,
    right: onRight ? viewportWidth - rail.left + 12 : null,
    left: onRight ? null : rail.right + 10,
  }
}
