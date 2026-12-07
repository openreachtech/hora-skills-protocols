# Skills

*[日本語](./skills.ja.md)*

A catalog of every skill in this package, with a one- or two-line summary each.

Each skill lives at `kit/skills/<name>/`, directly under the skills directory, and that folder name is both the skill's `name:` and the folder name it is installed under. **Skill** below is therefore all you need: it is what you invoke as `/name`, what appears under `.claude/skills/` once installed, and where the source sits. The prefix belongs to this package alone — see [the build convention](https://github.com/openreachtech/hora-skills-protocols/blob/main/.claude/skills/build/SKILL.md) for the layout and the naming rules. Full guidance for a skill is in its own `SKILL.md`, and in the `references/` beside it where a skill needs one — a skill that fits in one file carries no `references/`, and each `SKILL.md` that has references says which of them settles what.

| Skill | Summary |
| :-- | :-- |
| `hopr-action-call-contract` | Define, serve, and consume the shared `action-call@1` contract. |
| `hopr-rest-client` | Call external REST services with bounded waits and retries, and map their failures. |
| `hopr-rest-server` | Define and serve versioned `rest@1` routes, including uploads, health checks, and the current session. |

The audit compares this table against `kit/skills/` in each direction, so a skill added, renamed or dropped moves both catalogs or neither.

## Installing them

```sh
npm install -D @openreachtech/hora-skills-protocols
npx --no hora-skills-protocols install
```

The [README](https://github.com/openreachtech/hora-skills-protocols/blob/main/README.md) covers the `postinstall` hook, installing more than one domain into the same `.claude/skills/`, and keeping an installation current.
