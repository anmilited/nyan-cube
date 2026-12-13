# MCP 1.5 / SAFARI QA PREVIEW 成果報告

2026-12-13 JST。開発ブランチ：`development/mcp-safari-qa-preview`。

実装・ローカル隔離検証・成果保存の工程。Vercel配備は認証接続不足により未実施。実機URL・deployment ID・Project IDは**未発行**であり、実機URL納品条件は未達。配備のみを [DEPLOY_HANDOFF.md](DEPLOY_HANDOFF.md) としてNEXUSへ引き継ぐ。最終合格・本番承認はNEXUS判断。

## 固定入力と変更範囲

- Cube基準：`4c9ca3b3ac3aece78f77184653b6684cc86f02bc`
- Portal基準：`b1507fefe8e4cc8dfe1f9aaea6df79350235cd6e`
- 追加は `qa/safari-preview/` 内だけ。製品ルートの全ファイル・セーブ構造・復旧ガードを変更していない。ポータルrepoは読み取り専用。GALAXY HEAD `aeb21c5fa801d2d482926fe171902c113a50231f` とclean状態を維持。
- 固定元17ソースと生成器由来fixtureをバイト同一でvendor保存。`results/pin-verification.json` と `public/manifest.json` に元SHA・SHA-256を記録。ブラウザー用製品ガードの複製も同一バイトを検証。
- QAの保存物の最終SHAはGitHubブランチおよび本提出の固定SHAで特定する。自己参照するSHAをファイルへ埋め込まない。固定SHA再読記録は独立した検証JSONで提出する。

実装・一次証跡の固定コミット：`4f2d03ae18afecc1b2eefa668e86acc8eaeb50d2`。GitHubからこのSHAを新規取得してdetached checkoutし、Node19項目、Chromium/WebKit各14チェック（各オリジン23ケース）をNode22.22.0で再実行して全合格。43個の非結果ファイルを再読してGit blobと照合した。証跡は [FIXED_SOURCE_VERIFICATION.json](FIXED_SOURCE_VERIFICATION.json) と `results/fixed-source/`。その後のコミットは配備手順の補足と再読証跡だけで、実行コードはこの固定SHAと同一。

## 実装

- URLから使える日本語QAコンソール。全23ケース／個別実行、PASS・FAIL・未検証、操作状態、原本一致、模擬GET・PUT回数、証跡詳細、JSON保存、QA初期化と再試験。
- ANN-01：新規削除拒否とPREPARED/ARCHIVED/APPLIED/VERIFIEDからの不正削除再開拒否。拒否後の原本・journal不変。正規rollbackで新規作成領域を除去する経路を別試験。
- ANN-02：旧保存・ID別保存・模擬cloudを1操作で管理する固定coordinator。9境界で中断、状態をJSON化し全インスタンスを破棄して再開。全領域確認前の新規挑戦拒否、各領域の更新1回、原本一致、履歴1件、再resumeで重複なし。
- ANN-03：固定SDK v2をブラウザーmodule Workerで実行。認証変更・ロック喪失・native Web Locks steal・保存文字列変更で送信停止。通信断・競合で未確定を保持。応答消失は同じoperationを確認し再送なし。
- SDKへ渡すプロフィール／通信はQAモック。実際のIndexedDB・Web Locks名はQA prefixに変換。SDKソース自体は変更しない。
- 製品guardは公開HTTPSオリジンを模したブラウザー試験でも`RECOVERY_WRITES_DISABLED`。製品mockフラグの注入、location差替え、URLクエリによる解除は行っていない。

## 試験範囲と証跡

| 試験 | 結果 | 証跡 |
| --- | --- | --- |
| 新規QA Node | 19合格 | `results/node.json` |
| QA Chromium | 23ケース合格、外部通信0、UI/隔離チェック | `results/browser-chromium.json`, `browser-cases-chromium.json` |
| QA WebKit26.0 | 再試験23ケース合格、外部通信0、UI/隔離チェック | `results/browser-webkit.json`, `browser-cases-webkit.json` |
| 別HTTPS origin模擬 | Chromium / WebKit 各23ケース合格 | `results/separate-origin-*.json`。Playwrightのローカル配送であり公開配備ではない |
| JSON出力 | 両エンジン合格 | `results/export-*.json` |
| モバイル幅 | 320 / 375 / 390 / 430 / 768px、横溢れなし | `results/screenshots/`。Linuxブラウザーでの画像、iPhone実機画像ではない |
| ANN-01/02既存Native | 29合格 | `results/product-ann-01-02.json` |
| ANN-03既存Store | 26合格 | `results/product-ann-03-store.json` |
| Portal既存Async | 53合格 | `results/product-portal-async.json` |
| 製品既存Chromium | 10合格 | `results/product-browser-chromium.json` |
| 既存MCP regression | 67合格 | `results/product-regression.json` |
| 既存vault core | 19 assertions合格 | `tests/maou-clear-vault.test.mjs` のNode22実行。模擬のみ |
| Firebase Rules Emulator | 60合格 | `results/emulator-retest.log` |

ブラウザーハーネスは、全ケースに加えJSON、再読、初期化、namespace、幅、外部通信遮断、未対応APIの未検証表示、別originを検証する。実際の件数・最終結果は各JSONを正とする。異なる試験階層を合算して実機合格数に読み替えない。

## 失敗・修正・再試験

1. Vercel：最初は通信許可リストで拒否。環境変更後はAPI到達成功、認証トークン不足の403。環境にVercel接続がないためデプロイ未実施。追加承認は求めず、配備手順を分離して引き継ぐ。
2. Emulator：jar取得は成功。元Node runnerはFirebaseのWebSocket実装がNO_PROXYを無視してローカル接続をproxyへ渡し、assertion開始前に停止。停止終了143を合格扱いしていない。`tests/emulator-loopback.mjs`で `ws://127.0.0.1:9000`・demo namespaceだけを許可し、その接続だけproxy指定を除去して再実行。環境のproxy/CA設定は変更せず、実Firebase接続を拒否。既存rulesとテストは固定SHAのまま60合格。
3. WebKit：本体取得成功後、共有ライブラリ不足で起動不可。Debian公式配布の依存ライブラリをユーザー領域へ展開し、ダウンロード済みブラウザーbundleから参照。wrapperがLD_LIBRARY_PATHを上書きするためbundle内へ参照を配置。host preflightのdlopen確認はlibGLESv2を検出できず、preflightだけskipして実エンジンを起動。ブラウザー実行・assertionはskipしていない。
4. 初回WebKit実行：native stealで送信0回のまま停止したが、QA matcherがWebKitのAbortErrorを受理せず1ケースFAIL（関連集計assertionもFAIL）。`results/first-webkit-attempt/`に証跡保存。製品SDKは変更せず、QA判定へDOMException.nameを追加。native-lockの場合だけAbortErrorを受理し、PUT0・pending保持・原本同一を引き続き必須にして再試験。

詳細は `results/attempts.json`。失敗した試験を削除したり、未実行を合格にしていない。

## 隔離確認と未検証

- 模擬UID／生成fixtureのみ。実保存の読み込み・実Firebase・実ランキング・観戦への通信、実プレイヤーデータのGitHub登録なし。
- ブラウザーでQA外の物理DB／localStorage／lockを使用しない。リセット試験ではQA外sentinelを保持。外部ネットワークはモック境界とCSPで拒否し、実ブラウザーの外向きrequest観測0。
- APIはallowlistのcase IDだけを受理。実UID・保存payload・任意URLを受け付けない。固定製品モジュールに含まれる未呼出しの同期UI機能はAPIに公開しない。Node試験にはMemoryストレージと模擬cloudだけを注入。
- main統合、本番／プレビューへのデプロイ、実データ変更、既存保護の緩和、GALAXY変更なし。独立QA配備は許可済みだが、今回はVercel認証接続不足で未実施。
- **未検証**：実配備先のfunction packaging/headers/cold-start、実機URL到達性、iPhone Safari機種別操作・ダウンロード・タブ終了／OS強制終了・背景復帰、製品UIの実機回帰。Linux WebKitは実iPhoneの代替合格ではない。
- ANN-01/02のNode上の模擬中断・復旧と、SafariのOSクラッシュ耐性を混同しない。実機手順は `CEO_SAFARI_GUIDE.md`、既存製品UI手順は基準コミットの `MCP_1_5_IPHONE_SAFARI_TEST_PLAN.md`。

NEXUSはQA専用Vercel接続を用意して配備手順を完了し、URL・配備識別情報・iPhone実機結果を追記して最終判断する。
