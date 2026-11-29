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
3. Watch the `Publish release to npmjs` run. A tag with a suffix, a tag not on `alpha`, or a tag lower than an
   existing stable tag fails in the first step and publishes nothing.

After a stable tag, the next alpha is `X.Y.(Z+1)-alpha.1` for fixes or `X.(Y+1).0-alpha.1` for features.
A re-run after a partial failure skips packages that are already on the registry.
