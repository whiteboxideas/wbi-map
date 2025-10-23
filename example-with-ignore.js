#!/usr/bin/env node

/**
 * Example usage of generateDependencyMaps with ignoreFolders
 * Run this with: node example-with-ignore.js
 */

import { generateDependencyMaps } from './src/wbiMap.js';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function runExample() {
  try {
    console.log('🚀 Generating dependency maps with folder exclusions...\n');

    // Example: Analyze the fixtures/single-js directory, excluding the feature folder
    const result = await generateDependencyMaps({
      src: path.join(__dirname, '../fixtures/single-js/src'),
      fileExtensions: ['js'],
      ignoreFolders: ['feature'], // Exclude the feature folder
      baseDir: path.join(__dirname, '../fixtures/single-js'),
      outputDir: path.join(__dirname, './example-output-filtered'),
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

    console.log('\n📝 Files included:');
    for (const file of Object.keys(result.depsMap)) {
      console.log(`   - ${path.basename(file)}`);
    }

    console.log('\n💡 Note: Files in the "feature" folder were excluded');
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

runExample();
