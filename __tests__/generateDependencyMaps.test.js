import { describe, test, expect, beforeEach, afterEach } from '@jest/globals';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { generateDependencyMaps } from '../src/generateDependencyMaps.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

describe('generateDependencyMaps', () => {
  const fixturesRoot = path.resolve(__dirname, '../../fixtures');
  const testOutputDir = path.resolve(__dirname, '../test-output');

  beforeEach(() => {
    // Clean up test output directory before each test
    if (fs.existsSync(testOutputDir)) {
      fs.rmSync(testOutputDir, { recursive: true, force: true });
    }
  });

  afterEach(() => {
    // Clean up test output directory after each test
    if (fs.existsSync(testOutputDir)) {
      fs.rmSync(testOutputDir, { recursive: true, force: true });
    }
  });

  test('should throw error when src is missing', async () => {
    await expect(
      generateDependencyMaps({
        outputDir: testOutputDir,
      })
    ).rejects.toThrow('src parameter is required');
  });

  test('should throw error when outputDir is missing', async () => {
    await expect(
      generateDependencyMaps({
        src: 'src',
      })
    ).rejects.toThrow('outputDir parameter is required');
  });

  test('should generate files for single-js fixture', async () => {
    const fixtureDir = path.join(fixturesRoot, 'single-js');
    const srcPath = path.join(fixtureDir, 'src');

    const result = await generateDependencyMaps({
      src: srcPath,
      fileExtensions: ['js'],
      baseDir: fixtureDir,
      outputDir: testOutputDir,
    });

    // Check that files were created
    expect(fs.existsSync(result.filesAndWhatItImports)).toBe(true);
    expect(fs.existsSync(result.filesWhereTheyAreUsed)).toBe(true);

    // Check file names
    expect(path.basename(result.filesAndWhatItImports)).toBe(
      'filesAndWhatItImports.json'
    );
    expect(path.basename(result.filesWhereTheyAreUsed)).toBe(
      'filesWhereTheyAreUsed.json'
    );

    // Check that maps are returned
    expect(result.depsMap).toBeDefined();
    expect(result.reverseDepsMap).toBeDefined();

    // Read and verify the generated files
    const importsContent = JSON.parse(
      fs.readFileSync(result.filesAndWhatItImports, 'utf8')
    );
    const usedContent = JSON.parse(
      fs.readFileSync(result.filesWhereTheyAreUsed, 'utf8')
    );

    expect(Object.keys(importsContent).length).toBeGreaterThan(0);
    expect(Object.keys(usedContent).length).toBeGreaterThan(0);

    // Verify that all paths are absolute
    for (const file of Object.keys(importsContent)) {
      expect(path.isAbsolute(file)).toBe(true);
    }
  });

  test('should generate files for single-ts fixture', async () => {
    const fixtureDir = path.join(fixturesRoot, 'single-ts');
    const srcPath = path.join(fixtureDir, 'src');
    const tsConfigPath = path.join(fixtureDir, 'tsconfig.json');

    const result = await generateDependencyMaps({
      src: srcPath,
      tsConfig: tsConfigPath,
      fileExtensions: ['ts'],
      baseDir: fixtureDir,
      outputDir: testOutputDir,
    });

    expect(fs.existsSync(result.filesAndWhatItImports)).toBe(true);
    expect(fs.existsSync(result.filesWhereTheyAreUsed)).toBe(true);

    // Read and verify the generated files
    const importsContent = JSON.parse(
      fs.readFileSync(result.filesAndWhatItImports, 'utf8')
    );
    const usedContent = JSON.parse(
      fs.readFileSync(result.filesWhereTheyAreUsed, 'utf8')
    );

    expect(Object.keys(importsContent).length).toBeGreaterThan(0);
    expect(Object.keys(usedContent).length).toBeGreaterThan(0);
  });

  test('should create output directory if it does not exist', async () => {
    const fixtureDir = path.join(fixturesRoot, 'single-js');
    const srcPath = path.join(fixtureDir, 'src');
    const nestedOutputDir = path.join(testOutputDir, 'nested', 'deep', 'dir');

    expect(fs.existsSync(nestedOutputDir)).toBe(false);

    const result = await generateDependencyMaps({
      src: srcPath,
      fileExtensions: ['js'],
      baseDir: fixtureDir,
      outputDir: nestedOutputDir,
    });

    expect(fs.existsSync(nestedOutputDir)).toBe(true);
    expect(fs.existsSync(result.filesAndWhatItImports)).toBe(true);
    expect(fs.existsSync(result.filesWhereTheyAreUsed)).toBe(true);
  });

  test('should handle monorepo fixture', async () => {
    const fixtureDir = path.join(fixturesRoot, 'monorepo');
    const appsPath = path.join(fixtureDir, 'apps');
    const packagesPath = path.join(fixtureDir, 'packages');
    const tsConfigPath = path.join(fixtureDir, 'tsconfig.json');

    const result = await generateDependencyMaps({
      src: [appsPath, packagesPath],
      tsConfig: tsConfigPath,
      fileExtensions: ['ts', 'tsx'],
      baseDir: fixtureDir,
      outputDir: testOutputDir,
    });

    expect(fs.existsSync(result.filesAndWhatItImports)).toBe(true);
    expect(fs.existsSync(result.filesWhereTheyAreUsed)).toBe(true);

    const importsContent = JSON.parse(
      fs.readFileSync(result.filesAndWhatItImports, 'utf8')
    );
    const usedContent = JSON.parse(
      fs.readFileSync(result.filesWhereTheyAreUsed, 'utf8')
    );

    // Should have files from both apps and packages
    expect(Object.keys(importsContent).length).toBeGreaterThan(0);
    expect(Object.keys(usedContent).length).toBeGreaterThan(0);
  });

  test('return value should match file contents', async () => {
    const fixtureDir = path.join(fixturesRoot, 'single-js');
    const srcPath = path.join(fixtureDir, 'src');

    const result = await generateDependencyMaps({
      src: srcPath,
      fileExtensions: ['js'],
      baseDir: fixtureDir,
      outputDir: testOutputDir,
    });

    // Read the generated files
    const importsFromFile = JSON.parse(
      fs.readFileSync(result.filesAndWhatItImports, 'utf8')
    );
    const usedFromFile = JSON.parse(
      fs.readFileSync(result.filesWhereTheyAreUsed, 'utf8')
    );

    // Compare with returned maps
    expect(result.depsMap).toEqual(importsFromFile);
    expect(result.reverseDepsMap).toEqual(usedFromFile);
  });

  test('should exclude folders based on ignoreFolders option', async () => {
    const fixtureDir = path.join(fixturesRoot, 'single-js');
    const srcPath = path.join(fixtureDir, 'src');

    // Generate without exclusions
    const resultAll = await generateDependencyMaps({
      src: srcPath,
      fileExtensions: ['js'],
      baseDir: fixtureDir,
      outputDir: path.join(testOutputDir, 'all'),
    });

    // Generate with exclusions
    const resultFiltered = await generateDependencyMaps({
      src: srcPath,
      fileExtensions: ['js'],
      ignoreFolders: ['feature'],
      baseDir: fixtureDir,
      outputDir: path.join(testOutputDir, 'filtered'),
    });

    // Should have fewer files when excluding feature folder
    const allFiles = Object.keys(resultAll.depsMap);
    const filteredFiles = Object.keys(resultFiltered.depsMap);

    expect(filteredFiles.length).toBeLessThan(allFiles.length);

    // Should not include files from feature folder
    for (const file of filteredFiles) {
      expect(file).not.toMatch(/\/feature\//);
    }
  });

  test('should support wildcard patterns in ignoreFolders', async () => {
    const fixtureDir = path.join(fixturesRoot, 'single-js');
    const srcPath = path.join(fixtureDir, 'src');

    const result = await generateDependencyMaps({
      src: srcPath,
      fileExtensions: ['js'],
      ignoreFolders: ['feature/*.js'], // Match any .js file in feature folder
      baseDir: fixtureDir,
      outputDir: testOutputDir,
    });

    // Should not include .js files from feature folder
    for (const file of Object.keys(result.depsMap)) {
      expect(file).not.toMatch(/\/feature\/.*\.js$/);
    }

    // Should still have utils files
    const hasUtilsFiles = Object.keys(result.depsMap).some((file) =>
      file.includes('/utils/')
    );
    expect(hasUtilsFiles).toBe(true);
  });

  test('should handle multiple ignore patterns', async () => {
    const fixtureDir = path.join(fixturesRoot, 'monorepo');
    const appsPath = path.join(fixtureDir, 'apps');
    const packagesPath = path.join(fixtureDir, 'packages');
    const tsConfigPath = path.join(fixtureDir, 'tsconfig.json');

    const result = await generateDependencyMaps({
      src: [appsPath, packagesPath],
      tsConfig: tsConfigPath,
      fileExtensions: ['ts', 'tsx'],
      ignoreFolders: ['mobile', 'lib'],
      baseDir: fixtureDir,
      outputDir: testOutputDir,
    });

    // Should not include files from mobile or lib folders
    for (const file of Object.keys(result.depsMap)) {
      expect(file).not.toMatch(/\/mobile\//);
      expect(file).not.toMatch(/\/lib\//);
    }

    // Should still have some files
    expect(Object.keys(result.depsMap).length).toBeGreaterThan(0);
  });

  test('should handle empty ignoreFolders array', async () => {
    const fixtureDir = path.join(fixturesRoot, 'single-js');
    const srcPath = path.join(fixtureDir, 'src');

    const result = await generateDependencyMaps({
      src: srcPath,
      fileExtensions: ['js'],
      ignoreFolders: [],
      baseDir: fixtureDir,
      outputDir: testOutputDir,
    });

    expect(Object.keys(result.depsMap).length).toBeGreaterThan(0);
  });
});
