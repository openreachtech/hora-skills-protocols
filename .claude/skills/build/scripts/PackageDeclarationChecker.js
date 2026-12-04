import { readFileSync } from 'node:fs'

import JsonSchemaSubset from './JsonSchemaSubset.js'

const SKILLS_PACK_NAME_PATTERN = /^@openreachtech\/hora-skills-/u
const SHIPPED_SCHEMA_URL = new URL('../schemas/hora-package.schema.json', import.meta.url)

/**
 * Checker for a pack's `kit/hora-package.json`.
 * It adds to the schema how the declaration relates to the skills and to `package.json`.
 */
export default class PackageDeclarationChecker {
  /**
   * Constructor.
   *
   * @param {{
   *   schemaChecker: JsonSchemaSubset
   * }} params - Parameters.
   */
  constructor ({
    schemaChecker,
  }) {
    this.schemaChecker = schemaChecker
  }

  /**
   * Factory method.
   *
   * @template {X extends typeof PackageDeclarationChecker ? X : never} T, X
   * @param {{
   *   schema?: object
   * }} [params] - Parameters for the factory method. The shipped schema file is the default.
   * @returns {InstanceType<T>} Instance of this class.
   * @this {T}
   * @public
   */
  static create ({
    schema = JSON.parse(readFileSync(SHIPPED_SCHEMA_URL, 'utf8')),
  } = {}) {
    return new this({
      schemaChecker: JsonSchemaSubset.create({
        schema,
      }),
    })
  }

  /**
   * Collect every way a declaration breaks the schema.
   *
   * @param {{
   *   declaration: unknown
   * }} params - Parameters.
   * @returns {Array<string>} One message per problem, empty when the declaration holds.
   */
  collectSchemaProblems ({
    declaration,
  }) {
    return this.schemaChecker.collectProblems({
      value: declaration,
    })
  }

  /**
   * Collect every way a pack breaks its declaration, or breaks a rule that comes with one.
   *
   * @param {{
   *   declaration: object
   *   skillNames: Array<string>
   *   packageJson: object
   * }} params - Parameters.
   * @returns {Array<string>} One message per problem, empty when the pack holds.
   */
  collectProblems ({
    declaration,
    skillNames,
    packageJson,
  }) {
    const schemaProblems = this.collectSchemaProblems({
      declaration,
    })

    return [
      ...schemaProblems.length > 0
        ? schemaProblems
        : [
          ...this.collectSkillMapProblems({
            declaration,
            skillNames,
          }),

          ...this.collectDefaultProtocolProblems({
            declaration,
          }),
        ],

      ...this.collectPeerProblems({
        packageJson,
      }),
    ]
  }

  /**
   * Collect the skills that the declaration's own map leaves out or maps wrongly.
   *
   * @param {{
   *   declaration: object
   *   skillNames: Array<string>
   * }} params - Parameters.
   * @returns {Array<string>} One message per problem.
   */
  collectSkillMapProblems ({
    declaration,
    skillNames,
  }) {
    if (declaration.kind === 'principles') {
      return skillNames
        .filter(name => !Object.hasOwn(declaration.skillLanguages, name))
        .map(name => `skillLanguages does not mark the skill ${name}`)
    }

    if (declaration.kind === 'protocol') {
      return skillNames
        .flatMap(name => this.collectSkillProtocolProblems({
          declaration,
          skillName: name,
        }))
    }

    return []
  }

  /**
   * Collect the problem of a default protocol that the origin's role cannot name.
   *
   * @param {{
   *   declaration: {kind: string, role?: string, serves?: Array<string>, consumes?: Array<string>, defaultProtocol?: string}
   * }} params - Parameters.
   * @returns {Array<string>} One message per problem, none for a kind that is not an origin.
   */
  collectDefaultProtocolProblems ({
    declaration,
  }) {
    const { role, defaultProtocol } = declaration
    const serves = declaration.serves ?? []
    const consumes = declaration.consumes ?? []

    if (declaration.kind !== 'origin' || !Object.hasOwn(declaration, 'defaultProtocol')) {
      return []
    }

    if (role === 'fullstack') {
      return serves.includes(defaultProtocol) || consumes.includes(defaultProtocol)
        ? []
        : [`defaultProtocol ${defaultProtocol} is in neither serves nor consumes`]
    }

    const listName = role === 'backend'
      ? 'serves'
      : 'consumes'

    return (declaration[listName] ?? []).includes(defaultProtocol)
      ? []
      : [`defaultProtocol ${defaultProtocol} is not in ${listName}, which a ${role} names it from`]
  }

  /**
   * Collect the problems of one skill in the `skillProtocols` map.
   *
   * @param {{
   *   declaration: {protocols: Array<string>, skillProtocols: Record<string, string>}
   *   skillName: string
   * }} params - Parameters.
   * @returns {Array<string>} One message per problem.
   */
  collectSkillProtocolProblems ({
    declaration,
    skillName,
  }) {
    if (!Object.hasOwn(declaration.skillProtocols, skillName)) {
      return [`skillProtocols leaves out the skill ${skillName}`]
    }

    const protocolId = declaration.skillProtocols[skillName]

    return declaration.protocols.includes(protocolId)
      ? []
      : [`skillProtocols maps ${skillName} to ${protocolId}, which is not in protocols`]
  }

  /**
   * Collect the peers that are optional, and the packs that `dependencies` holds.
   *
   * @param {{
   *   packageJson: object
   * }} params - Parameters.
   * @returns {Array<string>} One message per problem.
   */
  collectPeerProblems ({
    packageJson,
  }) {
    const peerNames = Object.keys(packageJson.peerDependencies ?? {})
    const optionalNames = Object.entries(packageJson.peerDependenciesMeta ?? {})
      .filter(([, meta]) => meta?.optional === true)
      .map(([name]) => name)

    return [
      ...optionalNames
        .map(name => `peerDependenciesMeta marks the peer ${name} optional`),

      ...Object.keys(packageJson.dependencies ?? {})
        .flatMap(name => this.collectDependencyProblems({
          name,
          peerNames,
        })),
    ]
  }

  /**
   * Collect the problem of one `dependencies` entry that is a peer or a skills pack.
   *
   * @param {{
   *   name: string
   *   peerNames: Array<string>
   * }} params - Parameters.
   * @returns {Array<string>} One message at most.
   */
  collectDependencyProblems ({
    name,
    peerNames,
  }) {
    if (peerNames.includes(name)) {
      return [`${name} is in both peerDependencies and dependencies`]
    }

    return SKILLS_PACK_NAME_PATTERN.test(name)
      ? [`${name} is a skills pack, so it belongs in peerDependencies and not in dependencies`]
      : []
  }
}
