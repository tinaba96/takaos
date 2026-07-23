# takaos - Vocabulary Learning OS

Claude Codeを頭脳として使い、単語を「対話 → 理解 → 記憶 → 復習」に変換するローカル学習システム。

## 仕組み

```
あなた ←→ Claude Code（対話・説明・採点）
              ↓
         vocab CLI（データ永続化）
              ↓
         ~/.takaos/vocab.jsonl（ローカル記憶）
              ↓
         SM-2 忘却曲線エンジン（復習スケジューリング）
```

- **辞書ではない** — 対話して理解を深める
- **AIチャットでもない** — 学習が自動的に構造化される
- **Ankiの進化版** — Claude Codeが説明・出題・採点まで全部やる

## セットアップ

### 前提条件

- [Node.js](https://nodejs.org/) v18 以上（npm 同梱）
- [Claude Code](https://claude.com/claude-code)（対話・出題・採点の頭脳として使用）

### インストール

```bash
git clone git@github.com:tinaba96/takaos.git
cd takaos
npm install
npm run build
npm link        # `vocab` コマンドをグローバルに登録
```

動作確認：

```bash
vocab status
# => {"total":0,"due":0,"mastered":0} のようなJSONが出ればOK
```

### 学習を始める

リポジトリのディレクトリで Claude Code を起動するだけ：

```bash
cd takaos
claude
```

リポジトリ内の `CLAUDE.md` が学習ワークフロー（説明 → 保存 → 出題 → 採点 → スコア更新）の指示書になっており、Claude Code が自動で読み込む。

学習データは各ユーザーのホームディレクトリ（`~/.takaos/vocab.jsonl`）に保存されるため、リポジトリには含まれない。自分の単語帳は自分のマシンだけに残る。

### アンインストール

```bash
npm unlink -g takaos   # vocab コマンドを解除
rm -rf ~/.takaos       # 学習データも消す場合
```

## 使い方

### 学習

Claude Codeに単語を聞くだけ：

> 「flinchってどういう意味？」
> 「resilientのニュアンスを教えて」

対話して納得したら、Claude Codeが自動で保存する。

### テスト

> 「テストして」

Claude Codeが忘却曲線ベースで復習対象を選び、出題・採点・スコア更新まで行う。

### データ確認

```bash
vocab list                    # 全単語一覧
vocab list --json             # JSON出力
vocab list -s next_review     # 復習日順
vocab status                  # 統計
vocab show <term>             # 単語詳細
vocab due                     # 復習対象をJSON出力
```

## vocab CLI リファレンス

| コマンド | 説明 |
|---------|------|
| `vocab add <term> -m <meaning> [-s score] [-e examples] [-n nuance] [-y synonyms]` | 単語を追加・更新 |
| `vocab show <term>` | 単語の詳細を表示 |
| `vocab due [-n limit]` | 復習対象を取得（JSON） |
| `vocab update <term> -q <quality>` | SM-2スコアを更新（0-5） |
| `vocab update <term> -s <score>` | 重要度を変更（1-5） |
| `vocab remove <term>` | 習得済み単語を削除 |
| `vocab list [-s field] [--json]` | 全単語一覧 |
| `vocab status` | 統計情報 |

### SM-2 品質スケール（-q）

| 値 | 意味 |
|----|------|
| 0 | 全く分からない |
| 1 | 不正解だが、答えを見て思い出した |
| 2 | 不正解だが、もう少しで出てきそうだった |
| 3 | 正解、ただし時間がかかった |
| 4 | 正解、少し迷った |
| 5 | 完璧、即答 |

## データ形式

`~/.takaos/vocab.jsonl` に操作ログ（append-only）形式で保存。並列セッションからの同時書き込みに対応。

```jsonl
{"op":"add","term":"flinch","meaning":"ひるむ","score":4,...}
{"op":"update","term":"flinch","score":5,"updated_at":"..."}
{"op":"remove","term":"flinch","updated_at":"..."}
```

- **書き込み**: 1行 append（OSレベルでアトミック）
- **読み込み**: 全行を上から再生して最新状態を構築
- **コンパクション**: 行数がエントリ数の2倍を超えたら自動で最終状態だけに圧縮（ロックファイルで排他制御）
- **後方互換**: `op` フィールドがない旧形式の行も `add` として扱う

## 技術スタック

- TypeScript / Node.js
- JSONL append-only log（イベントソーシング）
- SM-2（間隔反復アルゴリズム）
