import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import BOILERPLATE_TEMPLATE_FILES from './BOILERPLATE_TEMPLATE_FILES.js'
import DeclarationSkeleton from './DeclarationSkeleton.js'

const repoRoot = fileURLToPath(new URL('../../../../', import.meta.url))

/*
 * The family prefix and the scope are fixed here rather than asked for. Every
 * package of this family is published as `@openreachtech/hora-skills-<id>`, and
 * a family that changes either is a later version's work — the scope is a
 * literal in `package.json` and in the four GitHub URLs, so the placeholder
 * stands for the unscoped name alone.
 */
const PACKAGE_NAME_PREFIX = 'hora-skills-'

/*
 * Both are lowercase letters and digits joined by single hyphens, so neither
 * opens or closes with a hyphen or carries two in a row.
 *
 * `prefix` is two or more characters, which is three or more once its hyphen is
 * counted. The upper bound is 62: an installed skill name stays within 64
 * characters, and a longer prefix would leave nothing for the rest of the name.
 *
 * `id` has to leave `hora-skills-<id>` valid as an npm package name.
 */
const ARGUMENT_PATTERNS = {
  id: /^[a-z0-9]+(?:-[a-z0-9]+)*$/u,
  prefix: /^(?=.{2,62}$)[a-z0-9]+(?:-[a-z0-9]+)*$/u,
}

/*
 * The workflow a boilerplate alone needs. It holds a release pull request to
 * one version stated in the title, in the `release/x.x.x` branch and in
 * `## Version` of `about-boilerplate.md`, and that third record belongs to a
 * boilerplate alone. Elsewhere the job skips itself, and GitHub still lists the
 * skipped job as a check of its own on every release pull request, so the
 * conversion deletes the file rather than leaving the row behind.
 *
 * Which way it goes is read off the repository name, by the same
 * `*-boilerplate*` test the job reads, so a repository cannot be a boilerplate
 * to the workflow and not to the conversion. The repository is named after the
 * package, since `repository` in `package.json` resolves to the same string.
 */
const BOILERPLATE_ONLY_PATH = '.github/workflows/boilerplate-version.yml'
const DECLARATION_PATH = 'kit/hora-package.json'
const BOILERPLATE_NAME_MARK = '-boilerplate'

/**
 * Read the `key:value` arguments the skill was invoked with.
 *
 * The agent passes through what it was given and what it asked for, in the
 * shape a person types, so nothing has to agree on a second syntax.
 *
 * @param {{
 *   args: Array<string>
 * }} params - Parameters.
 * @returns {Record<string, string>} The values, keyed by name.
 */
function parseArguments ({
  args,
}) {
  return args
    .reduce(
      (valueHash, token) => {
        const separatorIndex = token.indexOf(':')

        return separatorIndex < 1
          ? valueHash
          : {
            ...valueHash,
            [token.slice(0, separatorIndex)]: token.slice(separatorIndex + 1),
          }
      },
      {}
    )
}

/**
 * Report every token that is not one of the arguments, or repeats one.
 *
 * A token the conversion does not read would otherwise vanish, and a key given
 * twice would keep the last value without saying so. Either is a sign that what
 * was typed is not what will be written, so neither is passed over.
 *
 * @param {{
 *   args: Array<string>
 * }} params - Parameters.
 * @returns {Array<string>} One line per rejected token.
 */
function collectTokenProblems ({
  args,
}) {
  const keys = args
    .map(token => token.slice(0, Math.max(token.indexOf(':'), 0)))

  return [
    ...args
      .filter(token => token.indexOf(':') < 1)
      .map(token => `${JSON.stringify(token)} is not key:value`),

    ...keys
      .filter(key => key !== '' && !Object.hasOwn(ARGUMENT_PATTERNS, key) && !DeclarationSkeleton.ARGUMENT_KEYS.includes(key))
      .map(key => `${key}: is not an argument of this conversion`),

    ...keys
      .filter((key, index) => key !== '' && keys.indexOf(key) !== index)
      .map(key => `${key}: is given more than once`),
  ]
}

/**
 * Report every argument that is absent or does not hold.
 *
 * @param {{
 *   valueHash: Record<string, string>
 * }} params - Parameters.
 * @returns {Array<string>} One line per rejected argument.
 */
function collectArgumentProblems ({
  valueHash,
}) {
  return Object.entries(ARGUMENT_PATTERNS)
    .filter(([key, pattern]) => !pattern.test(valueHash[key] ?? ''))
    .map(([key, pattern]) => `${key}: ${JSON.stringify(valueHash[key] ?? null)} does not match ${pattern.source}`)
}

/**
 * What each placeholder is resolved to.
 *
 * @param {{
 *   valueHash: Record<string, string>
 * }} params - Parameters.
 * @returns {Array<{placeholder: string, value: string}>} One entry per placeholder.
 */
function buildResolutions ({
  valueHash,
}) {
  return [
    { placeholder: '{{package-name-here}}', value: `${PACKAGE_NAME_PREFIX}${valueHash.id}` },
    { placeholder: '@@@@', value: valueHash.prefix },
  ]
}

/**
 * Replace every placeholder in one string.
 *
 * @param {{
 *   content: string
 *   resolutions: Array<{placeholder: string, value: string}>
 * }} params - Parameters.
 * @returns {string} The string with both placeholders resolved.
 */
function resolveContent ({
  content,
  resolutions,
}) {
  return resolutions
    .reduce(
      (carried, { placeholder, value }) => carried.replaceAll(placeholder, value),
      content
    )
}

/**
 * Rewrite the files that carry a placeholder in their content.
 *
 * A file whose content does not change is not written back, so a run that finds
 * nothing leaves every timestamp where it was. A listed file that is no longer
 * there is passed over: the sample skill is one a clone deletes, and a second
 * run then meets its paths with nothing at them.
 *
 * @param {{
 *   resolutions: Array<{placeholder: string, value: string}>
 * }} params - Parameters.
 * @returns {{rewrittenPaths: Array<string>, placeCountHash: Record<string, number>}} What was rewritten, and how many places each placeholder took.
 */
function rewriteContents ({
  resolutions,
}) {
  const placeCountHash = Object.fromEntries(
    resolutions.map(({ placeholder }) => [placeholder, 0])
  )

  const rewrittenPaths = BOILERPLATE_TEMPLATE_FILES.CONTENT_PATHS
    .filter(path => existsSync(join(repoRoot, path)))
    .map(path => {
      const absolutePath = join(repoRoot, path)
      const content = readFileSync(absolutePath, 'utf8')

      resolutions.forEach(({ placeholder }) => {
        placeCountHash[placeholder] += content.split(placeholder).length - 1
      })

      return {
        path,
        absolutePath,
        content,
        resolved: resolveContent({ content, resolutions }),
      }
    })
    .filter(it => it.resolved !== it.content)
    .map(it => {
      writeFileSync(it.absolutePath, it.resolved)

      return it.path
    })

  return {
    rewrittenPaths,
    placeCountHash,
  }
}

/**
 * Rename the paths that carry a placeholder in their own name.
 *
 * Two things are passed over rather than failing, and both are what a second
 * run meets. `BOILERPLATE_TEMPLATE_FILES.js` names itself in `CONTENT_PATHS`,
 * so a resolved repository states resolved paths here: they hold no placeholder
 * to replace, and they are already where they belong.
 *
 * @param {{
 *   resolutions: Array<{placeholder: string, value: string}>
 * }} params - Parameters.
 * @returns {Array<{from: string, to: string}>} One entry per rename made.
 */
function renamePaths ({
  resolutions,
}) {
  return BOILERPLATE_TEMPLATE_FILES.RENAME_PATHS
    .map(from => ({
      from,
      to: resolveContent({ content: from, resolutions }),
    }))
    .filter(it => it.to !== it.from)
    .filter(it => existsSync(join(repoRoot, it.from)))
    .map(it => {
      renameSync(join(repoRoot, it.from), join(repoRoot, it.to))

      return it
    })
}

/**
 * Name the skills the pack holds, which a declaration's map has to cover.
 *
 * @returns {Array<string>} The folder names under `kit/skills/`, sorted.
 */
function collectSkillNames () {
  const skillsPath = join(repoRoot, 'kit/skills')

  return existsSync(skillsPath)
    ? readdirSync(skillsPath, { withFileTypes: true })
      .filter(it => it.isDirectory())
      .map(it => it.name)
      .toSorted()
    : []
}

/**
 * Write the declaration a new pack starts with, unless one is already there.
 * It is never overwritten, and its map covers the skills as left after the rename.
 *
 * @param {{
 *   valueHash: Record<string, string>
 * }} params - Parameters.
 * @returns {'written' | 'kept' | 'none'} What became of the declaration.
 */
function writeDeclaration ({
  valueHash,
}) {
  const skeleton = DeclarationSkeleton.create({
    id: valueHash.id,
    prefix: valueHash.prefix,
    valueHash,
    skillNames: collectSkillNames(),
  })

  if (!skeleton.hasDeclaration) {
    return 'none'
  }

  const absolutePath = join(repoRoot, DECLARATION_PATH)

  if (existsSync(absolutePath)) {
    return 'kept'
  }

  mkdirSync(join(repoRoot, 'kit'), { recursive: true })
  writeFileSync(absolutePath, `${JSON.stringify(skeleton.build(), null, 2)}\n`)

  return 'written'
}

/**
 * Delete the workflow a boilerplate alone needs, unless this is a boilerplate.
 *
 * The deletion is made with `git rm`, so it is staged and cannot be left out of
 * the commit. A workflow that is no longer there is passed over, which is what
 * a second run meets.
 *
 * @param {{
 *   valueHash: Record<string, string>
 * }} params - Parameters.
 * @returns {'deleted' | 'kept' | 'absent'} What became of the workflow.
 */
function deleteBoilerplateOnlyPath ({
  valueHash,
}) {
  if (!existsSync(join(repoRoot, BOILERPLATE_ONLY_PATH))) {
    return 'absent'
  }

  const repositoryName = `${PACKAGE_NAME_PREFIX}${valueHash.id}`

  if (repositoryName.includes(BOILERPLATE_NAME_MARK)) {
    return 'kept'
  }

  execFileSync('git', ['rm', '--', BOILERPLATE_ONLY_PATH], { cwd: repoRoot, stdio: 'pipe' })

  return 'deleted'
}

const givenValueHash = parseArguments({ args: process.argv.slice(2) })
const givenSkeleton = DeclarationSkeleton.create({
  id: givenValueHash.id,
  prefix: givenValueHash.prefix,
  valueHash: givenValueHash,
})
const argumentProblems = [
  ...collectTokenProblems({ args: process.argv.slice(2) }),
  ...collectArgumentProblems({ valueHash: givenValueHash }),
  ...givenSkeleton.collectProblems(),
]

if (argumentProblems.length > 0) {
  process.stdout.write('Nothing was written. Give both arguments as key:value, and kind with what it reads to start a declaration\n\n')
  process.stdout.write('    node .claude/skills/hora-skills-init/scripts/hora-skills-init.js id:furo prefix:hof\n')
  process.stdout.write('    node .claude/skills/hora-skills-init/scripts/hora-skills-init.js id:furo prefix:hof kind:origin role:backend language:js-ts\n\n')

  argumentProblems.forEach(problem => {
    process.stdout.write(`    ${problem}\n`)
  })

  process.exit(1)
}

const givenResolutions = buildResolutions({ valueHash: givenValueHash })
const rewriteReport = rewriteContents({ resolutions: givenResolutions })
const renameReports = renamePaths({ resolutions: givenResolutions })
const workflowOutcome = deleteBoilerplateOnlyPath({ valueHash: givenValueHash })
const declarationOutcome = writeDeclaration({ valueHash: givenValueHash })

if (
  rewriteReport.rewrittenPaths.length === 0
  && renameReports.length === 0
  && workflowOutcome !== 'deleted'
  && declarationOutcome !== 'written'
) {
  process.stdout.write('No placeholder is left. This repository has already been resolved.\n')

  process.exit(0)
}

/*
 * A run that found a placeholder reports what it resolved. A second run that
 * only deletes the workflow resolved nothing, so it reports the deletion alone
 * rather than placeholders it replaced in no place.
 */
if (rewriteReport.rewrittenPaths.length > 0 || renameReports.length > 0) {
  process.stdout.write(
    `Rewrote ${rewriteReport.rewrittenPaths.length} of ${BOILERPLATE_TEMPLATE_FILES.CONTENT_PATHS.length} files\n\n`
  )

  givenResolutions.forEach(({ placeholder, value }) => {
    process.stdout.write(`    ${placeholder} -> ${value}    ${rewriteReport.placeCountHash[placeholder]} places\n`)
  })

  process.stdout.write('\n')

  renameReports.forEach(({ from, to }) => {
    process.stdout.write(`    Renamed ${from} -> ${to}\n`)
  })
}

/*
 * A boilerplate cloned to make another keeps the workflow, and says so: passing
 * over it without a word would read as having overlooked it.
 */
if (workflowOutcome === 'deleted') {
  process.stdout.write(`    Deleted ${BOILERPLATE_ONLY_PATH}\n`)
}

if (workflowOutcome === 'kept') {
  process.stdout.write(`    Kept ${BOILERPLATE_ONLY_PATH}, since this repository is a boilerplate too\n`)
}

if (declarationOutcome === 'written') {
  process.stdout.write(`    Wrote ${DECLARATION_PATH} for kind ${givenValueHash.kind}\n`)
}

if (declarationOutcome === 'kept') {
  process.stdout.write(`    Kept ${DECLARATION_PATH}, which was already there\n`)
}

process.exit(0)
