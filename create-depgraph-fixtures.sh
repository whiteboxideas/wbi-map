#!/usr/bin/env bash
set -euo pipefail

ROOT="${1:-fixtures}"
echo "=> Creating fixtures in: $ROOT"
rm -rf "$ROOT"
mkdir -p "$ROOT"
cd "$ROOT"

################################################################################
# helpers
################################################################################
wfile() { mkdir -p "$(dirname "$1")"; cat > "$1"; }
jfile() { mkdir -p "$(dirname "$1")"; cat > "$1" <<'JSON'
{
}
JSON
}

ts_base='{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "jsx": "react-jsx",
    "strict": true,
    "skipLibCheck": true,
    "baseUrl": ".",
    "paths": {
      "@ui/*": ["packages/ui/src/*"],
      "@lib/*": ["packages/lib/src/*"]
    }
  }
}'

################################################################################
# 1) single-js (CommonJS, require + barrel)
################################################################################
echo "=> single-js"
mkdir -p single-js
wfile single-js/package.json <<'JSON'
{
  "name": "single-js",
  "version": "1.0.0",
  "type": "commonjs",
  "main": "index.js"
}
JSON

wfile single-js/src/utils/math.js <<'JS'
exports.add = (a,b)=>a+b;
exports.mul = (a,b)=>a*b;
JS

wfile single-js/src/utils/index.js <<'JS'
// barrel re-export
module.exports = {
  ...require('./math')
};
JS

wfile single-js/src/feature/a.js <<'JS'
const { add } = require('../utils');
module.exports.run = () => add(2,3);
JS

wfile single-js/index.js <<'JS'
const { run } = require('./src/feature/a');
console.log('single-js run:', run());
JS

################################################################################
# 2) single-ts (ESM, tsconfig, aliases, default/named exports, dynamic import)
################################################################################
echo "=> single-ts"
mkdir -p single-ts
wfile single-ts/package.json <<'JSON'
{
  "name": "single-ts",
  "version": "1.0.0",
  "type": "module"
}
JSON

wfile single-ts/tsconfig.json <<<"$ts_base"

wfile single-ts/src/utils/math.ts <<'TS'
export default function sub(a:number,b:number){ return a - b; }
export const square = (x:number) => x * x;
TS

wfile single-ts/src/utils/index.ts <<'TS'
// barrel
export { default as sub, square } from './math';
TS

wfile single-ts/src/feature/dyn.ts <<'TS'
export async function load(name: string) {
  // dynamic import with template (will be a "pattern" edge in your tool)
  return import(`../utils/${name}.ts`).catch(() => null);
}
TS

wfile single-ts/src/main.ts <<'TS'
import sub, { square } from './utils/math';
import * as barrel from './utils';

async function start() {
  console.log('sub(5,2)=', sub(5,2));
  console.log('square(4)=', square(4));
  console.log('barrel.square(3)=', barrel.square(3));
  const maybe = await import('./feature/dyn');
  console.log('dynamic loaded fn?', typeof maybe.load === 'function');
}
start();
TS

################################################################################
# 3) monorepo (pnpm + yarn compatible) with Turbo, TS project refs, RN files
################################################################################
echo "=> monorepo"
mkdir -p monorepo
cd monorepo

# workspace roots
wfile package.json <<'JSON'
{
  "name": "acme-workspace",
  "private": true,
  "workspaces": ["apps/*", "packages/*"]
}
JSON

wfile pnpm-workspace.yaml <<'YAML'
packages:
  - 'apps/*'
  - 'packages/*'
YAML

wfile turbo.json <<'JSON'
{
  "pipeline": {
    "build": { "dependsOn": ["^build"] },
    "lint": { "outputs": [] }
  }
}
JSON

# root tsconfig base with aliases
wfile tsconfig.base.json <<<"$ts_base"

# TS project reference orchestrator (optional)
wfile tsconfig.json <<'JSON'
{
  "files": [],
  "references": [
    { "path": "packages/lib" },
    { "path": "packages/ui" },
    { "path": "apps/web" },
    { "path": "apps/mobile" }
  ]
}
JSON

#################### packages/lib ####################
mkdir -p packages/lib
wfile packages/lib/package.json <<'JSON'
{
  "name": "@acme/lib",
  "version": "1.0.0",
  "type": "module",
  "exports": {
    ".": {
      "import": "./dist/index.js",
      "types": "./dist/index.d.ts",
      "default": "./dist/index.js"
    },
    "./math": {
      "import": "./src/math.ts",
      "default": "./src/math.ts"
    }
  }
}
JSON

wfile packages/lib/tsconfig.json <<'JSON'
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": { "composite": true, "outDir": "dist" },
  "include": ["src"]
}
JSON

wfile packages/lib/src/math.ts <<'TS'
export function add(a:number,b:number){ return a+b; }
export const PI = 3.14159;
export default function area(r:number){ return PI * r * r; }
TS

wfile packages/lib/src/index.ts <<'TS'
export * from './math';
TS

#################### packages/ui ####################
mkdir -p packages/ui
wfile packages/ui/package.json <<'JSON'
{
  "name": "@acme/ui",
  "version": "1.0.0",
  "type": "module"
}
JSON

wfile packages/ui/tsconfig.json <<'JSON'
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": { "composite": true, "outDir": "dist" },
  "include": ["src"]
}
JSON

wfile packages/ui/src/Button.tsx <<'TSX'
import React from 'react';
import { PI } from '@lib/math'; // via tsconfig paths @lib/* -> packages/lib/src/*
export default function Button(){ return <button>PI={PI}</button>; }
TSX

wfile packages/ui/src/index.ts <<'TS'
export { default as Button } from './Button';
TS

#################### apps/web (web app consuming lib/ui) ####################
mkdir -p apps/web
wfile apps/web/package.json <<'JSON'
{
  "name": "web",
  "version": "1.0.0",
  "type": "module",
  "dependencies": {
    "@acme/lib": "workspace:*",
    "@acme/ui": "workspace:*"
  }
}
JSON

wfile apps/web/tsconfig.json <<'JSON'
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": { "composite": true, "outDir": "dist" },
  "references": [
    { "path": "../../packages/lib" },
    { "path": "../../packages/ui" }
  ],
  "include": ["src"]
}
JSON

wfile apps/web/src/main.tsx <<'TSX'
import React from 'react';
import { createRoot } from 'react-dom/client';
import area, { add } from '@lib/math';
import { Button } from '@ui';
import * as Lib from '@lib';

console.log('area(2)=', area(2));
console.log('add(2,3)=', add(2,3));
console.log('Lib.PI =', Lib.PI);

const App = () => <div><h1>Web</h1><Button /></div>;
createRoot(document.createElement('div')).render(<App />);
TSX

#################### apps/mobile (RN-like with platform files) ####################
mkdir -p apps/mobile
wfile apps/mobile/package.json <<'JSON'
{
  "name": "mobile",
  "version": "1.0.0",
  "type": "module",
  "react-native": "src/index.native.tsx",
  "dependencies": {
    "@acme/lib": "workspace:*",
    "@acme/ui": "workspace:*"
  }
}
JSON

wfile apps/mobile/tsconfig.json <<'JSON'
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "composite": true,
    "outDir": "dist",
    "types": ["react", "react-native"]
  },
  "references": [
    { "path": "../../packages/lib" },
    { "path": "../../packages/ui" }
  ],
  "include": ["src"]
}
JSON

wfile apps/mobile/src/index.native.tsx <<'TSX'
import React from 'react';
import { Button } from '@ui';
import area from '@lib/math';
import Screen from './screen';

export default function App(){
  return <>{Screen()}<Button /> area={area(3)}</>;
}
TSX

wfile apps/mobile/src/index.ios.tsx <<'TSX'
export default function IOS(){ return null; }
TSX

wfile apps/mobile/src/index.android.tsx <<'TSX'
export default function ANDROID(){ return null; }
TSX

wfile apps/mobile/src/screen.tsx <<'TSX'
export default function Screen(){ return null; }
TSX

cd ..

################################################################################
# 4) README with suggested validation commands
################################################################################
wfile README.txt <<'TXT'
Fixtures created for dependency graph testing.

Structures:
- single-js/          (CommonJS, require, barrel)
- single-ts/          (ESM TS, barrel, dynamic import, aliases)
- monorepo/           (pnpm/yarn workspaces, Turbo, TS project refs)
  - packages/lib      (exports field with subpath, default+named exports)
  - packages/ui       (consumes @lib via TS paths)
  - apps/web          (web app using @lib and @ui)
  - apps/mobile       (RN-like app with .native/.ios/.android file variants)

Suggested runs (using your extractor):
  # Start from any file and let it "walk up"
  depgraph tools:
    single-ts/src/main.ts
    single-js/index.js
    monorepo/apps/web/src/main.tsx
    monorepo/apps/mobile/src/index.native.tsx

Key edge cases present:
- Barrel files (re-exports)
- Default + named exports
- TS path aliases (@ui/*, @lib/*)
- Package.json "exports" with subpath ("./math")
- Monorepo symlinks/workspaces (pnpm-workspace.yaml + workspaces in package.json)
- RN-style platform resolution (.native/.ios/.android)
- Dynamic import with a template string (single-ts/src/feature/dyn.ts)
TXT

echo "=> Done."
