import {
  existsSync,
  readdirSync,
  readFileSync,
} from 'node:fs'
import {
  join,
} from 'node:path'
import {
  fileURLToPath,
} from 'node:url'

import BOILERPLATE_TEMPLATE_FILES from '../../../.claude/skills/hora-skills-init/scripts/BOILERPLATE_TEMPLATE_FILES.js'

const repoRoot = fileURLToPath(new URL('../../../', import.meta.url))

const declarationSchema = JSON.parse(
  readFileSync(join(repoRoot, '.claude/skills/build/schemas/hora-package.schema.json'), 'utf8')
)

/**
 * The directories that hold nothing anybody authored.
 *
 * `.gitignore` names all four as regenerable output or as git's own, so a
 * placeholder found under them would be a copy rather than a source.
 */
const SKIPPED_DIRECTORY_NAMES = [
  '.git',
  'coverage',
  'dist',
  'node_modules',
]

/**
 * The two placeholders, written out here rather than imported.
 *
 * This file is deliberately left out of the conversion, so these stay the
 * boilerplate's own tokens after a clone has resolved everything else. What the
 * suite then asserts is that neither is left anywhere — which is the conversion
 * having succeeded, stated as the same rule that held before it ran.
 */
const PLACEHOLDERS = [
  '{{package-name-here}}',
  '@@@@',
]

/**
 * The paths that talk about the placeholders rather than carry them as values.
 *
 * The skill states what it replaces — `SKILL.md` explains it and the entry
 * script holds both literals to replace them with — and this file holds them in
 * order to search for them. Converting any of it would rewrite a statement
 * about the placeholders into a statement about the values they resolved to,
 * and the entry script would stop being able to find them at all.
 *
 * `BOILERPLATE_TEMPLATE_FILES.js` is the exception inside that folder, and it
 * names itself in `CONTENT_PATHS` for the reason stated there: its own lines
 * carry the prefix placeholder as part of the paths they name.
 *
 * A directory named here covers everything below it.
 */
const DESCRIBING_PATHS = [
  '.claude/skills/hora-skills-init',
  'tests/__tests__/skills/hora-skills-init',
  'tests/__tests__/skills/BOILERPLATE_TEMPLATE_FILES.js',
]

/**
 * Whether one listed path accounts for a path of the working tree.
 *
 * An entry naming a file accounts for that file; an entry naming a directory
 * accounts for everything below it, which is how one `RENAME_PATHS` line covers
 * the sample skill's `SKILL.md` and the reference beside it.
 *
 * @param {{
 *   listedPath: string
 *   path: string
 * }} params - Parameters.
 * @returns {boolean} Whether the entry accounts for the path.
 */
function accountsForPath ({
  listedPath,
  path,
}) {
  return path === listedPath || path.startsWith(`${listedPath}/`)
}

/**
 * Every file of the working tree, less the directories nothing authors.
 *
 * The working tree rather than `git ls-files`, which reads the index: a
 * conversion renames on disk and stages nothing, so the index still names the
 * paths it renamed away until somebody stages them. A suite that asked the
 * index would be red between the conversion and the `git add`.
 *
 * @param {{
 *   directoryPath: string
 *   segments: Array<string>
 * }} params - Parameters.
 * @returns {Array<string>} Repository-relative paths of the regular files below the directory.
 */
function collectFilePaths ({
  directoryPath,
  segments,
}) {
  return readdirSync(directoryPath, { withFileTypes: true })
    .filter(it => !SKIPPED_DIRECTORY_NAMES.includes(it.name))
    .flatMap(it => {
      const childSegments = [...segments, it.name]

      return it.isDirectory()
        ? collectFilePaths({ directoryPath: join(directoryPath, it.name), segments: childSegments })
        : [childSegments.join('/')]
    })
}

/**
 * Every file of the repository's working tree.
 *
 * @returns {Array<string>} Repository-relative paths.
 */
function workingTreePaths () {
  return collectFilePaths({ directoryPath: repoRoot, segments: [] })
}

/**
 * Every list this skill states, flattened into the paths it accounts for.
 *
 * @returns {Array<string>} The union of both lists and the describing paths.
 */
function accountedPaths () {
  return [
    ...BOILERPLATE_TEMPLATE_FILES.CONTENT_PATHS,
    ...BOILERPLATE_TEMPLATE_FILES.RENAME_PATHS,
    ...DESCRIBING_PATHS,
  ]
}

/*
 * A boilerplate is a fixed tree, so the files a conversion rewrites are known
 * before it runs and the skill states them rather than discovering them. What a
 * written list cannot state about itself is whether anything escaped it, and
 * that is what is pinned here.
 *
 * Both assertions hold on either side of a conversion. Before it, every
 * placeholder sits in a file the skill named; after it, no placeholder is left
 * anywhere, so the same rule passes by there being nothing to account for. The
 * suite therefore never has to be deleted along with the skill — and after a
 * conversion it is the one thing that says the conversion left nothing behind.
 *
 * The reverse direction is deliberately absent. `A listed file carries a
 * placeholder` is false the moment the conversion succeeds, and pinning it
 * would make a green clone impossible. A line that has stopped matching
 * anything costs a read that finds nothing; a file that escaped the list ships
 * with the placeholder still in it.
 */
describe('BOILERPLATE_TEMPLATE_FILES', () => {
  describe('should account for every placeholder in the tree', () => {
    test('no file carries one the lists do not name', () => {
      const accounted = accountedPaths()

      const received = workingTreePaths()
        .filter(path => {
          const content = readFileSync(join(repoRoot, path), 'utf8')

          return PLACEHOLDERS.some(placeholder => content.includes(placeholder))
        })
        .filter(path => !accounted.some(listedPath => accountsForPath({ listedPath, path })))

      expect(received)
        .toStrictEqual([])
    })

    test('no path is named with one the lists do not name', () => {
      const accounted = accountedPaths()

      const received = workingTreePaths()
        .filter(path => PLACEHOLDERS.some(placeholder => path.includes(placeholder)))
        .filter(path => !accounted.some(listedPath => accountsForPath({ listedPath, path })))

      expect(received)
        .toStrictEqual([])
    })
  })

  describe('should name nothing that is not there', () => {
    test('every listed path exists', () => {
      const received = [
        ...BOILERPLATE_TEMPLATE_FILES.CONTENT_PATHS,
        ...BOILERPLATE_TEMPLATE_FILES.RENAME_PATHS,
      ]
        .filter(it => !existsSync(join(repoRoot, it)))

      expect(received)
        .toStrictEqual([])
    })
  })

  describe('should state the declaration the way the schema does', () => {
    const { DECLARATION } = BOILERPLATE_TEMPLATE_FILES
    const { $defs: defs } = declarationSchema

    test('KIND_ARGUMENTS names the kinds of the schema, in its order', () => {
      expect(Object.keys(DECLARATION.KIND_ARGUMENTS))
        .toStrictEqual(declarationSchema.properties.kind.enum)
    })

    test('ROLES equals the roles of an origin', () => {
      expect(DECLARATION.ROLES)
        .toStrictEqual(defs.origin.properties.role.enum)
    })

    test('SCHEMA_VERSION equals the version the schema requires', () => {
      expect(DECLARATION.SCHEMA_VERSION)
        .toBe(declarationSchema.properties.schemaVersion.const)
    })

    test('NAME_PATTERN equals the pattern of a name', () => {
      expect(DECLARATION.NAME_PATTERN.source)
        .toBe(defs.name.pattern)
    })

    test('SKILL_NAME_PATTERN equals the pattern of a skill name', () => {
      expect(DECLARATION.SKILL_NAME_PATTERN.source)
        .toBe(defs.skillName.pattern)
    })

    test('PROTOCOL_ID_PATTERN equals the pattern of a protocol ID', () => {
      expect(DECLARATION.PROTOCOL_ID_PATTERN.source)
        .toBe(defs.protocolId.pattern)
    })

    test('every argument of a kind is one that the schema can carry for it', () => {
      const received = Object.entries(DECLARATION.KIND_ARGUMENTS)
        .flatMap(([kind, argumentKeys]) => argumentKeys
          .filter(argumentKey => !Object.hasOwn(defs[kind].properties, argumentKey))
          .map(argumentKey => `${kind}: ${argumentKey}`))

      expect(received)
        .toStrictEqual([])
    })
  })
})
