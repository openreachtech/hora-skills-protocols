---
name: hora-skills-init
description: "Repository-specific conversion that resolves the two placeholders a clone of this boilerplate carries (`{{package-name-here}}` for the unscoped package name and `@@@@` for the skill prefix) across the files a whitelist names, renames the entry file and the sample skill folder along with them, deletes the version guard workflow unless the clone is a boilerplate too, and reports what it changed. With `kind:` it also starts `kit/hora-package.json`. Use once, right after cloning the boilerplate, before the first real commit. It writes no `description`, deletes no sample skill, runs no `npm install`, and stages nothing but that deletion."
---

# Init

**Run this once, right after cloning the boilerplate.** Two strings stand in for what only the new package can decide, and until they are resolved the repository names nothing of its own.

| Placeholder | Stands for | Where |
| :-- | :-- | :-- |
| `{{package-name-here}}` | The unscoped package name | `package.json`, `package-lock.json`, the file `bin` points at, both READMEs, the documents, `lib/`, the tests |
| `@@@@` | The skill prefix, without its hyphen | `hora.skills.config.js`, the sample skill folder, both READMEs, the documents, the maintenance conventions |

**Neither is valid as the value it stands for, and that is the point.** A package name may hold only URL-friendly characters, so `npm publish` refuses `@openreachtech/{{package-name-here}}`; a skill is invoked as `/<name>` over `[a-z0-9-]`, so `/@@@@-sample` cannot be called. A clone that never runs this cannot pass for one that did.

## Running it

```
/hora-skills-init id:furo prefix:hof
```

| Argument | Resolves to | Rule |
| :-- | :-- | :-- |
| `id` | `hora-skills-<id>`, the unscoped package name | `^[a-z0-9]+(?:-[a-z0-9]+)*$` |
| `prefix` | `skillPrefix`, so skill names become `<prefix>-…` | `^(?=.{2,62}$)[a-z0-9]+(?:-[a-z0-9]+)*$` |

Four more arguments are optional, and they start the package declaration `kit/hora-package.json`. Give none and no declaration is written.

| Argument | Rule |
| :-- | :-- |
| `kind` | `origin`, `protocol`, `language` or `principles` |
| `role` | `backend`, `frontend` or `fullstack`. Required for `origin`, refused for the other kinds |
| `language` | A name such as `js-ts` or `python`. Required for `origin` and `language`, refused for the others |
| `protocols` | Comma-separated `<name>@<major>` such as `graphql@1,rest@1`. Required for `protocol`, refused for the others |

**Ask for whichever is missing rather than guessing.** With no arguments, ask for `id` and `prefix`. Ask for `kind` and what it reads only when the user says the pack needs a declaration.

- **Both are lowercase letters and digits joined by single hyphens.** `alpha-`, `-alpha` and `alpha--example` are refused.
- **`id` is not the whole name.** `hora-skills-` is fixed, so `id:furo` gives `hora-skills-furo` and `id:ort-furo` gives `hora-skills-ort-furo`. A family that changes that prefix, or the `@openreachtech` scope, is a later version's work.
- **`prefix` is two or more characters**, which is three or more once its hyphen is counted. The upper bound is 62: an installed skill name stays within 64 characters, and a longer prefix would leave nothing for the rest of the name.
- **`prefix` has to be one no sibling package uses.** A collision would let two packages claim one installed name. `docs/cloning.md` lists the ones already taken.

Then run the script with the two values, in the same shape:

```sh
node .claude/skills/hora-skills-init/scripts/hora-skills-init.js id:furo prefix:hof
```

```sh
node .claude/skills/hora-skills-init/scripts/hora-skills-init.js id:furo prefix:hof kind:origin role:backend language:js-ts
```

It writes nothing and exits `1` where either value is absent or does not hold, naming which, so a bad answer is asked again rather than half-applied, and where a token is not one of its arguments or repeats one. The same holds for a declaration argument that is missing for its kind, unused by it, or malformed, and for any of them given without `kind`. Where no placeholder is left it says so and exits `0`, which is what a second run reports.

## What it does

1. **Replaces both placeholders** in the files `scripts/BOILERPLATE_TEMPLATE_FILES.js` names, writing back only the ones whose content changed.
2. **Renames the paths that carry a placeholder in their own name** — the entry file under `lib/equip/`, and the sample skill folder under `kit/skills/` along with everything in it.
3. **Deletes `.github/workflows/boilerplate-version.yml`, unless the repository is a boilerplate too**, with `git rm`, so the deletion is staged and cannot be left out of the commit. A workflow that is no longer there is passed over.
4. **Writes `kit/hora-package.json` when `kind` is given**, from the arguments alone: `schemaVersion`, the `kind`, and the fields that kind needs. `principles` and `protocol` map every skill under `kit/skills/` (`principles` to `any`, `protocol` to the first protocol), so the build accepts the pack, and the map is yours to refine. An `origin` takes the package id as its `name`, `template: null` and `horaKit: ">=1.0.0 <2.0.0"`. A file that is already there is kept, never overwritten.
5. **Reports** how many files it rewrote, how many places each placeholder took, each rename, whether it deleted the workflow or kept it, and whether it wrote the declaration or kept the one it found. A second run that only deletes the workflow resolved no placeholder, so it reports the deletion alone.

**The list is written down rather than discovered.** A boilerplate is a fixed tree, so `tests/__tests__/skills/BOILERPLATE_TEMPLATE_FILES.js` holds the list against the tree instead: a file that gains a placeholder without joining it fails there rather than surviving a conversion with the placeholder still in it.

**The workflow goes because a boilerplate alone needs it.** It holds a release pull request to one version stated three times over — in the title, in the `release/x.x.x` branch and in `## Version` of `about-boilerplate.md` — and that third record belongs to a boilerplate alone. Elsewhere the job skips itself, and GitHub still lists a skipped job as a check of its own, so every release pull request the clone opens would carry a `1 skipped check` row that a reader has to open to tell a deliberate skip from a broken one. Deleting the file is what removes the row.

**The repository name decides which way it goes**, by the same `*-boilerplate*` test the job reads, so a repository cannot be a boilerplate to the workflow and not to the conversion. The repository is named after the package — `repository` in `package.json` resolves to the same string — so the name tested is `hora-skills-<id>`. A boilerplate cloned to make another boilerplate keeps the file, since there it is the new repository's own, and the report says it was kept: passing over it without a word would read as having overlooked it.

**This skill's own folder is left out**, apart from the whitelist itself. `SKILL.md` and the entry script state what the placeholders are — one to explain them, one to search for them — so converting either would rewrite a statement about them into a statement about the values they resolved to.

## What it leaves to you

**Nothing is staged but the deletion of the workflow.** Review the whole conversion with `git status`, `git diff` and `git diff --cached`, and stage the rest yourself.

| | |
| :-- | :-- |
| `description` in `package.json`, and the opening line of each README | The one sentence a person writes. It is `TODO: fulfill here`, and it occupies a whole field or a whole line |
| `kit/skills/<prefix>-sample/` | It goes once the first real skill is in place, along with its row in both catalogs and its entry in the declaration's map. The build tolerates a map entry for a skill that is gone, but refuses a skill the map leaves out |
| The rest of the declaration | `displayName`, `serves`, `consumes`, `defaultProtocol`, `requires` and an origin's `template` are decisions for a person |
| `npm install` | Not needed. `package-lock.json` carries the placeholder too and is converted with everything else, so `npm ci` resolves the tree as it stands |
| `.github/workflows/boilerplate-version.yml` | Nothing to do. The conversion deletes it outside a boilerplate, and keeps it in one |
| `about-boilerplate.md` | Nothing to do. It records the boilerplate this repository came from, and it becomes that record by the repository's name changing |
| `"version": "0.0.0"` | Stays. A version is raised in the last commit of a release |
| The repository on GitHub | `docs/cloning.md` states what the workflows assume |

## Deleting this skill

**It has nothing left to do once it has run.** Ask whether to delete it, and say that deleting it saves the tokens its `description` spends in every session's skill list.

**Delete it once the conversion is committed.** The conversion rewrites `scripts/BOILERPLATE_TEMPLATE_FILES.js`, the whitelist it reads — the `RENAME_PATHS` entries name the paths it renamed — so until that change is committed, `git rm` refuses the folder with `the following file has local modifications`.

```sh
git rm -r .claude/skills/hora-skills-init tests/__tests__/skills/hora-skills-init tests/__tests__/skills/BOILERPLATE_TEMPLATE_FILES.js
```

**Nothing turns red either way.** Every check passes with the skill still in place — the pinning test asserts that no placeholder escaped the list, which is exactly what a finished conversion leaves true. So this is a choice about context rather than about correctness, and declining it is fine.
