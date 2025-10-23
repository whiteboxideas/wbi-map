#!/usr/bin/env node

/**
 * Script to generate dependency maps for the RBI project
 */

import { generateDependencyMaps } from './src/wbiMap.js';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function runRBI() {
  try {
    console.log('🚀 Generating dependency maps for RBI project...\n');

    // Common folders to exclude (you can modify this list as needed)
    const ignoreFolders = [
      '__tests__',
      '__mocks__',
      'node_modules',
      '.git',
      'dist',
      'build',
      'coverage',
    ];

    console.log('🚫 Excluding folders:', ignoreFolders.join(', '), '\n');

    const result = await generateDependencyMaps({
      src: '/Users/wbi/Documents/code/cAirtouchmedia/rbi',
      tsConfig: '/Users/wbi/Documents/code/cAirtouchmedia/rbi/tsconfig.json',
      fileExtensions: ['ts', 'tsx', 'js', 'jsx'],
      includeNpm: false,
      ignoreFolders, // Exclude common test and build folders
      baseDir: '/Users/wbi/Documents/code/cAirtouchmedia/rbi',
      outputDir: path.join(__dirname, '../dependecyRBEOutput'),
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

    console.log('✨ Done!');
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

runRBI();
