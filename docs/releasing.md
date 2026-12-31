# Releasing

Releases are made by GitHub Actions with
[release-please](https://github.com/googleapis/release-please). It derives the version
and the [changelog](../CHANGELOG.md) from the commit messages.

## Commit messages

They follow [Conventional Commits](https://www.conventionalcommits.org), such as
`fix: draw hinges at the end of short elements`.

| Type | Use | Next version, from 0.9.0 |
| --- | --- | --- |
| `feat` | Something new for users | 0.10.0 |
| `fix`, `perf` | Something works better for users | 0.9.1 |
| `docs`, `test`, `refactor`, `build`, `ci`, `chore`, ... | Everything else | No release on its own |

A breaking change has a `!` after the type and also leads to 0.10.0, as long as the version
is below 1.0.0.

commitlint checks the messages: a git hook, which `npm install` sets up, when committing,
and GitHub Actions on `main` and in pull requests. Commits up to `2b5732d` are older than
this rule.

Pull requests are squashed into a single commit, with their title as its message. The title
therefore has to follow the rule, too, and becomes the line in the changelog.

## Making a release

1. After every push to `main`, release-please opens or updates a pull request with the
   next version and its changelog.
2. Merge it to release. This creates the tag, such as `v0.9.0`, and the GitHub release.
3. The same workflow then tests and builds the tag, and adds the archives to the release.
   If this fails, run its failed jobs again.

To choose the version yourself, for example 1.0.0, push a commit with `Release-As: 1.0.0`
at the end of its message. When squashing a pull request, add the line in the merge dialog.

release-please needs the setting "Allow GitHub Actions to create and approve pull
requests" of the repository, under "Actions - General". Checks do not start by themselves
in its pull requests, so they must not be required there. "Immutable releases" has to stay
off, as the archives are added after the release is published.

## Archives

`jsbeam-<version>.tar.xz` and `.zip` have the same content: the application with its
manual and the licenses, in a folder `jsbeam-<version>`. They are static files that any
web server can serve, in any folder. Opening `index.html` from disk does not work.

`npm run package` builds the same archives locally, in `release/`. It needs `zip` and `xz`.
