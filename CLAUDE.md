# CLAUDE.md

This project's guidelines live in shared files that every AI agent reads. Follow them for all work in this repository:

@AGENTS.md
@docs/ARCHITECTURE.md

## Claude Code specifics

- Push with the GitHub CLI's credentials: `git -c credential.helper= -c 'credential.helper=!gh auth git-credential' push`.
- Use `gh` with `-R thatfoxfoxy/trophy-lists` for PRs and issues.
- Before opening a PR, run the full definition-of-done checklist from AGENTS.md. For UI changes, test in the browser with `npm run build && npm run preview`.
- Never merge a PR, force-push or rewrite history without the maintainer's explicit go-ahead in the chat.
