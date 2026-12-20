# CoderDojoさが アカウント管理サイト

GitHub Pages で公開する静的サイト。公開リポジトリ（ここ）にはキー入力画面と表示の仕組みだけを置き、
中身（リンク一覧・各ページ）は非公開リポジトリ `Digibono/coderdojo-saga-account-data` に置く。

- 閲覧する人は GitHub の fine-grained アクセストークン（`coderdojo-saga-account-data` の Contents: Read-only）を入力する。
- トークンはブラウザの sessionStorage（「保存する」にチェックで localStorage）にだけ保存し、api.github.com にだけ送る。
- 閲覧できる人を増やす：`coderdojo-saga-account-data` にコラボレーター（Read）として招待し、本人にトークンを作ってもらう。

## 中身の置き方（coderdojo-saga-account-data）

- `site.json`：トップのリンク一覧
  ```json
  {
    "accounts": [{ "title": "Google アカウント", "description": "説明", "url": "https://..." }],
    "projects": [{ "title": "WEBサイトリニューアル", "description": "説明", "page": "website-renewal" }]
  }
  ```
  `icon` は globe・sparkle・user・key から選ぶ。`url` は外部リンク（別タブで開く）、`page` は `pages/<page>.html` をサイト内で表示。
- `pages/<page>.html`：各ページの本文（HTML の断片。スクリプトは取り除かれる）。2列のリンク一覧にするときは `<div class="cols">` の中に `<section class="card">` と `<ul class="links">` を置く（website-renewal.html が例）
- 非公開リポジトリの HTML（スライドなど）を新しいタブで開くリンク：`<a class="lk" href="#/" data-open="files/xxx.html" data-title="タブ名">`。中身は sandbox の iframe で表示するので、スクリプトは動くがこのサイトのキーには触れない
- トップに出さないページの見出しは `site.json` の `pages` に `{ "title", "description", "page", "parent" }` で書く（parent は戻り先のページ）

パスワードそのものは非公開リポジトリにも書かない（保管場所へのリンクや管理者名にとどめる）。
