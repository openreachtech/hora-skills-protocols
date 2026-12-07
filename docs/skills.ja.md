# スキル

*[English](./skills.md)*

このパッケージに収録された全スキルのカタログです。各スキルに 1〜2 行の概要を添えています。

各スキルは `kit/skills/<name>/` に、スキルディレクトリの直下 1 階層で置かれます。そのフォルダ名がスキルの `name:` であり、インストール後のフォルダ名でもあります。したがって下表の **スキル** 欄だけで足ります。`/name` として呼び出す名前、配置後に `.claude/skills/` に現れる名前、ソースの在処が、すべて同じ 1 つの文字列です。接頭辞はこのパッケージだけのものです。配置と命名の規則は [ビルド規約](https://github.com/openreachtech/hora-skills-protocols/blob/main/.claude/skills/build/SKILL.md) を参照してください。各スキルの詳しい手順は、それぞれの `SKILL.md` と、必要なものだけがその隣に持つ `references/` にあります。1 枚で足りるスキルは `references/` を持ちません。参照を持つスキルでは、どの参照が何を定めるかを `SKILL.md` が示します。

| スキル | 概要 |
| :-- | :-- |
| `hopr-action-call-contract` | `action-call@1` の共通契約を定義し、API の提供側と呼び出し側で守る方法。 |
| `hopr-rest-client` | 外部 REST サービスの呼び出しで待ち時間と再試行回数を制限し、エラーを変換する方法。 |
| `hopr-rest-server` | アップロード、ヘルスチェック、現在のセッションなど、バージョン付きの `rest@1` ルートを定義して提供する方法。 |

監査はこの表と `kit/skills/` を双方向に突き合わせます。したがってスキルの追加・改名・削除は、両方のカタログを動かすか、どちらも動かさないかのどちらかになります。

## 導入

```sh
npm install -D @openreachtech/hora-skills-protocols
npx --no hora-skills-protocols install
```

`postinstall` フックの宣言、複数ドメインを同じ `.claude/skills/` に入れる方法、配置を最新に保つ方法は [README](https://github.com/openreachtech/hora-skills-protocols/blob/main/README.ja.md) にあります。
