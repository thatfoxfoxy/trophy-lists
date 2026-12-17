# 🏆 Trophy Lists

Create custom game lists and turn them into shareable posters. Made for trophy hunters.

- **List templates:** A–Z Challenge, Year in Review, Hall of Fame (ranked proudest platinums), Backlog Challenge, or a fully custom list.
- **Per game:** title, cover, status (Platinum / Completed / In progress / Planned), platform and date.
- **Covers:** search them (with a free [RAWG](https://rawg.io/apidocs) key), paste an image URL (PSNProfiles images work), or upload/drop your own.
- **Posters:** 6 themes, 5 sizes (Instagram portrait/square/story, 16:9, print A4), box-art/square/wide tiles, toggles for titles, badges, stats and dimming unfinished games. Downloads as PNG.
- **Sharing:** copy a share link (the list is compressed into the URL, no server needed), or export/import JSON.
- **PSNP+ import:** import a PSNP+ gamelist export (file or raw GitHub URL) to start from an existing list.

Everything runs in the browser. Lists are stored in `localStorage`, so there is no backend or account.

Built with [React](https://react.dev), [TypeScript](https://www.typescriptlang.org) and [Vite](https://vite.dev). Posters are drawn on a `<canvas>`.

## Development

Requires Node.js 22 or newer (CI uses the version in [`.nvmrc`](.nvmrc)).

```bash
npm install
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server with hot reload |
| `npm run build` | Type-check and build the site into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm test` | Run the unit tests ([Vitest](https://vitest.dev)) |
| `npm run lint` | Lint with [oxlint](https://oxc.rs) |
| `npm run typecheck` | Type-check without building |

## Host it on GitHub Pages (free)

Live at **https://thatfoxfoxy.github.io/trophy-lists/**.

- **Production:** every push to `main` is tested, built, and `dist/` is copied to the root of the `gh-pages` branch ([`deploy.yml`](.github/workflows/deploy.yml)).
- **PR previews:** every pull request is built and deployed to `/pr-preview/pr-<number>/` and a bot comments the link on the PR. The preview is removed when the PR closes ([`preview.yml`](.github/workflows/preview.yml)).
- **Checks:** every pull request runs lint, type-check, tests and a build ([`ci.yml`](.github/workflows/ci.yml)).
- GitHub Pages is set to **Settings → Pages → Deploy from a branch → `gh-pages` / root**.

To set this up in a fork: push to `main` once, then choose the `gh-pages` branch under Settings → Pages.

Vite builds with relative paths (`base: './'`), so the site works from a repository subpath, a preview folder, or a custom domain.

## Contributing

Open an issue with the **Feature idea** or **Bug report** template, then work on a branch and open a pull request. Check the preview link on the PR before merging.

## Project layout

```
src/
├── main.tsx      Entry point: fonts, styles, providers
├── App.tsx       Page layout and dialogs
├── components/   React components
├── hooks/        Reusable UI behaviour (poster rendering, file drops, cover search, share links)
├── state/        Actions, reducer and the store's command hooks
├── poster/       Canvas poster renderer
├── services/     Browser and network adapters (storage, share links, RAWG, files)
├── domain/       Pure business rules: templates, lists, statuses, import validation
└── utils/        Generic helpers
```

Imports may only point inwards (`domain` knows nothing about React or the browser), and `npm run lint` enforces this. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the layers, data flow and design patterns, and [AGENTS.md](AGENTS.md) for the coding guidelines, which apply to humans and AI agents alike.

## Notes

- Uploaded covers are resized to 600px and stored in the browser. `localStorage` holds about 5 MB, so prefer searched or linked covers for big lists.
- Linked covers must come from a host that allows cross-origin use (RAWG and PSNProfiles do); otherwise the app asks you to upload the image instead.
- Share links only carry linked covers, not uploaded ones.
