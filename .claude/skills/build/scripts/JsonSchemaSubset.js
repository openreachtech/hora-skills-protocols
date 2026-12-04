const ANNOTATION_KEYWORDS = [
  '$schema',
  '$id',
  '$defs',
  'title',
  'description',
]

const CHECKED_KEYWORDS = [
  '$ref',
  'type',
  'required',
  'enum',
  'const',
  'pattern',
  'properties',
  'additionalProperties',
  'propertyNames',
  'items',
  'uniqueItems',
  'minItems',
  'minLength',
  'oneOf',
  'anyOf',
  'allOf',
  'if',
  'then',
]

const SCHEMA_ARRAY_KEYWORDS = ['oneOf', 'anyOf', 'allOf']

const SCHEMA_VALUE_KEYWORDS = [
  'additionalProperties',
  'propertyNames',
  'items',
  'if',
  'then',
]

const LOCAL_REFERENCE_PATTERN = /^#\/\$defs\/[^/]+$/u

const TYPE_CHECKERS = {
  string: value => typeof value === 'string',
  null: value => value === null,
  object: value => isPlainObject(value),
  array: value => Array.isArray(value),
}

const TYPE_ARTICLES = {
  string: 'a string',
  null: 'null',
  object: 'an object',
  array: 'an array',
}

/**
 * Tell whether a value is a JSON object, which is neither null nor an array.
 *
 * @param {unknown} value - Value to test.
 * @returns {boolean} True for a plain object.
 */
function isPlainObject (value) {
  return typeof value === 'object'
    && value !== null
    && !Array.isArray(value)
}

/**
 * Checker for the subset of JSON Schema that the package declaration schema uses.
 * A keyword outside the subset makes `create` throw, so a grown schema never passes unchecked.
 */
export default class JsonSchemaSubset {
  /**
   * Constructor.
   *
   * @param {{
   *   schema: object
   * }} params - Parameters.
   */
  constructor ({
    schema,
  }) {
    this.schema = schema
  }

  /**
   * Factory method.
   *
   * @template {X extends typeof JsonSchemaSubset ? X : never} T, X
   * @param {{
   *   schema: object
   * }} params - Parameters for the factory method.
   * @returns {InstanceType<T>} Instance of this class.
   * @this {T}
   * @public
   */
  static create ({
    schema,
  }) {
    const instance = new this({
      schema,
    })

    instance.assertSupported({
      node: schema,
      schemaPath: '(root)',
    })

    return instance
  }

  /**
   * Collect every way a value breaks the schema.
   *
   * @param {{
   *   value: unknown
   * }} params - Parameters.
   * @returns {Array<string>} One message per problem, empty when the value holds.
   */
  collectProblems ({
    value,
  }) {
    return this.collectNodeProblems({
      node: this.schema,
      value,
      path: '',
    })
  }

  /**
   * Throw when a schema node, or one below it, uses a keyword this class cannot check.
   *
   * @param {{
   *   node: unknown
   *   schemaPath: string
   * }} params - Parameters.
   * @throws {Error} A keyword, type or reference outside the subset.
   */
  assertSupported ({
    node,
    schemaPath,
  }) {
    if (node === true) {
      return
    }

    if (!isPlainObject(node)) {
      throw new Error(`The schema at ${schemaPath} must be an object or true`)
    }

    Object.keys(node)
      .filter(keyword => ![...ANNOTATION_KEYWORDS, ...CHECKED_KEYWORDS].includes(keyword))
      .forEach(keyword => {
        throw new Error(`The schema keyword "${keyword}" at ${schemaPath} is not supported`)
      })

    this.assertSupportedReference({
      node,
      schemaPath,
    })
    this.assertSupportedType({
      node,
      schemaPath,
    })

    this.collectChildNodes({
      node,
      schemaPath,
    })
      .forEach(child => {
        this.assertSupported(child)
      })
  }

  /**
   * List the schema nodes directly below a node, each with its path.
   *
   * @param {{
   *   node: object
   *   schemaPath: string
   * }} params - Parameters.
   * @returns {Array<{node: unknown, schemaPath: string}>} The child nodes.
   */
  collectChildNodes ({
    node,
    schemaPath,
  }) {
    const namedChildren = ['properties', '$defs']
      .flatMap(keyword => Object.entries(node[keyword] ?? {})
        .map(([name, child]) => ({
          node: child,
          schemaPath: `${schemaPath}/${keyword}/${name}`,
        })))
    const listedChildren = SCHEMA_ARRAY_KEYWORDS
      .flatMap(keyword => (node[keyword] ?? [])
        .map((child, index) => ({
          node: child,
          schemaPath: `${schemaPath}/${keyword}/${index}`,
        })))
    const singleChildren = SCHEMA_VALUE_KEYWORDS
      .filter(keyword => keyword in node)
      .filter(keyword => !(keyword === 'additionalProperties' && node[keyword] === false))
      .map(keyword => ({
        node: node[keyword],
        schemaPath: `${schemaPath}/${keyword}`,
      }))

    return [
      ...namedChildren,
      ...listedChildren,
      ...singleChildren,
    ]
  }

  /**
   * Throw when a reference does not point at a definition of this schema.
   *
   * @param {{
   *   node: object
   *   schemaPath: string
   * }} params - Parameters.
   * @throws {Error} A reference that is not `#/$defs/<name>` or has no such definition.
   */
  assertSupportedReference ({
    node,
    schemaPath,
  }) {
    if (!('$ref' in node)) {
      return
    }

    if (!LOCAL_REFERENCE_PATTERN.test(node.$ref)) {
      throw new Error(`The reference "${node.$ref}" at ${schemaPath} is not supported`)
    }

    this.resolveReference({
      reference: node.$ref,
    })
  }

  /**
   * Throw when `type` names a type this class cannot check.
   *
   * @param {{
   *   node: object
   *   schemaPath: string
   * }} params - Parameters.
   * @throws {Error} A type outside the subset.
   */
  assertSupportedType ({
    node,
    schemaPath,
  }) {
    if ('type' in node && !Object.hasOwn(TYPE_CHECKERS, node.type)) {
      throw new Error(`The type "${node.type}" at ${schemaPath} is not supported`)
    }
  }

  /**
   * Find the definition a local reference points at.
   *
   * @param {{
   *   reference: string
   * }} params - Parameters.
   * @returns {object | true} The referenced schema.
   * @throws {Error} The schema has no such definition.
   */
  resolveReference ({
    reference,
  }) {
    const definitionName = reference.slice('#/$defs/'.length)
    const definitions = this.schema.$defs ?? {}

    if (!Object.hasOwn(definitions, definitionName)) {
      throw new Error(`The reference "${reference}" has no definition`)
    }

    return definitions[definitionName]
  }

  /**
   * Collect every way a value breaks one schema node.
   *
   * @param {{
   *   node: object | true
   *   value: unknown
   *   path: string
   * }} params - Parameters.
   * @returns {Array<string>} One message per problem.
   */
  collectNodeProblems ({
    node,
    value,
    path,
  }) {
    if (node === true) {
      return []
    }

    return [
      ...this.collectReferenceProblems({ node, value, path }),
      ...this.collectTypeProblems({ node, value, path }),
      ...this.collectValueProblems({ node, value, path }),
      ...this.collectStringProblems({ node, value, path }),
      ...this.collectObjectProblems({ node, value, path }),
      ...this.collectArrayProblems({ node, value, path }),
      ...this.collectCombinatorProblems({ node, value, path }),
    ]
  }

  /**
   * Collect the problems of the definition a node refers to.
   *
   * @param {{
   *   node: object
   *   value: unknown
   *   path: string
   * }} params - Parameters.
   * @returns {Array<string>} One message per problem.
   */
  collectReferenceProblems ({
    node,
    value,
    path,
  }) {
    return '$ref' in node
      ? this.collectNodeProblems({
        node: this.resolveReference({ reference: node.$ref }),
        value,
        path,
      })
      : []
  }

  /**
   * Collect the problem of a value that is not of the declared type.
   *
   * @param {{
   *   node: object
   *   value: unknown
   *   path: string
   * }} params - Parameters.
   * @returns {Array<string>} One message per problem.
   */
  collectTypeProblems ({
    node,
    value,
    path,
  }) {
    return 'type' in node && !TYPE_CHECKERS[node.type](value)
      ? [`${this.formatPath({ path })} must be ${TYPE_ARTICLES[node.type]}`]
      : []
  }

  /**
   * Collect the problems of `enum` and `const`.
   *
   * @param {{
   *   node: object
   *   value: unknown
   *   path: string
   * }} params - Parameters.
   * @returns {Array<string>} One message per problem.
   */
  collectValueProblems ({
    node,
    value,
    path,
  }) {
    const place = this.formatPath({ path })
    const serialized = JSON.stringify(value)

    return [
      ...'enum' in node && !node.enum.some(it => JSON.stringify(it) === serialized)
        ? [`${place} must be one of ${node.enum.map(it => JSON.stringify(it))
          .join(', ')}`]
        : [],
      ...'const' in node && JSON.stringify(node.const) !== serialized
        ? [`${place} must be ${JSON.stringify(node.const)}`]
        : [],
    ]
  }

  /**
   * Collect the problems of `pattern` and `minLength`.
   *
   * @param {{
   *   node: object
   *   value: unknown
   *   path: string
   * }} params - Parameters.
   * @returns {Array<string>} One message per problem.
   */
  collectStringProblems ({
    node,
    value,
    path,
  }) {
    if (typeof value !== 'string') {
      return []
    }

    const place = this.formatPath({ path })

    return [
      ...'pattern' in node && !new RegExp(node.pattern, 'u')
        .test(value)
        ? [`${place} ${JSON.stringify(value)} does not match ${node.pattern}`]
        : [],
      ...'minLength' in node && [...value].length < node.minLength
        ? [`${place} must be at least ${node.minLength} characters`]
        : [],
    ]
  }

  /**
   * Collect the problems of `required`, `properties`, `additionalProperties` and `propertyNames`.
   *
   * @param {{
   *   node: object
   *   value: unknown
   *   path: string
   * }} params - Parameters.
   * @returns {Array<string>} One message per problem.
   */
  collectObjectProblems ({
    node,
    value,
    path,
  }) {
    if (!isPlainObject(value)) {
      return []
    }

    const place = this.formatPath({ path })
    const properties = node.properties ?? {}
    const additionalNames = Object.keys(value)
      .filter(name => !Object.hasOwn(properties, name))

    return [
      ...(node.required ?? [])
        .filter(name => !Object.hasOwn(value, name))
        .map(name => `${place} is missing the property ${JSON.stringify(name)}`),

      ...Object.entries(properties)
        .filter(([name]) => Object.hasOwn(value, name))
        .flatMap(([name, child]) => this.collectNodeProblems({
          node: child,
          value: value[name],
          path: `${path}/${name}`,
        })),

      ...node.additionalProperties === false
        ? additionalNames.map(name => `${place} has the unknown property ${JSON.stringify(name)}`)
        : [],

      ...isPlainObject(node.additionalProperties)
        ? additionalNames.flatMap(name => this.collectNodeProblems({
          node: node.additionalProperties,
          value: value[name],
          path: `${path}/${name}`,
        }))
        : [],

      ...'propertyNames' in node
        ? this.collectPropertyNameProblems({
          node: node.propertyNames,
          names: Object.keys(value),
          path,
        })
        : [],
    ]
  }

  /**
   * Collect the property names that break the `propertyNames` schema.
   *
   * @param {{
   *   node: object | true
   *   names: Array<string>
   *   path: string
   * }} params - Parameters.
   * @returns {Array<string>} One message per name.
   */
  collectPropertyNameProblems ({
    node,
    names,
    path,
  }) {
    const rule = this.describeNameRule({ node })

    return names
      .filter(name => this.collectNodeProblems({ node, value: name, path }).length > 0)
      .map(name => `${this.formatPath({ path })} has the property name ${JSON.stringify(name)}, which ${rule}`)
  }

  /**
   * Describe what a property name must satisfy, following a reference to its pattern.
   *
   * @param {{
   *   node: object | true
   * }} params - Parameters.
   * @returns {string} The rule, as the end of a sentence.
   */
  describeNameRule ({
    node,
  }) {
    const resolved = isPlainObject(node) && '$ref' in node
      ? this.resolveReference({ reference: node.$ref })
      : node

    return isPlainObject(resolved) && 'pattern' in resolved
      ? `does not match ${resolved.pattern}`
      : 'breaks the rule for names'
  }

  /**
   * Collect the problems of `items`, `uniqueItems` and `minItems`.
   *
   * @param {{
   *   node: object
   *   value: unknown
   *   path: string
   * }} params - Parameters.
   * @returns {Array<string>} One message per problem.
   */
  collectArrayProblems ({
    node,
    value,
    path,
  }) {
    if (!Array.isArray(value)) {
      return []
    }

    const place = this.formatPath({ path })
    const serialized = value.map(it => JSON.stringify(it))

    return [
      ...'minItems' in node && value.length < node.minItems
        ? [`${place} must hold at least ${node.minItems} items`]
        : [],

      ...'items' in node
        ? value.flatMap((element, index) => this.collectNodeProblems({
          node: node.items,
          value: element,
          path: `${path}/${index}`,
        }))
        : [],

      ...node.uniqueItems === true
        ? [...new Set(serialized.filter((it, index) => serialized.indexOf(it) !== index))]
          .map(it => `${place} repeats ${it}`)
        : [],
    ]
  }

  /**
   * Collect the problems of `oneOf`, `anyOf`, `allOf` and `if` with `then`.
   *
   * @param {{
   *   node: object
   *   value: unknown
   *   path: string
   * }} params - Parameters.
   * @returns {Array<string>} One message per problem.
   */
  collectCombinatorProblems ({
    node,
    value,
    path,
  }) {
    return [
      ...this.collectChoiceProblems({ node, value, path }),

      ...(node.allOf ?? [])
        .flatMap(child => this.collectNodeProblems({ node: child, value, path })),

      ...this.collectConditionalProblems({ node, value, path }),
    ]
  }

  /**
   * Collect the problems of `oneOf` and `anyOf`.
   *
   * @param {{
   *   node: object
   *   value: unknown
   *   path: string
   * }} params - Parameters.
   * @returns {Array<string>} One message per problem.
   */
  collectChoiceProblems ({
    node,
    value,
    path,
  }) {
    const place = this.formatPath({ path })
    const countMatches = children => children
      .filter(child => this.collectNodeProblems({ node: child, value, path }).length === 0)
      .length
    const oneOfCount = countMatches(node.oneOf ?? [])
    const anyOfCount = countMatches(node.anyOf ?? [])

    return [
      ...'oneOf' in node && oneOfCount === 0
        ? [`${place} matches none of the allowed forms`]
        : [],
      ...'oneOf' in node && oneOfCount > 1
        ? [`${place} matches more than one of the allowed forms`]
        : [],
      ...'anyOf' in node && anyOfCount === 0
        ? [`${place} matches none of the allowed forms`]
        : [],
    ]
  }

  /**
   * Collect the problems of the `then` branch whose `if` branch holds.
   *
   * @param {{
   *   node: object
   *   value: unknown
   *   path: string
   * }} params - Parameters.
   * @returns {Array<string>} One message per problem.
   */
  collectConditionalProblems ({
    node,
    value,
    path,
  }) {
    if (!('if' in node) || !('then' in node)) {
      return []
    }

    const holds = this.collectNodeProblems({ node: node.if, value, path }).length === 0

    return holds
      ? this.collectNodeProblems({ node: node.then, value, path })
      : []
  }

  /**
   * Name a place in a value, the way a message shows it.
   *
   * @param {{
   *   path: string
   * }} params - Parameters.
   * @returns {string} The path, or `(root)` for the value itself.
   */
  formatPath ({
    path,
  }) {
    return path === ''
      ? '(root)'
      : path
  }
}
