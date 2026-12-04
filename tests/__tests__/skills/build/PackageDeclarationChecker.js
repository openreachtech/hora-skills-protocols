import { readdirSync, readFileSync } from 'node:fs'

import PackageDeclarationChecker from '../../../../.claude/skills/build/scripts/PackageDeclarationChecker.js'

const FIXTURE_ROOT = new URL('../../../fixtures/package-declaration/', import.meta.url)

/**
 * Read every JSON file of a fixture folder.
 *
 * @param {string} folderName - Folder below the package declaration fixtures.
 * @returns {Array<{fileName: string, declaration: object}>} The parsed files.
 */
function readFixtures (folderName) {
  const folderUrl = new URL(`${folderName}/`, FIXTURE_ROOT)

  return readdirSync(folderUrl)
    .filter(fileName => fileName.endsWith('.json'))
    .map(fileName => ({
      fileName,
      declaration: JSON.parse(readFileSync(new URL(fileName, folderUrl), 'utf8')),
    }))
}

/**
 * Copy an object without one key.
 *
 * @param {object} source - Object to copy.
 * @param {string} key - Key to leave out.
 * @returns {object} The copy.
 */
function withoutKey (
  source,
  key
) {
  return Object.fromEntries(
    Object.entries(source)
      .filter(([name]) => name !== key)
  )
}

describe('PackageDeclarationChecker', () => {
  describe('.create()', () => {
    describe('should be an instance of own class', () => {
      test('schema: shipped file', () => {
        const received = PackageDeclarationChecker.create()

        expect(received)
          .toBeInstanceOf(PackageDeclarationChecker)
      })
    })

    describe('should refuse a schema that uses a keyword it cannot check', () => {
      test('schema: format', () => {
        expect(() => PackageDeclarationChecker.create({
          schema: { type: 'string', format: 'uri' },
        }))
          .toThrow('format')
      })
    })
  })

  describe('#collectSchemaProblems()', () => {
    describe('should accept every example that the schema ships with', () => {
      const cases = readFixtures('examples')

      test('the examples exist', () => {
        expect(cases)
          .toHaveLength(6)
      })

      test.each(cases)('$fileName', ({ declaration }) => {
        const received = PackageDeclarationChecker.create()
          .collectSchemaProblems({ declaration })

        expect(received)
          .toStrictEqual([])
      })
    })

    describe('should refuse every invalid file that the schema ships with', () => {
      const cases = readFixtures('invalid')

      test('the invalid files exist', () => {
        expect(cases)
          .toHaveLength(4)
      })

      test.each(cases)('$fileName', ({ declaration }) => {
        const received = PackageDeclarationChecker.create()
          .collectSchemaProblems({ declaration })

        expect(received.length)
          .toBeGreaterThan(0)
      })
    })

    describe('should name the problem of an invalid declaration', () => {
      const cases = [
        {
          description: 'an unknown kind',
          declaration: { schemaVersion: 1, kind: 'addon' },
          expected: '/kind must be one of "origin", "protocol", "language", "principles"',
        },
        {
          description: 'a missing template',
          declaration: {
            schemaVersion: 1,
            kind: 'origin',
            name: 'sample',
            role: 'backend',
            language: 'js-ts',
            horaKit: '>=1.0.0 <2.0.0',
          },
          expected: '(root) is missing the property "template"',
        },
        {
          description: 'a protocol without its major version',
          declaration: {
            schemaVersion: 1,
            kind: 'origin',
            name: 'sample',
            role: 'backend',
            language: 'js-ts',
            serves: ['graphql'],
            template: null,
            horaKit: '>=1.0.0 <2.0.0',
          },
          expected: '/serves/0 "graphql" does not match',
        },
        {
          description: 'a property of another kind',
          declaration: { schemaVersion: 1, kind: 'principles', skillLanguages: {}, serves: ['rest@1'] },
          expected: '(root) has the unknown property "serves"',
        },
        {
          description: 'a value that is not an object',
          declaration: [],
          expected: '(root) must be an object',
        },
      ]

      test.each(cases)('$description', ({ declaration, expected }) => {
        const received = PackageDeclarationChecker.create()
          .collectSchemaProblems({ declaration })

        expect(received.some(it => it.includes(expected)))
          .toBe(true)
      })
    })
  })

  describe('#collectProblems()', () => {
    const principles = {
      schemaVersion: 1,
      kind: 'principles',
      skillLanguages: { 'hoc-alpha': 'any', 'hoc-beta': 'js-ts' },
    }
    const protocol = {
      schemaVersion: 1,
      kind: 'protocol',
      protocols: ['graphql@1', 'rest@1'],
      skillProtocols: { 'hoc-alpha': 'rest@1' },
    }

    const sampleOrigin = {
      schemaVersion: 1,
      kind: 'origin',
      name: 'sample',
      role: 'backend',
      language: 'js-ts',
      serves: ['graphql@1', 'rest@1'],
      consumes: ['action-call@1'],
      defaultProtocol: 'rest@1',
      template: null,
      horaKit: '>=1.0.0 <2.0.0',
    }

    describe('should return no problem for a declaration that holds', () => {
      const cases = [
        {
          description: 'principles that mark every skill',
          input: {
            declaration: principles,
            skillNames: ['hoc-alpha', 'hoc-beta'],
            packageJson: {},
          },
        },
        {
          description: 'a protocol that maps every skill',
          input: {
            declaration: protocol,
            skillNames: ['hoc-alpha'],
            packageJson: { peerDependencies: { '@example/core': '^1.0.0' } },
          },
        },
        {
          description: 'a protocol with no skill',
          input: {
            declaration: { ...protocol, skillProtocols: {} },
            skillNames: [],
            packageJson: {},
          },
        },
        {
          description: 'an origin, whose skills no map covers',
          input: {
            declaration: readFixtures('examples')
              .find(it => it.fileName === 'origin-furo.json').declaration,
            skillNames: ['hoc-alpha'],
            packageJson: {},
          },
        },
        {
          description: 'a backend whose default protocol is one it serves',
          input: { declaration: sampleOrigin, skillNames: [], packageJson: {} },
        },
        {
          description: 'a frontend whose default protocol is one it consumes',
          input: {
            declaration: { ...sampleOrigin, role: 'frontend', defaultProtocol: 'action-call@1' },
            skillNames: [],
            packageJson: {},
          },
        },
        {
          description: 'a fullstack origin whose default protocol is one it serves',
          input: {
            declaration: { ...sampleOrigin, role: 'fullstack', defaultProtocol: 'graphql@1' },
            skillNames: [],
            packageJson: {},
          },
        },
        {
          description: 'a fullstack origin whose default protocol is one it consumes',
          input: {
            declaration: { ...sampleOrigin, role: 'fullstack', defaultProtocol: 'action-call@1' },
            skillNames: [],
            packageJson: {},
          },
        },
        {
          description: 'an origin that names no default protocol',
          input: {
            declaration: withoutKey(sampleOrigin, 'defaultProtocol'),
            skillNames: [],
            packageJson: {},
          },
        },
        {
          description: 'a peer that is required and not a dependency',
          input: {
            declaration: principles,
            skillNames: ['hoc-alpha', 'hoc-beta'],
            packageJson: {
              peerDependencies: { '@example/core': '^1.0.0' },
              peerDependenciesMeta: { '@example/core': { optional: false } },
              dependencies: { '@example/other': '^1.0.0' },
            },
          },
        },
      ]

      test.each(cases)('$description', ({ input }) => {
        const received = PackageDeclarationChecker.create()
          .collectProblems(input)

        expect(received)
          .toStrictEqual([])
      })
    })

    describe('should name each problem that the schema cannot express', () => {
      const cases = [
        {
          description: 'principles that leave out a skill',
          input: {
            declaration: principles,
            skillNames: ['hoc-alpha', 'hoc-beta', 'hoc-gamma'],
            packageJson: {},
          },
          expected: ['skillLanguages does not mark the skill hoc-gamma'],
        },
        {
          description: 'a protocol that leaves out a skill',
          input: {
            declaration: protocol,
            skillNames: ['hoc-alpha', 'hoc-gamma'],
            packageJson: {},
          },
          expected: ['skillProtocols leaves out the skill hoc-gamma'],
        },
        {
          description: 'a protocol that maps a skill to an unknown protocol',
          input: {
            declaration: {
              ...protocol,
              skillProtocols: { 'hoc-alpha': 'grpc@1' },
            },
            skillNames: ['hoc-alpha'],
            packageJson: {},
          },
          expected: ['skillProtocols maps hoc-alpha to grpc@1, which is not in protocols'],
        },
        {
          description: 'an optional peer',
          input: {
            declaration: principles,
            skillNames: ['hoc-alpha', 'hoc-beta'],
            packageJson: {
              peerDependencies: { '@example/core': '^1.0.0' },
              peerDependenciesMeta: { '@example/core': { optional: true } },
            },
          },
          expected: ['peerDependenciesMeta marks the peer @example/core optional'],
        },
        {
          description: 'a backend whose default protocol is one it only consumes',
          input: {
            declaration: { ...sampleOrigin, defaultProtocol: 'action-call@1' },
            skillNames: [],
            packageJson: {},
          },
          expected: ['defaultProtocol action-call@1 is not in serves, which a backend names it from'],
        },
        {
          description: 'a frontend whose default protocol is one it only serves',
          input: {
            declaration: { ...sampleOrigin, role: 'frontend', defaultProtocol: 'rest@1' },
            skillNames: [],
            packageJson: {},
          },
          expected: ['defaultProtocol rest@1 is not in consumes, which a frontend names it from'],
        },
        {
          description: 'a fullstack origin whose default protocol is in neither list',
          input: {
            declaration: { ...sampleOrigin, role: 'fullstack', defaultProtocol: 'grpc@1' },
            skillNames: [],
            packageJson: {},
          },
          expected: ['defaultProtocol grpc@1 is in neither serves nor consumes'],
        },
        {
          description: 'a backend that names a default protocol and serves nothing',
          input: {
            declaration: withoutKey(sampleOrigin, 'serves'),
            skillNames: [],
            packageJson: {},
          },
          expected: ['defaultProtocol rest@1 is not in serves, which a backend names it from'],
        },
        {
          description: 'a skills pack in dependencies that no peer names',
          input: {
            declaration: principles,
            skillNames: ['hoc-alpha', 'hoc-beta'],
            packageJson: {
              dependencies: { '@openreachtech/hora-skills-core': '^1.0.0', '@example/other': '^1.0.0' },
            },
          },
          expected: ['@openreachtech/hora-skills-core is a skills pack, so it belongs in peerDependencies and not in dependencies'],
        },
        {
          description: 'a skills pack in both peerDependencies and dependencies',
          input: {
            declaration: principles,
            skillNames: ['hoc-alpha', 'hoc-beta'],
            packageJson: {
              peerDependencies: { '@openreachtech/hora-skills-core': '>=1.0.0 <2.0.0' },
              dependencies: { '@openreachtech/hora-skills-core': '^1.0.0' },
            },
          },
          expected: ['@openreachtech/hora-skills-core is in both peerDependencies and dependencies'],
        },
        {
          description: 'a package in both peerDependencies and dependencies',
          input: {
            declaration: principles,
            skillNames: ['hoc-alpha', 'hoc-beta'],
            packageJson: {
              peerDependencies: { '@example/core': '^1.0.0' },
              dependencies: { '@example/core': '^1.0.0' },
            },
          },
          expected: ['@example/core is in both peerDependencies and dependencies'],
        },
      ]

      test.each(cases)('$description', ({ input, expected }) => {
        const received = PackageDeclarationChecker.create()
          .collectProblems(input)

        expect(received)
          .toStrictEqual(expected)
      })
    })

    describe('should report every problem at once', () => {
      test('two skills and a peer', () => {
        const received = PackageDeclarationChecker.create()
          .collectProblems({
            declaration: principles,
            skillNames: ['hoc-alpha', 'hoc-gamma', 'hoc-delta'],
            packageJson: {
              peerDependencies: { '@example/core': '^1.0.0' },
              peerDependenciesMeta: { '@example/core': { optional: true } },
            },
          })

        expect(received)
          .toHaveLength(3)
      })
    })

    describe('should report the schema problems alone when the declaration is invalid', () => {
      test('a principles declaration without skillLanguages', () => {
        const received = PackageDeclarationChecker.create()
          .collectProblems({
            declaration: { schemaVersion: 1, kind: 'principles' },
            skillNames: ['hoc-alpha'],
            packageJson: {},
          })

        expect(received)
          .toStrictEqual(['(root) is missing the property "skillLanguages"'])
      })
    })

    describe('should not change what it reads', () => {
      test('declaration and package.json stay as given', () => {
        const declaration = structuredClone(protocol)
        const packageJson = { peerDependencies: { '@example/core': '^1.0.0' } }

        PackageDeclarationChecker.create()
          .collectProblems({
            declaration,
            skillNames: ['hoc-alpha'],
            packageJson,
          })

        expect([declaration, packageJson])
          .toStrictEqual([protocol, { peerDependencies: { '@example/core': '^1.0.0' } }])
      })
    })
  })
})
