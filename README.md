# 製油所・石油産業 インタラクティブ学習サイト

石油産業（上流〜下流、特に製油所）の仕組みを、製品別ルート・装置シンボル・原油性状・灯油カット点の操作を通じて段階的に学べる教育目的のインタラクティブ学習サイトです。

仕様の詳細は [docs/SPEC.md](docs/SPEC.md)、改修履歴・フェーズ計画は [docs/BUILDER_BRIEF.md](docs/BUILDER_BRIEF.md) を参照してください。

---

## 免責事項

- **教育目的の概念モデルです。設計・運転・投資の判断には使用できません。**
- 本サイトは公開情報のみを用いて作成しており、特定の企業・製油所の構成や実運転値・設計値は扱いません。
- 出典未確認の数値や教育用の仮ルールは画面上のバッジ（`Tier 2` / `出典未確認` / `ドラフト` / `傾向`）で明示しています。

---

## 動作要件

- Node.js 22 以上（[.nvmrc](.nvmrc) にて `22` を指定）
- npm

---

## セットアップ・起動手順

```bash
# 1. 依存関係のインストール（lockfile 厳密再現）
npm ci

# 2. 開発サーバーの起動（既定 127.0.0.1:3000）
npm run dev
```

ローカル以外のインターフェースへ一時的に公開する必要がある場合のみ、`HOST=0.0.0.0 npm run dev` のように明示指定してください。

---

## テスト・検証コマンド

```bash
# YAML データの整合性・出典・TODOゲート検証
npm run validate:data

# 単体テスト（計算モデル・ルーター・リンク走査・データ検証・セキュリティ設定）
npm run test

# TypeScript 型チェック
npm run lint

# 秘密情報・メールアドレス・禁止語混入チェック
npm run scan:secrets

# 本番ビルド（validate:data + Vite 静的バンドル生成）
npm run build

# 本番配信物（dist/）の検査（開発用コード・PDF・.map・.env 混入なし、_headers/_redirects/セルフホストフォント確認）
npm run verify:dist
```

その他の補助スクリプト：

- `npm run extract:claims`：各ノード・ルートの主張表（`docs/claims/*.md`）を生成
- `npm run generate:ledger`：しきい値台帳（`docs/threshold-ledger.md`）を生成
- `npm run ingest:crude`：原典アッセイからの差分確認・取り込み補助（手順は [docs/SOURCE_INGESTION.md](docs/SOURCE_INGESTION.md)）

### 禁止語・個人情報スキャン（`.github/forbidden-terms.json`）

`npm run scan:secrets`（CI で自動実行）は、`data/articles.yaml` を除く全ファイルに対して以下の混入をチェックします。

1. API キー・秘密鍵・`.env` ファイル・メールアドレス形式（GitHub の汎用 no-reply 等を除く）
2. `.github/forbidden-terms.json` に設定した禁止語・禁止 URL パターン・SHA-256 ハッシュ済み識別子
3. 環境変数 `SCAN_FORBIDDEN_TERMS`（カンマ区切り）で追加指定された語句

公開リポジトリに残す `.github/forbidden-terms.json` には**実名・本名・個人連絡先を平文で書かないでください**。また、**短い語句・実名・所属組織名の SHA-256 ハッシュも `.github/forbidden-terms.json` には入れないでください**（短い文字列のハッシュは辞書・総当たりで推測照合されうるためです）。

- **CI シークレット環境変数 `SCAN_FORBIDDEN_TERMS` に限って登録すべき語句**：本名・実名・所属企業名・製油所名・個人連絡先など、公開を意図しない文字列
- **`.github/forbidden-terms.json`（URL パターンや識別子チェック）で管理する語句**：公開許可した `data/articles.yaml` 以外への誤記を防ぎたい外部記事サービス URL パターン等

---

## データの置き場所と書き方

すべての数値・説明文・経路・規格・記事・出典はコードに直書きせず、`data/` 配下の YAML ファイルで管理します。

- `data/nodes.yaml`：L0（バリューチェン）および L1/L2 装置ノード定義
- `data/edges.yaml`：装置間の接続定義
- `data/products.yaml`：7製品の工程ルート・確認項目
- `data/crudes/*.yaml`：原油性状および蒸留カット表（`provenance` メタ情報を含む）
- `data/knobs.yaml` / `data/rules.yaml`：操作スライダー範囲と教育用傾向ルール
- `data/specs.yaml`：製品規格項目（`source` と `checked` 必須）
- `data/articles.yaml` / `data/references.yaml`：記事一覧と出典マスター
- `data/concepts.yaml` / `data/glossary.yaml` / `data/constraints.yaml` / `data/economics.yaml` / `data/scenarios.yaml` / `data/quizzes.yaml`
- `data/i18n/ja.yaml` / `data/i18n/en.yaml`：日本語・英語 UI 文言

### 編集ルール

1. 推測で数値を入力しないでください。未確認の項目は `TODO` とし、`verified` にはしないでください。
2. すべての数値項目・規格項目には `source`（`references.yaml` の ID）と `checked`（確認日 `YYYY-MM-DD`）を記載してください。
3. 変更後は必ず `npm run validate:data && npm run test && npm run build && npm run verify:dist` を実行してください。

---

## 公開手順（Cloudflare Pages 向け完全静的ビルド）

```bash
npm ci
npm run scan:secrets
npm run test
npm run lint
npm run build
npm run verify:dist
```

ビルド成果物は `dist/` に生成されます。全有効ルートごとの静的 HTML（`.../index.html`）、`dist/404.html`、`dist/_headers`、`dist/_redirects`、`dist/robots.txt`（および `SITE_URL` 指定時のみ `dist/sitemap.xml`）が出力されます。解析スクリプトや Cookie は一切使用しません。

### Cloudflare Pages の基本設定

| 設定項目 | 値 / 方針 |
| --- | --- |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Node.js バージョン | `22`（[.nvmrc](.nvmrc) / `NODE_VERSION=22`） |
| プレビューデプロイ用環境変数 | `ALLOW_INDEXING` は未設定（既定 `noindex`）、`SITE_URL` も未設定可 |
| 本番公開時の環境変数 | `SITE_URL=https://your-domain.example`、`ALLOW_INDEXING=true` |

- **ドメインとサイト名**：`SITE_URL` 環境変数が設定されたときのみ `<link rel="canonical">`、`og:url`、`dist/sitemap.xml` を出力します。未設定時は警告のみを出してスキップします。サイト名・説明文は `data/i18n/{ja,en}.yaml` の `site.*` を単一参照元とします。
- **404 とリダイレクトの挙動**：`public/_redirects` には `/* /index.html 200` のフォールバックを置かず、既知の重複 URL の 301 転送のみを明示記載しています。全有効ルートの静的 HTML を生成済みのため、存在しない URL へアクセスした場合は Cloudflare Pages の仕様により `dist/404.html` が HTTP 404 で返却されます。
- **`_headers` と検索エンジン制御（`ALLOW_INDEXING`）**：既定（`ALLOW_INDEXING` 未設定または `false`）では `dist/_headers` に `X-Robots-Tag: noindex, nofollow`、`dist/robots.txt` に `Disallow: /` が出力されます。CI にも `ALLOW_INDEXING=true` は設定しません。検索登録を許可して本番公開するときだけ、本番環境の環境変数で `ALLOW_INDEXING=true` を設定してビルドしてください。

### HTTPS と HSTS（`Strict-Transport-Security`）について

`Strict-Transport-Security`（HSTS）ヘッダーは、ローカルプレビューやカスタムドメインの TLS 設定確定前に誤って固定キャッシュされると危険なため、**意図的に `public/_headers` には含めていません**。本番ドメインで HTTPS 配信が問題なく動作することを確認したうえで、**Cloudflare 側（SSL/TLS → Edge Certificates → HTTP Strict Transport Security (HSTS)）で有効化**してください。

---

## 公開前チェックリスト

本番環境へ `ALLOW_INDEXING=true` で公開する前に、以下を順番に確認してください。

- [ ] **TLS / HTTPS 確認**：独自ドメインで HTTPS 証明書が有効になり、HTTP → HTTPS リダイレクトと表示が正常であることを確認した後に HSTS を有効化する。
- [ ] **プレビュー URL の非公開維持**：Cloudflare Pages の Preview（`*.pages.dev` ブランチプレビュー）環境では `ALLOW_INDEXING` を設定せず、`X-Robots-Tag: noindex, nofollow` と `robots.txt` の `Disallow: /` が効いていることを確認する。
- [ ] **秘密情報・禁止語スキャン**：CI および手元で `npm run scan:secrets`（必要に応じて `SCAN_FORBIDDEN_TERMS` 指定）がエラー 0 で通ることを確認する。
- [ ] **依存パッケージ監査**：`npm audit --omit=dev` を実行し、本番依存に重大・高リスクの未対処脆弱性がないことを確認する。
- [ ] **静的配信物検査**：公開設定でビルド後、`ALLOW_INDEXING=true SITE_URL=https://... npm run verify:dist` が通り、意図した全ルート HTML と `404.html`・`sitemap.xml` が出力されていることを確認する。

---

## ロールバック手順

公開後に問題が見つかった場合は、Cloudflare Pages 管理画面から即時切り戻しを行えます。

1. **即時切り戻し（UI）**：Cloudflare Dashboard → **Workers & Pages** → 対象プロジェクト → **Deployments** から直前の安定デプロイを開き、**Rollback to this deployment** を実行する（数秒でエッジ配信が切り替わります）。
2. **インデックス緊急停止が必要な場合**：本番環境の環境変数 `ALLOW_INDEXING` を削除（または `false` に変更）して再デプロイすると、全応答に `X-Robots-Tag: noindex, nofollow` と `Disallow: /` が即座に復活します。
3. **Git 側の修正**：問題のあるコミットを `git revert <commit>` で打ち消して再ビルド・再検証（`npm run test && npm run lint && npm run build && npm run verify:dist`）し、新しいデプロイへ進めます。

