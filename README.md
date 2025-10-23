# wbi-map

Run Madge and output absolute-path dependency JSON files: both forward dependencies and reverse dependencies (dependents).

This package uses ES modules (`import`/`export` syntax).

## Install

```bash
npm install
```

## Features

- **Forward Dependencies (`deps.json`)**: Shows which files each file imports
  - Format: `{ "fileX": [files that fileX imports] }`
- **Reverse Dependencies (`dependents.json`)**: Shows which files import each file
  - Format: `{ "fileX": [files that import fileX] }`

## Usage

### Programmatic API

You can use `wbi-map` as a JavaScript module:

```javascript
import { generateDependencyMaps } from 'wbi-map';

// Generate dependency maps
const result = await generateDependencyMaps({
  src: 'src', // Source directory or glob pattern(s)
  tsConfig: 'tsconfig.json', // Optional: Path to tsconfig.json
  fileExtensions: ['ts', 'tsx', 'js', 'jsx'], // Optional: File extensions to analyze
  includeNpm: false, // Optional: Include node_modules
  ignoreFolders: ['__tests__', 'dist', '*.test.*'], // Optional: Folders/patterns to exclude
  baseDir: process.cwd(), // Optional: Base directory for absolute paths
  outputDir: './output', // Required: Directory to write JSON files
});

// Result contains:
// {
//   filesAndWhatItImports: '/absolute/path/to/filesAndWhatItImports.json',
//   filesWhereTheyAreUsed: '/absolute/path/to/filesWhereTheyAreUsed.json',
//   depsMap: { ... },         // The forward dependency map object
//   reverseDepsMap: { ... }   // The reverse dependency map object
// }
```

#### Generated Files

- **`filesAndWhatItImports.json`**: Maps each file to the files it imports
- **`filesWhereTheyAreUsed.json`**: Maps each file to the files that import it

### CLI Usage

```bash
wbi-map --src <source> [options]
```

#### Options

- `--src` (required): Source directory or glob pattern (comma-separated for multiple)
- `--tsconfig`: Path to tsconfig.json
- `--extensions`: Comma-separated file extensions (default: `ts,tsx,js,jsx`)
- `--includeNpm`: Include node_modules dependencies (default: `false`)
- `--ignore`: Comma-separated folder patterns to exclude (supports `*` wildcards)
- `--baseDir`: Base folder for absolute paths (default: current working directory)
- `--output`: Output file for forward dependencies (default: `deps.json`)
- `--reverseOutput`: Output file for reverse dependencies (default: `dependents.json`)

#### Examples

```bash
# Basic usage
wbi-map --src src --tsconfig tsconfig.json --output deps.json --reverseOutput dependents.json

# Exclude certain folders
wbi-map --src src --ignore "__tests__,dist,*.test.*" --output deps.json

# Multiple source directories with exclusions
wbi-map --src "apps,packages" --ignore "node_modules,__mocks__" --output deps.json
```

## Development

### Running Tests

The package includes a comprehensive test suite that validates functionality against fixture projects:

```bash
npm test
```

The test suite includes:

- **Unit tests**: Testing the `reverseDepMap` function with various scenarios
- **Integration tests**: Running against real fixture projects (single-js, single-ts, monorepo)
- **CLI tests**: End-to-end testing of the command-line interface

Test fixtures are located in `../fixtures/` and include:

- `single-js`: Simple JavaScript project
- `single-ts`: Simple TypeScript project
- `monorepo`: Complex monorepo with multiple apps and packages

### Watch Mode

For development, you can run tests in watch mode:

```bash
npm run test:watch
```
