#!/usr/bin/env node

/**
 * Example usage of the generateDependencyMaps function
 * Run this with: node example.js
 */

import { generateDependencyMaps } from './src/wbiMap.js';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function runExample() {
  try {
    console.log('🚀 Generating dependency maps...\n');

    // Example: Analyze the fixtures/single-js directory
    const result = await generateDependencyMaps({
      src: path.join(__dirname, '../fixtures/single-js/src'),
      fileExtensions: ['js'],
      baseDir: path.join(__dirname, '../fixtures/single-js'),
      outputDir: path.join(__dirname, './example-output'),
    });

    console.log('✅ Successfully generated dependency maps!\n');
    console.log('📁 Output files:');
    console.log(`   - ${result.filesAndWhatItImports}`);
    console.log(`   - ${result.filesWhereTheyAreUsed}\n`);

    console.log('📊 Statistics:');
    console.log(
      `   - Total files analyzed: ${Object.keys(result.depsMap).length}`
    );
    console.log(
      `   - Files with dependencies: ${
        Object.values(result.depsMap).filter((deps) => deps.length > 0).length
      }`
    );
    console.log(
      `   - Files being imported: ${
        Object.values(result.reverseDepsMap).filter((deps) => deps.length > 0)
          .length
      }\n`
    );

    // Show a sample of the dependency map
    console.log('📝 Sample dependency map (first 3 entries):');
    const sampleEntries = Object.entries(result.depsMap).slice(0, 3);
    for (const [file, deps] of sampleEntries) {
      console.log(`   ${path.basename(file)} imports:`);
      if (deps.length === 0) {
        console.log(`      (no imports)`);
      } else {
        for (const dep of deps) {
          console.log(`      - ${path.basename(dep)}`);
        }
      }
    }
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

runExample();
