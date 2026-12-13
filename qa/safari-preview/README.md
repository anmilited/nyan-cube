# MCP 1.5 / Safari QA Preview

製品コードと別のQAホスト。架空UID `mcp-synthetic-owner`、既存の生成器由来の模擬fixtureだけを使用する。製品・ポータル・GALAXY・本番Firebaseへの書き込み機能は持たない。

固定入力：

- Cube: `4c9ca3b3ac3aece78f77184653b6684cc86f02bc`
- Portal: `b1507fefe8e4cc8dfe1f9aaea6df79350235cd6e`
- vendored sourceのSHA-256一覧: `public/manifest.json`。SDK本体・core・historyは元コミットとバイト同一。
- `public/vendor/portal/portal-sdk.js`はQA専用の架空プロフィールアダプターであり、製品のportal-sdkではない。

実行範囲を混同しないこと：

| 試験 | 実行場所 | 内容 |
| --- | --- | --- |
| ANN-01 / 6ケース | 隔離Node | 固定製品transaction。削除の新規拒否・4段階の再開拒否・正規rollbackの分離 |
| ANN-02 / 9ケース | 隔離Node | 固定製品coordinator。全更新・journal境界で例外を注入し、メモリーをJSON化、旧インスタンスを破棄して再開。未完了時の新規挑戦拒否、各領域1回だけ更新、完全クリア原本・履歴1件を確認 |
| ANN-03 / 7ケース | Safari等のブラウザーWorker | 固定SDK v2、実ネイティブIndexedDB / Web Locks。認証切替・ガードロック喪失・native steal・保存文字列変更・通信断・競合・応答消失 |
| 製品制限 / 1ケース | ブラウザーWorker | 固定製品transactionの復旧拒否。公開オリジンでもmockフラグやURLクエリで制限を緩和しない |

Node側の中断試験は境界への例外注入と状態再構築であり、SafariのOS強制終了試験ではない。UIにも結果JSONにも実行場所を表示する。SDKの認証・通信はQAアダプターであり、実Firebaseの接続試験ではない。

## ローカル検証

Node.js 22.x、外部npm依存なし：

```sh
cd qa/safari-preview
npm test
npm start
```

`http://127.0.0.1:3015`は開発用であり、iPhoneへ納品するURLではない。HTTPサーバーはpublic配下とallowlistされたQA APIだけを配信する。

```sh
MCP_PLAYWRIGHT=/path/to/playwright-core/index.mjs MCP_CHROMIUM=/path/to/chromium node tests/browser.test.mjs
MCP_PLAYWRIGHT=/path/to/playwright-core/index.mjs MCP_BROWSER=webkit PLAYWRIGHT_BROWSERS_PATH=/path/to/browsers node tests/browser.test.mjs
```

ブラウザーの外向き通信をテストで遮断し、CSPでも同一オリジンだけに限定する。別HTTPSオリジン試験はPlaywright routeでローカルQAへ配送するもので、公開デプロイではない。

## 隔離

- QA APIは`{id}`のみを受け付ける。任意UID、保存文字列、外部URL、パスは受け付けない。
- Node側ストレージはリクエスト内のMemoryのみ。実SDK/auth/networkはimportしない。
- SDKの物理DB名・ネイティブロック名はすべて `mcp-safari-qa:v1:` に変換。localStorageはWorker内Memoryへ注入。SDK内部の論理キーは元のまま、製品の物理保存領域にはアクセスしない。
- SDKのfetchは `.invalid` の模擬サービスだけを処理するMemory実装。その他のURLは拒否し、native fetchには委譲しない。
- ホストの永続保存はQA prefixだけ。初期化は登録済みQA DBとQA localStorageのみを削除。`localStorage.clear()`は使わない。
- 製品の`__NYAN_MCP_MOCK__`を設定しない。locationの削除・置き換え、製品ガード書換え、公開クエリによる解除はしない。
- QA専用新規Vercelプロジェクトへのpreviewのみを想定。既存プロジェクト・本番認証情報・GitHub Pagesの同一オリジンを使わない。

配備は [DEPLOY_HANDOFF.md](DEPLOY_HANDOFF.md)、CEO操作は [CEO_SAFARI_GUIDE.md](CEO_SAFARI_GUIDE.md) を参照。
