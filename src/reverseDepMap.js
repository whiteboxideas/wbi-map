/**
 * Reverses a dependency map from { file: [imports] } to { file: [importedBy] }
 * @param {Object} depMap - Original dependency map where keys are files and values are arrays of files they import
 * @returns {Object} Reversed map where keys are files and values are arrays of files that import them
 */
export function reverseDepMap(depMap) {
  const reversed = {};

  // Initialize all files in the reversed map (even if they have no dependents)
  for (const file of Object.keys(depMap)) {
    if (!reversed[file]) {
      reversed[file] = [];
    }
  }

  // Build the reverse relationships
  for (const [file, imports] of Object.entries(depMap)) {
    for (const imported of imports) {
      if (!reversed[imported]) {
        reversed[imported] = [];
      }
      reversed[imported].push(file);
    }
  }

  return reversed;
}
