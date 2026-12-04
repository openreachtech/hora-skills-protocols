import BOILERPLATE_TEMPLATE_FILES from './BOILERPLATE_TEMPLATE_FILES.js'

const {
  DECLARATION,
} = BOILERPLATE_TEMPLATE_FILES

const ARGUMENT_KEYS = ['kind', 'role', 'language', 'protocols']

/**
 * The first declaration of a new pack, built from the arguments of the conversion.
 * It leaves what a person decides (display name, protocols served, template) to the person.
 */
export default class DeclarationSkeleton {
  /**
   * Constructor.
   *
   * @param {{
   *   id: string
   *   prefix: string
   *   valueHash: Record<string, string>
   *   skillNames?: Array<string>
   * }} params - Parameters. `skillNames` are the skills the pack holds, which a map must cover.
   */
  constructor ({
    id,
    prefix,
    valueHash,
    skillNames = [],
  }) {
    this.id = id
    this.prefix = prefix
    this.valueHash = valueHash
    this.skillNames = skillNames
  }

  /**
   * Factory method.
   *
   * @template {X extends typeof DeclarationSkeleton ? X : never} T, X
   * @param {ConstructorParameters<typeof DeclarationSkeleton>[0]} params - Parameters for the factory method.
   * @returns {InstanceType<T>} Instance of this class.
   * @this {T}
   * @public
   */
  static create (params) {
    return new this(params)
  }

  /**
   * get: ARGUMENT_KEYS
   *
   * @returns {Array<string>} The names.
   */
  static get ARGUMENT_KEYS () {
    return ARGUMENT_KEYS
  }

  /**
   * get: sampleSkillName
   *
   * @returns {string} The skill name.
   */
  get sampleSkillName () {
    return `${this.prefix}-sample`
  }

  /**
   * get: hasDeclaration
   *
   * @returns {boolean} True when at least one was.
   */
  get hasDeclaration () {
    return ARGUMENT_KEYS
      .some(key => Object.hasOwn(this.valueHash, key))
  }

  /**
   * Report every argument that is absent where it is needed, unused, or does not hold.
   *
   * @returns {Array<string>} One line per problem, none when no argument was given.
   */
  collectProblems () {
    if (!this.hasDeclaration) {
      return []
    }

    if (!Object.hasOwn(this.valueHash, 'kind')) {
      return ARGUMENT_KEYS
        .filter(key => Object.hasOwn(this.valueHash, key))
        .map(key => `${key}: needs kind`)
    }

    const kinds = Object.keys(DECLARATION.KIND_ARGUMENTS)

    if (!kinds.includes(this.valueHash.kind)) {
      return [
        `kind: ${JSON.stringify(this.valueHash.kind)} is not one of ${kinds.join(', ')}`,
      ]
    }

    return [
      ...ARGUMENT_KEYS
        .filter(key => key !== 'kind')
        .flatMap(key => this.collectArgumentProblems({ key })),

      ...this.collectNameProblems(),
    ]
  }

  /**
   * Report an id or a prefix that the kind turns into a name the schema refuses.
   * An origin takes the id as its name, and the map of the other kinds takes `<prefix>-sample`.
   *
   * @returns {Array<string>} One line per problem.
   */
  collectNameProblems () {
    const { kind } = this.valueHash

    if (kind === 'origin' && !DECLARATION.NAME_PATTERN.test(this.id)) {
      return [
        `id: ${JSON.stringify(this.id)} gives the origin name ${JSON.stringify(this.id)}, which does not match ${DECLARATION.NAME_PATTERN.source}`,
      ]
    }

    if (['principles', 'protocol'].includes(kind) && !DECLARATION.SKILL_NAME_PATTERN.test(this.sampleSkillName)) {
      return [
        `prefix: ${JSON.stringify(this.prefix)} gives the skill name ${JSON.stringify(this.sampleSkillName)}, which does not match ${DECLARATION.SKILL_NAME_PATTERN.source}`,
      ]
    }

    return []
  }

  /**
   * Report what is wrong with one argument given the kind.
   *
   * @param {{
   *   key: string
   * }} params - Parameters.
   * @returns {Array<string>} One line per problem.
   */
  collectArgumentProblems ({
    key,
  }) {
    const { kind } = this.valueHash
    const isGiven = Object.hasOwn(this.valueHash, key)
    const isUsed = DECLARATION.KIND_ARGUMENTS[kind].includes(key)

    if (!isGiven) {
      return isUsed
        ? [`${key}: is required for kind ${kind}`]
        : []
    }

    return isUsed
      ? this.collectValueProblems({ key })
      : [`${key}: is not used by kind ${kind}`]
  }

  /**
   * Report what is wrong with the value of one argument that the kind uses.
   *
   * @param {{
   *   key: string
   * }} params - Parameters.
   * @returns {Array<string>} One line per problem.
   */
  collectValueProblems ({
    key,
  }) {
    const value = this.valueHash[key]

    if (key === 'role') {
      return DECLARATION.ROLES.includes(value)
        ? []
        : [`role: ${JSON.stringify(value)} is not one of ${DECLARATION.ROLES.join(', ')}`]
    }

    if (key === 'language') {
      return this.collectPatternProblems({ key, value, pattern: DECLARATION.NAME_PATTERN })
    }

    const protocolIds = value.split(',')

    return [
      ...protocolIds
        .flatMap(protocolId => this.collectPatternProblems({
          key,
          value: protocolId,
          pattern: DECLARATION.PROTOCOL_ID_PATTERN,
        })),

      ...protocolIds
        .filter((protocolId, index) => protocolIds.indexOf(protocolId) !== index)
        .map(protocolId => `${key}: repeats ${JSON.stringify(protocolId)}`),
    ]
  }

  /**
   * Report a value that does not match a pattern.
   *
   * @param {{
   *   key: string
   *   value: string
   *   pattern: RegExp
   * }} params - Parameters.
   * @returns {Array<string>} One line, or none when the value matches.
   */
  collectPatternProblems ({
    key,
    value,
    pattern,
  }) {
    return pattern.test(value)
      ? []
      : [`${key}: ${JSON.stringify(value)} does not match ${pattern.source}`]
  }

  /**
   * Map every skill of the pack to one value.
   *
   * @param {{
   *   value: string
   * }} params - Parameters.
   * @returns {Record<string, string>} The map, keyed by skill name.
   */
  mapSkills ({
    value,
  }) {
    return Object.fromEntries(
      this.skillNames.map(name => [name, value])
    )
  }

  /**
   * Build the declaration. The arguments must have passed `collectProblems`.
   *
   * @returns {object} The content of `kit/hora-package.json`.
   */
  build () {
    const { kind } = this.valueHash
    const protocolIds = (this.valueHash.protocols ?? '').split(',')

    const bodyHash = {
      origin: {
        name: this.id,
        role: this.valueHash.role,
        language: this.valueHash.language,
        template: null,
        horaKit: DECLARATION.HORA_KIT_RANGE,
      },
      protocol: {
        protocols: protocolIds,
        skillProtocols: this.mapSkills({ value: protocolIds[0] }),
      },
      language: {
        language: this.valueHash.language,
      },
      principles: {
        skillLanguages: this.mapSkills({ value: 'any' }),
      },
    }

    return {
      schemaVersion: DECLARATION.SCHEMA_VERSION,
      kind,
      ...bodyHash[kind],
    }
  }
}
