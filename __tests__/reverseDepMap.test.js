import { reverseDepMap } from '../src/reverseDepMap.js';

describe('reverseDepMap', () => {
  it('should reverse a simple dependency map', () => {
    const depMap = {
      '/path/fileA.js': ['/path/fileB.js', '/path/fileC.js'],
      '/path/fileB.js': ['/path/fileC.js'],
      '/path/fileC.js': [],
    };

    const reversed = reverseDepMap(depMap);

    expect(reversed).toEqual({
      '/path/fileA.js': [],
      '/path/fileB.js': ['/path/fileA.js'],
      '/path/fileC.js': ['/path/fileA.js', '/path/fileB.js'],
    });
  });

  it('should handle files with no dependencies', () => {
    const depMap = {
      '/path/fileA.js': [],
      '/path/fileB.js': [],
    };

    const reversed = reverseDepMap(depMap);

    expect(reversed).toEqual({
      '/path/fileA.js': [],
      '/path/fileB.js': [],
    });
  });

  it('should handle circular dependencies', () => {
    const depMap = {
      '/path/fileA.js': ['/path/fileB.js'],
      '/path/fileB.js': ['/path/fileA.js'],
    };

    const reversed = reverseDepMap(depMap);

    expect(reversed).toEqual({
      '/path/fileA.js': ['/path/fileB.js'],
      '/path/fileB.js': ['/path/fileA.js'],
    });
  });

  it('should handle files imported by multiple files', () => {
    const depMap = {
      '/path/fileA.js': ['/path/shared.js'],
      '/path/fileB.js': ['/path/shared.js'],
      '/path/fileC.js': ['/path/shared.js'],
      '/path/shared.js': [],
    };

    const reversed = reverseDepMap(depMap);

    expect(reversed['/path/shared.js']).toHaveLength(3);
    expect(reversed['/path/shared.js']).toContain('/path/fileA.js');
    expect(reversed['/path/shared.js']).toContain('/path/fileB.js');
    expect(reversed['/path/shared.js']).toContain('/path/fileC.js');
  });

  it('should handle empty dependency map', () => {
    const depMap = {};
    const reversed = reverseDepMap(depMap);
    expect(reversed).toEqual({});
  });
});
