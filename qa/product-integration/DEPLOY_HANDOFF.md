# NEXUS向け Vercel配備手順

今回の独立QAへの配備は承認済み。2026-12-14 JSTの環境再確認ではVercel APIに到達するが、`GET https://api.vercel.com/v2/user` が403 `The request is missing an authentication token`。環境にVercel outbound identity・runtime secret・CLI auth設定はない。配備は未実施、実機URL／deployment IDは未発行。NEXUSで以下を引き継ぐ。

1. GitHubの本工程最終固定SHAをfetchしてdetached checkoutする。mainへ統合しない。
2. **新規のQA専用Vercelプロジェクト**（例：`nyan-cube-mcp-product-qa`）を作成。Cube・Portal・GALAXYの既存プロジェクトや `.vercel` を使わない。
3. Root Directory：`qa/product-integration`。Framework：Other。Node：22.x。Build Command：`node tools/build.mjs`。Output：`public`。`api/operation.mjs` のincludeFiles `{lib,vendor}/**` とmaxDuration60を維持する。
4. 製品のFirebase設定、認証情報、ランキング・観戦環境変数を追加しない。QA用のVercel認証は設定／CLIログインで用意し、秘密値をソースやチャットへ保存しない。
5. QA rootで `vercel deploy` を実行してpreviewを作成。`--prod`、製品への昇格、公開範囲の変更はしない。QAプロジェクトの閲覧設定だけを整え、iPhoneからURLを開けるようにする。製品・GALAXYの認証保護は維持。
6. originが製品の `https://anmilited.github.io` と既存製品Vercelのいずれとも完全に異なることを確認。GitHub Pagesの別パスは代替にしない。

## 既知の未合格

Linux WebKit全体試験は新規挑戦への遷移で停止し、13合格／3失敗／6未実行。原因は未特定。個別の初期化試験やChromiumの合格を全体のWebKit／iPhone合格と読み替えない。配備後はこの遷移と復旧再開を重点確認し、実機結果を記録する。

## 配備先での確認（現環境では未検証）

- URL、Project ID、Team ID、deployment ID、Vercel参照Git SHAを記録。
- `/` のQAパネル、`/product/index.html`、`/product/maou-recovery.html`、module Worker、ローカルThree、import map、SDK v2、`/api/operation` が動くこと。
- `public/manifest.json` のCube/Portal/Safari QA SHAを照合。製品スクリプトの原本一致を確認。
- CSP・no-store等の実レスポンスヘッダーと、外部Firebase／ランキング／観戦通信0を確認。APIのcold startが60秒以内、必要なvendor/libがfunction bundleへ入ることを確認。
- APIの非POSTが405、実UID・未知seed・任意URL付き入力が400、私有`/lib/fixture.json`と`/vendor/cube/index.html`が404であること。
- CEO手順に従い、開始・中断・再開、完全クリア閲覧、不一致の保護停止、計画→中断→再読→再開、新規挑戦、履歴、JSONダウンロードを確認。
- 機種・iOS/Safari版・実施日時を記録。Safariの強制終了／再起動は実機で実施し、自己申告ボタンと結果JSONを併せてNEXUSが判定する。

## 制約

公開製品の復旧ガードは無効化しない。QA上の実復旧書き込みはQAパネルから隔離Nodeで実行する。通常の開始・再開は製品既定の端末保存経路、三領域比較は既存クラウド検証経路である。未確認クラウド保存を無条件に確認済みにする設定は存在しない。

QA撤去は新規QA deploymentだけを対象にする。main、既存プロジェクト、実保存、Firebaseは操作しない。
