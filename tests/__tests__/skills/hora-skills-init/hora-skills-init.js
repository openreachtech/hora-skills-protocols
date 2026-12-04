import PackFixture from '../../../tools/PackFixture.js'

const SAMPLE_SKILL_NAME = '@@@@-sample'

describe('hora-skills-init', () => {
  /** @type {Array<PackFixture>} */
  const fixtures = []

  /**
   * Make a fixture that holds the sample skill and the init skill, and that the test run removes afterwards.
   *
   * @returns {PackFixture} The fixture.
   */
  function createFixture () {
    const fixture = PackFixture.create()

    fixtures.push(fixture)
    fixture.installInit({
      contentPaths: ['README.md', `kit/skills/${SAMPLE_SKILL_NAME}/SKILL.md`],
      renamePaths: [`kit/skills/${SAMPLE_SKILL_NAME}`],
    })
    fixture.writeSkill({ name: SAMPLE_SKILL_NAME })

    return fixture
  }

  afterEach(() => {
    fixtures.splice(0)
      .forEach(fixture => {
        fixture.remove()
      })
  })

  describe('without an argument of the declaration', () => {
    test('should resolve the sample skill and write no declaration', () => {
      const fixture = createFixture()

      const received = fixture.runInit({ args: ['id:sample', 'prefix:fixt'] })

      expect([
        received.status,
        fixture.exists({ path: 'kit/skills/fixt-sample/SKILL.md' }),
        fixture.exists({ path: `kit/skills/${SAMPLE_SKILL_NAME}` }),
        fixture.exists({ path: 'kit/hora-package.json' }),
      ])
        .toStrictEqual([0, true, false, false])
    })
  })

  describe('with the arguments of a declaration', () => {
    const cases = [
      {
        args: ['kind:principles'],
        expected: {
          schemaVersion: 1,
          kind: 'principles',
          skillLanguages: { 'fixt-sample': 'any' },
        },
      },
      {
        args: ['kind:language', 'language:python'],
        expected: {
          schemaVersion: 1,
          kind: 'language',
          language: 'python',
        },
      },
      {
        args: ['kind:protocol', 'protocols:graphql@1,rest@1'],
        expected: {
          schemaVersion: 1,
          kind: 'protocol',
          protocols: ['graphql@1', 'rest@1'],
          skillProtocols: { 'fixt-sample': 'graphql@1' },
        },
      },
      {
        args: ['kind:origin', 'role:backend', 'language:js-ts'],
        expected: {
          schemaVersion: 1,
          kind: 'origin',
          name: 'sample',
          role: 'backend',
          language: 'js-ts',
          template: null,
          horaKit: '>=1.0.0 <2.0.0',
        },
      },
    ]

    test.each(cases)('should write kit/hora-package.json for $args', ({ args, expected }) => {
      const fixture = createFixture()

      const received = fixture.runInit({ args: ['id:sample', 'prefix:fixt', ...args] })

      expect([
        received.status,
        received.stdout.includes('Wrote kit/hora-package.json'),
        JSON.parse(fixture.read({ path: 'kit/hora-package.json' })),
      ])
        .toStrictEqual([0, true, expected])
    })

    test.each(cases)('should leave a pack that the build accepts for $args', ({ args }) => {
      const fixture = createFixture()

      fixture.runInit({ args: ['id:sample', 'prefix:fixt', ...args] })

      const received = fixture.runBuild()

      expect([
        received.status,
        fixture.read({ path: 'dist/hora-package.json' }),
      ])
        .toStrictEqual([0, fixture.read({ path: 'kit/hora-package.json' })])
    })

    test('should keep a declaration that is already there and say so', () => {
      const fixture = createFixture()

      fixture.write({ path: 'kit/hora-package.json', content: '{"mine":true}\n' })

      const received = fixture.runInit({ args: ['id:sample', 'prefix:fixt', 'kind:principles'] })

      expect([
        received.status,
        received.stdout.includes('Kept kit/hora-package.json'),
        fixture.read({ path: 'kit/hora-package.json' }),
      ])
        .toStrictEqual([0, true, '{"mine":true}\n'])
    })

    test('should report a second run as resolved and leave the declaration alone', () => {
      const fixture = createFixture()

      fixture.runInit({ args: ['id:sample', 'prefix:fixt', 'kind:principles'] })
      fixture.write({ path: 'kit/hora-package.json', content: '{"edited":true}\n' })

      const received = fixture.runInit({ args: ['id:sample', 'prefix:fixt', 'kind:principles'] })

      expect([
        received.status,
        received.stdout.includes('already been resolved'),
        fixture.read({ path: 'kit/hora-package.json' }),
      ])
        .toStrictEqual([0, true, '{"edited":true}\n'])
    })

    const mapCases = [
      {
        args: ['kind:principles'],
        mapKey: 'skillLanguages',
      },
      {
        args: ['kind:protocol', 'protocols:rest@1'],
        mapKey: 'skillProtocols',
      },
    ]

    test.each(mapCases)('should map every skill of a pack that holds more than the sample for $args', ({ args, mapKey }) => {
      const fixture = createFixture()

      fixture.runInit({ args: ['id:sample', 'prefix:fixt'] })
      fixture.writeSkill({ name: 'fixt-beta' })
      fixture.write({ path: 'kit/skills/.gitkeep', content: '' })

      const received = fixture.runInit({ args: ['id:sample', 'prefix:fixt', ...args] })

      expect([
        received.status,
        Object.keys(JSON.parse(fixture.read({ path: 'kit/hora-package.json' }))[mapKey]),
        fixture.runBuild().status,
      ])
        .toStrictEqual([0, ['fixt-beta', 'fixt-sample'], 0])
    })

    test('should write the declaration on a second run that resolves nothing else', () => {
      const fixture = createFixture()

      fixture.runInit({ args: ['id:sample', 'prefix:fixt'] })

      const received = fixture.runInit({ args: ['id:sample', 'prefix:fixt', 'kind:principles'] })

      expect([
        received.status,
        received.stdout.includes('Wrote kit/hora-package.json'),
        fixture.exists({ path: 'kit/hora-package.json' }),
      ])
        .toStrictEqual([0, true, true])
    })
  })

  describe('with a value that would make the declaration invalid', () => {
    const cases = [
      {
        description: 'an id that opens with a digit, for an origin',
        args: ['id:3d', 'prefix:fixt', 'kind:origin', 'role:backend', 'language:python'],
        expected: 'id: "3d" gives the origin name "3d"',
      },
      {
        description: 'a prefix that opens with a digit, for principles',
        args: ['id:sample', 'prefix:3d', 'kind:principles'],
        expected: 'prefix: "3d" gives the skill name "3d-sample"',
      },
      {
        description: 'a prefix that opens with a digit, for a protocol',
        args: ['id:sample', 'prefix:3d', 'kind:protocol', 'protocols:rest@1'],
        expected: 'prefix: "3d" gives the skill name "3d-sample"',
      },
    ]

    test.each(cases)('should refuse $description and change no file', ({ args, expected }) => {
      const fixture = createFixture()

      fixture.write({ path: 'README.md', content: '# {{package-name-here}} @@@@\n' })

      const received = fixture.runInit({ args })

      expect([
        received.status,
        received.stdout.includes(expected),
        fixture.exists({ path: `kit/skills/${SAMPLE_SKILL_NAME}/SKILL.md` }),
        fixture.exists({ path: 'kit/hora-package.json' }),
        fixture.read({ path: 'README.md' }),
      ])
        .toStrictEqual([1, true, true, false, '# {{package-name-here}} @@@@\n'])
    })
  })

  describe('with arguments that do not hold', () => {
    const cases = [
      {
        description: 'a kind that does not exist',
        args: ['kind:addon'],
        expected: 'kind: "addon" is not one of origin, protocol, language, principles',
      },
      {
        description: 'a role without a kind',
        args: ['role:backend'],
        expected: 'role: needs kind',
      },
      {
        description: 'an origin without a role',
        args: ['kind:origin', 'language:js-ts'],
        expected: 'role: is required for kind origin',
      },
      {
        description: 'a protocol without its major version',
        args: ['kind:protocol', 'protocols:rest'],
        expected: 'protocols: "rest" does not match',
      },
      {
        description: 'an argument that the kind does not use',
        args: ['kind:principles', 'role:backend'],
        expected: 'role: is not used by kind principles',
      },
      {
        description: 'a kind given twice',
        args: ['kind:principles', 'kind:language'],
        expected: 'kind: is given more than once',
      },
      {
        description: 'an argument that is not one of the conversion',
        args: ['flavor:sweet'],
        expected: 'flavor: is not an argument of this conversion',
      },
    ]

    test.each(cases)('should refuse $description and write nothing', ({ args, expected }) => {
      const fixture = createFixture()

      const received = fixture.runInit({ args: ['id:sample', 'prefix:fixt', ...args] })

      expect([
        received.status,
        received.stdout.includes(expected),
        fixture.exists({ path: `kit/skills/${SAMPLE_SKILL_NAME}/SKILL.md` }),
        fixture.exists({ path: 'kit/skills/fixt-sample' }),
        fixture.exists({ path: 'kit/hora-package.json' }),
      ])
        .toStrictEqual([1, true, true, false, false])
    })
  })
})
