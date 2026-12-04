/**
 * Where the two placeholders of this boilerplate are.
 *
 * A boilerplate is a fixed tree, so the conversion has no tree to discover: it
 * is told what to touch. `tests/__tests__/skills/BOILERPLATE_TEMPLATE_FILES.js`
 * holds these lists against what the repository tracks, so a file that gains a
 * placeholder without joining them fails rather than surviving the conversion
 * with the placeholder still in it.
 *
 * **This file names itself**, in `CONTENT_PATHS`. The paths below carry the
 * prefix placeholder in them, so a conversion that passed this file over would
 * leave the list pointing at a folder it had just renamed away.
 *
 * `SKILL.md` beside it is absent on purpose, as is the test. Both describe the
 * placeholders instead of carrying them as values, so converting either would
 * rewrite an explanation into a statement about the values it explains — and
 * the skill is still there to read afterwards, because the confirmation to
 * delete it comes after the conversion and declining is allowed.
 */
const BOILERPLATE_TEMPLATE_FILES = {
  /**
   * Files whose content carries a placeholder.
   *
   * The conversion reads each one, replaces both placeholders, and writes it
   * back only where the content changed.
   */
  CONTENT_PATHS: [
    '.claude/skills/audit/SKILL.md',
    '.claude/skills/build/SKILL.md',
    '.claude/skills/hora-skills-init/scripts/BOILERPLATE_TEMPLATE_FILES.js',
    'README.ja.md',
    'README.md',
    'docs/cloning.ja.md',
    'docs/cloning.md',
    'docs/skills.ja.md',
    'docs/skills.md',
    'hora.skills.config.js',
    'kit/skills/hopr-sample/SKILL.md',
    'lib/equip/CommandLineArguments.js',
    'lib/equip/HoraSkillsCli.js',
    'lib/equip/SkillsInstaller.js',
    'lib/equip/SkillsManifestFile.js',
    'package-lock.json',
    'package.json',
    'tests/__tests__/equip/HoraSkillsCli.js',
    'tests/__tests__/equip/SkillsInstaller.js',
    'tests/__tests__/equip/SkillsManifestFile.js',
  ],

  /**
   * Paths whose own name carries a placeholder.
   *
   * A directory named here is renamed whole, which is what carries the sample
   * skill's `SKILL.md` and the reference beside it along with the folder.
   */
  RENAME_PATHS: [
    'kit/skills/hopr-sample',
    'lib/equip/hora-skills-protocols.js',
  ],

  /**
   * What a new pack's `kit/hora-package.json` may start from, as the build schema states it.
   * `tests/__tests__/skills/BOILERPLATE_TEMPLATE_FILES.js` pins each value to that schema.
   */
  DECLARATION: {
    SCHEMA_VERSION: 1,

    /**
     * The arguments each kind reads besides `kind`, all of them required.
     */
    KIND_ARGUMENTS: {
      origin: ['role', 'language'],
      protocol: ['protocols'],
      language: ['language'],
      principles: [],
    },

    ROLES: ['backend', 'frontend', 'fullstack'],
    NAME_PATTERN: /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/u,
    SKILL_NAME_PATTERN: /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/u,
    PROTOCOL_ID_PATTERN: /^[a-z][a-z0-9]*(-[a-z0-9]+)*@[1-9][0-9]*$/u,
    HORA_KIT_RANGE: '>=1.0.0 <2.0.0',
  },
}

export default BOILERPLATE_TEMPLATE_FILES
