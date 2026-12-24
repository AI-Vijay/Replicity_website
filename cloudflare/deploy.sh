#!/bin/sh
# Collects only the public website files in dist/ and deploys them to Cloudflare Pages.
# "sh cloudflare/deploy.sh build" only prepares dist/.
set -e
cd "$(dirname "$0")/.."
rm -rf dist && mkdir dist
cp -r index.html careers.html admin.html favicon.svg robots.txt _headers src files dist/
if [ -f sitemap.xml ]; then cp sitemap.xml dist/; fi
rm -f dist/files/README.txt
cp cloudflare/404.html dist/404.html
cp cloudflare/worker.js dist/_worker.js
# The server answers these addresses. Everything else, and the photos deployed here, are plain files.
skip=$(cd dist && find files/media -type f | sed 's|.*|"/&"|' | paste -sd, -)
cat > dist/_routes.json <<JSON
{ "version": 1, "include": ["/", "/index", "/index.html", "/careers", "/careers.html", "/robots.txt", "/sitemap.xml", "/src/content.js", "/api/*", "/files/media/*"], "exclude": [$skip] }
JSON
[ "$1" = build ] || npx -y wrangler@4 pages deploy --branch main --commit-dirty=true
