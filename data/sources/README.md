# 原典ファイル置き場（data/sources/）

ここは原油アッセイや規格の原典ファイル（PDF / XLS / XLSX / CSV）を保管するディレクトリです。

## 運用ルール（仕様書 第11章・B7）

1. **再配布禁止の厳守**: 提供元（ExxonMobil、Equinor、BP、ASTM、JIS等）の利用規約上、原典PDF/XLSそのものを公開リポジトリへ同梱・再配布してはならない場合は、ローカル作業用としてこのフォルダに配置し（必要に応じて `.gitignore` に追加し）、リポジトリには **転記した少数の数値と `provenance`（ファイル名・SHA-256・取得日・カット定義・単位・出典URL）** のみを記録します。
2. **取り込み・差分確認スクリプト**:
   - カット表をCSV/JSONに書き出して配置したうえで、以下を実行すると現在の `data/crudes/{id}.yaml` との差分を確認できます：
     ```bash
     npm run ingest:crude -- --crude wti-light --source data/sources/<原典ファイル> --table data/sources/<カット表.csv>
     ```
   - 差分を確認して問題なければ `--apply` を付けて反映します（`provenance.sha256` 自動計算・`source_verified: true`・`tier: 1` 昇格）。
   - 詳細は `docs/SOURCE_INGESTION.md` を参照してください。
