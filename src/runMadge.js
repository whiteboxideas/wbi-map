import madge from 'madge';
import { ensureAbsolute } from './ensureAbsolute.js';

export async function runMadgeAndGetAbsoluteMap(opts) {
  const {
    src,
    tsConfig,
    fileExtensions = ['ts', 'tsx', 'js', 'jsx'],
    includeNpm = false,
    excludeRegExp,
    baseDir = process.cwd(),
  } = opts;

  const madgeOpts = { tsConfig, fileExtensions, includeNpm };
  if (excludeRegExp) {
    madgeOpts.excludeRegExp = excludeRegExp;
  }

  const res = await madge(src, madgeOpts);
  return ensureAbsolute(res.obj(), baseDir);
}
