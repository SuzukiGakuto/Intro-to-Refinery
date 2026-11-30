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

公開リポジトリに残す `.github/forbidden-terms.json` には**実名・本名・個人連絡先を平文で書かないでください**。次のような項目をハッシュ値（`hashedTerms`：小文字化した文字列の SHA-256 と文字数）または CI のシークレット環境変数 `SCAN_FORBIDDEN_TERMS` として登録して運用します。

- 筆者のペンネームや旧ハンドル名
- 外部ブログ・SNS・記事サービスのアカウント ID（公開許可した `data/articles.yaml` 以外への誤記防止）
- 所属企業名・製油所名・社内で使う固有呼称など、公開を意図しない文字列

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

## 公開手順（完全静的ビルド）

```bash
npm ci
npm run scan:secrets
npm run test
npm run lint
npm run build
npm run verify:dist
```

ビルド成果物は `dist/` に生成されます。`public/_headers`（CSP 等のセキュリティヘッダー）および `public/_redirects`（静的リダイレクトと SPA フォールバック）を含む `dist/` を、Cloudflare Pages / Netlify 等の静的ホスティングへ配信してください。
