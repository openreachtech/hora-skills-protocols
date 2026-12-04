import JsonSchemaSubset from '../../../../.claude/skills/build/scripts/JsonSchemaSubset.js'

describe('JsonSchemaSubset', () => {
  describe('.create()', () => {
    describe('should be an instance of own class', () => {
      test('schema: {}', () => {
        const received = JsonSchemaSubset.create({
          schema: {},
        })

        expect(received)
          .toBeInstanceOf(JsonSchemaSubset)
      })
    })

    describe('should refuse a keyword it cannot check', () => {
      const cases = [
        {
          input: { schema: { type: 'object', minProperties: 1 } },
          expected: 'minProperties',
        },
        {
          input: { schema: { type: 'string', format: 'uri' } },
          expected: 'format',
        },
        {
          input: { schema: { properties: { alpha: { type: 'array', maxItems: 1 } } } },
          expected: 'maxItems',
        },
        {
          input: { schema: { $defs: { alpha: { not: {} } } } },
          expected: 'not',
        },
        {
          input: { schema: { allOf: [{ if: {}, then: {}, else: {} }] } },
          expected: 'else',
        },
        {
          input: { schema: { $ref: 'https://example.com/other.json' } },
          expected: 'https://example.com/other.json',
        },
      ]

      test.each(cases)('keyword: $expected', ({ input, expected }) => {
        expect(() => JsonSchemaSubset.create(input))
          .toThrow(expected)
      })
    })

    describe('should refuse a type or a schema it cannot check', () => {
      const cases = [
        {
          input: { schema: { type: 'number' } },
          expected: 'The type "number"',
        },
        {
          input: { schema: { properties: { alpha: { type: 'integer' } } } },
          expected: 'The type "integer"',
        },
        {
          input: { schema: { type: 'boolean' } },
          expected: 'The type "boolean"',
        },
        {
          input: { schema: { type: 'constructor' } },
          expected: 'The type "constructor"',
        },
        {
          input: { schema: { type: ['string', 'null'] } },
          expected: 'The type "string,null"',
        },
        {
          input: { schema: { properties: { alpha: false } } },
          expected: 'The schema at (root)/properties/alpha',
        },
      ]

      test.each(cases)('$expected', ({ input, expected }) => {
        expect(() => JsonSchemaSubset.create(input))
          .toThrow(expected)
      })
    })

    describe('should accept a property that is named like a keyword', () => {
      test('properties: { required: true, format: {...} }', () => {
        expect(() => JsonSchemaSubset.create({
          schema: { properties: { required: true, format: { type: 'string' } } },
        }))
          .not.toThrow()
      })
    })
  })

  describe('#collectProblems()', () => {
    describe('should return no problem for a value that holds', () => {
      const cases = [
        {
          schema: { type: 'string', pattern: '^a+$', minLength: 2 },
          value: 'aaa',
        },
        {
          schema: { const: 1 },
          value: 1,
        },
        {
          schema: { enum: ['a', 'b'] },
          value: 'b',
        },
        {
          schema: { type: 'object', required: ['alpha'], properties: { alpha: true }, additionalProperties: false },
          value: { alpha: [1, 2] },
        },
        {
          schema: { type: 'array', items: { type: 'string' }, uniqueItems: true, minItems: 1 },
          value: ['a', 'b'],
        },
        {
          schema: { oneOf: [{ type: 'null' }, { type: 'object' }] },
          value: null,
        },
        {
          schema: { anyOf: [{ const: 'any' }, { type: 'string', pattern: '^x' }] },
          value: 'x1',
        },
        {
          schema: { $defs: { name: { type: 'string' } }, properties: { alpha: { $ref: '#/$defs/name' } } },
          value: { alpha: 'text' },
        },
        {
          schema: { type: 'object', propertyNames: { pattern: '^[a-z]+$' }, additionalProperties: { type: 'string' } },
          value: { abc: 'x', def: 'y' },
        },
      ]

      test.each(cases)('schema: $schema', ({ schema, value }) => {
        const received = JsonSchemaSubset.create({ schema })
          .collectProblems({ value })

        expect(received)
          .toStrictEqual([])
      })
    })

    describe('should name the place and the rule that a value breaks', () => {
      const cases = [
        {
          description: 'type',
          schema: { properties: { alpha: { type: 'string' } } },
          value: { alpha: 1 },
          expected: ['/alpha must be a string'],
        },
        {
          description: 'null is not an object',
          schema: { type: 'object' },
          value: null,
          expected: ['(root) must be an object'],
        },
        {
          description: 'an array is not an object',
          schema: { type: 'object' },
          value: [],
          expected: ['(root) must be an object'],
        },
        {
          description: 'required',
          schema: { required: ['alpha', 'beta'], properties: { alpha: true } },
          value: { alpha: 1 },
          expected: ['(root) is missing the property "beta"'],
        },
        {
          description: 'unknown property',
          schema: { properties: { alpha: true }, additionalProperties: false },
          value: { alpha: 1, gamma: 2 },
          expected: ['(root) has the unknown property "gamma"'],
        },
        {
          description: 'pattern',
          schema: { properties: { alpha: { type: 'string', pattern: '^[a-z]+$' } } },
          value: { alpha: 'A1' },
          expected: ['/alpha "A1" does not match ^[a-z]+$'],
        },
        {
          description: 'enum',
          schema: { properties: { alpha: { enum: ['x', 'y'] } } },
          value: { alpha: 'z' },
          expected: ['/alpha must be one of "x", "y"'],
        },
        {
          description: 'const',
          schema: { properties: { alpha: { const: 1 } } },
          value: { alpha: 2 },
          expected: ['/alpha must be 1'],
        },
        {
          description: 'items',
          schema: { properties: { alpha: { type: 'array', items: { type: 'string' } } } },
          value: { alpha: ['x', 2] },
          expected: ['/alpha/1 must be a string'],
        },
        {
          description: 'uniqueItems',
          schema: { properties: { alpha: { type: 'array', uniqueItems: true } } },
          value: { alpha: ['x', 'y', 'x'] },
          expected: ['/alpha repeats "x"'],
        },
        {
          description: 'minItems',
          schema: { properties: { alpha: { type: 'array', minItems: 1 } } },
          value: { alpha: [] },
          expected: ['/alpha must hold at least 1 items'],
        },
        {
          description: 'minLength',
          schema: { properties: { alpha: { type: 'string', minLength: 1 } } },
          value: { alpha: '' },
          expected: ['/alpha must be at least 1 characters'],
        },
        {
          description: 'propertyNames',
          schema: { properties: { alpha: { type: 'object', propertyNames: { pattern: '^[a-z]+$' } } } },
          value: { alpha: { Bad: 1 } },
          expected: ['/alpha has the property name "Bad", which does not match ^[a-z]+$'],
        },
        {
          description: 'additionalProperties schema',
          schema: { properties: { alpha: { type: 'object', additionalProperties: { type: 'string' } } } },
          value: { alpha: { key: 1 } },
          expected: ['/alpha/key must be a string'],
        },
        {
          description: 'oneOf',
          schema: { properties: { alpha: { oneOf: [{ type: 'null' }, { type: 'string' }] } } },
          value: { alpha: 1 },
          expected: ['/alpha matches none of the allowed forms'],
        },
        {
          description: 'anyOf',
          schema: { properties: { alpha: { anyOf: [{ const: 'any' }, { type: 'string', pattern: '^x' }] } } },
          value: { alpha: 'y' },
          expected: ['/alpha matches none of the allowed forms'],
        },
        {
          description: 'if and then',
          schema: {
            allOf: [
              {
                if: { properties: { kind: { const: 'a' } } },
                then: { required: ['x'] },
              },
            ],
          },
          value: { kind: 'a' },
          expected: ['(root) is missing the property "x"'],
        },
        {
          description: 'a reference',
          schema: { $defs: { name: { type: 'string' } }, properties: { alpha: { $ref: '#/$defs/name' } } },
          value: { alpha: 1 },
          expected: ['/alpha must be a string'],
        },
        {
          description: 'oneOf that more than one form matches',
          schema: { oneOf: [{ type: 'string' }, { pattern: '^a' }] },
          value: 'abc',
          expected: ['(root) matches more than one of the allowed forms'],
        },
      ]

      test.each(cases)('$description', ({ schema, value, expected }) => {
        const received = JsonSchemaSubset.create({ schema })
          .collectProblems({ value })

        expect(received)
          .toStrictEqual(expected)
      })
    })

    describe('should skip the then branch when the if branch does not hold', () => {
      test('kind: b', () => {
        const received = JsonSchemaSubset.create({
          schema: {
            allOf: [
              {
                if: { properties: { kind: { const: 'a' } } },
                then: { required: ['x'] },
              },
            ],
          },
        })
          .collectProblems({ value: { kind: 'b' } })

        expect(received)
          .toStrictEqual([])
      })
    })

    describe('should report every problem at once', () => {
      test('four problems in one value', () => {
        const received = JsonSchemaSubset.create({
          schema: {
            required: ['alpha'],
            properties: { beta: { type: 'string' }, gamma: { type: 'null' } },
            additionalProperties: false,
          },
        })
          .collectProblems({ value: { beta: 1, gamma: 'x', delta: 0 } })

        expect(received)
          .toHaveLength(4)
      })
    })

    describe('should not change the value it reads', () => {
      test('value stays as given', () => {
        const value = { alpha: ['x', 'x'] }

        JsonSchemaSubset.create({
          schema: { properties: { alpha: { type: 'array', uniqueItems: true } } },
        })
          .collectProblems({ value })

        expect(value)
          .toStrictEqual({ alpha: ['x', 'x'] })
      })
    })
  })
})
