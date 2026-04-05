#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT_DIR"

bash ./scripts/run-kotlin-task.sh compileProductionLibraryKotlinJs compileKotlinJs -x kotlinNpmInstall

OUT_DIR="$ROOT_DIR/packages/aaps-calc-engine/dist"
SRC_DIR="$ROOT_DIR/kmp/calc-engine/build/compileSync/js/main/productionLibrary/kotlin"

mkdir -p "$OUT_DIR"
cp "$SRC_DIR/aaps-calc-engine.mjs" "$OUT_DIR/aaps-calc-engine.mjs"
cp "$SRC_DIR/aaps-calc-engine.d.ts" "$OUT_DIR/aaps-calc-engine.d.ts"
cp "$SRC_DIR/kotlin-kotlin-stdlib.mjs" "$OUT_DIR/kotlin-kotlin-stdlib.mjs"
cp "$SRC_DIR/kotlin_org_jetbrains_kotlin_kotlin_dom_api_compat.mjs" "$OUT_DIR/kotlin_org_jetbrains_kotlin_kotlin_dom_api_compat.mjs"

cat > "$OUT_DIR/index.js" <<'EOF'
export * from "./aaps-calc-engine.mjs";
EOF

cat > "$OUT_DIR/index.d.ts" <<'EOF'
export * from "./aaps-calc-engine";
EOF
