# しきい値・規格限界 台帳（Threshold Ledger）

本台帳は、サイト内の判定・警告・歩留まりモデル・規格表示に使われている **すべての閾値** を一元化し、以下を明確に区別する（フェーズB・B3）：
1. **実際の規格限界（出典あり）**: 公的・国際規格（ASTM / Def Stan / JIS / 品確法）に基づく数値限界または規格参照。
2. **教育用の仮ルール（出典なし）**: 学習サイト上の傾向表示に使う概念的な閾値。画面では「判定」ではなく **「傾向（教育用の仮ルール）」** と表示し、ツールチップに「教育用の仮ルールで、実測に基づく判定ではありません」を明記する。
3. **TODO（未確定）**: 原典確認・規格番号照合前の項目。推測で埋めず、確認後に更新する。

---

## 1. 実際の規格限界（出典あり）

| ID | 対象製品 | 項目 | 限界種別 | 値・単位 | 参照規格・出典 | 確認日 |
| --- | --- | --- | --- | --- | --- | --- |
| `jet-freeze` | `jet` | 析出点（氷点） | `max` | `-47 °C` | ref-jet-a1-spec: ASTM D1655 / Def Stan 91-091 / JIS K 2209 (Aviation Turbine Fuels — Jet A-1) | 2026-12-05 |
| `jet-flash` | `jet` | 引火点 | `min` | `38 °C` | ref-jet-a1-spec: ASTM D1655 / Def Stan 91-091 / JIS K 2209 (Aviation Turbine Fuels — Jet A-1) | 2026-12-05 |
| `jet-sulfur` | `jet` | 全硫黄分 | `max` | `0.3 mass%` | ref-jet-a1-spec: ASTM D1655 / Def Stan 91-091 / JIS K 2209 (Aviation Turbine Fuels — Jet A-1) | 2026-12-05 |
| `jet-conductivity` | `jet` | 電気伝導率（SDA添加時） | `range` | `50-600 pS/m` | ref-jet-a1-spec: ASTM D1655 / Def Stan 91-091 / JIS K 2209 (Aviation Turbine Fuels — Jet A-1) | 2026-12-05 |
| `kero-flash` | `kero` | 引火点（JIS 1号灯油） | `min` | `40 °C` | ref-jis-fuel: 揮発油等の品質の確保等に関する法律（品確法）・JIS燃料規格（K 2202 / K 2203 / K 2204） | 2026-12-05 |
| `kero-sulfur` | `kero` | 硫黄分（JIS 1号灯油） | `max` | `0.008 mass%` | ref-jis-fuel: 揮発油等の品質の確保等に関する法律（品確法）・JIS燃料規格（K 2202 / K 2203 / K 2204） | 2026-12-05 |
| `gasoline-octane` | `gasoline` | リサーチ法オクタン価（JIS 2号・レギュラー） | `min` | `89 RON` | ref-jis-fuel: 揮発油等の品質の確保等に関する法律（品確法）・JIS燃料規格（K 2202 / K 2203 / K 2204） | 2026-12-05 |
| `diesel-sulfur` | `diesel` | 硫黄分（低硫黄軽油） | `max` | `0.001 mass%` | ref-jis-fuel: 揮発油等の品質の確保等に関する法律（品確法）・JIS燃料規格（K 2202 / K 2203 / K 2204） | 2026-12-05 |
| `jet-water` | `jet` | 水分・分離特性（視覚確認・清澄） | `grade_dependent` | グレード依存（単一値なし・単位: MSEP / 視覚確認） | ASTM D1655 / Def Stan 91-091 / JIS K 2209 | 2026-12-05 |
| `asphalt-penetration` | `asphalt` | 針入度（舗装用規格区分） | `grade_dependent` | グレード依存（単一値なし・単位: 0.1 mm） | JIS K 2207 | 2026-12-05 |
| `lube-vi` | `lube` | 粘度指数・基油グループ区分 | `grade_dependent` | グレード依存（単一値なし・単位: VI） | API 1509 Annex E (ASTM D2270) | 2026-12-05 |

---

## 2. 教育用の仮ルール（出典なし・画面表現は「傾向」）

> 以下の閾値は教育目的のモデル挙動を説明するための仮設定であり、実プラントの設計・出荷判定には使用できません。

| ソースファイル / ID | 区分 | パラメータ・閾値 | 画面での扱い | 出典メタ情報 | 確認日 |
| --- | --- | --- | --- | --- | --- |
| `rules.yaml / rule-freeze-endpoint` | `educational_rule` (Tier 2) | 要注意 >= 250°C / 超過 >= 265°C | 傾向（教育用の仮ルール）＋ツールチップ | ref-textbook（閾値自体の原典なし） | 2026-12-05 |
| `rules.yaml / rule-flash-endpoint` | `educational_rule` (Tier 2) | 要注意 <= 220°C / 超過 <= 210°C | 傾向（教育用の仮ルール）＋ツールチップ | ref-textbook（閾値自体の原典なし） | 2026-12-05 |
| `rules.yaml / rule-hdt-sulfur-load` | `educational_rule` (Tier 2) | 低負荷 <= 0.5 wt% / 中負荷 <= 1.8 wt% / 高負荷 > 1.8 wt% | 傾向（教育用の仮ルール）＋ツールチップ | ref-textbook（閾値自体の原典なし） | 2026-12-05 |
| `knobs.yaml / kero_end_point` | 操作スライダー範囲 (Tier 2) [ui_display_range] | min=205 °C, max=275 °C, default=240 °C, step=5 °C / gas=20°C, naphtha=175°C, atm=370°C | TBP換算モデル（ASTM D86等との違いを注記・表示範囲: 教育用に選んだ表示範囲であり、規格値・運転範囲ではありません） | ref-textbook | 2026-12-05 |
| `economics.yaml / jet-diesel-spread` | 概念スプレッド閾値 (Tier 3) | min=-10, max=10, jet_bias >= 2, diesel_bias <= -2 | 方向性イメージ表示のみ | ref-textbook（仮想ポイント） | 2026-12-05 |

---

## 3. TODO（未確定・参照規格／根拠待ち）

| ファイル / ID | 対象項目 | 現状値 / 参照規格 | 必要な対応 |
| --- | --- | --- | --- |
| `specs.yaml / jet-water` | 水分・分離特性（視覚確認・清澄） | value=`TODO` (grade_dependent) / 参照規格=`ASTM D1655 / Def Stan 91-091 / JIS K 2209 (https://www.astm.org/d1655-22.html)` | 単一規格値がないため画面は「グレード依存」表示。参照規格名・URLの確定要否を確認する |
| `specs.yaml / asphalt-penetration` | 針入度（舗装用規格区分） | value=`TODO` (grade_dependent) / 参照規格=`JIS K 2207 (https://www.jisc.go.jp/)` | 単一規格値がないため画面は「グレード依存」表示。参照規格名・URLの確定要否を確認する |
| `specs.yaml / lube-vi` | 粘度指数・基油グループ区分 | value=`TODO` (grade_dependent) / 参照規格=`API 1509 Annex E (ASTM D2270) (https://www.api.org/)` | 単一規格値がないため画面は「グレード依存」表示。参照規格名・URLの確定要否を確認する |
| `specs.yaml / naphtha-distillation` | ナフサ終点・芳香族/硫黄管理 | value=`TODO` (grade_dependent) / 参照規格=`TODO (TODO)` | 単一規格値がないため画面は「グレード依存」表示。参照規格名・URLの確定要否を確認する |
