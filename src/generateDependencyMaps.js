import path from 'path';
import fs from 'fs';
import { runMadgeAndGetAbsoluteMap } from './runMadge.js';
import { reverseDepMap } from './reverseDepMap.js';

/**
 * Convert folder patterns to an array of regex patterns for madge
 * @param {string[]} folders - Array of folder paths or patterns to exclude
 * @returns {string[]|undefined} Array of regular expression pattern strings to match excluded paths
 */
function createExcludePattern(folders) {
  if (!folders || folders.length === 0) {
    return undefined;
  }

  // Escape special regex characters and create pattern
  const patterns = folders.map((folder) => {
    // Remove leading/trailing slashes
    const cleaned = folder.replace(/^\/+|\/+$/g, '');
    // Escape special regex characters except *
    const escaped = cleaned.replace(/[.+?^${}()|[\]\\]/g, '\\$&');
    // Convert * to .* for glob matching
    const pattern = escaped.replace(/\*/g, '.*');
    // Match the folder path anywhere in the file path
    return pattern;
  });

  // Return array of patterns (madge expects an array)
  return patterns;
}

/**
 * Generate dependency maps and export them to JSON files
 * @param {Object} options - Configuration options
 * @param {string|string[]} options.src - Source directory or glob pattern(s)
 * @param {string} [options.tsConfig] - Path to tsconfig.json
 * @param {string[]} [options.fileExtensions=['ts','tsx','js','jsx']] - File extensions to analyze
 * @param {boolean} [options.includeNpm=false] - Include node_modules dependencies
 * @param {string[]} [options.ignoreFolders=[]] - Array of folder paths or patterns to exclude (supports * wildcards)
 * @param {string} [options.baseDir=process.cwd()] - Base directory for absolute paths
 * @param {string} options.outputDir - Directory where JSON files will be created
 * @returns {Promise<Object>} Object containing paths to generated files and the maps
 */
export async function generateDependencyMaps(options) {
  const {
    src,
    tsConfig,
    fileExtensions = ['ts', 'tsx', 'js', 'jsx'],
    includeNpm = false,
    ignoreFolders = [],
    baseDir = process.cwd(),
    outputDir,
  } = options;

  // Validate required parameters
  if (!src) {
    throw new Error('src parameter is required');
  }
  if (!outputDir) {
    throw new Error('outputDir parameter is required');
  }

  // Resolve baseDir to absolute path
  const absoluteBaseDir = path.resolve(baseDir);

  // Create exclude pattern from ignoreFolders
  const excludeRegExp = createExcludePattern(ignoreFolders);

  // Generate the forward dependency map (file -> files it imports)
  const depsMap = await runMadgeAndGetAbsoluteMap({
    src,
    tsConfig,
    fileExtensions,
    includeNpm,
    excludeRegExp,
    baseDir: absoluteBaseDir,
  });

  // Generate the reverse dependency map (file -> files that import it)
  const reverseDepsMap = reverseDepMap(depsMap);

  // Ensure output directory exists
  const absoluteOutputDir = path.resolve(outputDir);
  if (!fs.existsSync(absoluteOutputDir)) {
    fs.mkdirSync(absoluteOutputDir, { recursive: true });
  }

  // Write filesAndWhatItImports.json (forward dependencies)
  const importsPath = path.join(
    absoluteOutputDir,
    'filesAndWhatItImports.json'
  );
  fs.writeFileSync(importsPath, JSON.stringify(depsMap, null, 2));

  // Write filesWhereTheyAreUsed.json (reverse dependencies)
  const usedPath = path.join(absoluteOutputDir, 'filesWhereTheyAreUsed.json');
  fs.writeFileSync(usedPath, JSON.stringify(reverseDepsMap, null, 2));

  return {
    filesAndWhatItImports: importsPath,
    filesWhereTheyAreUsed: usedPath,
    depsMap,
    reverseDepsMap,
  };
}
