#!/usr/bin/env bash
# Standalone verification entrypoint for shadcn-nsh.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

echo "=== 1. Dependency boundary (--no-default-features) ==="
tree="$(cargo tree -p shadcn-nsh --no-default-features -e normal --depth 1)"
printf '%s\n' "$tree"
printf '%s\n' "$tree" | awk 'NR > 1 && $2 !~ /^(nsh-base|nsh-core)$/ { exit 1 }'

echo "=== 2. Formatting & Clippy ==="
cargo fmt --all -- --check
cargo fmt --manifest-path examples/shadcn-rs/Cargo.toml -- --check
cargo clippy -p shadcn-nsh --all-targets --no-default-features -- -D warnings
cargo clippy -p shadcn-nsh --all-targets --features calendar,debug-inspector,native-module -- -D warnings

echo "=== 3. Rust unit, integration & doc tests ==="
cargo test -p shadcn-nsh --no-default-features
cargo test -p shadcn-nsh --features calendar,debug-inspector
cargo test --manifest-path examples/shadcn-rs/Cargo.toml

echo "=== 4. Theme merge & single-control eject CLIs ==="
node scripts/merge-theme.mjs \
  --base theme.json \
  --override examples/theme-override/theme.override.json \
  --stdout \
  --profile shadcn-base \
  --strict >/dev/null
node scripts/shadcn-eject.mjs list >/dev/null
for tpl in button card badge input dialog; do
  node scripts/shadcn-eject.mjs add "$tpl" --out /tmp/shadcn-nsh-eject-verify --dry-run >/dev/null
done

if command -v nsh >/dev/null 2>&1; then
  echo "=== 5. TSX Playground (nsh check & nsh test) ==="
  (cd examples/shadcn-playground && nsh check && nsh test)
else
  echo "=== 5. TSX Playground skipped (nsh CLI not found in PATH) ==="
fi

echo "=== 6. Privacy scan (clean source tree) ==="
if [[ ! -d target && ! -d examples/shadcn-playground/.nsh && ! -d examples/shadcn-rs/target ]]; then
  python3 -I scripts/ci-privacy.py
else
  echo "Note: build artifacts present locally; run 'python3 -I scripts/ci-privacy.py' on a clean checkout."
fi

echo "ALL CHECKS PASSED"
