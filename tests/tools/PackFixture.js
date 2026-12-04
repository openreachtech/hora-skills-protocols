import { spawnSync } from 'node:child_process'
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const REPOSITORY_ROOT = fileURLToPath(new URL('../../', import.meta.url))

const FIXTURE_SKILL_PREFIX = 'fixt'

/**
 * A throwaway copy of a pack's build and audit, run as child processes against files a test writes.
 * The copy has a repository root of its own, so nothing a test writes touches this repository.
 */
export default class PackFixture {
  /**
   * Constructor.
   *
   * @param {{
   *   rootPath: string
   * }} params - Parameters.
   */
  constructor ({
    rootPath,
  }) {
    this.rootPath = rootPath
  }

  /**
   * Factory method.
   *
   * @template {X extends typeof PackFixture ? X : never} T, X
   * @param {{
   *   packageJson?: object
   * }} [params] - Parameters for the factory method.
   * @returns {InstanceType<T>} Instance of this class, whose folder holds the build and a `package.json`.
   * @this {T}
   * @public
   */
  static create ({
    packageJson = {},
  } = {}) {
    const rootPath = mkdtempSync(join(tmpdir(), 'pack-fixture-'))

    ;['build', 'audit']
      .forEach(skillName => {
        cpSync(
          join(REPOSITORY_ROOT, `.claude/skills/${skillName}`),
          join(rootPath, `.claude/skills/${skillName}`),
          { recursive: true }
        )
      })

    const instance = new this({
      rootPath,
    })

    instance.write({
      path: 'hora.skills.config.js',
      content: `export default { skillPrefix: '${FIXTURE_SKILL_PREFIX}' }\n`,
    })
    instance.write({
      path: 'package.json',
      content: JSON.stringify({ name: 'fixture', type: 'module', ...packageJson }),
    })

    return instance
  }

  /**
   * get: skillPrefix
   *
   * @returns {string} Prefix without its hyphen.
   */
  get skillPrefix () {
    return FIXTURE_SKILL_PREFIX
  }

  /**
   * Write a file below the fixture folder, making its folders.
   *
   * @param {{
   *   path: string
   *   content: string
   * }} params - Parameters.
   */
  write ({
    path,
    content,
  }) {
    const absolutePath = join(this.rootPath, path)

    mkdirSync(dirname(absolutePath), { recursive: true })
    writeFileSync(absolutePath, content)
  }

  /**
   * Make an empty folder below the fixture folder.
   *
   * @param {{
   *   path: string
   * }} params - Parameters.
   */
  makeDirectory ({
    path,
  }) {
    mkdirSync(join(this.rootPath, path), { recursive: true })
  }

  /**
   * Write a skill under `kit/skills/`.
   *
   * @param {{
   *   name: string
   * }} params - Parameters.
   */
  writeSkill ({
    name,
  }) {
    this.write({
      path: `kit/skills/${name}/SKILL.md`,
      content: `---\nname: ${name}\ndescription: A skill.\n---\n\nBody.\n`,
    })
  }

  /**
   * Write `kit/hora-package.json`.
   *
   * @param {{
   *   declaration: object
   * }} params - Parameters.
   */
  writeDeclaration ({
    declaration,
  }) {
    this.write({
      path: 'kit/hora-package.json',
      content: `${JSON.stringify(declaration, null, 2)}\n`,
    })
  }

  /**
   * Tell whether a path exists below the fixture folder.
   *
   * @param {{
   *   path: string
   * }} params - Parameters.
   * @returns {boolean} True when it exists.
   */
  exists ({
    path,
  }) {
    return existsSync(join(this.rootPath, path))
  }

  /**
   * Read a file below the fixture folder.
   *
   * @param {{
   *   path: string
   * }} params - Parameters.
   * @returns {string} The content.
   */
  read ({
    path,
  }) {
    return readFileSync(join(this.rootPath, path), 'utf8')
  }

  /**
   * Write the two catalogs of `docs/` with one row per skill name.
   *
   * @param {{
   *   skillNames: Array<string>
   * }} params - Parameters.
   */
  writeCatalogs ({
    skillNames,
  }) {
    const rows = skillNames
      .map(name => `| \`${name}\` | A skill. |\n`)
      .join('')

    ;['docs/skills.md', 'docs/skills.ja.md']
      .forEach(path => {
        this.write({
          path,
          content: `# Skills\n\n| Skill | Purpose |\n| --- | --- |\n${rows}`,
        })
      })
  }

  /**
   * Copy the `hora-skills-init` skill into the fixture, with the path lists a test gives.
   * It is opt-in because a clone deletes that skill, and a converted clone has resolved the lists.
   *
   * @param {{
   *   contentPaths: Array<string>
   *   renamePaths: Array<string>
   * }} params - Parameters.
   */
  installInit ({
    contentPaths,
    renamePaths,
  }) {
    cpSync(
      join(REPOSITORY_ROOT, '.claude/skills/hora-skills-init'),
      join(this.rootPath, '.claude/skills/hora-skills-init'),
      { recursive: true }
    )

    const listPath = '.claude/skills/hora-skills-init/scripts/BOILERPLATE_TEMPLATE_FILES.js'

    this.write({
      path: listPath,
      content: this.read({ path: listPath })
        .replace(/CONTENT_PATHS: \[[^\]]*\]/u, `CONTENT_PATHS: ${JSON.stringify(contentPaths)}`)
        .replace(/RENAME_PATHS: \[[^\]]*\]/u, `RENAME_PATHS: ${JSON.stringify(renamePaths)}`),
    })
  }

  /**
   * Run the build in the fixture folder.
   *
   * @returns {{status: number | null, stdout: string, stderr: string}} The exit status and the output.
   */
  runBuild () {
    return this.runScript({
      scriptPath: '.claude/skills/build/scripts/build.js',
    })
  }

  /**
   * Run the audit in the fixture folder.
   *
   * @returns {{status: number | null, stdout: string, stderr: string}} The exit status and the output.
   */
  runAudit () {
    return this.runScript({
      scriptPath: '.claude/skills/audit/scripts/audit.js',
    })
  }

  /**
   * Run the conversion of `hora-skills-init` in the fixture folder.
   *
   * @param {{
   *   args: Array<string>
   * }} params - Parameters.
   * @returns {{status: number | null, stdout: string, stderr: string}} The exit status and the output.
   */
  runInit ({
    args,
  }) {
    return this.runScript({
      scriptPath: '.claude/skills/hora-skills-init/scripts/hora-skills-init.js',
      args,
    })
  }

  /**
   * Run a script of the fixture in a child process.
   *
   * @param {{
   *   scriptPath: string
   *   args?: Array<string>
   * }} params - Parameters.
   * @returns {{status: number | null, stdout: string, stderr: string}} The exit status and the output.
   */
  runScript ({
    scriptPath,
    args = [],
  }) {
    const { status, stdout, stderr } = spawnSync(
      process.execPath,
      [scriptPath, ...args],
      {
        cwd: this.rootPath,
        encoding: 'utf8',
      }
    )

    return {
      status,
      stdout,
      stderr,
    }
  }

  /**
   * Delete the fixture folder.
   */
  remove () {
    rmSync(this.rootPath, { recursive: true, force: true })
  }
}
