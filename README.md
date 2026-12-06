# CogniVision

Source repository for the CogniVision suite on Philosophy of Intelligence:

| Page | Live address |
| --- | --- |
| CogniVision | https://philosophyofintelligence.life/cognivision/ |
| Stage 1: MazeVision | https://philosophyofintelligence.life/cognivision/mazevision/ |
| Stage 2: NumberVision | https://philosophyofintelligence.life/cognivision/numbervision/ |

The website's existing canonical hostname may add `www.`. Both games run on
the same website origin, with their existing saved settings and session keys.

## Contents

- `index.html` and `suite.css`: stage selection, including the existing Stage 3 placeholder.
- `mazevision/`: MazeVision entry page and learning illustrations.
- Root `.mjs` files and `game.css`: MazeVision's engines, graphics, controls, examples and shared progression rule.
- `numbervision/`: NumberVision entry page, all engines, styles, controls, examples and design notes.
- `tests/`: original gameplay regression tests and publication checks.
- `docs/`: historical design notes, the seven [project screenshots](docs/screenshots/) and the migration source inventory.
- `catalogue-cover.svg` and `catalogue-card.css`: the illustration and styling used by the website’s games directory.

This connection preserves the current games: MazeVision has twelve strategic
worlds; NumberVision has six arithmetic pattern levels, including its expanded
Level 1 rule pool. It does not activate the retained experimental NumberVision
relational modules.

## Development and checks

Use Node.js 22 or later. No third-party package installation is needed for the
build or tests.

```sh
npm run build
npm run test:current
```

The current-game check covers both active games and the standalone website
release. `npm test` also runs the preserved `numbervision-relational.test.cjs`:
that earlier test expects a different twelve-level NumberVision implementation
and already had thirteen failures before this repository was connected.
See [migration and verification notes](docs/MIGRATION.md) for the baseline.

For local play, serve the parent directory with this repository mounted at
`/cognivision/`, or serve the contents of `dist/web-release` under that path.
The stage links intentionally match the public website addresses.

## How updates reach the website

1. Edit and push this repository's `main` branch.
2. The **Check and publish CogniVision** workflow builds and checks the current
   games and their resource links, then publishes the verified files to
   `web-release`.
3. The main website repository mounts that release at its `cognivision` Git
   submodule. Its existing **Update site modules** workflow advances the
   reference and requests a GitHub Pages build.

The website updater is scheduled four times per hour and can also run manually.
GitHub may delay scheduled runs. A commit on this repository is not live until
the checked release and the website's Pages deployment have both completed.

The domain remains configured on
[`Philosophy-of-intelligence`](https://github.com/dream-unity/Philosophy-of-intelligence).
This repository supplies the active `/cognivision/` section and the old
`/numbervision/` address. The website pins the latter to a fixed commit on
`legacy-numbervision` in this repository. Its index redirects old bookmarks
to Stage 2 with their query and fragment, and its original assets still answer
requests from cached pages. Only the active suite follows `web-release`.

## Source preservation

The suite, both games, illustrations, documentation and tests were copied from
website commit `71c41ab615ddf775ded9a8aeab1a6502e2d09b6f`.
The source inventory records the original hashes, current paths and exact
archival copies for files edited during the move. This includes the original
tests and the former website integration instructions. The active game uses
the relocated NumberVision page assets and shared progression import.
[Source inventory](docs/migration-source.json) · [Archived originals](docs/archive/website/)
