#!/usr/bin/env bash
# Build the public web edition (no personal data, no photo analysis) and deploy it to Vercel.
# Usage: scripts/deploy-web.sh            (needs `vercel login` once)
set -euo pipefail
cd "$(dirname "$0")/.."
source ~/.nvm/nvm.sh >/dev/null && nvm use 22 >/dev/null

OUT=web-dist/calorielens   # folder name = Vercel project name
rm -rf "$OUT"
EXPO_PUBLIC_EDITION=public npx expo export --platform web --output-dir "$OUT" --clear

# Safety net: if you keep personal imports in seed.local.ts, list words that must never be published
# in .local/personal-terms (one regex per line, git-ignored). Refuse to deploy if any are in the build.
TERMS=.local/personal-terms
if [ -f src/lib/seed.local.ts ] && [ ! -s "$TERMS" ]; then
  echo "seed.local.ts exists but $TERMS is missing — not deploying." >&2
  exit 1
fi
if [ -s "$TERMS" ] && grep -rqEf "$TERMS" "$OUT"; then
  echo "Personal data found in the public build — not deploying." >&2
  exit 1
fi

# Vercel never uploads folders named node_modules, and Expo puts icon fonts in assets/node_modules/.
# Rename the folder and point the bundle at the new path.
if [ -d "$OUT/assets/node_modules" ]; then
  # Vercel also 404s on a literal "@" in the path, so drop it from scoped package folders.
  mv "$OUT/assets/node_modules" "$OUT/assets/nm"
  for d in "$OUT"/assets/nm/@*; do [ -d "$d" ] && mv "$d" "$OUT/assets/nm/_$(basename "$d" | cut -c2-)"; done
  for js in $(grep -rl "assets/node_modules/" "$OUT/_expo"); do
    sed -i '' -e 's#assets/node_modules/@#assets/nm/_#g' -e 's#assets/node_modules/#assets/nm/#g' "$js"
    # /_expo is cached as immutable, so an edited bundle needs a new file name.
    old=$(basename "$js"); new="${old%.js}-$(md5 -q "$js" | cut -c1-8).js"
    mv "$js" "$(dirname "$js")/$new"
    grep -rl "$old" "$OUT" --include='*.html' --include='*.js' | xargs sed -i '' "s#$old#$new#g"
  done
fi

# Keep the Vercel project link between builds.
mkdir -p web-dist/.vercel-link
[ -d web-dist/.vercel-link/.vercel ] && cp -R web-dist/.vercel-link/.vercel "$OUT/"
vercel deploy "$OUT" --prod --yes
cp -R "$OUT/.vercel" web-dist/.vercel-link/
