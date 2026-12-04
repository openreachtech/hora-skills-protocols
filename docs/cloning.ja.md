# このボイラープレートのクローン

*[English](./cloning.md)*

`hora-skills-boilerplate` のクローンが、最初の実コミットまでに払うものです。大半はコマンド 1 つで済みます。

**このファイルと英語版は、用が済んだら削除して構いませんし、残しても構いません。** `package.json` が両方を `files` から除外しているので、npm へ公開されることはなく、残してもクローンの負担になりません。

## 2 つの値を決める

変換が求めるのは 2 つで、互いから導き出せません。

### `id` — パッケージの名前

無スコープのパッケージ名は `hora-skills-` + `id` です。`id:furo` なら `@openreachtech/hora-skills-furo`、`id:ort-furo` なら `@openreachtech/hora-skills-ort-furo` になります。それが npm の名前として成立し、かつ英小文字と数字を 1 つずつのハイフンでつないだ形、つまり `^[a-z0-9]+(?:-[a-z0-9]+)*$` である必要があります。`alpha-`、`-alpha`、`alpha--example` は拒まれます。

**`"version": "0.0.0"` はそのまま据え置きます。** version はリリースに含める変更をすべて済ませたあと、最後のコミットで上げます。先に上がっていると中途半端な状態でも publish が通ってしまうためです。

### `prefix` — 全スキル名の頭に付くもの

英小文字と数字を 1 つずつのハイフンでつないだ 2 文字以上。ハイフンを数えると 3 文字以上になります。上限は 62 文字です。配置後のスキル名は 64 文字以内に収まる必要があり、接頭辞とそのハイフンがそこから取っていくので、これより長いと名前の部分が残りません。

**兄弟パッケージが使っていないものを選びます。** 衝突すると、配置後の 1 つの名前を 2 つのパッケージが主張することになります。使用済みはこの表のとおりです。

| 接頭辞 | パッケージ |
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
| `hora-` | `@openreachtech/hora`、`@openreachtech/hora-addon-auto-mode` |
| `hora-solo-npm-release-` | `@openreachtech/hora-skills-npm-release` |
| `hora-solo-review-` | `@openreachtech/hora-skills-review` |

**この形に合わせる必要はありません。** 大半が `ho` を共有しているのは互いのコピーで作られたからで、仕組みがそう求めているわけではありません。この族の外にあるパッケージは、上の規則の範囲で好きなものを選べます。

## 変換を実行する

```
/hora-skills-init id:furo prefix:hof
```

新しいパッケージだけが決められるものを、2 つの文字列が代理しています。変換は現れる場所すべてで両方を解決します。

| プレースホルダ | 代理しているもの |
| :-- | :-- |
| `hora-skills-protocols` | パッケージ名と、そこから決まるコマンド名 |
| `hopr-` | このライブラリのスキル接頭辞、ハイフンを含む |

パッケージ名は 1 つの文字列が、現れるすべての役を兼ねます。npm のパッケージ名(スコープ付き)、`bin` のコマンド名、`bin` が指すファイル名、`repository`・`bugs`・`homepage` の URL、そしてインストール内容の記録である `.hora/<パッケージ名>.json` です。接頭辞は `hora.skills.config.js` の `skillPrefix` の 1 箇所に書かれ、2 つの保守スクリプトがそこから読みます。

**`hora-skills-protocols` と `hopr-` は、代理している値として成立しない形にしてあります。意図的です。** パッケージ名は URL に使える文字しか持てないので `npm publish` は `@openreachtech/hora-skills-protocols` を弾きます。スキルは `/<name>` として `[a-z0-9-]` の範囲で呼び出されるので `/hopr-sample` は呼べません。**したがって、変換を忘れたクローンが、変換したものとして通用する経路がありません。** 成立する値を置いていれば、通用してしまう側でした。その状態でも検査は緑で通るので、最初のコミットから検査が意味を持ちます。

**`.github/workflows/boilerplate-version.yml` は、クローンがボイラープレートでない限り削除されます。** このワークフローは、リリースの pull request に対し、タイトル、`release/x.x.x` ブランチ、`about-boilerplate.md` の `## Version` の 3 か所が同じバージョンを述べていることを求めます。3 つ目の記録を持つのはボイラープレートだけです。それ以外ではジョブが自分自身を skip しますが、GitHub は skip されたジョブも 1 つのチェックとして並べるので、リリースの pull request のたびに `1 skipped check` の行が残ります。どちらになるかはリポジトリ名で決まり、ジョブが読むのと同じ `*-boilerplate*` の判定を使います。`id:furo` なら `hora-skills-furo` となってファイルは削除され、別のボイラープレートを作るためのクローンでは残り、残したことを変換が報告します。

**`kind:` を付けると、パッケージ宣言を持つ状態でパックを始められます。** 変換は `kit/hora-package.json` を書き、ビルドはそれを検証して `dist/hora-package.json` にコピーします。種類ごとに読む引数が決まっており、それ以外は拒否されます。

| 種類 | 読む引数 | 例 |
| :-- | :-- | :-- |
| `principles` | なし | `kind:principles` |
| `language` | `language` | `kind:language language:python` |
| `protocol` | `protocols`(`<name>@<major>` のカンマ区切り) | `kind:protocol protocols:graphql@1,rest@1` |
| `origin` | `role`(`backend`、`frontend`、`fullstack`)と `language` | `kind:origin role:backend language:js-ts` |

宣言は `kit/skills/` 配下のすべてのスキル(初回ならサンプル)を対応表に載せるので、ビルドは通ります。その後の対応表は自分で調整してください。origin は `template: null` で始まり、`name` には指定した `id` が入ります(`id:sample` なら `name: "sample"` で、パッケージ名ではありません)。既存の `kit/hora-package.json` は上書きされず、`kind:` を付けない場合は何も書きません。

**staging されるのは、そのワークフローの削除だけです。** コミットから漏れないよう、`git rm` で行っています。`git status`、`git diff`、`git diff --cached` で変換の全体を確認し、残りは自分で staging してください。

**`npm install` は不要です。** `package-lock.json` もパッケージ名を持っており、他と一緒に変換されるので、`npm ci` はそのままの状態で依存ツリーを解決します。

**`about-boilerplate.md` は何も要りません。** これはクローン元のボイラープレートを記録するファイルで、リポジトリ名が変わることでその記録になります。`## Version` はクローンした時点で凍結され、以降は決して更新しません。したがって現在のボイラープレートとの差は、追いつくべき同期漏れではなく正常な状態です。

## 人が行うもの

### 1. 人が書く一文

3 つ目のプレースホルダが `TODO: fulfill here` で、変換はこれに触りません。フィールド 1 つ、あるいは行 1 つを丸ごと占めるので、どこまでを書き換えるのかを判断する必要がありません。

| 場所 | 記入する内容 |
| :-- | :-- |
| `package.json` の `description` | 1 行。兄弟パッケージと同じ形で `Distributes the … skills used to develop with Hora Kit.` |
| `README.md` と `README.ja.md` の 1 行目 | 同じものを、パッケージの第一行として |

### 2. `kit/skills/<接頭辞>-sample/`

パックに自前のスキルができたら、両方のカタログの行ごと削除します。

```sh
rm -rf kit/skills/<接頭辞>-sample
```

これはこのライブラリのスキルではありません。自分のスキルを 1 つも持たないクローンでも、読むスキルと突き合わせるカタログの行が残るように置いてあります。ビルド、監査、ドキュメントリンクのテストはいずれもスキルのない `kit/skills/` を受け付けるので、サンプルを先に削除しても、パックは通ります。Git は空のフォルダを保存しないので、スキルが 1 つも残らないパックは `kit/skills/.gitkeep` をコミットします（`touch kit/skills/.gitkeep`）。これがないと新しいクローンに `kit/skills/` がなく、ビルドはフォルダがないところで止まります。サンプルを対応表に載せた宣言には古いエントリが残るので、それも削除してください。

カタログはこれ以外に何も要りません。`docs/skills.md` と `docs/skills.ja.md` はスキル 1 つにつき 1 行、`` | `name` | 概要 | `` の形を保ちます。監査は両方と `kit/skills/` を双方向に突き合わせるので、行のないスキルも、スキルのない行も落ちます。

### 3. GitHub 上のリポジトリ

ワークフローは設定を要しませんが、2 つが兄弟パッケージと同じ環境を前提にしています。

- **`test.yml` のジョブ名は `CI Test` で、変えてはいけません。** required status check は組織単位でチェック名によって設定されているので、ジョブ名を変えるとそのリポジトリだけ静かに merge gate から外れます。
- **private リポジトリには `light` ラベルの self-hosted runner が必要です。** 各ワークフローは `github.event.repository.private` から runner を決めるので、public なら何も用意は要りません。

## 確認

```sh
npm run lint
npm test
npm run build
npm run skill-names
```

4 つとも、変換の前、変換の後、そして最初の実スキルが sample を置き換えた後のいずれでも通ります。
