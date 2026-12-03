---
name: @@@@-sample
description: "Placeholder skill, carried so that a freshly cloned repository is green: the build, the audit and the document-link test all need at least one skill folder to read. It settles nothing and is not a skill of this library. Delete this folder once the first real skill is in place, and delete its row from both catalogs with it."
---

# Sample

This folder is not a skill of this library. It is the one thing `kit/skills/` carries so that a fresh clone is green — `npm run build`, `npm run skill-names` and `npm test` each need at least one skill folder to read, and the document-link test needs at least one document holding a link, which [the reference beside this file](./references/sample.md) is.

## What it shows

- **The folder name is the skill's name.** `kit/skills/@@@@-sample/`, the `name: @@@@-sample` above, `dist/skills/@@@@-sample/` and the `/@@@@-sample` a consuming repository invokes are one string in four places. The build convention states the rule; the audit checks it.
- **A reference sits beside `SKILL.md`, never below another skill.** `references/` and `scripts/` are the skill's own files. A `SKILL.md` anywhere below this folder's top level aborts the build, because a skill nested inside another has no name of its own.

## Deleting it

```sh
rm -rf kit/skills/@@@@-sample
```

Then delete its row from `docs/skills.md` and `docs/skills.ja.md`. The audit compares both catalogs against `kit/skills/` in each direction, so a row left behind fails, and so does a skill added without one.
