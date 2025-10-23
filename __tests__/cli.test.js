import path from 'path';
import fs from 'fs';
import { execSync } from 'child_process';
import os from 'os';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const fixturesDir = path.resolve(__dirname, '../../fixtures');
const wbiMapBin = path.resolve(__dirname, '../bin/wbi-map');

describe('wbi-map CLI', () => {
  let tempDir;

  beforeEach(() => {
    // Create a temporary directory for outputs
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wbi-map-test-'));
  });

  afterEach(() => {
    // Clean up temp directory
    if (tempDir && fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('should create both deps.json and dependents.json files', () => {
    const fixtureDir = path.join(fixturesDir, 'single-js');
    const depsOutput = path.join(tempDir, 'deps.json');
    const dependentsOutput = path.join(tempDir, 'dependents.json');

    execSync(
      `node ${wbiMapBin} --src ${path.join(
        fixtureDir,
        'index.js'
      )} --baseDir ${fixtureDir} --output ${depsOutput} --reverseOutput ${dependentsOutput}`,
      { encoding: 'utf-8' }
    );

    expect(fs.existsSync(depsOutput)).toBe(true);
    expect(fs.existsSync(dependentsOutput)).toBe(true);
  });

  it('should generate valid JSON in both output files', () => {
    const fixtureDir = path.join(fixturesDir, 'single-js');
    const depsOutput = path.join(tempDir, 'deps.json');
    const dependentsOutput = path.join(tempDir, 'dependents.json');

    execSync(
      `node ${wbiMapBin} --src ${path.join(
        fixtureDir,
        'index.js'
      )} --baseDir ${fixtureDir} --output ${depsOutput} --reverseOutput ${dependentsOutput}`,
      { encoding: 'utf-8' }
    );

    const depsContent = fs.readFileSync(depsOutput, 'utf-8');
    const dependentsContent = fs.readFileSync(dependentsOutput, 'utf-8');

    let deps, dependents;
    expect(() => {
      deps = JSON.parse(depsContent);
    }).not.toThrow();
    expect(() => {
      dependents = JSON.parse(dependentsContent);
    }).not.toThrow();

    expect(typeof deps).toBe('object');
    expect(typeof dependents).toBe('object');
  });

  it('should have matching file sets in both outputs', () => {
    const fixtureDir = path.join(fixturesDir, 'single-js');
    const depsOutput = path.join(tempDir, 'deps.json');
    const dependentsOutput = path.join(tempDir, 'dependents.json');

    execSync(
      `node ${wbiMapBin} --src ${path.join(
        fixtureDir,
        'index.js'
      )} --baseDir ${fixtureDir} --output ${depsOutput} --reverseOutput ${dependentsOutput}`,
      { encoding: 'utf-8' }
    );

    const deps = JSON.parse(fs.readFileSync(depsOutput, 'utf-8'));
    const dependents = JSON.parse(fs.readFileSync(dependentsOutput, 'utf-8'));

    const depsFiles = Object.keys(deps);
    const dependentsFiles = Object.keys(dependents);

    expect(depsFiles.length).toBe(dependentsFiles.length);
    expect(new Set(depsFiles)).toEqual(new Set(dependentsFiles));
  });

  it('should correctly reverse the dependency relationships', () => {
    const fixtureDir = path.join(fixturesDir, 'single-js');
    const depsOutput = path.join(tempDir, 'deps.json');
    const dependentsOutput = path.join(tempDir, 'dependents.json');

    execSync(
      `node ${wbiMapBin} --src ${path.join(
        fixtureDir,
        'index.js'
      )} --baseDir ${fixtureDir} --output ${depsOutput} --reverseOutput ${dependentsOutput}`,
      { encoding: 'utf-8' }
    );

    const deps = JSON.parse(fs.readFileSync(depsOutput, 'utf-8'));
    const dependents = JSON.parse(fs.readFileSync(dependentsOutput, 'utf-8'));

    // For every A -> B in deps, there should be B -> A in dependents
    for (const [file, imports] of Object.entries(deps)) {
      for (const importedFile of imports) {
        expect(dependents[importedFile]).toContain(file);
      }
    }

    // And vice versa
    for (const [file, importedBy] of Object.entries(dependents)) {
      for (const importer of importedBy) {
        expect(deps[importer]).toContain(file);
      }
    }
  });

  it('should work with TypeScript files', () => {
    const fixtureDir = path.join(fixturesDir, 'single-ts');
    const tsConfigPath = path.join(fixtureDir, 'tsconfig.json');
    const depsOutput = path.join(tempDir, 'deps.json');
    const dependentsOutput = path.join(tempDir, 'dependents.json');

    execSync(
      `node ${wbiMapBin} --src ${path.join(
        fixtureDir,
        'src'
      )} --tsconfig ${tsConfigPath} --baseDir ${fixtureDir} --extensions ts --output ${depsOutput} --reverseOutput ${dependentsOutput}`,
      { encoding: 'utf-8' }
    );

    expect(fs.existsSync(depsOutput)).toBe(true);
    expect(fs.existsSync(dependentsOutput)).toBe(true);

    const deps = JSON.parse(fs.readFileSync(depsOutput, 'utf-8'));
    const dependents = JSON.parse(fs.readFileSync(dependentsOutput, 'utf-8'));

    expect(Object.keys(deps).length).toBeGreaterThan(0);
    expect(Object.keys(dependents).length).toBeGreaterThan(0);
  });

  it('should use default output names when not specified', () => {
    const fixtureDir = path.join(fixturesDir, 'single-js');
    const originalCwd = process.cwd();

    try {
      process.chdir(tempDir);

      execSync(
        `node ${wbiMapBin} --src ${path.join(
          fixtureDir,
          'index.js'
        )} --baseDir ${fixtureDir}`,
        { encoding: 'utf-8' }
      );

      expect(fs.existsSync(path.join(tempDir, 'deps.json'))).toBe(true);
      expect(fs.existsSync(path.join(tempDir, 'dependents.json'))).toBe(true);
    } finally {
      process.chdir(originalCwd);
    }
  });
});
