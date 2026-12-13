# MCP 1.5 / PRODUCT INTEGRATION QA

製品ゲーム画面・専用復旧画面を使う独立QAホスト。製品コード、main、本番、GALAXY、実プレイヤー保存には変更しない。

固定入力：Cube `4c9ca3b3ac3aece78f77184653b6684cc86f02bc` / Portal `b1507fefe8e4cc8dfe1f9aaea6df79350235cd6e` / Safari QA `2349fe47cc12d39c15d2eb9100e478a514672299`。

前工程のiPhone Safari 23/23合格はCEO/NEXUSから2026-12-13 21:18 JSTの実施結果として受領。本工程のiPhone合格へ読み替えない。

## 実行範囲

| 操作 | 実際に動くコード |
| --- | --- |
| 魔王開始・中断・再開、回転・選択・移動 | 製品既定の端末保存経路。QAボタンは製品DOMの開始操作を行うだけ。ゲームclosureへのhookや完了関数注入なし |
| 完全クリア読込、三領域不一致での停止 | 製品の既存 `cloud-sync-preview` opt-in経路＋固定SDK v2。QAだけの物理保存と模擬RESTを注入 |
| 専用復旧画面の比較・履歴表示 | 固定元の製品復旧UI。公開オリジンの書込ガードは有効なまま |
| 復旧計画・各領域更新後の中断・再開・新規挑戦の準備 | 上部QAパネル→隔離Node API→固定製品coordinator。架空UIDの模擬snapshotだけを処理 |
| 新規挑戦を実際に遊ぶ | 三領域の検証・保存後、製品既定の端末保存で再開。過去の完全クリア履歴を維持 |

クラウドプレビューで通常プレイを中断し、dirty／未確認の保存が残った場合の自動復帰は合格対象に含めない。既存ガードが保護停止する挙動を維持する。QAでdirtyを無条件に消したり、確認していない通信を成功に置き換えない。

## データと隔離

- UIDは `mcp-synthetic-owner` のみ。長時間の攻略を不要にするため、固定元の合法手順再生で作られた `generator-1.json` の `clearWithPaw` を使用。実際のvalidatorで準備・検証してから復旧する。
- 物理localStorageは `mcp-product-qa:v1:generation:<id>:` 配下のキー別模擬保存、世代ポインター、メタ情報、監査記録だけ。SDKの物理IDB・Web Locks名にも同prefixを付加。製品論理キーを本番の物理保存領域へ作らない。大きなQA物理値はバージョン固定のlz-string1.5.0を使うQAラッパーで可逆圧縮し、製品へ返す文字列は原文との完全一致を確認する。
- プロフィール・認証トークンは架空アダプター。SDK v2本体/core/historyは固定元とバイト同一。SDKのfetch先は `.invalid` のMemory模擬RESTだけ。その他の外部fetch/XHR/WebSocket/EventSource/Beaconと外部リンクを拒否する。CSPでも接続先を同一QA originに限定。
- ランキング・観戦は送信実装を持たないQAアダプター。呼出しがあれば監査へ記録。完全クリアの閲覧・再読・新規挑戦後に誤送信がないか確認できる。
- QAパネルの製品mockフラグ表示は、子画面からの非同期通知を使用する。送信元Window、同一origin、画面ごとのnonceを照合し、遷移中のWindowの内部プロパティを連続参照しない。URL fragmentはQA通知の照合用だけで、復旧権限を変更しない。未受信は未確認としPASS条件を満たさない。
- 製品の `__NYAN_MCP_MOCK__` を設定しない。locationの偽装、公開URL・クエリによる復旧解除、製品ガードの改変は行わない。
- APIはaction/operationId/状態snapshotだけを受理。UID・seed・キーallowlist、圧縮形式、validator、CASと既存coordinatorによって制限。任意外部URLや実UIDを受け付けない。サーバーに実Firebase/authを接続しない。
- 終了するゲームiframeの同期保存を一度だけ行い、同じ画面のQA認証・通信・書込を失効させてから、その画面自身のQAロックだけを終了する。破棄後の遅延処理は書き込めず、他画面のロックを奪わない。製品ソースは変更しない。
- 通常の進捗表示では3領域と履歴に必要なキーだけを読み、元のscoped保存文字列が変化した場合だけ元codecで表示用に復号する。復旧操作・結果JSON・明示的な「状態を検証」は全キーを読み出す。「状態を検証」は元の `assertRecoverySettled` も実行し、未完了・壊れたjournalをPASSにしない。
- APIから返ったsnapshotは、ゲームiframeを終了してネイティブMAOUロックを取得し、送信前のsnapshot原文と再照合し、準備済み世代への小さなポインターを1回のlocalStorage更新で確定。古い応答で後の状態を上書きしない。操作ID・段階・画面モードも世代ポインターと同時に確定し、その後のUIメタ情報が失われても再起動時に復元する。

## 製品ソースの継承

`vendor/cube/` は元SHAの原本。`public/product/` のモジュール・CSS・SVGも同一バイト。HTMLは別のQAホスト文書として生成し、元のinline script bodyを同一バイトで外出しする。import mapと先行QA capability adapterを追加し、ポータルリンクだけをQAへ向ける。既存CSSが参照する `assets/assets/` の別名画像も原本同一バイトで提供する。

変更の宣言は `public/host-build.json`、元ファイルSHA-256は `public/manifest.json`。Threeは0.160.1をローカル同梱し、ライセンスを添付。

## ローカル実行

Node22.x、npm依存のインストールは不要。

```sh
cd qa/product-integration
npm run build
MCP_CUBE_ROOT=/path/to/nyan-cube MCP_PORTAL_ROOT=/path/to/nyan-portal npm test
PORT=3017 npm start
```

localhostは開発確認用。iPhone納品URLではない。既存リスナーがある場合は別の空きポートを使用する。

```sh
MCP_PLAYWRIGHT=/path/to/playwright-core/index.mjs MCP_CHROMIUM=/path/to/chromium node tests/browser.test.mjs
MCP_PLAYWRIGHT=/path/to/playwright-core/index.mjs MCP_BROWSER=webkit PLAYWRIGHT_BROWSERS_PATH=/path/to/browsers node tests/browser.test.mjs
```

ブラウザー試験は別HTTPS originをPlaywright routeでローカルQAへ配送する。外部送信は遮断して観測する。公開配備やiPhone Safari実機の試験ではない。

配備：[DEPLOY_HANDOFF.md](DEPLOY_HANDOFF.md)。CEO操作：[CEO_GUIDE.md](CEO_GUIDE.md)。試験・未検証範囲：[PRODUCT_INTEGRATION_QA_REPORT.md](PRODUCT_INTEGRATION_QA_REPORT.md)。
