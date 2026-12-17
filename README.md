# 🏆 Trophy Lists

Create custom game lists and turn them into shareable posters. Made for trophy hunters.

- **List templates:** A–Z Challenge, Year in Review, Hall of Fame (ranked proudest platinums), Backlog Challenge, or a fully custom list.
- **Per game:** title, cover, status (Platinum / Completed / In progress / Planned), platform and date.
- **Covers:** search them (with a free [RAWG](https://rawg.io/apidocs) key), paste an image URL (PSNProfiles images work), or upload/drop your own.
- **Posters:** 6 themes, 5 sizes (Instagram portrait/square/story, 16:9, print A4), box-art/square/wide tiles, toggles for titles, badges, stats and dimming unfinished games. Downloads as PNG.
- **Sharing:** copy a share link (the list is compressed into the URL, no server needed), or export/import JSON.
- **PSNP+ import:** import a PSNP+ gamelist export (file or raw GitHub URL) to start from an existing list.

Everything runs in the browser. Lists are stored in `localStorage`, so there is no backend, account or build step.

## Run it locally

The site is plain HTML, CSS and JavaScript modules in [`site/`](site). Any static file server works:

```bash
python3 -m http.server 4173 --directory site
```

Then open http://localhost:4173.

## Host it on GitHub Pages (free)

1. Create a new repository on GitHub and push this project to its `main` branch.
2. In the repository, open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Every push to `main` now deploys `site/` through [`.github/workflows/pages.yml`](.github/workflows/pages.yml). The URL appears in the workflow run and under Settings → Pages (`https://<user>.github.io/<repo>/`).

All paths are relative, so the site works from a repository subpath as well as from a custom domain.

## Project layout

| File | What it does |
| --- | --- |
| `site/index.html` | Page shell and dialogs |
| `site/css/styles.css` | App styling |
| `site/js/app.js` | UI, events, import/export, share links |
| `site/js/templates.js` | List templates, statuses, data validation, PSNP+ import |
| `site/js/poster.js` | Canvas poster renderer (themes, sizes, layout) |
| `site/js/rawg.js` | Optional cover search via the RAWG API |
| `site/js/storage.js` | `localStorage` persistence |
| `site/js/util.js` | Helpers: escaping, downloads, image resizing, share-link encoding |

## Notes

- Uploaded covers are resized to 600px and stored in the browser. `localStorage` holds about 5 MB, so prefer searched or linked covers for big lists.
- Linked covers must come from a host that allows cross-origin use (RAWG and PSNProfiles do); otherwise the app asks you to upload the image instead.
- Share links only carry linked covers, not uploaded ones.
