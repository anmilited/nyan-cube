# NEXUS配備引き継ぎ

2026-12-13 JST。Vercelのネットワーク到達性は回復したが、API `GET /v2/user` は403 `forbidden / The request is missing an authentication token`。Cloud環境にVercel outbound identity・runtime secret・CLI auth設定は確認できなかった。デプロイは実行していない。実機URL・deployment IDは未発行。これは通信403の時点の推測ではなく、再確認後の認証不足。

## 配備条件

1. 本成果の最終固定SHAをfetchし、detached checkoutで再読する。mainをcheckout・変更しない。
2. QA専用の新規Vercelプロジェクト（例 `nyan-cube-mcp-safari-qa`）を作成。既存Cube・Portal・GALAXYのプロジェクトをリンクしない。製品envやFirebase設定は追加しない。
3. Root Directoryを `qa/safari-preview`、Framework Other、Node22.x、Build Commandなし、Output Directory `public` にする。`vercel.json`のAPI includeFiles / CSP / no-storeを維持。
4. Vercelの認証接続を設定画面またはCLIログインで用意。秘密値をチャットやGitへ貼らない。QA rootに別プロジェクトの`.vercel`がある場合は使わず、プロジェクトIDを確認してQA専用にリンク。
5. previewを作成する。CLIならQA rootから `vercel deploy`。`--prod`は使わない。プロジェクト本番への昇格は今回の引継ぎに含まない。
6. iPhoneで開くHTTPS URLが `https://anmilited.github.io` および既存製品と完全に異なるoriginであることを確認。GitHub Pagesの別パスは同じoriginなので代替にしない。

「URLを開くだけ」の到達性も確認する。チーム既定のDeployment Protectionでログイン画面になる場合は、架空データだけを扱う**新規QAプロジェクトだけ**の閲覧設定をNEXUSで整える。製品・GALAXYの既存認証保護は変更しない。外部共有用の資格情報をソースへ埋め込まない。

## 配備後に必須の検証

- 配備ID、Project ID、Team ID、Vercelが参照したGit SHA、完全なQA URLを報告へ追記する。コードのBase Cube/Portal SHAを画面の固定バージョンと照合する。
- HTTPSでindex、module worker、SDK固定vendor、API、manifestを取得できること。APIの初回生成時間がmaxDuration60秒内であること。必要なvendor/libがfunction bundleに含まれること。
- CSPの`connect-src 'self'`と各セキュリティヘッダーを実レスポンスで確認。外部Firebase、ランキング、観戦へリクエストが出ないこと。
- `/lib/fixture.json`、`/vendor/cube/maou.mjs`、`/.git/config`が非公開であること。任意payload付きPOSTが400、GET APIが405であること。
- 全23ケース、JSONダウンロード、QA初期化→再試験、ページ再読→結果保持を実配備先で確認。IDB/Web Locks未対応は未検証で記録。
- SDK native-lockケースはブラウザー固有のDOMException名とメッセージを保存。送信0回、未確定保持、原本一致を必須とする。
- iPhone Safari実機操作を実施し、iOS/Safari版・日時・結果JSONを模擬データの証跡として別途保存する。

## 安全な撤去

QA専用deploymentだけを停止／削除できる。製品プロジェクト、main、製品保存キー、Firebaseデータは操作しない。

公開URL／配備IDは現時点で**未発行**。localhostやテスト用`https://mcp-safari-qa.test`を実機URLとして案内しない。
