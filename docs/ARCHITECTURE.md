# Architecture

Trophy Lists is a small single-page app, so its architecture is deliberately light: it uses the ideas of Clean Architecture (dependencies point inwards, business rules know nothing about frameworks), without the ceremony.

## Layers

```
src/
├── main.tsx            Entry point: fonts, global styles, providers
├── App.tsx             Page layout and which dialog is open
├── styles.css          All styling; design tokens in :root
│
├── components/         React components. Render UI and call commands
├── hooks/              Reusable stateful UI behaviour (file drops, poster rendering, share links)
├── state/              App state: actions, reducer, store provider and command hooks
├── poster/             Canvas poster renderer, split by poster section
├── services/           Adapters to the outside world: localStorage, URL share codes, RAWG, files, images, ids
├── domain/             Pure business rules: types, templates, statuses, list operations, import validation
└── utils/              Generic helpers with no knowledge of the app (guards, errors, text, math)
```

### The dependency rule

Each layer may import only from the layers below it:

| Layer | May import from |
| --- | --- |
| `components/`, `hooks/`, `App.tsx` | everything below |
| `state/` | `domain`, `services`, `utils` |
| `poster/` | `domain`, `services`, `utils` |
| `services/` | `domain`, `utils` |
| `domain/` | `utils` |
| `utils/` | nothing in the app |

`no-restricted-imports` rules in [`.oxlintrc.json`](../.oxlintrc.json) enforce this, so `npm run lint` fails when a layer reaches outwards. For example, `domain/` may not import React, and `services/` may not import `state/`.

### Why these boundaries

- **`domain/` is pure TypeScript.** It has no React, DOM, network, clock or randomness. "What counts as finished", "move an entry up", "validate an imported list" and "what a list's progress is" are plain functions with plain tests. Ids and timestamps come in as arguments.
- **`services/` hides browser APIs** behind small functions (`loadState`, `saveState`, `encodeShare`, `searchGames`, `loadImage`). Swapping localStorage for something else, or RAWG for another cover source, touches one file.
- **`poster/` only draws.** It reads domain data and theme config and never changes state.
- **`state/` is the single source of truth.** A reducer turns actions into new state by calling domain functions. Components never touch actions directly; they call named commands.

## Data flow

```
user input ─▶ component ─▶ command hook (useListCommands / useAppCommands)
                                   │  builds an action with fresh ids and the current time
                                   ▼
                              reducer ─▶ domain functions (pure) ─▶ new AppState
                                   │
              ┌────────────────────┴───────────────────┐
              ▼                                        ▼
   React re-renders components              StoreProvider saves the state
   (usePosterRenderer redraws the poster)   to localStorage (services/storage)
```

Untrusted data from storage, imports, share links and RAWG always passes through `domain/import.ts` before it reaches the state.

## Design patterns in use

| Pattern | Where | Why |
| --- | --- | --- |
| **Reducer + Command (action creators)** | `state/actions.ts`, `state/reducer.ts` | Every state change is a named, serialisable action. The reducer stays pure, because action creators inject ids and time. |
| **Facade** | `state/store.tsx` (`useListCommands`, `useAppCommands`) | Components call `commands.moveEntry(id, 1)` instead of knowing action shapes or `dispatch`. |
| **Provider / Dependency injection** | `StoreProvider`, `ToastProvider` | Shared state and services are injected through context instead of passed down through props. |
| **Registry (lookup table)** | `TEMPLATES`, `STATUSES`, `THEMES`, `SIZES`, `TILE_SHAPES` | Adding a template, status or theme is a data change, not new `if` branches. |
| **Strategy** | `poster/status-icons.ts` (`STATUS_ICONS`) | Each status has its own drawing function, picked from a map instead of a `switch`. |
| **Adapter** | `domain/import.ts` (PSNP+ gamelists), `services/rawg.ts` | Turns foreign formats into the app's own types at the boundary. |
| **Parameter object** | `poster/frame.ts` (`PosterFrame`) | Groups the canvas, theme, scale and padding that every drawing function needs, so functions take a few arguments instead of seven. |
| **Custom hooks** | `hooks/` | Reusable stateful behaviour (file dropping, debounced rendering, share-link import) is kept out of components. |

## Poster rendering

`poster/render.ts` sets up the canvas and draws the poster sections in order:

1. `background.ts`: gradient, glows and dot texture
2. `header.ts`: kicker, title, subtitle, progress bar and status chips
3. `footer.ts`: author and date line
4. `grid.ts`: picks the best grid (`layout.ts`), then draws every tile (`tile.ts`)

All sizes are multiplied by `frame.unit`, which is 1 at 1080px, so one design scales to every poster size. Rendering is async because covers load first. `isStale()` lets a newer render cancel an older one.

## Persistence and sharing

- **localStorage:** the whole `AppState` is saved under `trophy-lists:v1` on every change. This key and the JSON shape are a public contract; see the data-compatibility rules in [AGENTS.md](../AGENTS.md).
- **Share links:** `#share=<format><data>`. The format character is `z` for deflate-raw (`CompressionStream`) or `j` for plain JSON, followed by base64url data. Uploaded (`data:`) covers are left out to keep links short.
- **Backups:** `{ app: 'trophy-lists', version: 1, lists: [...] }`. A single exported list is the bare `GameList` JSON.

## Deployment

- `ci.yml` runs lint, type-check, tests and a build on every PR and on every push to `main`.
- `deploy.yml` builds `main` and publishes `dist/` to the `gh-pages` branch, which GitHub Pages serves.
- `preview.yml` publishes each PR to `/pr-preview/pr-<number>/` and comments the link.
- Vite builds with relative paths (`base: './'`), so the same build works from any sub-folder.
