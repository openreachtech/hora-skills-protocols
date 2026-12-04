# Cloning this boilerplate

*[日本語](./cloning.ja.md)*

What a clone of `hora-skills-boilerplate` owes before its first real commit. Most of it is one command.

**You may delete this file and its Japanese pair once you are done with them, and you may keep them.** `package.json` excludes both from `files`, so neither is published to npm and neither costs a clone anything.

## Choosing the two values

The conversion asks for two, and they cannot be worked out from each other.

### `id` — what the package is called

The unscoped package name is `hora-skills-` + `id`, so `id:furo` gives `@openreachtech/hora-skills-furo` and `id:ort-furo` gives `@openreachtech/hora-skills-ort-furo`. It has to leave that a valid npm package name, and it is held to lowercase letters and digits joined by single hyphens: `^[a-z0-9]+(?:-[a-z0-9]+)*$`. `alpha-`, `-alpha` and `alpha--example` are refused.

**`"version": "0.0.0"` stays as it is.** The version is raised in the last commit of a release, once everything that release carries is done, so that a half-finished state cannot be published.

### `prefix` — what every skill name opens with

Two or more characters of lowercase letters and digits joined by single hyphens, which is three or more once the hyphen is counted. The upper bound is 62: an installed skill name has to stay within 64 characters, and the prefix and its hyphen take theirs out of that, so a longer prefix would leave nothing for the name.

**Pick one no sibling package uses.** A collision would let two packages claim one installed name. These are taken:

| Prefix | Package |
| :-- | :-- |
| `hoc-` | `@openreachtech/hora-skills-ort-core` — `core` |
| `hor-` | `@openreachtech/hora-skills-ort-renchan` — `backend` |
| `hof-` | `@openreachtech/hora-skills-ort-furo` — `frontend` |
| `hos-` | `@openreachtech/hora-skills-ort-support` — `support` |
| `hosa-` | `@openreachtech/hora-addon-security-audit` |
| `hoao-` | `@openreachtech/hora-addon-review` |
| `hodj-` | `@openreachtech/hora-skills-ort-django` |
| `honx-` | `@openreachtech/hora-skills-ort-nextjs` |
| `homc-` | `@openreachtech/hora-skills-ort-mobile-core` |
| `homa-` | `@openreachtech/hora-skills-ort-mobile-android` |
| `homi-` | `@openreachtech/hora-skills-ort-mobile-ios` |
| `hoix-` | `@openreachtech/hora-skills-ort-uiux` |
| `hocr-` | `@openreachtech/hora-skills-ort-crm` |
| `hora-` | `@openreachtech/hora`, `@openreachtech/hora-addon-auto-mode` |
| `hora-solo-npm-release-` | `@openreachtech/hora-skills-npm-release` |
| `hora-solo-review-` | `@openreachtech/hora-skills-review` |

**Nothing requires a prefix to look like those.** Most share `ho` because the packs were made by copying one another, not because the scheme asks for it. A package outside that family picks whatever it likes within the rule above.

## Running the conversion

```
/hora-skills-init id:furo prefix:hof
```

Two strings stand in for what only the new package can decide, and the conversion resolves both wherever they appear.

| Placeholder | Stands for |
| :-- | :-- |
| `hora-skills-protocols` | The package name, and the command name that follows from it |
| `hopr-` | This library's skill prefix, the hyphen included |

The package name is one string in every role it appears in: the npm package (scoped), the `bin` command, the file `bin` points at, the `repository`, `bugs` and `homepage` URLs, and `.hora/<package name>.json`, the record of what an installation placed. The prefix is stated in one place, `skillPrefix` in `hora.skills.config.js`, which both maintenance scripts read.

**`hora-skills-protocols` and `hopr-` are invalid as the values they stand for, on purpose.** A package name may hold only URL-friendly characters, so `npm publish` refuses `@openreachtech/hora-skills-protocols`; and a skill is invoked as `/<name>` over `[a-z0-9-]`, so `/hopr-sample` cannot be called. **A clone that never converts them therefore cannot pass for one that did** — which a valid-looking placeholder would have let it do. It still runs green in the meantime, so the checks are worth something from the first commit.

**`.github/workflows/boilerplate-version.yml` is deleted, unless the clone is a boilerplate too.** The workflow holds a release pull request to one version stated in the title, in the `release/x.x.x` branch and in `## Version` of `about-boilerplate.md`, and that third record belongs to a boilerplate alone. Elsewhere the job skips itself, and GitHub still lists a skipped job as a check of its own, so every release pull request would carry a `1 skipped check` row. The repository name decides it, by the same `*-boilerplate*` test the job reads: `id:furo` gives `hora-skills-furo` and the file goes, while a boilerplate cloned to make another keeps it, and the conversion reports that it was kept.

**Add `kind:` to start the pack with a package declaration.** The conversion then writes `kit/hora-package.json`, which the build validates and copies to `dist/hora-package.json`. Each kind reads its own arguments and refuses the others.

| Kind | Reads | Example |
| :-- | :-- | :-- |
| `principles` | nothing | `kind:principles` |
| `language` | `language` | `kind:language language:python` |
| `protocol` | `protocols`, a comma-separated list of `<name>@<major>` | `kind:protocol protocols:graphql@1,rest@1` |
| `origin` | `role` (`backend`, `frontend` or `fullstack`) and `language` | `kind:origin role:backend language:js-ts` |

The declaration maps every skill under `kit/skills/` (the sample, on a first run), so the build accepts the pack, and the map is then yours to refine. An origin starts with `template: null` and the `id` you gave as its `name` (`id:sample` writes `name: "sample"`, not the package name). An existing `kit/hora-package.json` is never overwritten, and a command without `kind:` writes none.

**Nothing is staged but the deletion of that workflow**, made with `git rm` so that it cannot be left out of the commit. Review the conversion with `git status`, `git diff` and `git diff --cached`, and stage the rest yourself.

**`npm install` is not needed.** `package-lock.json` carries the package name too and is converted along with everything else, so `npm ci` resolves the tree as it stands.

**`about-boilerplate.md` needs nothing.** It records the boilerplate this repository was cloned from, and it becomes that record by the repository's name changing — `## Version` is frozen at the moment of the clone and is never updated afterwards, so a difference from the current boilerplate is the normal state rather than a sync to catch up on.

## What is left for you

### 1. The one sentence a person writes

`TODO: fulfill here` is the third placeholder, and the conversion leaves it alone. It occupies a whole field or a whole line, so what to replace is never a judgement about where it ends.

| Where | Fill with |
| :-- | :-- |
| `description` in `package.json` | One line, in the shape the siblings use: `Distributes the … skills used to develop with Hora Kit.` |
| The opening line of `README.md` and `README.ja.md` | The same, as the package's first line |

### 2. `kit/skills/<prefix>-sample/`

Delete it, along with both its catalog rows, when the pack has a skill of its own:

```sh
rm -rf kit/skills/<prefix>-sample
```

It is not a skill of this library. It is there so that a clone with no skills of its own still has a skill to read and a catalog row to compare. The build, the audit and the document-link test all accept a `kit/skills/` with no skill, so deleting the sample first leaves a pack that still passes. Git keeps no empty folder, so a pack left with no skill commits `kit/skills/.gitkeep` (`touch kit/skills/.gitkeep`), because a fresh clone otherwise has no `kit/skills/` and the build stops on the missing folder. A declaration that maps it keeps a stale entry, so remove that entry too.

The catalogs need nothing else. `docs/skills.md` and `docs/skills.ja.md` keep one row per skill, `` | `name` | summary | `` — the audit compares both against `kit/skills/` in each direction, so a skill added without a row fails, and so does a row naming no skill.

### 3. The repository on GitHub

The workflows need nothing configured, but two of them assume the surroundings the siblings have:

- **`test.yml`'s job is named `CI Test` and must stay named that.** Required status checks are configured per-organization by check name, so renaming the job silently exempts the repository from the merge gate.
- **A private repository needs a self-hosted runner labeled `light`.** Every workflow resolves its runner from `github.event.repository.private`, so a public repository needs nothing arranged.

## Checking

```sh
npm run lint
npm test
npm run build
npm run skill-names
```

All four pass before the conversion, after it, and after the first real skill replaces the sample.
