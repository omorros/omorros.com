import { registerHooks } from 'node:module'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

// Lets the unit tests import the site's own data files, which are written for
// Next: they import '@/...' for src/ and leave out the '.ts' ending. Node does
// neither on its own, so `npm test` loads these hooks first (--import). A
// JavaScript file, so the build's type check never reads it.

const SRC = fileURLToPath(new URL('../../src/', import.meta.url))
// Tried in turn when an import names a file or folder without its ending.
const ENDINGS = ['.ts', '/index.ts']

registerHooks({
  resolve(specifier, context, nextResolve) {
    const target = specifier.startsWith('@/') ? pathToFileURL(path.join(SRC, specifier.slice(2))).href : specifier
    try {
      return nextResolve(target, context)
    } catch (error) {
      if (error.code !== 'ERR_MODULE_NOT_FOUND' && error.code !== 'ERR_UNSUPPORTED_DIR_IMPORT') throw error
      for (const ending of ENDINGS) {
        try {
          return nextResolve(target + ending, context)
        } catch {
          // Not this ending; try the next one.
        }
      }
      throw error
    }
  },
})
