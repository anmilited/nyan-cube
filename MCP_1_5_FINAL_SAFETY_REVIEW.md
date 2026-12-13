# MCP 1.5 FINAL SAFETY REVIEW — ANN-01〜03追加改修報告

2026-12-13 JST / STELLA / HYPER NEET NEXUS

**ANN-01〜03の追加改修と、実行可能な隔離模擬試験を完了しました。最終合格・本番承認はNEXUSの判断に委ねます。** Firebase Rules EmulatorとWebKitは配布物の取得403で未検証、iPhone Safariは手順作成のみです。実施していない試験をPASSに含めません。

## 基準・固定ソース

| 対象 | 基準SHA | 実装・試験固定SHA | 保存ブランチ |
| --- | --- | --- | --- |
| 本体 | `c53ad55b8d59d84022f35aa74246e944a723eeaa` | `4d318837b855acc269b08d09a3ce5fd67c33839d` | `development/maou-clear-protection` |
| ポータル | `729f423baefe7b86703d2ae175c1d8ebc8d64f47` | `b666a3b3560c77bd8a1b67eda47970e9fb829e24` | `development/mcp-1-5-diagnostics` |

主要コミット：本体 `e52a52f6d69da6d8e374a3682d046873cacadff6`（ANN改修・統合・試験）、`4d318837b855acc269b08d09a3ce5fd67c33839d`（手動試験ツールの架空UID／seed制限）。ポータルは上記固定SHAに非同期フェンスとatomic journal CASを収録。GitHubから新規clone／再fetchした固定ソースで試験を実行し、ファイルのbyte同一性を検証しています。

ポータルの報告・結果追加後の納品SHAは`b1507fefe8e4cc8dfe1f9aaea6df79350235cd6e`です。

後続の本体納品コミットは報告・結果・画像だけを追加します。最終納品SHAはチャット最終報告に記載し、再取得後に試験済み実装との同一性を確認します。前回の報告と`tests/results`の既存証跡は変更せず保持し、今回の証跡は`tests/results/final-safety-review/`へ分離しました。

## ANN-01：通常の復旧から削除を提案できない

- `after:null`をprepareで拒否。既存ジャーナルのread／verify／resumeにも同じ拒否を強制します。stageをPREPARED／ARCHIVED／APPLIED／VERIFIEDに変えても通りません。
- 通常のwriteActiveは文字列だけを受理。削除用経路は、正規rollbackにおける「この操作が空枠へ作成した対象」の除去に分離しました。
- rollbackは所有者・ロック・操作ID・対象・exact-afterのCASを維持。第三者の変更や進捗逆行があれば停止／隔離し、遠隔を強制巻き戻ししません。
- ジャーナル自体にも原本CASを追加。非同期検証中に変更された操作記録を古い内容で上書きしません。
- 基準c53ad55を一時ディレクトリに展開した模擬再現では、after:nullで現行保存が削除され、stageがVERIFIEDになることを確認。改修後は削除を拒否し、現行原本・ジャーナルの同一性を確認しました。

証拠：`ann-01-baseline-reproduction.json`、`ann-01-02.json`。基準の再現も架空データのMemoryStorageのみです。

## ANN-02：3領域を1つの永続操作で整合

`maou-recovery-coordinator.mjs`を追加。旧保存・ID別保存・模擬クラウドを1操作で管理します。操作原本には全領域のbefore／after、token、候補原本、所有者、操作ID、kind、親操作を保持します。

```text
PREPARED → ARCHIVED → LEGACY_APPLIED → SCOPED_APPLIED → CLOUD_APPLIED → VERIFIED
```

- 全領域の予定afterは非null。クリア履歴の永続化・再読が、最初の領域更新より先です。
- 更新前後で所有者・共通ロック・操作ジャーナル・各領域raw／tokenを再確認。未知の第三者変更は上書きしません。
- 再起動ではstageだけを信用せず、実際の保存がbefore／afterのどちらかを照合。同じ操作IDと予定afterで安全に再開し、反映済みの領域は再更新しません。新しい挑戦IDを自動再発行しません。
- 新規挑戦自体も3領域の1操作として管理。親となる復旧がVERIFIEDであり、全領域が親のafterと一致し、他に未完了／不正な操作がない場合だけ開始します。
- 共通の`maou-recovery-state.mjs`を通常ゲームの保存・新規開始・同期にも接続。診断画面を離れて通常画面から未完了の復旧を迂回できません。
- 旧形式の単一領域ジャーナルは保持して再確認可能。ただし、それを完了しただけでは3領域の新規挑戦許可になりません。
- 模擬のみに限定し、実環境の復旧書き込みは引き続き無効。BETA_PENDINGやreceiptを無条件に解除しません。

試験は各stage／各領域書き込み直後、さらに全永続write境界で例外を注入し、新インスタンスから再開。新規挑戦の中断、クラウド応答喪失、通信断、第三者変更、認証／ロック喪失も確認しました。実ブラウザーでは3領域それぞれの更新直後に停止し、reload→同じ操作から再開→新規挑戦を確認。完了原本と履歴は同一です。

## ANN-03：非同期処理の寿命・原本を再確認

- 本体のguardをSDK、token取得、meta／body読み取り、PUT、journal CAS、確認・履歴処理まで伝達。重要なawaitの前後で再確認します。
- SDKのIndexedDB更新を1つのreadwrite transaction内のcompare-and-swapへ変更。条件確認後からputの間にもguardを実行し、別のpendingを上書きしません。書き込み後は再読します。
- `safetyVersion:2`はguard付きatomic journal CASがある場合だけ広告。本体の魔王同期は旧SDKを拒否します。両repoの組み合わせが必要です。
- 本物のWeb Locksのstealでrequest Promiseが拒否されても、古い非同期callbackが残り得る点を対処。外側の拒否時にもリースを失効させ、SDK／復旧／通常セッションの古いcallbackが書き込みを続けないようにしました。
- 魔王の送信確定はPUT成功だけで判断せず、最新metaと本文を同じoperationId・revision・payloadで照合。応答喪失時は同じ操作を確認し、別操作として誤再送しません。
- 新しい正当な自己進捗が送信待ち中に保存された場合、古い応答でその進捗をclean扱いにしません。最新データとdirtyを残して後続の確認対象にします。第三者raw、所有者、ロックの変化は停止します。
- 遠隔の採用前にも非同期の候補検証を行い、認証変更や不正な候補があればjournalの採用を止めます。

**基準729f423で再現した重要な失敗**：ネイティブロック奪取後、呼び出しはAbortErrorでしたが、古いcallbackが模擬PUTを1回実行しpendingを消していました。改修後の同じブラウザーSDK試験はPUT 0、pending保持です。`ann-03-baseline-reproduction.json`と`ann-browser-chromium.json`を参照してください。これは模擬fetchの件数で、実FirebaseへのPUTはありません。

既にサーバー／IndexedDBへcommitされた操作を、後からの失効で取り消せるとは保証しません。失効後の返り値を成功にせず、旧UIDのpendingまたは確認済みrecordを残し、同じ操作を再照合します。確認前にpendingを消すことや遠隔の強制rollbackは行いません。

## 試験結果と範囲

環境：Node **22.22.0**、Chromium **156.0.8078.79**、Playwright Core **1.58.2**、Java **21.0.13**。架空UID／resultId／seedと、実生成器内蔵の合法リプレイから採取したfixtureだけを使用しました。CEO本人を含む実データは使用していません。

| 試験 | 結果 | 証跡 |
| --- | --- | --- |
| ANN-01／02 Native | 29ケース成功 | `ann-01-02.json` |
| ANN-03 本体＋実Portal core | 26ケース成功 | `ann-03-store.json` |
| ANN-03 Portal core | 53ケース成功 | `ann-03-core.json`（ポータル側にも同一結果） |
| ANN追加 Chromium | 10ケース成功 | `ann-browser-chromium.json` |
| 既存vault単体 | 19件成功 | `fixed-cube-commands.json` |
| 既存MCP追加Native | 67ケース成功 | `existing-mcp-native.json` |
| 既存Portal回帰 | 25件成功 | `fixed-portal-regression.txt` |
| 既存Chromium | 21ケース成功 | `existing-mcp-browser.json` |
| 既存Picross生成／solver／view | 成功 | `fixed-cube-commands.json` |
| 元engine／worker／view | 11ファイルのblob一致 | `existing-source-audit.json` |
| 手動Safari用サーバー | Chromiumで準備・3領域整合を確認 | `safari-harness-chromium-smoke.json`。Safari試験とは区別 |
| Firebase Rules Emulator | **未検証** | `portal-emulator.txt`：jar取得403、試験本体は未実行 |
| WebKit | **未検証** | `webkit-install.txt`：公式配布先の取得403、ブラウザー試験は未実行 |
| iPhone Safari実機 | **未実施** | 手順書と模擬ツールを納品 |

ANN追加Nativeは計108ケース、追加Chromiumは10ケースです。旧回帰とは別集計です。細分化したwrite境界や3領域配置のループを、個別の実機試験件数として水増ししません。

Native core試験は模擬transport／atomic mock journalです。本体接続試験では実際のstoreと実Portal coreを使用。追加ブラウザー試験は実際のSDK、IndexedDB、Web Locksを使用し、認証とHTTPのみ模擬しています。ネイティブstealと条件フラグのlock喪失は別ケースです。手動probeは入力も架空UID／専用seedに制限します。

追加ブラウザーは127.0.0.1、外部接続はdeny-all＋CSP。既存ブラウザーの既知SDK／Three URLもローカル応答へ差し替えています。未捕捉例外と未模擬の外部リクエストは0です。実Firebase、実ランキング、実観戦へは接続していません。

### 再実行コマンド

```sh
# 本体、MCP_PORTAL_ROOTは固定SHAのポータルcheckout
node tests/mcp-final-safety.test.mjs
MCP_PORTAL_ROOT=/path/to/nyan-portal node tests/mcp-final-sync.test.mjs
MCP_PORTAL_ROOT=/path/to/nyan-portal node tests/mcp-final-safety-browser.test.mjs
node tests/maou-clear-vault.test.mjs
node tests/picross-evolution.test.mjs
node tests/picross-view.test.mjs
node tests/mcp-regression.test.mjs
node tests/mcp-source-audit.mjs
node tests/mcp-browser.test.mjs

# ポータル
node tests/mcp-async-safety.test.mjs
node --test tests/cloud-save-core.test.mjs tests/cloud-save-phase4b.test.mjs tests/cloud-bulk-migration.test.mjs tests/cloud-bulk-receipts.test.mjs tests/cloud-rescue-ranking.test.mjs tests/cloud-rescue-history.test.mjs tests/mcp-diagnostics.test.mjs
```

ブラウザーの配置は従来と同じ`MCP_PLAYWRIGHT`、`MCP_CHROMIUM`、`MCP_THREE`で指定可能。WebKitを取得できる環境では`MCP_BROWSER=webkit`で追加ブラウザー試験を起動できます。今回それを実行できたとは扱いません。

## 失敗・再試験記録

- 基準でANN-01の削除、ANN-03のロック失効後PUT／pending消失を模擬再現。上記baseline reproduction JSONを保存。
- 追加Nativeの初回はfixture参照先の混同により14ケースが失敗（12成功）。`ann-01-02-first-run.json`を保持。fixtureの参照を修正し、保護条件や期待値を緩めず再試験で26成功。その後の通常経路迂回防止・不正提案・journal変更の3ケースを追加し、最終29成功。
- 固定SHAをGitHubから別checkoutへ取得して全該当試験を再実行。`fixed-cube-commands.json`、`fixed-source-verification.json`、`retest-history.json`を参照。
- Emulator／WebKitの失敗は取得段階です。別エンジンや実Firebaseを代用して合格にしていません。

## 変更一覧・非変更確認

主な本体変更：`maou-recovery-transaction.mjs`、`maou-recovery-coordinator.mjs`、`maou-recovery-state.mjs`、`maou-recovery-ui.mjs`、`maou-protection.mjs`、`cloud-advanced-preview.mjs`、`index.html`。追加試験、手動QAサーバー／probe、iPhone手順、結果を収録しました。

ポータル：`cloud-save-core.mjs`、`cloud-save-sdk.js`、`tests/mcp-async-safety.test.mjs`と結果・報告。wire format、保存キー、Firebase Rules、bulk保護、receipt、ランキング定義・集計は変更していません。完全一覧は`change-manifest.json`参照。

パズル生成、組み木判定、生成版、魔王肉球、Picross、観戦画面の元blobを維持。本体main `ba3d2432dbe33b7438f56ec8a2faceddcc0b5ec8`、ポータルmain `ce70b476cacffbf04835af29c92693e0bc2cbbe2`、GALAXY `aeb21c5fa801d2d482926fe171902c113a50231f`を変更していません。

push前にPagesのmain配信、直近deploymentがmainのみ、workflowの対象を確認。開発ブランチだけへ保存し、本番／previewデプロイ、main統合、実Firebase／ランキング書き込み、実プレイヤー復旧／初期化、実データGitHub登録、既存保護の緩和を実施していません。`release-safety.json`参照。

## NEXUSへの引き継ぎ

残存項目は、通信許可のある環境での既存Rules Emulator試験、WebKit試験、iPhone Safari実機試験です。実機手順は[MCP_1_5_IPHONE_SAFARI_TEST_PLAN.md](MCP_1_5_IPHONE_SAFARI_TEST_PLAN.md)。専用サーバーとSDK probeは実データの代替入力を拒否し、外部通信を遮断します。

本体はguard付きSDK v2と組み合わせる必要があります。実データの影響範囲確認、個別復旧、統合・デプロイは今回行っていません。MCP 1.5の最終合格および本番承認はNEXUSが判断してください。
