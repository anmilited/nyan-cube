# MCP 1.5 実装・検証報告

2026-12-13 JST / STELLA / HYPER NEET NEXUS

**最終合格は保留です。** 実装とNode・隔離Chromiumによる模擬回帰は完了しましたが、既存Firebase Rules Emulator試験は配布物のダウンロードが環境の通信ポリシーで403となり、実行できていません。既存試験を含む総合合格を先取りせず、未完了として独立レビューへ提出します。本番承認・個別復旧承認ではありません。

## 固定ソースと保存先

| 対象 | 固定SHA / ブランチ |
| --- | --- |
| 本体の基準main | `ba3d2432dbe33b7438f56ec8a2faceddcc0b5ec8` |
| 引き継ぎ起点 | `b94913772f364b9002e137f23a4293bf20ff6ee5` |
| 本体の実装・試験コード固定SHA | `132ea8ad037898936bc6f47957ef73cc36ea65b8` |
| 本体開発ブランチ | [development/maou-clear-protection](https://github.com/anmilited/nyan-cube/tree/development/maou-clear-protection) |
| ポータル基準main | `ce70b476cacffbf04835af29c92693e0bc2cbbe2` |
| ポータル実装固定SHA | `8d1f95d528ba4d6a9071d629c521cba93adf29b8` |
| ポータル納品SHA（報告追加のみ） | `729f423baefe7b86703d2ae175c1d8ebc8d64f47` |
| ポータル開発ブランチ | [development/mcp-1-5-diagnostics](https://github.com/anmilited/nyan-portal/tree/development/mcp-1-5-diagnostics) |
| GALAXY保全確認 | `aeb21c5fa801d2d482926fe171902c113a50231f`、作業ツリー変更なし |

実装固定SHAをGitHubから別ディレクトリへ新規cloneし、再読・再試験しています。後続の納品コミットは報告・実行結果・画像の追加のみです。その最終納品SHAと再取得結果はチャットの最終報告に記載します。実装固定SHAとのコード同一性も確認します。

主要コミット：本体 `a2c14614c56f00589de95296b2bf2f2eb00c42e6`（保存・同期・専用復旧の統合）、`132ea8ad037898936bc6f47957ef73cc36ea65b8`（所有者、時計、復旧再開、閲覧時の終了処理を修正）。ポータル `9e532353be3bf0a62025b15d236903f64c7cab05`、`8d1f95d528ba4d6a9071d629c521cba93adf29b8`。

## 実装した保護

- 完全クリアはUID＋resultIdごとの端末内不変履歴へ原本を保全。同期booleanの検証結果だけを受理し、Promiseなどを拒否。再読を必須とし、JSONの項目順だけの違いは重複を作らず既存原本を維持します。内容差は隔離して停止します。
- 既存slot validator、seed・generator 1/2の実生成、`validMaou`、Workerと同じ基準手数算出、`validPaw`で検証。完全クリアの全ネジ・色封印・ピクロス解答も照合します。
- 同一挑戦の除去済みピース・解いた封印・肉球revision等の逆行を拒否。可逆な位置変更・未確定入力は一律に巻き戻り扱いしません。異なる挑戦を進捗率や遠隔Revだけで選びません。
- 旧保存、ID別端末保存、確認済み遠隔recordを比較。journalのbaseとpendingは遠隔確定recordと分けます。SDK操作前に端末原本、読み取り後にjournalを含むスナップショットを永続退避。dirty、barriers、pending、不明な所有者、通信不明、内容差は停止します。
- クラウド保護は任意の外部hookに依存しません。読み取り専用`client.inspect`がない旧SDKでは魔王同期を停止。手動flush、タイマー、online、pagehide、競合採用にも同じ保護が働きます。
- 新規・seed・再開・再挑戦の共通経路と最後の保存にCAS、共通Web Lock、検証、履歴保全、別ID置換許可を接続。明示的に開始した新規挑戦の選択記録も保存し、次回起動時に旧完了を誤採用しません。肉球のforward保護は維持しています。
- 完了状態の再開は閲覧専用です。通常の`finish`、ランキングの新規追加／既存pending再送、進捗送信、観戦を起動しません。履歴ボタンからの遷移前にも同期を停止し、終了イベント経由の送信を抑止します。送信・観戦中はその終了を待ってから履歴を開きます。
- 初回クリア保存に失敗した場合は操作と送信を止め、メモリ上の進捗を保持。再試行とJSON書き出しが可能です。確認前に成功扱いしません。
- 通常クリアは従来の冪等resultIdを維持。進捗の送信開始とクリア結果の追加が競合しないよう同一タスク内のキュー確定後に送信します。初回描画の時刻差が負でも経過時間を減らさないよう、UI時計差を0以上に制限しました。

## 専用画面と復旧トランザクション

`maou-recovery.html`はゲーム／WebGL／ランキングflush／観戦／同期タイマーを起動しません。旧`?cloud-sync-preview=1`の個別確認リンクとポータルの魔王個別確認は、この画面へ進みます。クラウドプレイの明示経路は`?cloud-sync-preview=1&maou-play=1`で、保護ゲートを通過した場合だけ起動します。

画面は日本語、320〜768pxで横はみ出しなし。3領域の階層・解体数・手数・正確なms・seed／版、同一／別挑戦、履歴候補を表示します。UIDは表示せず、resultIdは短縮。外部文字列はtextContentで描画します。完了日時を推測しません。破損履歴は削除せず要確認表示します。

バックアップは原本を含むJSONの書き出しとメモリ内比較に対応。既存migration／bulk形式も読み取り可能です。サイズ・形式・所有者を検証し、入力ファイルから現行保存を復元・上書きしません。

**実環境の復旧ボタンは無効です。** ループバック＋明示的に注入された模擬ハーネスでのみ、履歴追加、現行枠の整合、新規挑戦までを試験できます。URLパラメーターだけでは有効になりません。第一段階の履歴追加では、旧・ID別・遠隔・journal・ランキングキューを変更せず、BETA_PENDINGの解消を表示しません。

操作journalは`PREPARED → ARCHIVED → APPLIED → VERIFIED`。所有者、対象、操作ID、before（null含む）、after、候補原本、token／rev、整合性チェックを保持。履歴再読を先行し、共通ロック内でCASを実施します。中断操作を画面で検出し、模擬環境では保存済み操作IDで再確認できます。自動で新しい挑戦IDを発行しません。

rollbackはafter一致時だけ。完全クリアやforwardを破るbeforeへの復元は隔離に留め、履歴を保持。遠隔の強制巻き戻し機能はありません。旧checkpoint試作APIは安全なトランザクションの代わりに使えないよう明示的に停止します。

## 変更ファイル

完全なファイル一覧は`tests/results/change-manifest.json`および基準SHAとの差分で確認できます。

| ファイル | 理由 |
| --- | --- |
| `maou-clear-vault.mjs` | 厳密な同期検証、意味的重複判定、隔離、不可逆進捗比較 |
| `maou-save-validation.mjs` | 実生成・Worker基準手数・slot／engine／肉球／封印検証 |
| `maou-protection.mjs` | 最終保存CAS、所有者・ロック、原本保全、新ID置換許可 |
| `maou-reconcile.mjs` | 3領域とjournalの比較、退避、逆行・所有者・未確定停止 |
| `cloud-advanced-preview.mjs` | 必須preflight、全同期経路、再読、閲覧時の停止 |
| `cloud-save-slots.mjs` | 肉球内容の項目順を意味的に比較。既存forwardを緩和しない |
| `index.html` | 各開始／保存経路の接続、完了閲覧、失敗時書き出し、時計・送信競合修正 |
| `maou-recovery.html` / `assets/maou-recovery.css` / `maou-recovery-ui.mjs` | 独立した確認・履歴UI、模擬限定操作、中断再確認 |
| `maou-recovery-backup.mjs` | 読み取り互換、サイズ／所有者検証、非破壊比較 |
| `maou-recovery-transaction.mjs` | 永続操作journal、ロック、CAS、中断再開、rollback |
| `tests/mcp-*.mjs` / `tests/fixtures/mcp/*` | 模擬fixture生成、ネイティブ・統合・実ブラウザー・原本同一性試験 |
| `tests/results/*` / 本報告 | 実行結果、初回失敗と修正記録、画像、固定SHA再読記録 |

ポータルの変更：`cloud-save-core.mjs`（journalを変更しないinspect）、`cloud-save-sdk.js`（同期的owner assertionの公開）、`portal-sdk.js`（認証変更の同期検出）、`cloud-bulk-ui.mjs`（診断先と名前fallback）、`player.js`（名前fallback）、`tests/mcp-diagnostics.test.mjs`。bulk保護、receipt、Firebase Rules、ランキング定義・集計は変更していません。

## 試験環境・コマンド

Node.js **22.22.0**、Chromium **156.0.8078.79**、Playwright Core **1.58.2**。ブラウザーは127.0.0.1で実行し、外部リクエストはdeny-all。必要なSDKは模擬応答、Threeはインストール済みローカル資産で応答します。実Firebase、実ランキング、実観戦へのリクエストはありません。

fixtureは架空UID・resultId・seedのみ。生成器内蔵の合法解答リプレイの各階層snapshotを採取し、generator 1/2の途中・完全クリア・肉球付きクリアを検証しています。実プレイヤーの値・原本・認証・障害解析データは登録していません。正式引き継ぎ書の実データを含む記述も転載していません。

本体：

```sh
node tests/maou-clear-vault.test.mjs
node tests/picross-evolution.test.mjs
node tests/picross-view.test.mjs
node tests/mcp-regression.test.mjs
node tests/mcp-source-audit.mjs
node tests/mcp-browser.test.mjs
```

ブラウザー用依存の配置は`MCP_PLAYWRIGHT`（playwright-coreのindex.mjs）、`MCP_THREE`（three@0.160.1のthree.module.js）、`MCP_CHROMIUM`で指定できます。未指定時は今回のCloud上の試験用配置を使用します。製品への依存追加はありません。

ポータル：

```sh
node --test tests/cloud-save-core.test.mjs tests/cloud-save-phase4b.test.mjs tests/cloud-bulk-migration.test.mjs tests/cloud-bulk-receipts.test.mjs tests/cloud-rescue-ranking.test.mjs tests/cloud-rescue-history.test.mjs tests/mcp-diagnostics.test.mjs
```

通常クリア送信のブラウザー試験だけは、合法リプレイの完了snapshotをローカル試験サーバーが注入したフックで渡します。入力は通常の操作ロックに従い、時計を逆行させません。このフックは配信する`index.html`に存在しません。全ピースをブラウザー上の手操作で解いた試験や、実サービス接続E2Eとは区別します。ポータルowner assertionの単体試験もFirebase依存だけを模擬したネイティブESM試験です。

## T01〜T24 判定

| ID | 結果 | 証拠・範囲 |
| --- | --- | --- |
| T01 | PASS | 既存19件をネイティブ実行、非boolean・破損vault・旧checkpoint停止 |
| T02 | PASS | 旧完了＋ID別dirty途中＋遠隔途中、履歴保全・原本同一・停止 |
| T03 | PASS | 遠隔Revを大きくしても完了を逆行させない |
| T04 | PASS | 完了／途中／欠損の全19配置と完了複製7配置 |
| T05 | PASS | ID、seed、版、所有者、ゲスト、完了内容の相違を停止 |
| T06 | PASS | 正式圧縮、plain、破損、巨大入力、無効形式 |
| T07 | PASS | generator 1/2、旧肉球、failure marker、実封印、基準手数照合 |
| T08 | PASS | 可逆入力、不可逆封印、肉球消費・復活・合法snapshot上の報酬 |
| T09 | PASS | 意味的重複は原本維持、相違は隔離 |
| T10 | PASS | 共通最終ゲート、同seed別ID、再挑戦、直接保存拒否、画面seed開始 |
| T11 | PASS | quota・例外・無反映・再読相違、実画面の保持・書き出し・再試行 |
| T12 | PASS | 全重要write境界の強制中断と新インスタンス、画面での中断検出・再開 |
| T13 | PASS | 通信断、timeout、401/403相当、token CAS、dirty・barriers・pending |
| T14 | PASS | owner変更、busy lock、CAS、二重操作、実ブラウザーの別タブ |
| T15 | PASS | exact-after rollback、null、第三者相違、容量不足後の再試行、逆行隔離 |
| T16 | PASS | 復旧・閲覧・完了再開・reload・履歴ボタンで送信0、原本保持 |
| T17 | PASS | 画面から模擬保全→3領域整合→新規保存→reload→履歴同一 |
| T18 | PASS | 通常クリアの安定した冪等ID、復旧時pending保持と送信0 |
| T19 | PASS | BETA_PENDING／receipt維持、旧個別確認の診断遷移、null名fallback |
| T20 | PASS | tutorial、practice 1〜10、設定／記録と他作品の既存slot試験、画面モード復帰 |
| T21 | PASS（Chromium） | ボタン、失敗、履歴、320/375/390/430/768px。未捕捉JS例外0 |
| T22 | **一部未検証** | 既存本体3試験・ポータル25件・11のengine/worker/view blob同一性はPASS。既存Rules Emulator試験が取得403で未実行 |
| T23 | PASS | 書き出し・読み取り互換・異常所有者・形式、入力による上書きなし |
| T24 | PASS | mandatory preflight、SDK前退避、hydrate前後、accept／flush／終了・online・閲覧停止 |

正確な件数・ケース名・終了コードは`mcp-native.json`、`mcp-browser.json`、`fixed-native-command-results.json`、`fixed-portal-native.txt`を正本とします。旧19件、追加67ケース、ポータル25件、Chromium21ケースが対象です。Picrossの生成fixture・solver、36 fit／51 anchor／8 chipとgesture検証も成功しています。

初回試験の失敗を隠していません。`mcp-browser-first-run.json`と`mcp-retest-history.json`に、閉じたdetailsへの操作、試験用完了時間、送信キューの競合、初回描画時計、認証変更試験のsnapshot取得タイミングなどの切り分け・修正と再試験を記録しています。最終判定は固定SHAでの再試験です。

画像：`tests/results/screenshots/history-390.png`（保全後の履歴）、`recovery-320.png`〜`recovery-768.png`（幅別の比較画面）、`completed-view-390.png`（ゲームの完了閲覧）。すべて架空データです。

## 未検証・残る制約

1. **Firebase Rules Emulator既存試験が未実行**。Java 21・試験依存は用意しましたが、`firebase-database-emulator-v4.11.2.jar`の取得が403 Domain forbidden。実Firebaseを代用していません。`portal-emulator.txt`参照。配布先`storage.googleapis.com`への通信が許可された環境で、demo project・127.0.0.1だけを使用して再実行が必要です。
2. WebKit／iPhone Safari実機は未実行。Chromiumの画面サイズ試験をSafari実機と同等には扱いません。
3. 実サービスへの書き込み・個別復旧・ランキング照会は今回の禁止範囲で未実施です。実データの復旧UIは引き続き無効。本番評価には別承認が必要です。
4. 本体の安全な魔王同期と同期的owner確認には、今回のポータルSDKを組み合わせます。旧SDKしかない場合は停止します。両リポジトリの統合・デプロイ順序は別工程で判断してください。
5. 履歴は端末内です。クラウド保全済みとは表示しません。端末データ削除・物理故障の保証はなく、外部JSONバックアップが必要です。古いUIDなしfailure markerは本人へ割り当てず、保存したまま確認を求めます。ロック非対応時は破壊的操作を拒否します。

## 禁止操作・非変更の確認

main統合、PR作成／マージ、デプロイ（本番・preview）、実Firebase書き込み、実ランキング送信、実ユーザー復旧／初期化、実データのGitHub登録、認証回避、保護緩和は実施していません。HQへの登録・他者へのメッセージ送信も行っていません。

push前に両repoのPagesがmainを配信するlegacy設定であること、直近deploymentがmainのみ、本体に独自workflowがないこと、ポータルworkflowのpush対象が別のfeatureブランチだけであることを確認。開発ブランチだけをpushしました。両mainは基準SHAと同一です。GALAXYは変更していません。`tests/results/release-safety.json`参照。

## NEXUSへの報告と次の判断

完全クリアを現在の挑戦とは別に残し、競合・容量不足・認証変更では書き換えを止める構成へ改修しました。模擬データで、障害配置から履歴保全・整合・別IDの新規挑戦までを実証しました。

**MCP 1.5の最終合格宣言は保留**。残る既存Emulator試験を許可済み環境で実施してから、Annの独立レビューにより総合判定してください。今回の成果保存は、本番・個別復旧の許可を意味しません。将来の実データ復旧は、CEO承認後の別手順として、原本ハッシュ、最新3領域・ランキングの読み取り、隔離照合、専用復旧、再読、新規挑戦許可を改めて実施します。
