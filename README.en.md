# dsh-chat-toc (DSH Chat Outline & Native Turn Rail Enhancer)

[中文说明](./README.md) · [Documentación en Español](./README.es.md)

A native conversation navigation and table-of-contents enhancer for the DSH Web GUI: **deeply supercharges the official native Turn Rail** without adding redundant parallel tracks. Provides dual-layer preview popovers (User prompt + AI response), one-click bookmarks with golden glowing highlights, session-scoped persistent storage, and an ultra-clean inline top toolbar (Search / Starred filter / Markdown export).

## Features

- **100% Native Fusion & Zero Redundancy**:
  - Eliminates secondary side-by-side indicator tracks to preserve clean UI breathing room.
  - Directly attaches to DSH's native Turn Rail, transforming the minimal map into a flagship navigation experience.

- **Stable Hover Popovers (No Unexpected Dismissal)**:
  - **Dual Content Display**: Hovering any native rail mark reveals a clean preview card displaying both the **👤 User prompt** and **🤖 AI core response**.
  - **300ms Hover Bridge**: Keeps the card stably visible while moving the cursor leftward from the rail into the card, allowing smooth text selection and interaction without flashing dismissals.
  - **In-Card Actions (⭐ Bookmark & 📋 Copy)**: Directly embeds action buttons at the bottom of the card to star the conversation turn or copy the complete prompt and response.

- **Session-Scoped Persistent Storage**:
  - Scoped by stable **Session ID + message unique anchor keys (`chatAnchorKey`)**.
  - Survives page refreshes and browser restarts without losing any starred marks; clears only when the session is archived or deleted.

- **Native DSH 0.3+ "More actions" menu integration (automatic legacy fallback)**:
  - When the official More actions menu is available, every capability lives there: **Search this conversation… / Highlight starred turns only / Highlight code or tool turns only / Copy conversation outline as Markdown**. Nothing is injected into the top bar; item labels reflect the current filter state and a second click clears it.
  - On older DSH builds without that menu, the original inline top-right toolbar is kept with the same capabilities. Both paths only render on an actual conversation page — never on the Plugins or Connectors pages.
  - **🔍 Instant & deep session search**: open the search bar to highlight matches on screen; press Enter to walk older history through the official "Load earlier" action.
  - **⭐ Starred-only / 💻 code & tool filter**: only matching rail marks stay highlighted (starred marks become 22px gold bars); **📋 copy the Markdown outline** in one click.

- **DSH 0.3.0-rc.4 layout compatibility**:
  - The preview popover now follows the real TurnRail position: to the right of the rail in the new left-side layout and to the left of it in the legacy right-side layout, so it is never clipped or covering the sidebar.
  - Hot reload releases the previous plugin instance and prunes orphaned preview cards/capsules, preventing duplicate popovers.

- **Multilingual & Theme Adaptive**:
  - Automatically reactive to DSH Web language settings (Chinese / English / Spanish).
  - 100% compatible with both Light and Dark DSH themes.

## Screenshots

**1. Hover Card (Prompt + AI Response Preview with Inlined Star/Copy actions, and the Inline Top Toolbar):**

![Hover Card Preview](docs/toc-pop.png?v=0.4.10)

**2. Starred Filter Active (Starred marks shine in golden glow, non-starred marks dim down):**

![Rail Marks Highlight](docs/toc-bar.png?v=0.4.10)

## Requirements

- **Minimum version: DSH host ≥ `0.1.5-rc.2`** (`@deepseek-ai/dsh-client-runtime` / `dsh-client-locale` / `dsh-client-ui-chat` ≥ `0.1.5-rc.2`). `peerDependencies` declares `>=0.1.5-rc.2 <0.3.0`.
  This plugin relies on the following official DOM contracts, all of which exist only from `0.1.5-rc.2` onward:
  - `data-chat-flow-kind` / `data-chat-turn` / `data-chat-anchor-key` (authoritative turn and row markers)
  - the `data-chat-flow-kind="text"` vs `"reasoning"` distinction (to take the **answer body** and skip reasoning)
  - the turn number inside each mark's `aria-label` (`chat.turnNavigation.jump`)
  - `*_bubble` / `*_previewPrompt` / `*_previewResponse` (prompt text and the official-preview fallback)
- **Verified on**: `0.1.5-rc.2`, `0.1.6-alpha.1/2`, and **`0.2.0-rc.1`** (current latest).
- **Compatible with the breaking `0.2.0-rc.1` redesign**: that release **removed the `markPosition` class** and switched the rail to **virtualized rendering**. This plugin now anchors on the **mark button itself**, which works across both generations, and re-reads the DOM every time instead of caching mark element references.
- **How it hooks in**: it keys off official **data attributes** (`data-chat-*`) and `aria-label` rather than fragile CSS-Module hashes, using "hash prefix + underscore" class substrings only where genuinely necessary.
- **Dependencies**: a pure client-side enhancement. No other plugins, no host-side service, no extra configuration.

## Installation

```sh
dsh plugin --profile web add dsh-chat-toc
```

After updating, refresh your `dsh web` browser tab to enjoy the upgraded experience.

## Development & tests

```sh
npm ci
npm run typecheck
npm test
```

`npm test` builds then runs 27 tests with Node's built-in test runner: `tests/logic.test.mjs` (turn parsing from aria-label, session log → turns, preview merging, Markdown outline), `toc-model.test.mjs` (TOC model filtering / ordering), `i18n.test.mjs` (trilingual dictionaries and language resolution), `build-smoke.test.mjs` (host/client bundles load; `apply` injects styles, registers slots and cleans up under a minimal fake DOM). Pure functions live in `src/client/logic.ts` and tests import the real implementation. CI: `.github/workflows/test.yml`.


## Feedback

Found a bug or have a suggestion? Feel free to open an issue on [GitHub Issues](https://github.com/a792883583/dsh-chat-toc/issues).

## License

MIT
