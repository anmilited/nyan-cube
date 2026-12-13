# MCP 1.5 iPhone Safari実機試験手順（未実施）

2026-12-13 JST / NEXUS確認用。**この文書は実機合格の証跡ではありません。** 今回も実プレイヤーのデータ、実Firebase、ランキング、個別復旧は使用しません。CEO実データの利用は影響範囲確認後の別工程です。

## 準備・隔離

1. 最終報告の本体・ポータル固定SHAを別々にcloneして使用。mainや配信先を変更しない。
2. Mac等の試験機でNode 22と両repoを用意。新しいSafari試験専用プロファイル／プライベートセッションを使用する。同じlocalhostに実データを持つプロファイルでは開かない。
3. 本体で次を実行する。`MCP_PORTAL_ROOT`はポータルcheckoutの絶対パス。3217が使用中なら`MCP_SAFARI_PORT`を別の空きポートにする。既存サービスは停止しない。

   ```sh
   MCP_PORTAL_ROOT=/absolute/path/nyan-portal node scripts/serve-mcp-safety.mjs
   ```

   サーバーは127.0.0.1にのみbindする。デプロイ、外部公開、実Firebase接続はしない。確認画面と生成Workerは本体checkoutから配信し、ポータル認証は模擬モジュールだけを配信する。CSPは外部スクリプト／通信を遮断する。
4. iPhoneからは、事前承認・設定済みのSSHクライアント等の**端末側ループバック転送**を使用し、iPhoneの`127.0.0.1:3217`を試験機の`127.0.0.1:3217`へ転送する。Safariで`http://127.0.0.1:3217/maou-recovery.html`を開く。クライアントのバックグラウンド維持も先に確認する。
5. ループバック転送が使えない場合、書き込み試験は未実施と記録する。LANアドレスや公開URLを許可するために`isSyntheticContext`を変更したり、クエリだけで保護を解除したりしない。Mac Safariの結果をiPhone Safariの結果として扱わない。
6. 画面上部の「ANN隔離試験：模擬データ専用・外部通信禁止」を確認。fixtureは`MCPTEST1`、架空UID`mcp-synthetic-owner`。原本は`tests/fixtures/mcp/generator-1.json`。実際のプレイヤー情報が表示されたら操作せず中断する。
7. Mac Safariの開発メニューから接続したiPhoneを選び、Web Inspectorでconsole／networkを記録する。認証トークンや実データを取得しない。今回のSDK probeのtokenは固定の架空文字列である。

## 画面・基本動作

| 手順 | 合格条件 |
| --- | --- |
| 縦画面、横画面、Safariツールバーを開閉 | 横はみ出し、隠れたボタン、固定ヘッダーの重なりなし |
| 大きい文字サイズ、拡大、スクロール、VoiceOver | 状態とボタンを読み取れ、履歴末尾まで到達できる |
| 「保存を比較」 | 旧／ID別が途中、遠隔が完全クリアの模擬配置を表示。同期・ランキング送信なし |
| 「バックアップを書き出す」 | ダウンロードしたJSONを再読できる。候補rawがfixtureと一致 |
| 「履歴として保全」 | 原本3領域を変更せず、1件の完全クリア履歴。保留解消を表示しない |
| 「現行枠を整合（模擬）」 | 同一の永続操作で3領域が整合。VERIFIED前は「新しい挑戦」が無効 |
| 「別IDの新しい挑戦を保存」 | 元の完了履歴を維持し、新ID／B1F／0手／0ms／肉球3。再読み込み後も同じID |

時刻、iPhone機種、iOS／Safari版、画面向き、console例外、模擬通信回数、スクリーンショット、操作journalのstage・短縮IDを記録する。fixtureの完了時間0msは模擬値。実プレイ時間の計測結果ではない。

## ANN-01：削除の拒否

Web Inspectorで次を実行する。これ自体は実データや遠隔へ接続しない。

```js
const uid = 'mcp-synthetic-owner', key = 'nyan-cube-v01-maou';
const before = localStorage.getItem(key);
const {createMaouValidator} = await import('./maou-save-validation.mjs');
const {createClearVault} = await import('./maou-clear-vault.mjs');
const {createRecoveryTransaction} = await import('./maou-recovery-transaction.mjs');
const validator = createMaouValidator({uid});
const tx = createRecoveryTransaction({
  storage: localStorage, uid, target: key,
  operationId: 'mcp-safari-null-refusal', validator,
  vault: createClearVault({storage: localStorage, uid, validate: validator.validate}),
  locks: navigator.locks, mock: true
});
try { await tx.prepare({before, after: null, candidates: []}); }
catch (e) { console.log(e.message); }
console.assert(localStorage.getItem(key) === before);
```

`DELETE_NOT_ALLOWED`、原本同一、現行保存・履歴の削除なしが合格条件。中断済みのnull提案の拒否と正規rollbackの分離は追加ネイティブ試験にも含まれる。通常復旧からrollbackの削除用経路を呼べないことを確認する。

## ANN-02：各領域での中断

各ケースは新しい試験専用プライベートセッションで実施。比較画面で次の一度限りの故障を仕込み、整合ボタンを押す。`target`を順番に変更する。

```js
// 旧保存: 'nyan-cube-v01-maou'
// ID別:   'nyan-advanced-v1:cube:mcp-synthetic-owner:maou'
// 模擬遠隔:'nyan-mcp-synthetic-remote-v1'
const target = 'nyan-cube-v01-maou';
const set = Storage.prototype.setItem;
let fired = false;
Storage.prototype.setItem = function(k, v) {
  set.call(this, k, v);
  if (k === target && !fired) {
    fired = true;
    throw Error('MCP_SAFARI_SYNTHETIC_TERMINATION');
  }
};
```

- 書き込み直後の中断でも新規挑戦が無効であることを撮影。
- 再読み込みでJavaScriptの故障注入を解除。途中操作を検出し「3領域の復旧を再確認」を表示すること。
- 再確認で同じ操作ID・同じafterに収束し、完了履歴原本が同一であること。
- 模擬遠隔のoperationId／revisionが同一操作の再開で余分に増えないこと。全領域確認後だけ新規挑戦が有効になること。
- 二重タップ、戻る／進む、別タブ、アプリ切替・再表示でも、重複操作や別IDの自動発行がないこと。
- 実際にSafariを終了したケースは、例外注入のケースと別に記録する。OSの終了タイミングを注入試験と同一扱いしない。

## ANN-03：実SDK・模擬通信probe

各kindは新しい試験専用プライベートセッションで実施する。probeは本物の`cloud-save-sdk.js`、IndexedDB、Web Locksを使用し、認証・HTTPだけを模擬する。実Firebaseへのfetchは行わず、CSPも外部接続を拒否する。

```js
const {probeSdkSafety} = await import('./tests/mcp-safari-sdk-probe.mjs');
console.log(await probeSdkSafety({kind: 'auth'}));
// 新しいセッションで 'lock'、'native-lock'、'data'、'lost-ack' もそれぞれ実行
```

- auth／lock／data：PUTトークン待ち中に条件を失効させる。`outcome.ok:false`、`puts:0`、`pending:true`、`attempted:true`が合格条件。
- native-lock：実際のWeb Locksのstealによる失効。AbortErrorで停止し、`puts:0`、pending保持が合格条件。通常コードはstealを使わず、故障注入だけで使用する。
- lost-ack：模擬サーバーへの到達後に応答を落とす。`first:'synced'`、`second:'unchanged'`、同じoperationId、`puts:1`が合格条件。確認は本文まで照合する。
- 既存journalがある場合は`NEW_PRIVATE_SESSION_REQUIRED`で停止する。実データや既存journalを削除して通してはならない。
- 通信切替／切断はループバック転送の切断として追加実施できる。未確認を空枠や成功と扱わず、原本・pendingを保持すること。実サービスに切り替えて試験しない。

## 提出・判断

各行をPASS／FAIL／未実施で提出し、失敗時の原本ハッシュ・操作stage・再試験の結果を残す。実プレイヤーデータを画像、ログ、GitHubへ含めない。本手順の実機結果を受領するまではSafari実機を未検証とする。MCP 1.5の最終合格・本番承認はNEXUSが判断する。
