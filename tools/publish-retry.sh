#!/usr/bin/env bash
# Runs a publish step (`semantic-release` or `@juice-js/semantic-release-npm`, with --pkgRoot=<dir>). If npm fails it with
# TLOG_CREATE_ENTRY_ERROR, publishes the same version again, after 30 s and then 90 s.
#
# Why: when Rekor is slow, npm's provenance upload times out after landing, and its retry gets a 409 that npm treats as fatal
# (sigstore/sigstore-js #1708, #1709). npm signs before it uploads, so nothing reached npm. Re-running the step would not help:
# semantic-release has already pushed the git tag, so it would find nothing to release. The step's prepare has already written
# the version and local-package pins into <dir>/package.json, so `npm publish <dir>` publishes exactly that release, with
# provenance from its publishConfig.
set -uo pipefail

root=$(printf '%s\n' "$@" | sed -n 's/^--pkgRoot=//p')
log=$(mktemp)
"$@" 2>&1 | tee "$log"
status=${PIPESTATUS[0]}

for wait in ${PUBLISH_RETRY_WAITS:-30 90}; do
  [ "$status" -ne 0 ] && grep -q TLOG_CREATE_ENTRY_ERROR "$log" || exit "$status"
  name=$(node -p "require('./$root/package.json').name")
  version=$(node -p "require('./$root/package.json').version")
  # semantic-release's dist-tags: a prerelease's channel (alpha, beta), release-N.x on a maintenance branch, else latest.
  case "$version" in
    *-*) tag=${version#*-}; tag=${tag%%.*} ;;
    *) [[ "${GITHUB_REF_NAME:-}" =~ ^[0-9]+\.x$ ]] && tag="release-$GITHUB_REF_NAME" || tag=latest ;;
  esac
  echo "::warning::$name@$version: npm could not record provenance (TLOG_CREATE_ENTRY_ERROR); publishing it again in ${wait}s"
  sleep "$wait"
  if [ -n "$(npm view "$name@$version" version 2>/dev/null)" ]; then echo "$name@$version is on npm"; exit 0; fi
  rc=$(mktemp)
  printf '//registry.npmjs.org/:_authToken=%s\n' "${NPM_TOKEN:-}" > "$rc"
  npm publish "./$root" --tag "$tag" --userconfig "$rc" 2>&1 | tee "$log"
  status=${PIPESTATUS[0]}
  rm -f "$rc"
done
exit "$status"
