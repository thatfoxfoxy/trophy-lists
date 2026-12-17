# AGENTS.md

Guidelines for AI coding agents (Claude Code, Copilot, Codex, Cursor, …) and humans working on this repository. Read this file and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) before changing code, and follow them so every change looks like it was written by the same careful engineer.

## Project

**Trophy Lists** is a static web app for trophy hunters: people build game lists (A–Z challenge, year in review, hall of fame, backlog, custom) and turn them into posters they can download and share.

- React 19 + TypeScript (strict) + Vite. Posters are drawn on a `<canvas>`.
- No backend. Data lives in the browser's `localStorage`; sharing works through compressed data in the URL hash.
- Hosted for free on GitHub Pages: https://thatfoxfoxy.github.io/trophy-lists/

## Commands

```bash
npm install          # once
npm run dev          # dev server with hot reload
npm run lint         # oxlint, includes the architecture import rules
npm run typecheck    # tsc -b
npm test             # vitest run
npm run build        # type-check and build into dist/
```

**Definition of done:** `npm run lint`, `npm run typecheck`, `npm test` and `npm run build` all pass, with no new warnings. For UI changes, also check the page in a browser, at desktop and at mobile width (375px).

## Architecture in one minute

The code is split into layers. Imports may only point **inwards**, and `npm run lint` enforces this:

```
components/ hooks/   React UI                      → may use everything below
state/               reducer, actions, store hooks  → domain, services, utils
poster/              canvas renderer                → domain, services, utils
services/            browser and network adapters   → domain, utils
domain/              pure business rules and types  → utils only
utils/               generic helpers, no app knowledge
```

- **`domain/` is pure.** It has no React, DOM, `fetch`, `localStorage`, `Date.now()` or random ids, so the core rules are trivial to test. Time and ids are passed in, or come from small factory functions in `services/`.
- **Side effects live at the edges**, in `services/` (storage, network, files, share links) and in hooks.
- **Components never build reducer actions.** They call named commands from the store hooks (`useListCommands`, `useAppCommands`).

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the full picture, the data flow and the design patterns in use.

## Clean code rules

**Naming**
- Use names that say what something is or does. No abbreviations except well-known ones (`id`, `url`, `ctx` for a canvas context).
- Functions are verbs (`createList`, `moveEntry`). Booleans read as questions (`isFinished`, `hasNumberSlot`).
- Constants are `UPPER_SNAKE_CASE`. Components and types are `PascalCase`. Everything else is `camelCase`.
- Files are named after their main export: `ListEditor.tsx` for components, `kebab-case.ts` for other modules.

**Functions and modules**
- One responsibility per function and per module. If you need "and" to describe it, split it.
- Keep functions short (roughly under 30 lines) with at most 3 positional parameters. Use a parameter object beyond that.
- No magic numbers or strings: name them as constants next to where they are used, or in the module's config.
- Don't repeat knowledge (DRY). A rule such as "an entry counts as filled when it has a title" lives in exactly one domain function.
- Don't build for imagined futures (KISS, YAGNI). Add a pattern or abstraction only when it removes real duplication or coupling.

**TypeScript**
- Strict mode. No `any`, and no `as` casts on untrusted data: validate it with a type guard from `utils/guards.ts` instead.
- Use non-null `!` only where the DOM guarantees the value (for example the `#root` element).
- Use union types and `Record<Id, Config>` registries instead of scattered string checks.
- Use named exports only.

**React**
- Write function components and hooks only. Props types are named `ComponentNameProps`.
- Components render; they do not hold business rules. Move logic into `domain/` (pure), a hook (stateful), or a service (side effects).
- Keep effects for synchronising with the outside world. Derive values during render instead of storing them in state.
- Callbacks passed to memoised children must be stable (`useCallback`, or the stable command hooks).
- Use accessible markup: real `<button>`s, labelled inputs, and `aria-label` on icon-only buttons.

**Comments**
- Explain **why**, not what. Give exported functions with non-obvious behaviour a short JSDoc comment.
- Don't leave commented-out code or TODOs without an issue link.

**Errors**
- Turn unknown errors into text with `errorMessage(err)` from `utils/errors.ts`.
- Show users a short, plain-English toast that says what to do next. Log the technical details with `console.error`.

**Styling**
- Use plain CSS in `src/styles.css`, with design tokens as CSS custom properties in `:root`.
- Reuse the existing classes (`btn`, `field`, `hint`, `panel`, …) before adding new ones.

**Copy**
- Use plain, friendly English in sentence case (headings and buttons too). Avoid em dashes in UI text.

## Data compatibility (do not break)

Saved lists, backup files and share links are a contract with existing users:

- The storage key `trophy-lists:v1` and the `GameList` / `Entry` JSON shape must stay readable. Add only optional fields. If a breaking change is ever needed, add a migration in `domain/import.ts`.
- Every value from outside the app (storage, imports, share links, RAWG) goes through the validators in `domain/import.ts` before use.
- Covers may only be `http(s)://` URLs or `data:image/` URLs.

## Tests

- Use Vitest. Put tests next to the code as `name.test.ts`.
- Cover every domain rule and the reducer. Test behaviour through public functions, not internals.
- When fixing a bug, first add a test that fails without the fix.

## Git and pull requests

- Branch from `main` with a prefix: `feature/…`, `fix/…`, `refactor/…`, `docs/…` or `chore/…`.
- Commit messages: an imperative summary line of 72 characters or fewer ("Add 0–9 slot to A–Z lists"), then a blank line and the *why*.
- Commit only with the repository's GitHub no-reply identity (`ThatFoxFoxy <370440696+thatfoxfoxy@users.noreply.github.com>`, set in the local git config). Never put a personal name or email in commits, files or PRs.
- Every change goes through a pull request with a description (Why / What changes / Testing). CI must pass, and the PR preview link must work.
- PRs are squash-merged by the maintainer. Agents never merge without explicit permission.
- Never commit secrets. The RAWG API key is entered by each user and stays in their browser.
