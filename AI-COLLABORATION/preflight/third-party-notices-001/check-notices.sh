#!/bin/sh
# Acceptance check for THIRD-PARTY-NOTICES-001.
# Run at the candidate tip from anywhere inside the repository:
#   bash AI-COLLABORATION/preflight/third-party-notices-001/check-notices.sh
# Prints PASS/FAIL per assertion; exits 0 only if every assertion passes.
set -u

cd "$(git rev-parse --show-toplevel 2>/dev/null)" || { echo "not in a git repository"; exit 1; }

BASE="${BASE:-ddc9503}"
NOTICE=THIRD-PARTY-NOTICES.md
THREE_FILE=vendor/three/three.module.min.js
THREE_LICENSE=vendor/three/LICENSE
THREE_SHA=3e690ac7d180b0aadf0891bea39eec643e29e2d3e75c99b18689518665f69ba6
LICENSE_SHA=852e0e8699169bf9f6fdc6bda3e682d078dcbc738b5d33e74df594721bff271d

fail=0
pass() { printf 'PASS  %s\n' "$1"; }
bad() { printf 'FAIL  %s\n' "$1"; fail=1; }

sha() {
  if command -v sha256sum >/dev/null 2>&1; then
    sha256sum | cut -d' ' -f1
  else
    shasum -a 256 | cut -d' ' -f1
  fi
}

# 1. The notice exists and is not a stub.
if [ -s "$NOTICE" ] && [ "$(wc -l < "$NOTICE")" -ge 40 ]; then
  pass "notice present ($(wc -l < "$NOTICE") lines)"
else
  bad "notice missing or too short"
fi

# 2. Vendored Three.js is the committed file the notice describes.
got=$(git show "HEAD:$THREE_FILE" 2>/dev/null | sha)
if [ "$got" = "$THREE_SHA" ]; then
  pass "three.js committed blob sha256 matches ($THREE_SHA)"
else
  bad "three.js committed blob sha256 is ${got:-<missing>}, expected $THREE_SHA"
fi

# 3. Version marker is the one claimed.
if git show "HEAD:$THREE_FILE" 2>/dev/null | grep -q 'const t="160"'; then
  pass "three.js version marker r160 present"
else
  bad "three.js version marker r160 not found"
fi

# 4. The MIT licence travels with the component, byte for byte.
got=$(git show "HEAD:$THREE_LICENSE" 2>/dev/null | sha)
if [ "$got" = "$LICENSE_SHA" ]; then
  pass "vendor/three/LICENSE committed blob sha256 matches ($LICENSE_SHA)"
else
  bad "vendor/three/LICENSE sha256 is ${got:-<missing>}, expected $LICENSE_SHA"
fi
if git show "HEAD:$THREE_LICENSE" 2>/dev/null | grep -q 'The MIT License'; then
  pass "licence text is the MIT licence"
else
  bad "licence text does not contain 'The MIT License'"
fi

# 5. Every vendored file is named in the notice.
unlisted=""
for f in $(git ls-files vendor); do
  grep -qF "$f" "$NOTICE" || unlisted="$unlisted $f"
done
if [ -z "$unlisted" ]; then
  pass "every vendored file is named in the notice"
else
  bad "vendored files not named in the notice:$unlisted"
fi

# 6. The page requests exactly the two font families the notice names.
if grep -q 'family=Chakra+Petch:wght@500;600' index.html &&
   grep -q 'family=IBM+Plex+Sans:wght@400;500;600' index.html; then
  pass "index.html requests Chakra Petch 500/600 and IBM Plex Sans 400/500/600"
else
  bad "index.html font request differs from the notice"
fi
for fam in 'Chakra Petch' 'IBM Plex Sans' 'SIL Open Font License 1.1'; do
  grep -qF "$fam" "$NOTICE" || bad "notice does not name '$fam'"
done
grep -qF 'Chakra Petch' "$NOTICE" && grep -qF 'IBM Plex Sans' "$NOTICE" &&
  grep -qF 'SIL Open Font License 1.1' "$NOTICE" && pass "notice names both font families and their licence"

# 7. No shipped file requests any origin except the font service.
urls=$(git grep -hoE 'https?://[A-Za-z0-9._~:/?#@!$&*+,;=%-]+' -- '*.html' '*.js' '*.css' \
        ':(exclude)AI-COLLABORATION' ':(exclude)tests' ':(exclude)vendor' 2>/dev/null | sort -u)
unexpected=$(printf '%s\n' "$urls" | grep -vE '^https?://(www\.w3\.org/2000/svg|fonts\.googleapis\.com)([/?#%]|$)' |
             grep -vE '^https?://$' | grep -v '^$')
if [ -z "$unexpected" ]; then
  pass "no external origin in shipped files except fonts.googleapis.com (and the SVG namespace)"
else
  bad "unexpected external origin(s) in shipped files:"
  printf '        %s\n' $unexpected
fi

# 8. Docs only: the candidate adds no code over the merge base.
touched=$(git diff --name-only "$BASE"..HEAD 2>/dev/null)
non_doc=$(printf '%s\n' "$touched" | grep -vE '^(THIRD-PARTY-NOTICES\.md|AI-COLLABORATION/preflight/third-party-notices-001/)' | grep -v '^$')
if [ -n "$touched" ] && [ -z "$non_doc" ]; then
  pass "docs only: $BASE..HEAD touches only the notice and its preflight folder"
else
  bad "non-docs change over $BASE: ${non_doc:-<no commits?>}"
fi

[ "$fail" -eq 0 ] && echo "ALL PASS" || echo "FAILURES PRESENT"
exit "$fail"
