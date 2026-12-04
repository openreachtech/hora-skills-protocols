import DeclarationSkeleton from '../../../../.claude/skills/hora-skills-init/scripts/DeclarationSkeleton.js'
import PackageDeclarationChecker from '../../../../.claude/skills/build/scripts/PackageDeclarationChecker.js'

describe('DeclarationSkeleton', () => {
  describe('.create()', () => {
    describe('should be an instance of own class', () => {
      test('prefix: alpha', () => {
        const received = DeclarationSkeleton.create({
          id: 'sample',
          prefix: 'alpha',
          valueHash: {},
        })

        expect(received)
          .toBeInstanceOf(DeclarationSkeleton)
      })
    })
  })

  describe('.ARGUMENT_KEYS', () => {
    test('should name the arguments that only a declaration reads', () => {
      expect(DeclarationSkeleton.ARGUMENT_KEYS)
        .toStrictEqual(['kind', 'role', 'language', 'protocols'])
    })
  })

  describe('#hasDeclaration', () => {
    const cases = [
      {
        valueHash: {},
        expected: false,
      },
      {
        valueHash: { kind: 'principles' },
        expected: true,
      },
    ]

    test.each(cases)('valueHash: $valueHash', ({ valueHash, expected }) => {
      const received = DeclarationSkeleton.create({
        id: 'sample',
        prefix: 'alpha',
        valueHash,
      })
        .hasDeclaration

      expect(received)
        .toBe(expected)
    })
  })

  describe('#collectProblems()', () => {
    describe('should return no problem for arguments that hold', () => {
      const cases = [
        {},
        { kind: 'principles' },
        { kind: 'origin', role: 'backend', language: 'js-ts' },
        { kind: 'language', language: 'python' },
        { kind: 'protocol', protocols: 'graphql@1,rest@1' },
      ]

      test.each(cases)('valueHash: %j', valueHash => {
        const received = DeclarationSkeleton.create({
          id: 'sample',
          prefix: 'alpha',
          valueHash,
        })
          .collectProblems()

        expect(received)
          .toStrictEqual([])
      })
    })

    describe('should name each argument that does not hold', () => {
      const cases = [
        {
          description: 'a kind that does not exist',
          valueHash: { kind: 'addon' },
          expected: ['kind: "addon" is not one of origin, protocol, language, principles'],
        },
        {
          description: 'an argument without a kind',
          valueHash: { role: 'backend' },
          expected: ['role: needs kind'],
        },
        {
          description: 'every argument without a kind',
          valueHash: { role: 'backend', language: 'js-ts', protocols: 'rest@1' },
          expected: ['role: needs kind', 'language: needs kind', 'protocols: needs kind'],
        },
        {
          description: 'an origin without a role',
          valueHash: { kind: 'origin', language: 'js-ts' },
          expected: ['role: is required for kind origin'],
        },
        {
          description: 'an origin without a language',
          valueHash: { kind: 'origin', role: 'backend' },
          expected: ['language: is required for kind origin'],
        },
        {
          description: 'a role that does not exist',
          valueHash: { kind: 'origin', role: 'mobile', language: 'js-ts' },
          expected: ['role: "mobile" is not one of backend, frontend, fullstack'],
        },
        {
          description: 'a language that is not a name',
          valueHash: { kind: 'language', language: 'JS TS' },
          expected: ['language: "JS TS" does not match ^[a-z][a-z0-9]*(-[a-z0-9]+)*$'],
        },
        {
          description: 'a language kind without a language',
          valueHash: { kind: 'language' },
          expected: ['language: is required for kind language'],
        },
        {
          description: 'a protocol kind without protocols',
          valueHash: { kind: 'protocol' },
          expected: ['protocols: is required for kind protocol'],
        },
        {
          description: 'a protocol without its major version',
          valueHash: { kind: 'protocol', protocols: 'graphql@1,rest' },
          expected: ['protocols: "rest" does not match ^[a-z][a-z0-9]*(-[a-z0-9]+)*@[1-9][0-9]*$'],
        },
        {
          description: 'a protocol that is listed twice',
          valueHash: { kind: 'protocol', protocols: 'rest@1,rest@1' },
          expected: ['protocols: repeats "rest@1"'],
        },
        {
          description: 'an argument that the kind does not use',
          valueHash: { kind: 'principles', role: 'backend', protocols: 'rest@1' },
          expected: ['role: is not used by kind principles', 'protocols: is not used by kind principles'],
        },
        {
          description: 'a language kind given a role',
          valueHash: { kind: 'language', language: 'js-ts', role: 'backend' },
          expected: ['role: is not used by kind language'],
        },
      ]

      test.each(cases)('$description', ({ valueHash, expected }) => {
        const received = DeclarationSkeleton.create({
          id: 'sample',
          prefix: 'alpha',
          valueHash,
        })
          .collectProblems()

        expect(received)
          .toStrictEqual(expected)
      })
    })
  })

  describe('#collectProblems() on the id and the prefix', () => {
    describe('should refuse a value that makes the declaration invalid', () => {
      const cases = [
        {
          description: 'an id that opens with a digit, for an origin',
          id: '3d',
          prefix: 'alpha',
          valueHash: { kind: 'origin', role: 'backend', language: 'python' },
          expected: ['id: "3d" gives the origin name "3d", which does not match ^[a-z][a-z0-9]*(-[a-z0-9]+)*$'],
        },
        {
          description: 'a prefix that opens with a digit, for principles',
          id: 'sample',
          prefix: '3d',
          valueHash: { kind: 'principles' },
          expected: ['prefix: "3d" gives the skill name "3d-sample", which does not match ^[a-z][a-z0-9]*(-[a-z0-9]+)*$'],
        },
        {
          description: 'a prefix that opens with a digit, for a protocol',
          id: 'sample',
          prefix: '3d',
          valueHash: { kind: 'protocol', protocols: 'rest@1' },
          expected: ['prefix: "3d" gives the skill name "3d-sample", which does not match ^[a-z][a-z0-9]*(-[a-z0-9]+)*$'],
        },
      ]

      test.each(cases)('$description', ({ id, prefix, valueHash, expected }) => {
        const received = DeclarationSkeleton.create({
          id,
          prefix,
          valueHash,
        })
          .collectProblems()

        expect(received)
          .toStrictEqual(expected)
      })
    })

    describe('should accept a value that the kind does not turn into a name', () => {
      const cases = [
        {
          description: 'an id that opens with a digit, for principles',
          id: '3d',
          prefix: 'alpha',
          valueHash: { kind: 'principles' },
        },
        {
          description: 'a prefix that opens with a digit, for an origin',
          id: 'sample',
          prefix: '3d',
          valueHash: { kind: 'origin', role: 'backend', language: 'python' },
        },
        {
          description: 'a prefix that opens with a digit, for a language',
          id: 'sample',
          prefix: '3d',
          valueHash: { kind: 'language', language: 'python' },
        },
        {
          description: 'an id and a prefix, with no declaration',
          id: '3d',
          prefix: '3d',
          valueHash: {},
        },
      ]

      test.each(cases)('$description', ({ id, prefix, valueHash }) => {
        const received = DeclarationSkeleton.create({
          id,
          prefix,
          valueHash,
        })
          .collectProblems()

        expect(received)
          .toStrictEqual([])
      })
    })
  })

  describe('#build()', () => {
    describe('should build the declaration a new pack starts with', () => {
      const cases = [
        {
          valueHash: { kind: 'principles' },
          expected: {
            schemaVersion: 1,
            kind: 'principles',
            skillLanguages: { 'alpha-sample': 'any', 'alpha-zeta': 'any' },
          },
        },
        {
          valueHash: { kind: 'language', language: 'python' },
          expected: {
            schemaVersion: 1,
            kind: 'language',
            language: 'python',
          },
        },
        {
          valueHash: { kind: 'protocol', protocols: 'graphql@1,rest@1' },
          expected: {
            schemaVersion: 1,
            kind: 'protocol',
            protocols: ['graphql@1', 'rest@1'],
            skillProtocols: { 'alpha-sample': 'graphql@1', 'alpha-zeta': 'graphql@1' },
          },
        },
        {
          valueHash: { kind: 'origin', role: 'frontend', language: 'js-ts' },
          expected: {
            schemaVersion: 1,
            kind: 'origin',
            name: 'sample',
            role: 'frontend',
            language: 'js-ts',
            template: null,
            horaKit: '>=1.0.0 <2.0.0',
          },
        },
      ]

      test.each(cases)('kind: $valueHash.kind', ({ valueHash, expected }) => {
        const received = DeclarationSkeleton.create({
          id: 'sample',
          prefix: 'alpha',
          valueHash,
          skillNames: ['alpha-sample', 'alpha-zeta'],
        })
          .build()

        expect(received)
          .toStrictEqual(expected)
      })
    })

    describe('should map every skill the pack holds, and none when it holds none', () => {
      const cases = [
        {
          valueHash: { kind: 'principles' },
          skillNames: [],
          expected: {
            schemaVersion: 1,
            kind: 'principles',
            skillLanguages: {},
          },
        },
        {
          valueHash: { kind: 'protocol', protocols: 'rest@1' },
          skillNames: [],
          expected: {
            schemaVersion: 1,
            kind: 'protocol',
            protocols: ['rest@1'],
            skillProtocols: {},
          },
        },
      ]

      test.each(cases)('kind: $valueHash.kind with $skillNames.length skills', ({ valueHash, skillNames, expected }) => {
        const received = DeclarationSkeleton.create({
          id: 'sample',
          prefix: 'alpha',
          valueHash,
          skillNames,
        })
          .build()

        expect(received)
          .toStrictEqual(expected)
      })
    })

    describe('should build a declaration that the schema accepts', () => {
      const cases = [
        { kind: 'principles' },
        { kind: 'language', language: 'js-ts' },
        { kind: 'protocol', protocols: 'rest@1' },
        { kind: 'origin', role: 'backend', language: 'js-ts' },
        { kind: 'origin', role: 'fullstack', language: 'python' },
      ]

      test.each(cases)('valueHash: %j', valueHash => {
        const declaration = DeclarationSkeleton.create({
          id: 'sample',
          prefix: 'alpha',
          valueHash,
          skillNames: ['alpha-sample'],
        })
          .build()

        const received = PackageDeclarationChecker.create()
          .collectProblems({
            declaration,
            skillNames: ['alpha-sample'],
            packageJson: {},
          })

        expect(received)
          .toStrictEqual([])
      })
    })
  })
})
