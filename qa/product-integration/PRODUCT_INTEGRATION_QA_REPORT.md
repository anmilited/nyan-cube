# MCP 1.5 / PRODUCT INTEGRATION QA

2026-12-13 JST。開発ブランチ：`development/mcp-product-integration-qa`。

CEO/NEXUSから前工程のiPhone Safari 23/23合格（2026-12-13 21:18 JST）を受領し、製品画面を使う次工程を構築した。本工程のiPhone Safari実機評価は未実施。最終合格・本番承認はNEXUSが判断する。

## 固定入力と変更範囲

- Cube：`4c9ca3b3ac3aece78f77184653b6684cc86f02bc`
- Portal：`b1507fefe8e4cc8dfe1f9aaea6df79350235cd6e`
- Safari QA：`2349fe47cc12d39c15d2eb9100e478a514672299`
- 変更は `qa/product-integration/` の新規追加のみ。製品ルート、前工程Safari QA、ポータルrepo、GALAXYを変更しない。main統合・製品デプロイ・実データ操作なし。
- 38個の固定元ファイルと生成器由来fixtureを原本として保存。製品モジュール・素材は公開コピーもバイト同一。ゲームinline script bodyも同一バイトで外出しする。HTMLのQAホスト生成変更は `public/host-build.json` に宣言。
- ソースSHA-256と元SHAは `public/manifest.json`。最終成果SHAとGitHub再読結果は提出時の固定SHA・再読記録で特定する。自己参照SHAをファイルに埋め込まない。

## 構築した環境

製品ゲーム画面と専用復旧画面をiframeで表示し、上部のQAパネルから架空fixtureの投入、不一致の作成、中断、復旧計画、境界での強制例外、再開、新規挑戦、JSON出力を行う。長時間の魔王攻略は不要。

完全クリアは固定fixtureの `clearWithPaw`。合法手順の再生に由来し、元のvalidatorと生成器で検証する。UIDは `mcp-synthetic-owner`、シードは `M1-MCPTEST1`。完了関数や解答を製品closureへ注入しない。

通常の開始・中断・再開は**製品既定の端末保存経路**で行う。クリアの三領域比較・不一致時の保護停止は**既存クラウド検証opt-in経路＋固定SDK v2**で行う。復旧・新規挑戦の三領域準備は上部QAパネルから**隔離Nodeの固定製品coordinator**で行う。新しい挑戦を遊ぶときは製品既定の端末保存経路へ戻る。

公開オリジンで製品復旧UIの書込ガードを解除しない。専用製品画面は比較・履歴表示を担当し、QA側の実復旧操作は明示的に分離する。

## 自動試験

| 試験 | 現在の結果 | 証跡 |
| --- | --- | --- |
| Node22.22.0 | 8/8合格 | `results/node.json` |
| Chromium156 | 22/22合格 | `results/browser-chromium.json` |
| WebKit26.0 | 同じ実装で再試験中 | 完了後の証跡を別コミットで保存 |

- Nodeは三領域それぞれの更新後中断・再開、全領域確認前の新規挑戦拒否、重複resumeによる書込0、完全クリア原本一致、履歴保持、新規ID、架空UID・seed・キーの境界、原本のバイト一致、私有ファイル非公開を検証。
- UTF-8の複数バイト文字を通信チャンクの境界で分割して送信し、圧縮保存文字列が完全に保持されることも検証。
- ブラウザーは製品DOMでの開始・回転・選択・透視、中断・再開、完全クリア閲覧、製品の履歴ボタン、不一致時の保護停止、専用復旧画面、操作中断→ページ再読→ブラウザープロセスの正常終了・再起動→復旧再開、新規挑戦、履歴維持、再読時のランキング誤呼出0、JSON保存、幅320/390/430px、QA領域だけの初期化を検証。
- 別HTTPS originはPlaywright routeでローカルQAへ配送する。公開配備ではない。ブラウザーの外向きリクエスト、未捕捉例外、意図しないHTTPエラーを独立観測する。
- Linux Chromium/WebKitはiPhone Safari実機ではない。OSによる強制終了を自動合格にしない。自己申告ボタンは `SELF_REPORTED` としてJSONへ記録し、NEXUS判断と区別。

証跡：`results/node.json`、`results/browser-*.json`、`results/export-*.json`、`results/screenshots/`。試験対象と結果件数は各JSONを正とする。前工程23ケースやEmulator60チェックの証跡は前工程ディレクトリにそのまま継承し、本工程で再実行したものと混同しない。

## 失敗、修正、再試験

1. 初期Node試験3失敗：肉球付き開始状態と旧形式の肉球なしclearを混ぜたため、既存coordinatorが `RECOVERY_REGRESSION` を拒否した。検証済み `clearWithPaw` にそろえて再試験。製品の逆行判定を変更していない。
2. 初期表示プローブ：QA側が圧縮ローカルenvelopeをJSON.parseし、`~NYAN-LZ1~` を解釈できなかった。固定元の `unpackLocalEnvelope` をQA表示・検証にも使用。
3. 初期ブラウザー試験：製品初期化前のDOM操作と非同期pollの前提に誤りがあり、開始判定が先走った。実player表示とcanvasの生成を待ち、読み取り専用QA診断値による同期predicateへ変更。
4. 中断再起動のプローブ：QA開発HTTPサーバーが受信BufferをチャンクごとにUTF-8化し、境界で圧縮データを破損させた。Bufferを全て連結してから一度だけ復号するよう修正。分割UTF-8送信の回帰試験を追加。製品の圧縮codecは変更していない。
5. canvas操作試験：方向ボタンが無効な場所や視点ナビゲーターを自動操作対象に含め、タイムアウトした。強制クリックや製品の当たり判定変更は行わず、DOM hit-testと有効状態を尊重する。合法ピース移動の広い自動探索は中止し、未検証として明示。自動UI試験は回転・選択・透視を対象にする。
6. 通常開始・再開をクラウドopt-in経路へ一律に通すと、未確認dirty保存が残る終了後に既存ガードが保護停止する。dirtyを消す修正やガード緩和はせず、通常プレイは製品既定の端末保存経路、三領域試験は既存opt-in経路という範囲を明示した。クラウド経路の通常プレイ自動復帰は合格扱いにしない。

7. 長い試験の終盤でQA保存ラッパーの全辞書再解析が負荷を増やし、UI操作がタイムアウトした。QA側だけに原文一致キャッシュを追加し、別contextの更新を毎回の原文比較で検出する。書込前にコピーし、native保存成功後だけキャッシュを更新する。外部更新の検出・quota失敗時の原本保持をVM境界試験で追加検証した。

中断した探索試験を合格として集計しない。初期失敗・中断の原記録は `results/initial-failure/` と `results/attempts.json` に保存。

## 隔離確認

- Native localStorageの物理キー、SDKの物理IDB・Web Locksは `mcp-product-qa:v1:` に限定。製品論理キーはQA辞書の中だけに置く。初期化試験でQA外のsentinelを保持。
- 外部サービス用のnative transportを提供しない。SDK v2には架空プロフィール・`.invalid` 模擬RESTだけを渡す。CSPは同一QA originだけを許可。ランキング・観戦の呼出試行は監査され、実送信は実装しない。
- 公開URL・クエリによる復旧解除、locationの偽装、製品mockフラグの設定なし。製品復旧ボタンは無効状態を維持する。
- ゲームiframeを終了してネイティブMAOU lockを取得し、API応答の適用前に送信前保存の原文とCAS照合する。模擬stateは一つのlocalStorage項目で保存し、API途中で終了しても最後に確定したsnapshotを保持する。
- 実UID、未知seed、未知キー、任意URLをAPIへ渡せない。サーバーはMemoryと固定製品コードだけを使い、実Firebaseを設定しない。実データ・ランキング・観戦・既存Vercelプロジェクトへの書き込みなし。

## 配備・未検証

Vercel APIへの通信は可能だが、認証トークン不足の403。配備接続を確認できず、**未配備／実機URL・deployment ID未発行**。`DEPLOY_HANDOFF.md` の新規QAプロジェクト配備だけをNEXUSへ引き継ぐ。

未検証：実配備先のfunction packaging・cold start・ヘッダー・URL到達性、iPhone Safariの製品統合操作、native touch pinch、合法ピース移動のCanvas経由自動確認、iPhoneの強制終了・OS再起動、クラウドopt-in経路で未確認保存が残った通常プレイの自動復帰、実Firebase／実ランキング／実観戦（禁止対象）。

端末保存で遊んだ後の三領域が自動同期済みであるとは主張しない。三領域一致はcoordinatorの復旧・新規挑戦確定時に検証し、その時点と実プレイ後の端末進捗を区別する。

NEXUSは配備後、`CEO_GUIDE.md` で実機再評価し、JSON・機種・OS版・日時を確認して次工程を判断する。
