#!/usr/bin/env bash
# Goes to /opt/apps/contexthub-deploy.sh. Safe to install before the redesign is on main:
# without the branch "live" it does what the old script did.
set -euo pipefail

exec 9>/run/lock/contexthub-deploy.lock
flock -n 9 || { echo "A ContextHub deployment is already running."; exit 1; }

if [ ! -d /opt/apps/contexthub/.git ]; then
  git clone https://github.com/oaki/contexthub.git /opt/apps/contexthub
fi

cd /opt/apps/contexthub
git fetch --prune origin
if git rev-parse -q --verify origin/live >/dev/null; then
  for file in index.html favicon.svg sitemap.xml pinball/index.html privacy/index.html; do
    git cat-file -e "origin/live:$file"
  done
  git checkout -q -f -B live origin/live
else
  # Refuse a main that has no built page: merging it would empty the site.
  git cat-file -e origin/main:index.html
  git checkout -q -f main
  git merge --ff-only origin/main
  test -s index.html
fi
