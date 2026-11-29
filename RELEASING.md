# Releasing

- Feature and fix branches merge into `alpha` (rebase-only). Every push to `alpha` publishes prerelease packages
  (`X.Y.Z-alpha.N`, dist-tag `alpha`) through `.github/workflows/alpha-publish.yml`.
- A release is a plain `vX.Y.Z` tag on a commit that is on `alpha`. `.github/workflows/release-publish.yml` then
  publishes all six `@juice-js/*` packages at exactly `X.Y.Z` to the `latest` dist-tag, with their `@juice-js/*`
  dependencies set to `X.Y.Z`.
- `master` is an archive. Merge `alpha` into it now and then; it never triggers a release.

## Steps

1. Make sure the commit to release is on `origin/alpha` and its alpha run is green.
2. Tag it and push the tag (or create a GitHub release on that tag):
   `git tag vX.Y.Z <sha> && git push origin vX.Y.Z`
   The tagged commit must itself contain this workflow (`release-publish.yml` with the tag check). The workflow
   that runs is the one in the tagged commit: a tag on an older alpha commit runs nothing, and a GitHub release on
   it would run that commit's old semantic-release workflow. Tag the alpha tip or a commit after this change.
3. Watch the `Publish release to npmjs` run. A tag with a suffix, a tag not on `alpha`, or a tag lower than an
   existing stable tag fails in the first step and publishes nothing.

The first tag must be above `v2.4.1` (that tag, and `v2.4.0`/`v2.3.0`, are only on `master`, not on `alpha`).

A re-run after a partial failure skips packages that are already on the registry, including one that a
concurrent run published in between.

## Alpha numbering after a stable tag

semantic-release continues from the higher of the last stable tag on `alpha` and the current prerelease line.
After a stable tag at least as high as alpha's current prerelease base, the next alpha is `X.Y.(Z+1)-alpha.1` for
fixes or `X.(Y+1).0-alpha.1` for features. If alpha is already ahead, it keeps its line: tagging `v2.5.0` while
alpha is at `2.6.0-alpha.3` gives `2.6.0-alpha.4`.

## Known gap

The alpha workflow publishes localize, layout, auth, tenant and notifications only when core just tagged a
prerelease, so pushes that release nothing (`chore:`, `docs:`) no longer fail with E403. A re-run after a
partial alpha publish still fails with E403 on a package that was already published, because
`@juice-js/semantic-release-npm` has no already-published check.
