import PackFixture from '../../../tools/PackFixture.js'

describe('audit', () => {
  /** @type {Array<PackFixture>} */
  const fixtures = []

  /**
   * Make a fixture that the test run removes afterwards.
   *
   * @returns {PackFixture} The fixture.
   */
  function createFixture () {
    const fixture = PackFixture.create()

    fixtures.push(fixture)

    return fixture
  }

  afterEach(() => {
    fixtures.splice(0)
      .forEach(fixture => {
        fixture.remove()
      })
  })

  describe('a pack with no skill', () => {
    const cases = [
      {
        description: 'kit/skills is empty',
        prepare: fixture => fixture.makeDirectory({ path: 'kit/skills' }),
      },
      {
        description: 'kit/skills holds only .gitkeep',
        prepare: fixture => fixture.write({ path: 'kit/skills/.gitkeep', content: '' }),
      },
    ]

    test.each(cases)('should pass when $description', ({ prepare }) => {
      const fixture = createFixture()

      prepare(fixture)
      fixture.writeCatalogs({ skillNames: [] })

      const received = fixture.runAudit()

      expect([
        received.status,
        received.stdout.includes('Checked 0 skills'),
      ])
        .toStrictEqual([0, true])
    })

    test('should refuse a pack whose kit/skills does not exist', () => {
      const fixture = createFixture()

      fixture.writeCatalogs({ skillNames: [] })

      const received = fixture.runAudit()

      expect([
        received.status,
        received.stdout.includes('kit/skills does not exist'),
      ])
        .toStrictEqual([1, true])
    })

    test('should still refuse a catalog row that names no skill', () => {
      const fixture = createFixture()

      fixture.makeDirectory({ path: 'kit/skills' })
      fixture.writeCatalogs({ skillNames: ['fixt-alpha'] })

      const received = fixture.runAudit()

      expect([
        received.status,
        received.stdout.includes('a row for fixt-alpha, which is not under kit/skills/'),
      ])
        .toStrictEqual([1, true])
    })
  })

  describe('a pack with a skill', () => {
    test('should ignore .gitkeep next to it', () => {
      const fixture = createFixture()

      fixture.writeSkill({ name: 'fixt-alpha' })
      fixture.write({ path: 'kit/skills/.gitkeep', content: '' })
      fixture.writeCatalogs({ skillNames: ['fixt-alpha'] })

      const received = fixture.runAudit()

      expect([
        received.status,
        received.stdout.includes('Checked 1 skills'),
      ])
        .toStrictEqual([0, true])
    })

    test('should still refuse a skill that the catalog leaves out', () => {
      const fixture = createFixture()

      fixture.writeSkill({ name: 'fixt-alpha' })
      fixture.writeCatalogs({ skillNames: [] })

      const received = fixture.runAudit()

      expect([
        received.status,
        received.stdout.includes('no row for fixt-alpha'),
      ])
        .toStrictEqual([1, true])
    })
  })
})
