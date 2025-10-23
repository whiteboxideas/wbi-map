import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { runMadgeAndGetAbsoluteMap } from '../src/runMadge.js';
import { reverseDepMap } from '../src/reverseDepMap.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const fixturesDir = path.resolve(__dirname, '../../fixtures');

describe('wbi-map fixtures integration tests', () => {
  describe('single-js fixture', () => {
    let depsMap;
    let reverseDepsMap;
    const fixtureDir = path.join(fixturesDir, 'single-js');

    beforeAll(async () => {
      depsMap = await runMadgeAndGetAbsoluteMap({
        src: path.join(fixtureDir, 'index.js'),
        fileExtensions: ['js'],
        includeNpm: false,
        baseDir: fixtureDir,
      });
      reverseDepsMap = reverseDepMap(depsMap);
    });

    it('should generate dependency map', () => {
      expect(depsMap).toBeDefined();
      expect(Object.keys(depsMap).length).toBeGreaterThan(0);
    });

    it('should have absolute paths in dependency map', () => {
      for (const file of Object.keys(depsMap)) {
        expect(path.isAbsolute(file)).toBe(true);
        for (const dep of depsMap[file]) {
          expect(path.isAbsolute(dep)).toBe(true);
        }
      }
    });

    it('should generate reverse dependency map', () => {
      expect(reverseDepsMap).toBeDefined();
      expect(Object.keys(reverseDepsMap).length).toBe(
        Object.keys(depsMap).length
      );
    });

    it('should correctly reverse dependencies', () => {
      // Find index.js and src/feature/a.js
      const indexJs = Object.keys(depsMap).find((f) => f.endsWith('index.js'));
      const featureA = Object.keys(depsMap).find((f) =>
        f.endsWith('src/feature/a.js')
      );

      expect(indexJs).toBeDefined();
      expect(featureA).toBeDefined();

      // index.js imports src/feature/a.js
      expect(depsMap[indexJs]).toContain(featureA);

      // So in reverse, src/feature/a.js should be imported by index.js
      expect(reverseDepsMap[featureA]).toContain(indexJs);
    });

    it('should handle transitive dependencies correctly', () => {
      // Find utils files
      const mathJs = Object.keys(depsMap).find((f) =>
        f.endsWith('src/utils/math.js')
      );
      const utilsIndex = Object.keys(depsMap).find((f) =>
        f.endsWith('src/utils/index.js')
      );
      const featureA = Object.keys(depsMap).find((f) =>
        f.endsWith('src/feature/a.js')
      );

      expect(mathJs).toBeDefined();
      expect(utilsIndex).toBeDefined();

      // utils/index.js re-exports math.js
      expect(depsMap[utilsIndex]).toContain(mathJs);

      // feature/a.js imports from utils
      expect(depsMap[featureA]).toContain(utilsIndex);

      // In reverse: math.js should be imported by utils/index.js
      expect(reverseDepsMap[mathJs]).toContain(utilsIndex);

      // utils/index.js should be imported by feature/a.js
      expect(reverseDepsMap[utilsIndex]).toContain(featureA);
    });

    it('should verify consistency between deps and reverse deps', () => {
      // For every A -> B relationship in depsMap,
      // there should be a B -> A relationship in reverseDepsMap
      for (const [file, deps] of Object.entries(depsMap)) {
        for (const dep of deps) {
          expect(reverseDepsMap[dep]).toContain(file);
        }
      }

      // And vice versa
      for (const [file, importedBy] of Object.entries(reverseDepsMap)) {
        for (const importer of importedBy) {
          expect(depsMap[importer]).toContain(file);
        }
      }
    });
  });

  describe('single-ts fixture', () => {
    let depsMap;
    let reverseDepsMap;
    const fixtureDir = path.join(fixturesDir, 'single-ts');

    beforeAll(async () => {
      const tsConfigPath = path.join(fixtureDir, 'tsconfig.json');
      depsMap = await runMadgeAndGetAbsoluteMap({
        src: path.join(fixtureDir, 'src'),
        tsConfig: tsConfigPath,
        fileExtensions: ['ts'],
        includeNpm: false,
        baseDir: fixtureDir,
      });
      reverseDepsMap = reverseDepMap(depsMap);
    });

    it('should generate dependency map for TypeScript', () => {
      expect(depsMap).toBeDefined();
      expect(Object.keys(depsMap).length).toBeGreaterThan(0);
    });

    it('should have absolute paths', () => {
      for (const file of Object.keys(depsMap)) {
        expect(path.isAbsolute(file)).toBe(true);
      }
    });

    it('should correctly handle TypeScript imports', () => {
      const mainTs = Object.keys(depsMap).find((f) => f.endsWith('main.ts'));
      const mathTs = Object.keys(depsMap).find((f) =>
        f.endsWith('utils/math.ts')
      );
      const utilsIndex = Object.keys(depsMap).find((f) =>
        f.endsWith('utils/index.ts')
      );

      expect(mainTs).toBeDefined();

      // main.ts should import from utils
      if (mathTs) {
        expect(
          depsMap[mainTs].includes(mathTs) ||
            depsMap[mainTs].includes(utilsIndex)
        ).toBe(true);
      }
    });

    it('should verify consistency between deps and reverse deps', () => {
      for (const [file, deps] of Object.entries(depsMap)) {
        for (const dep of deps) {
          expect(reverseDepsMap[dep]).toContain(file);
        }
      }
    });
  });

  describe('monorepo fixture', () => {
    let depsMap;
    let reverseDepsMap;
    const fixtureDir = path.join(fixturesDir, 'monorepo');

    beforeAll(async () => {
      const tsConfigPath = path.join(fixtureDir, 'tsconfig.json');
      depsMap = await runMadgeAndGetAbsoluteMap({
        src: [path.join(fixtureDir, 'apps'), path.join(fixtureDir, 'packages')],
        tsConfig: tsConfigPath,
        fileExtensions: ['ts', 'tsx'],
        includeNpm: false,
        baseDir: fixtureDir,
      });
      reverseDepsMap = reverseDepMap(depsMap);
    });

    it('should generate dependency map for monorepo', () => {
      expect(depsMap).toBeDefined();
      expect(Object.keys(depsMap).length).toBeGreaterThan(0);
    });

    it('should include files from both apps and packages', () => {
      const files = Object.keys(depsMap);
      const hasApps = files.some((f) => f.includes('/apps/'));
      const hasPackages = files.some((f) => f.includes('/packages/'));

      expect(hasApps).toBe(true);
      expect(hasPackages).toBe(true);
    });

    it('should handle cross-package dependencies', () => {
      // UI package Button component
      const buttonFile = Object.keys(depsMap).find((f) =>
        f.endsWith('packages/ui/src/Button.tsx')
      );

      if (buttonFile && reverseDepsMap[buttonFile]) {
        // Button should be imported by some app or package
        expect(reverseDepsMap[buttonFile].length).toBeGreaterThan(0);
      }
    });

    it('should verify consistency in monorepo', () => {
      for (const [file, deps] of Object.entries(depsMap)) {
        for (const dep of deps) {
          if (reverseDepsMap[dep]) {
            expect(reverseDepsMap[dep]).toContain(file);
          }
        }
      }
    });

    it('should have all reverse deps pointing to valid files in deps map', () => {
      const depsMapKeys = new Set(Object.keys(depsMap));

      // Only check importers that are in the original scan
      for (const [file, importedBy] of Object.entries(reverseDepsMap)) {
        for (const importer of importedBy) {
          // The importer should be a file that was part of the scan
          // If it's not in depsMap, it means it wasn't scanned
          // This is OK for external deps, but all our fixture files should be there
          if (importer.includes('/fixtures/monorepo/')) {
            expect(depsMapKeys.has(importer)).toBe(true);
          }
        }
      }
    });
  });
});
