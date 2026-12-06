# Repository connection and verification

## Source and scope

Source: [Philosophy-of-intelligence at 71c41ab](https://github.com/dream-unity/Philosophy-of-intelligence/tree/71c41ab615ddf775ded9a8aeab1a6502e2d09b6f).

The complete `cognivision/` suite was transferred to the root of this repository.
The old root `numbervision/` runtime files were consolidated into this repository's
`numbervision/` alongside its existing stage page. This repository also
holds the original redirect page, redirect script and compatibility assets.

All game engines, including dormant or earlier versions, have been retained.
Both MazeVision learning illustrations are included. The original CogniVision
README is preserved as `mazevision-design-notes.md`, with a historical note.
NumberVision's README has only relocation wording and paths updated.

The inventory records a SHA-256 digest for each file in the original suite,
the old NumberVision directory, the game tests, the reference fixtures and the seven project screenshots.
Use `exactOriginalPath` when present, or `destinationPath` otherwise, to find
the original bytes. The archive includes the former website integration
instructions with their own source revision and digest.
[File inventory](migration-source.json) · [Archived originals](archive/website/)

The four runtime path changes are:

| File | Before | After |
| --- | --- | --- |
| `numbervision/index.html` | `../../numbervision/icon.svg` | `./icon.svg` |
| `numbervision/index.html` | `../../numbervision/game.css` | `./game.css` |
| `numbervision/index.html` | `../../numbervision/game.mjs` | `./game.mjs` |
| `numbervision/game.mjs` | `../cognivision/progression.mjs` | `../progression.mjs` |

Existing query strings, UI content, game logic, local storage keys and public
stage links are preserved. Resource paths now stay inside the CogniVision release.

## Test preservation

All twelve original CogniVision/NumberVision test files are retained. Their
`../cognivision/` paths were shortened to `../` for the flattened layout. The
NumberVision scoring parity test now imports a preserved copy of the N-tropy
engine in `tests/fixtures/`, with its original license, instead of reaching into
the separate website repository. No gameplay assertions were removed or changed.

At the source revision, the twelve game test files produced:

- 76 tests in total;
- 63 passes;
- 13 failures, all in `numbervision-relational.test.cjs`.

That test file expects twelve-level relational NumberVision exports and behavior
which the live six-level arithmetic engine does not provide. It is retained and
remains included in `npm test`. The release gate `npm run test:current` covers the
active game tests and release integrity; its exclusion of this one incompatible
experimental suite is explicit. This migration does not claim those existing
thirteen failures are resolved.

The source website's unrelated full-suite baseline was also failing before this
work: [Check FORM run 47628931398](https://github.com/dream-unity/Philosophy-of-intelligence/actions/runs/47628931398)
reported 1,574 tests, 1,529 passes, 44 failures and one skip. Thirty-one of its
failures were outside these games. They are not changed by this connection.

## Publication boundary

`main` contains the editable games, tests, documentation and release tooling.
`web-release` contains the files mounted on the website at `/cognivision/`.
The website owns the domain and navigation. Its `cognivision` submodule
follows this repository's verified release commits.

The website mounts a second submodule at `/numbervision/`, pinned to a fixed
commit on this repository's `legacy-numbervision` branch. That commit's
root tree is `8fe09f0e47ad3737b4fe238670c10ff15453b081`, an exact copy of
all 14 files in the website's former `numbervision/` directory. Its index
and redirect script forward bookmarks to `/cognivision/numbervision/` and
preserve query parameters and fragments. The other original filenames keep
older cached pages working. The site updater advances only the active
`cognivision` mount for this suite.

The `release.json` in a published release identifies the source revision and
the SHA-256 digests of its runtime files so deployed content can be checked
against the repository. Publication appends to the release branch history and
checks that the originating `main` revision is still current before publishing.
