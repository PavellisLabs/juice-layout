#!/usr/bin/env bash
# Refuses a release tag unless it is a plain vX.Y.Z on a commit reachable from origin/alpha.
# usage: check-release-tag.sh <tag> [<alpha-ref>=origin/alpha]
# Needs the tag, the alpha ref and enough history to be present (checkout with fetch-depth: 0).
set -euo pipefail

tag="${1:?usage: check-release-tag.sh <tag> [<alpha-ref>]}"
alpha_ref="${2:-origin/alpha}"
stable_re='^v(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$'

fail() { echo "::error::Refusing to release '$tag': $*" >&2; exit 1; }

[[ "$tag" =~ $stable_re ]] || fail "a release tag must be vX.Y.Z with no prerelease or build suffix."

commit="$(git rev-parse --verify --quiet "refs/tags/$tag^{commit}")" || fail "the tag does not exist in this clone."
git rev-parse --verify --quiet "$alpha_ref^{commit}" >/dev/null || fail "$alpha_ref was not fetched."

git merge-base --is-ancestor "$commit" "$alpha_ref" \
  || fail "commit ${commit:0:9} is not reachable from $alpha_ref. Merge it into alpha first, then tag the alpha commit."

# 'latest' must not move backwards: no other stable tag may be higher.
highest="$(git tag -l 'v*' | grep -E "$stable_re" | sort -V | tail -n 1)"
[[ "$highest" == "$tag" ]] || fail "a higher stable tag exists ($highest); a release must be the highest stable version."

echo "OK: $tag -> ${commit:0:9} is on $alpha_ref and is the highest stable tag."
