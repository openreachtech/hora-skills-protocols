import {
  fileURLToPath,
} from 'node:url'

import MarkdownDocumentCatalog from '../../tools/MarkdownDocumentCatalog.js'

/*
 * Markdown links inside kit/ are checked here because nothing else does: lint
 * never opens a .md file, and the name audit only compares directory names.
 * A section renamed without its links repointed would therefore ship silently.
 *
 * dist/ is a verbatim copy made by the build, so checking kit/ covers
 * what is published.
 *
 * One test covers every document, because a pack with no skill holds no document
 * and Jest refuses a table of no case.
 */
describe('Documents under kit/', () => {
  describe('should hold no link that resolves to nothing', () => {
    const rootPath = fileURLToPath(new URL('../../../kit/', import.meta.url))

    test('every document', () => {
      const received = MarkdownDocumentCatalog.create({
        rootPath,
      })
        .collectBrokenLinks()

      expect(received)
        .toEqual([])
    })
  })
})
