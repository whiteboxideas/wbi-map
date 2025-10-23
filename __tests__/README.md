# Test Suite Documentation

This directory contains comprehensive tests for the `wbi-map` package, validating both the core functionality and CLI interface.

## Test Files

### 1. `reverseDepMap.test.js` - Unit Tests

Tests the `reverseDepMap` function in isolation:

- **Simple dependency reversal**: Basic A→B becomes B←A transformation
- **Empty dependencies**: Files with no imports
- **Circular dependencies**: A→B and B→A circular references
- **Shared dependencies**: Multiple files importing the same file
- **Edge cases**: Empty dependency maps

### 2. `fixtures.test.js` - Integration Tests

Tests against real project fixtures to validate end-to-end functionality:

#### single-js Fixture

- Validates dependency map generation for JavaScript projects
- Verifies all paths are absolute
- Tests reverse dependency generation
- Validates transitive dependencies (e.g., index.js → feature/a.js → utils/index.js → utils/math.js)
- Ensures bidirectional consistency between `deps` and `dependents` maps

#### single-ts Fixture

- Validates TypeScript project analysis with tsconfig
- Tests TypeScript-specific import patterns
- Verifies absolute path generation
- Ensures bidirectional consistency

#### monorepo Fixture

- Tests complex monorepo structures with multiple packages and apps
- Validates cross-package dependency tracking
- Tests that both apps/ and packages/ directories are scanned
- Verifies consistency across large codebases

### 3. `cli.test.js` - CLI Integration Tests

End-to-end tests of the command-line interface:

- **File creation**: Verifies both `deps.json` and `dependents.json` are created
- **Valid JSON output**: Ensures both files contain valid, parseable JSON
- **Matching file sets**: Verifies both outputs have the same set of files as keys
- **Correct reversal**: Validates that dependency relationships are properly inverted
- **TypeScript support**: Tests CLI with TypeScript projects and tsconfig
- **Default filenames**: Verifies default output names when not specified

## Test Coverage

The test suite provides comprehensive coverage:

- ✅ **26 total tests**, all passing
- ✅ Unit tests for core logic
- ✅ Integration tests with real fixtures
- ✅ CLI end-to-end tests
- ✅ Multiple project types (JS, TS, monorepo)
- ✅ Edge cases and error conditions

## Running Tests

```bash
# Run all tests
npm test

# Run in watch mode
npm run test:watch

# Run with coverage
npm test -- --coverage
```

## Fixtures Used

Tests run against the following fixtures in `../fixtures/`:

- **single-js**: Simple JavaScript project with CommonJS modules
- **single-ts**: TypeScript project with ES modules
- **monorepo**: Complex monorepo with Turbo, pnpm workspaces, and multiple packages

## Key Test Patterns

### Bidirectional Consistency

Many tests verify that for every relationship `A → B` in the deps map, there exists the inverse relationship `B ← A` in the dependents map:

```javascript
// Forward: A imports B
deps[A].includes(B);

// Reverse: B is imported by A
dependents[B].includes(A);
```

### Absolute Path Validation

All tests verify that dependency paths are absolute, not relative:

```javascript
expect(path.isAbsolute(file)).toBe(true);
```

### Transitive Dependency Tracking

Tests validate that the entire dependency chain is captured correctly, not just direct dependencies.
