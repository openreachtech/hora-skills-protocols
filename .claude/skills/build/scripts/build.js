import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
} from 'node:fs'
import { basename, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import config from '../../../../hora.skills.config.js'
import PackageDeclarationChecker from './PackageDeclarationChecker.js'

const repoRoot = fileURLToPath(new URL('../../../../', import.meta.url))
const sourceRoot = join(repoRoot, 'kit/skills')
const outputRoot = join(repoRoot, 'dist/skills')
const declarationSource = join(repoRoot, 'kit/hora-package.json')
const declarationOutput = join(repoRoot, 'dist/hora-package.json')
const stackSource = join(repoRoot, 'kit/stack')
const stackOutput = join(repoRoot, 'dist/stack')
const packageJsonPath = join(repoRoot, 'package.json')
const prefix = config.skillPrefix

/*
 * After the prefix come lowercase letters and digits joined by single hyphens,
 * and the whole name stays within 64 characters, since it is also the folder it
 * installs as and the command it is invoked by.
 */
const namePattern = new RegExp(`^(?=.{1,64}$)${prefix}-[a-z0-9]+(?:-[a-z0-9]+)*$`, 'u')

/*
 * Files an operating system leaves in any folder it has shown. `.gitignore`
 * keeps them out of the repository, so they are never part of the source, and
 * a copy left in a working tree is passed over rather than failing the build.
 */
const IGNORED_FILE_NAMES = [
  '.DS_Store',
  'Thumbs.db',
  'ehthumbs.db',
  'ehthumbs_vista.db',
]

/*
 * `.gitkeep` holds `kit/skills/` open in a pack that has no skill yet. It is passed
 * over there alone: inside a skill it is the skill's own file, and it is copied.
 */
const TOP_LEVEL_IGNORED_FILE_NAMES = [
  ...IGNORED_FILE_NAMES,
  '.gitkeep',
]

/**
 * Read the `name:` value from a SKILL.md's frontmatter.
 *
 * @param {string} skillMdPath - Path to the SKILL.md to read.
 * @returns {string | null} The declared name, or null when absent or unparsable.
 */
function readSkillName (skillMdPath) {
  const content = readFileSync(skillMdPath, 'utf8')
  const frontmatterMatch = content.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/u)

  if (!frontmatterMatch) {
    return null
  }

  const nameMatch = frontmatterMatch[1].match(/^name:[ \t]*(.*)$/mu)

  if (!nameMatch) {
    return null
  }

  const value = nameMatch[1]
    .trim()
    .replace(/^(['"])([\s\S]*)\1$/u, '$2')
    .trim()

  return value === ''
    ? null
    : value
}

/**
 * Find every SKILL.md below a skill directory's own top level.
 *
 * @param {string} dir - Directory to search, relative paths accumulated from it.
 * @param {Array<string>} segments - Path segments accumulated so far, relative to the skill directory.
 * @returns {Array<string>} Paths of nested SKILL.md files, relative to the skill directory.
 */
function findNestedSkillMds (
  dir,
  segments
) {
  return readdirSync(dir, { withFileTypes: true })
    .filter(it => it.isDirectory())
    .flatMap(it => {
      const entries = readdirSync(join(dir, it.name), { withFileTypes: true })
      const nested = entries.some(entry => entry.isFile() && entry.name === 'SKILL.md')
        ? [[...segments, it.name, 'SKILL.md'].join('/')]
        : []

      return [
        ...nested,
        ...findNestedSkillMds(join(dir, it.name), [...segments, it.name]),
      ]
    })
}

/**
 * Read one child of kit/skills/.
 *
 * @param {import('node:fs').Dirent} dirent - Child of kit/skills/.
 * @returns {{folderName: string, absolutePath: string, isDirectory: boolean, hasSkillMd: boolean, name: string | null, nestedSkillMds: Array<string>}} The entry.
 */
function readSkillEntry (dirent) {
  const absolutePath = join(sourceRoot, dirent.name)

  if (!dirent.isDirectory()) {
    return {
      folderName: dirent.name,
      absolutePath,
      isDirectory: false,
      hasSkillMd: false,
      name: null,
      nestedSkillMds: [],
    }
  }

  const hasSkillMd = readdirSync(absolutePath, { withFileTypes: true })
    .some(entry => entry.isFile() && entry.name === 'SKILL.md')

  return {
    folderName: dirent.name,
    absolutePath,
    isDirectory: true,
    hasSkillMd,
    name: hasSkillMd
      ? readSkillName(join(absolutePath, 'SKILL.md'))
      : null,
    nestedSkillMds: findNestedSkillMds(absolutePath, []),
  }
}

/**
 * Collect the ways the package declaration breaks its schema or the pack around it.
 *
 * A pack without `kit/hora-package.json` has nothing to check, so it gets no issue.
 *
 * @param {Array<ReturnType<typeof readSkillEntry>>} entries - Children of kit/skills/.
 * @returns {Array<string>} One message per problem.
 */
function collectDeclarationIssues (entries) {
  if (!existsSync(declarationSource)) {
    return []
  }

  const declaration = parseJson(readFileSync(declarationSource, 'utf8'))

  if (declaration.error) {
    return [`kit/hora-package.json is not valid JSON: ${declaration.error}`]
  }

  return PackageDeclarationChecker.create()
    .collectProblems({
      declaration: declaration.value,
      skillNames: entries
        .filter(it => it.isDirectory)
        .map(it => it.folderName),
      packageJson: JSON.parse(readFileSync(packageJsonPath, 'utf8')),
    })
    .map(it => `Package declaration: ${it}`)
}

/**
 * Parse JSON text without throwing.
 *
 * @param {string} text - JSON text.
 * @returns {{value: unknown, error: string | null}} The value, or the reason the text is not JSON.
 */
function parseJson (text) {
  try {
    return {
      value: JSON.parse(text),
      error: null,
    }
  } catch (error) {
    return {
      value: null,
      error: error.message,
    }
  }
}

if (!existsSync(sourceRoot)) {
  throw new Error('Cannot build kit/skills: the directory does not exist\n')
}

const skillEntries = readdirSync(sourceRoot, { withFileTypes: true })
  .filter(it => !TOP_LEVEL_IGNORED_FILE_NAMES.includes(it.name))
  .map(it => readSkillEntry(it))

const issues = [
  ...skillEntries
    .filter(it => !it.isDirectory)
    .map(it => `Not a skill directory: kit/skills/${it.folderName}`),

  ...skillEntries
    .filter(it => it.isDirectory && !it.hasSkillMd)
    .map(it => `No SKILL.md: kit/skills/${it.folderName}/`),

  ...skillEntries
    .flatMap(it => it.nestedSkillMds
      .map(nested => `Nested skill: kit/skills/${it.folderName}/${nested}`)),

  ...skillEntries
    .filter(it => it.isDirectory && !namePattern.test(it.folderName))
    .map(it => `Invalid folder name: kit/skills/${it.folderName}/`),

  ...skillEntries
    .filter(it => it.hasSkillMd && it.name === null)
    .map(it => `Missing name: kit/skills/${it.folderName}/SKILL.md`),

  ...skillEntries
    .filter(it => it.name !== null && it.name !== it.folderName)
    .map(it => `name: ${it.name} does not match its folder: kit/skills/${it.folderName}/`),

  ...collectDeclarationIssues(skillEntries),
]

if (issues.length > 0) {
  const details = issues
    .map(it => `  - ${it}`)
    .join('\n')

  throw new Error(
    `Cannot build kit/skills:\n${details}\n`
  )
}

rmSync(outputRoot, { recursive: true, force: true })
rmSync(declarationOutput, { force: true })
rmSync(stackOutput, { recursive: true, force: true })

mkdirSync(outputRoot, { recursive: true })

if (existsSync(declarationSource)) {
  copyFileSync(declarationSource, declarationOutput)
}

if (existsSync(stackSource)) {
  cpSync(
    stackSource,
    stackOutput,
    {
      recursive: true,
      filter: source => !IGNORED_FILE_NAMES.includes(basename(source)),
    }
  )
}

skillEntries.forEach(({ absolutePath, folderName }) => {
  cpSync(
    absolutePath,
    join(outputRoot, folderName),
    {
      recursive: true,
      filter: source => !IGNORED_FILE_NAMES.includes(basename(source)),
    }
  )
})

process.stdout.write(`Copied ${skillEntries.length} skills into ${outputRoot}\n`)
