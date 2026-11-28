#!/usr/bin/env bash
# Build the site and serve it at http://127.0.0.1:4000 for a look before publishing.
# Uses the same pinned Ruby image as the Docker gate, so no Ruby is needed on the Mac.
#
#   script/preview.sh            build offline from cached gems, then serve
#   script/preview.sh --refresh  first run, or after the Gemfile changes: downloads
#                                gems from rubygems.org into a Docker volume
#
# The build is a snapshot: stop with Ctrl-C and run again after editing.
set -euo pipefail
cd "$(dirname "$0")/.."
image=$(sed -n 's/^IMAGE = "\(.*\)"$/\1/p' script/check-local-docker.py)
volume=${PREVIEW_GEMS_VOLUME:-seeknay-jekyll-gems}
if [[ "${1:-}" == "--refresh" ]]; then network=bridge; install="bundle install --quiet"; else network=none; install="bundle install --local --quiet"; fi
mkdir -p _site
docker run --rm --platform linux/amd64 --network "$network" -e BUNDLE_PATH=/gems -e LANG=C.UTF-8 \
  -v "$volume":/gems -v "$PWD":/src:ro -v "$PWD/_site":/out "$image" \
  sh -c "cp -r /src /tmp/site && cd /tmp/site && $install && bundle exec jekyll build -d /out --quiet" \
  || { echo "Build failed. If gems are missing, run: script/preview.sh --refresh" >&2; exit 1; }
echo "Preview: http://127.0.0.1:4000  (Ctrl-C to stop)"
exec python3 -m http.server 4000 --bind 127.0.0.1 --directory _site
