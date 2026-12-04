import PackFixture from '../../../tools/PackFixture.js'

const OLD_DECLARATION = '{"old":true}\n'

const PRINCIPLES = {
  schemaVersion: 1,
  kind: 'principles',
  skillLanguages: { 'fixt-alpha': 'any' },
}

const PROTOCOL = {
  schemaVersion: 1,
  kind: 'protocol',
  protocols: ['graphql@1', 'rest@1'],
  skillProtocols: { 'fixt-alpha': 'rest@1' },
}

describe('build', () => {
  /** @type {Array<PackFixture>} */
  const fixtures = []

  /**
   * Make a fixture that the test run removes afterwards.
   *
   * @param {Parameters<typeof PackFixture.create>[0]} [params] - Parameters of the factory method.
   * @returns {PackFixture} The fixture.
   */
  function createFixture (params) {
    const fixture = PackFixture.create(params)

    fixtures.push(fixture)

    return fixture
  }

  afterEach(() => {
    fixtures.splice(0)
      .forEach(fixture => {
        fixture.remove()
      })
  })

  describe('a pack without a declaration', () => {
    test('should copy its skills and write no declaration', () => {
      const fixture = createFixture()

      fixture.writeSkill({ name: 'fixt-alpha' })

      const received = fixture.runBuild()

      expect([
        received.status,
        received.stdout.includes('Copied 1 skills'),
        fixture.exists({ path: 'dist/skills/fixt-alpha/SKILL.md' }),
        fixture.exists({ path: 'dist/hora-package.json' }),
      ])
        .toStrictEqual([0, true, true, false])
    })

    test('should remove a declaration that an earlier build left in dist', () => {
      const fixture = createFixture()

      fixture.writeSkill({ name: 'fixt-alpha' })
      fixture.write({ path: 'dist/hora-package.json', content: OLD_DECLARATION })

      const received = fixture.runBuild()

      expect([
        received.status,
        fixture.exists({ path: 'dist/hora-package.json' }),
      ])
        .toStrictEqual([0, false])
    })

    test('should remove a skill that an earlier build left in dist', () => {
      const fixture = createFixture()

      fixture.writeSkill({ name: 'fixt-alpha' })
      fixture.write({ path: 'dist/skills/fixt-old/SKILL.md', content: 'old' })

      const received = fixture.runBuild()

      expect([
        received.status,
        fixture.exists({ path: 'dist/skills/fixt-old' }),
      ])
        .toStrictEqual([0, false])
    })

    test('should still refuse a skill whose folder name has the wrong prefix', () => {
      const fixture = createFixture()

      fixture.writeSkill({ name: 'wrong-alpha' })

      const received = fixture.runBuild()

      expect([
        received.status === 0,
        received.stderr.includes('Invalid folder name: kit/skills/wrong-alpha/'),
      ])
        .toStrictEqual([false, true])
    })
  })

  describe('a pack with a valid declaration', () => {
    const cases = [
      {
        description: 'principles that mark every skill',
        declaration: PRINCIPLES,
      },
      {
        description: 'a protocol that maps every skill',
        declaration: PROTOCOL,
      },
    ]

    test.each(cases)('should copy $description to dist unchanged', ({ declaration }) => {
      const fixture = createFixture()

      fixture.writeSkill({ name: 'fixt-alpha' })
      fixture.writeDeclaration({ declaration })

      const received = fixture.runBuild()

      expect([
        received.status,
        fixture.read({ path: 'dist/hora-package.json' }),
      ])
        .toStrictEqual([0, fixture.read({ path: 'kit/hora-package.json' })])
    })

    test('should build a language declaration, which no skill map covers', () => {
      const fixture = createFixture()

      fixture.writeSkill({ name: 'fixt-alpha' })
      fixture.writeDeclaration({
        declaration: {
          schemaVersion: 1,
          kind: 'language',
          language: 'js-ts',
        },
      })

      const received = fixture.runBuild()

      expect([
        received.status,
        fixture.exists({ path: 'dist/hora-package.json' }),
      ])
        .toStrictEqual([0, true])
    })

    test('should replace a declaration that an earlier build left in dist', () => {
      const fixture = createFixture()

      fixture.writeSkill({ name: 'fixt-alpha' })
      fixture.writeDeclaration({ declaration: PRINCIPLES })
      fixture.write({ path: 'dist/hora-package.json', content: OLD_DECLARATION })

      fixture.runBuild()

      expect(fixture.read({ path: 'dist/hora-package.json' }))
        .not.toBe(OLD_DECLARATION)
    })
  })

  describe('stack pages', () => {
    test('should copy kit/stack to dist/stack unchanged', () => {
      const fixture = createFixture()

      fixture.writeSkill({ name: 'fixt-alpha' })
      fixture.write({ path: 'kit/stack/artifacts.md', content: '# Artifacts\n' })
      fixture.write({ path: 'kit/stack/origins/fixt.ja.md', content: '# Fixt\n' })

      const received = fixture.runBuild()

      expect([
        received.status,
        fixture.read({ path: 'dist/stack/artifacts.md' }),
        fixture.read({ path: 'dist/stack/origins/fixt.ja.md' }),
      ])
        .toStrictEqual([0, '# Artifacts\n', '# Fixt\n'])
    })

    test('should remove a page that an earlier build left in dist/stack', () => {
      const fixture = createFixture()

      fixture.writeSkill({ name: 'fixt-alpha' })
      fixture.write({ path: 'kit/stack/artifacts.md', content: '# Artifacts\n' })
      fixture.write({ path: 'dist/stack/removed-page.md', content: 'old' })

      const received = fixture.runBuild()

      expect([
        received.status,
        fixture.exists({ path: 'dist/stack/removed-page.md' }),
      ])
        .toStrictEqual([0, false])
    })

    test('should remove dist/stack when kit/stack does not exist', () => {
      const fixture = createFixture()

      fixture.writeSkill({ name: 'fixt-alpha' })
      fixture.write({ path: 'dist/stack/artifacts.md', content: 'old' })

      const received = fixture.runBuild()

      expect([
        received.status,
        fixture.exists({ path: 'dist/stack' }),
      ])
        .toStrictEqual([0, false])
    })

    test('should leave dist/stack as it was when the build is refused', () => {
      const fixture = createFixture()

      fixture.writeSkill({ name: 'wrong-alpha' })
      fixture.write({ path: 'kit/stack/artifacts.md', content: '# Artifacts\n' })
      fixture.write({ path: 'dist/stack/artifacts.md', content: 'old' })

      const received = fixture.runBuild()

      expect([
        received.status === 0,
        fixture.read({ path: 'dist/stack/artifacts.md' }),
      ])
        .toStrictEqual([false, 'old'])
    })
  })

  describe('a pack with no skill', () => {
    const cases = [
      {
        description: 'kit/skills holds only .gitkeep',
        prepare: fixture => fixture.write({ path: 'kit/skills/.gitkeep', content: '' }),
      },
      {
        description: 'kit/skills is empty',
        prepare: fixture => fixture.makeDirectory({ path: 'kit/skills' }),
      },
    ]

    test.each(cases)('should build when $description', ({ prepare }) => {
      const fixture = createFixture()

      prepare(fixture)
      fixture.writeDeclaration({
        declaration: { ...PROTOCOL, skillProtocols: {} },
      })

      const received = fixture.runBuild()

      expect([
        received.status,
        received.stdout.includes('Copied 0 skills'),
        fixture.exists({ path: 'dist/hora-package.json' }),
      ])
        .toStrictEqual([0, true, true])
    })

    test('should build without a declaration', () => {
      const fixture = createFixture()

      fixture.makeDirectory({ path: 'kit/skills' })

      const received = fixture.runBuild()

      expect([
        received.status,
        received.stdout.includes('Copied 0 skills'),
        fixture.exists({ path: 'dist/hora-package.json' }),
      ])
        .toStrictEqual([0, true, false])
    })
  })

  describe('a pack whose kit/skills does not exist', () => {
    const cases = [
      {
        description: 'without a declaration',
        arrange: () => {},
      },
      {
        description: 'with a declaration',
        arrange: fixture => fixture.writeDeclaration({ declaration: { ...PROTOCOL, skillProtocols: {} } }),
      },
    ]

    test.each(cases)('should be refused $description and leave dist as it was', ({ arrange }) => {
      const fixture = createFixture()

      arrange(fixture)
      fixture.write({ path: 'dist/hora-package.json', content: OLD_DECLARATION })
      fixture.write({ path: 'dist/skills/fixt-old/SKILL.md', content: 'old' })

      const received = fixture.runBuild()

      expect([
        received.status === 0,
        received.stderr.includes('kit/skills'),
        fixture.read({ path: 'dist/hora-package.json' }),
        fixture.exists({ path: 'dist/skills/fixt-old/SKILL.md' }),
      ])
        .toStrictEqual([false, true, OLD_DECLARATION, true])
    })
  })

  describe('.gitkeep next to skills', () => {
    test('should be kept inside a skill, as it was before the declaration', () => {
      const fixture = createFixture()

      fixture.writeSkill({ name: 'fixt-alpha' })
      fixture.write({ path: 'kit/skills/fixt-alpha/assets/template/.gitkeep', content: '' })

      const received = fixture.runBuild()

      expect([
        received.status,
        fixture.exists({ path: 'dist/skills/fixt-alpha/assets/template/.gitkeep' }),
      ])
        .toStrictEqual([0, true])
    })

    test('should be ignored and not copied', () => {
      const fixture = createFixture()

      fixture.writeSkill({ name: 'fixt-alpha' })
      fixture.write({ path: 'kit/skills/.gitkeep', content: '' })

      const received = fixture.runBuild()

      expect([
        received.status,
        fixture.exists({ path: 'dist/skills/.gitkeep' }),
      ])
        .toStrictEqual([0, false])
    })
  })

  describe('a pack that must be refused', () => {
    const cases = [
      {
        description: 'an invalid declaration',
        arrange: fixture => fixture.writeDeclaration({
          declaration: { schemaVersion: 1, kind: 'addon' },
        }),
        expected: '/kind must be one of',
      },
      {
        description: 'a declaration that is not JSON',
        arrange: fixture => fixture.write({ path: 'kit/hora-package.json', content: '{ not json' }),
        expected: 'kit/hora-package.json is not valid JSON',
      },
      {
        description: 'principles that leave out a skill',
        arrange: fixture => {
          fixture.writeSkill({ name: 'fixt-beta' })
          fixture.writeDeclaration({ declaration: PRINCIPLES })
        },
        expected: 'skillLanguages does not mark the skill fixt-beta',
      },
      {
        description: 'a protocol that leaves out a skill',
        arrange: fixture => {
          fixture.writeSkill({ name: 'fixt-beta' })
          fixture.writeDeclaration({ declaration: PROTOCOL })
        },
        expected: 'skillProtocols leaves out the skill fixt-beta',
      },
      {
        description: 'a protocol that maps a skill to an unknown protocol',
        arrange: fixture => fixture.writeDeclaration({
          declaration: { ...PROTOCOL, skillProtocols: { 'fixt-alpha': 'grpc@1' } },
        }),
        expected: 'skillProtocols maps fixt-alpha to grpc@1, which is not in protocols',
      },
      {
        description: 'an optional peer',
        packageJson: {
          peerDependencies: { '@example/core': '^1.0.0' },
          peerDependenciesMeta: { '@example/core': { optional: true } },
        },
        arrange: fixture => fixture.writeDeclaration({ declaration: PRINCIPLES }),
        expected: 'peerDependenciesMeta marks the peer @example/core optional',
      },
      {
        description: 'a package in both peerDependencies and dependencies',
        packageJson: {
          peerDependencies: { '@example/core': '^1.0.0' },
          dependencies: { '@example/core': '^1.0.0' },
        },
        arrange: fixture => fixture.writeDeclaration({ declaration: PRINCIPLES }),
        expected: '@example/core is in both peerDependencies and dependencies',
      },
    ]

    test.each(cases)('should refuse $description and leave dist as it was', ({ packageJson, arrange, expected }) => {
      const fixture = createFixture({ packageJson })

      fixture.writeSkill({ name: 'fixt-alpha' })
      arrange(fixture)
      fixture.write({ path: 'dist/hora-package.json', content: OLD_DECLARATION })
      fixture.write({ path: 'dist/skills/fixt-old/SKILL.md', content: 'old' })

      const received = fixture.runBuild()

      expect([
        received.status === 0,
        received.stderr.includes(expected),
        fixture.read({ path: 'dist/hora-package.json' }),
        fixture.exists({ path: 'dist/skills/fixt-old/SKILL.md' }),
      ])
        .toStrictEqual([false, true, OLD_DECLARATION, true])
    })

    test('should check the peers of a pack only when it has a declaration', () => {
      const fixture = createFixture({
        packageJson: {
          peerDependencies: { '@example/core': '^1.0.0' },
          peerDependenciesMeta: { '@example/core': { optional: true } },
        },
      })

      fixture.writeSkill({ name: 'fixt-alpha' })

      const received = fixture.runBuild()

      expect(received.status)
        .toBe(0)
    })
  })
})
