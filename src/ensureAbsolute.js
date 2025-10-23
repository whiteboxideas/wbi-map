import path from 'path';

export function ensureAbsolute(map, baseDir) {
  const out = {};
  for (const [file, deps] of Object.entries(map)) {
    const absFile = path.resolve(baseDir, file);
    out[absFile] = (deps || []).map((d) => path.resolve(baseDir, d));
  }
  return out;
}
