# 原典アッセイ・規格ファイルの取り込み手順（フェーズB・B7）

本手順書は、`data/sources/` に配置した原典ファイル（PDF / Excel / CSV）から、原油アッセイデータ（`data/crudes/*.yaml`）を推測なしで安全に取り込み・照合するための運用手順です。

---

## 1. ディレクトリ構成と再配布ポリシー

- 原典ファイル置き場: `data/sources/`
- ライセンス・利用規約により原典ファイル自体のリポジトリ同梱（再配布）が禁止されている場合は、ローカルの `data/sources/` に配置した状態で転記作業のみを行い、リポジトリには **転記後の少数カット値と `provenance` メタ情報** のみをコミットしてください（必要に応じて `.gitignore` に追記）。

## 2. 各原油データに保持する `provenance` 項目

`data/crudes/{id}.yaml` の各油種は、以下の `provenance` ブロックを必須とします：

| フィールド | 意味 | 備考 |
| --- | --- | --- |
| `source_verified` | 原典照合済みフラグ (`true` / `false`) | `false` の間は画面に「出典未確認」バッジが表示され、`Tier 2` を維持 |
| `file_name` | 原典ファイル名 | 例: `ExxonMobil_WTI_Light_2024.xlsx` |
| `sha256` | 原典ファイルの SHA-256 ハッシュ | `ingest-crude-assay.ts` が自動計算 |
| `acquired_date` | 取得・転記日 (`YYYY-MM-DD`) | 原典を取得して照合した日付 |
| `residue_cut_c` | 常圧残油のカット基準温度（℃） | 本モデルは原則 `370`（`>370℃`） |
| `cut_definition` | 残油定義の明文化 | 例: `Atmospheric residue >370°C (100 - cum_wt@370°C)` |
| `basis` | 歩留まり基準 (`wt%` または `vol%`) | 本モデルの既定は質量％ (`wt%`) |
| `source_url` | 原典の公開出典URL | 照合前は `TODO` |

## 3. 原典カット表（`end_c`, `cum_wt`）の転記・差分確認手順

1. 原典ファイル（例: `data/sources/exxon_arab_light.xlsx`）を `data/sources/` に配置します。
2. 原典からTBP蒸留曲線の対象温度（例: `20, 175, 240, 280, 370` 等）の累積留出率を読み取り、下記の2列CSV（またはJSON）として `data/sources/{id}-cuts.csv` に保存します（質量基準 `wt%` であることを確認。容量基準 `vol%` の場合は変換根拠または `basis: vol%` を明記）：
   ```csv
   end_c,cum_wt
   20,2.8
   175,23.0
   240,34.5
   280,42.0
   370,55.5
   ```
3. まず **ドライラン（差分確認のみ）** を実行し、現行YAMLとの差分を目視確認します：
   ```bash
   npm run ingest:crude -- \
     --crude arab-light \
     --source data/sources/exxon_arab_light.xlsx \
     --table data/sources/arab-light-cuts.csv \
     --url https://... \
     --date 2026-11-29 \
     --api 33.4 \
     --sulfur 1.80
   ```
4. 出力された `sha256` と `-` / `+` 差分を確認して誤転記がなければ、`--apply` を付けて反映します：
   ```bash
   npm run ingest:crude -- \
     --crude arab-light \
     --source data/sources/exxon_arab_light.xlsx \
     --table data/sources/arab-light-cuts.csv \
     --url https://... \
     --date 2026-11-29 \
     --api 33.4 \
     --sulfur 1.80 \
     --apply
   ```
   - `--url` が有効（`TODO` 以外）で指定されると、`provenance.source_verified: true` と `tier: 1` に更新されます。
5. 反映後に `npm run validate:data && npm run test` を実行し、カット点の単調性と検証ルールが通ることを確認します。
