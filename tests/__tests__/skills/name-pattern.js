import {
  readFileSync,
} from 'node:fs'
import {
  join,
} from 'node:path'
import {
  fileURLToPath,
} from 'node:url'

const repoRoot = fileURLToPath(new URL('../../../', import.meta.url))

/*
 * The rule for a valid skill name is written out in both scripts on purpose, so
 * that neither skill's script has to import from the other's. The prefix itself
 * is not written there — both take it from `hora.skills.config.js`. So what is
 * pinned here is that both scripts read the one place stating the prefix, and
 * that the pattern they build from it is the same pattern.
 *
 * The 64 is the limit an installed skill name has to stay within, prefix and
 * hyphen included. After the prefix come lowercase letters and digits joined by
 * single hyphens.
 */
describe('Skill name pattern', () => {
  describe('is declared identically by every script that enforces it', () => {
    const cases = [
      { scriptPath: '.claude/skills/audit/scripts/audit.js' },
      { scriptPath: '.claude/skills/build/scripts/build.js' },
    ]

    test.each(cases)('$scriptPath', ({ scriptPath }) => {
      const content = readFileSync(join(repoRoot, scriptPath), 'utf8')

      expect(content)
        .toContain('const prefix = config.skillPrefix')

      /*
       * A regular expression rather than a plain string, because the source line
       * holds `${` and a string carrying that trips `no-template-curly-in-string`.
       */
      expect(content)
        .toMatch(/const namePattern = new RegExp\(`\^\(\?=\.\{1,64\}\$\)\$\{prefix\}-\[a-z0-9\]\+\(\?:-\[a-z0-9\]\+\)\*\$`, 'u'\)/u)
    })
  })
})
