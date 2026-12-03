# スキル

*[English](./skills.md)*

このパッケージに収録された全スキルのカタログです。各スキルに 1〜2 行の概要を添えています。

各スキルは `kit/skills/<name>/` に、スキルディレクトリの直下 1 階層で置かれます。そのフォルダ名がスキルの `name:` であり、インストール後のフォルダ名でもあります。したがって下表の **スキル** 欄だけで足ります。`/name` として呼び出す名前、配置後に `.claude/skills/` に現れる名前、ソースの在処が、すべて同じ 1 つの文字列です。接頭辞はこのパッケージだけのものです。配置と命名の規則は [ビルド規約](https://github.com/openreachtech/hora-skills-protocols/blob/main/.claude/skills/build/SKILL.md) を参照してください。各スキルの詳しい手順は、それぞれの `SKILL.md` と、必要なものだけがその隣に持つ `references/` にあります。1 枚で足りるスキルは `references/` を持ちません。参照を持つスキルでは、どの参照が何を定めるかを `SKILL.md` が示します。

| スキル | 概要 |
| :-- | :-- |
| `hopr-sample` | 置き場所を埋めるためのスキル。クローン直後のリポジトリが緑で通るように置いてある。何も定めておらず、このライブラリのスキルではない。最初の実スキルを置いたら、この行ごと削除する。 |

監査はこの表と `kit/skills/` を双方向に突き合わせます。したがってスキルの追加・改名・削除は、両方のカタログを動かすか、どちらも動かさないかのどちらかになります。

## 導入

```sh
npm install -D @openreachtech/hora-skills-protocols
npx --no hora-skills-protocols install
```

`postinstall` フックの宣言、複数ドメインを同じ `.claude/skills/` に入れる方法、配置を最新に保つ方法は [README](https://github.com/openreachtech/hora-skills-protocols/blob/main/README.ja.md) にあります。
