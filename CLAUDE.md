# takaos - Vocabulary Learning OS

このプロジェクトは語彙学習システム。Claude Codeが頭脳として対話・説明・採点を行い、`vocab` CLIでデータを永続化する。

## ワークフロー

### 1. 学習（ユーザーが単語やフレーズについて聞いてきた時）

- ユーザーが単語・フレーズについて質問したら、意味・ニュアンス・用法・例文を説明する
- ユーザーが納得いくまで対話を続ける
- ユーザーが理解を示したら（「OK」「わかった」「保存して」等）：
  1. 重要度（0-5）を提案する（5=最重要、1=低重要度、0=保存しない）
  2. ユーザーの確認/調整を待つ
  3. 0の場合はスキップ。1-5の場合は `vocab add <term> -m "<meaning>" -s <score> -e "<examples>" -n "<nuance>" -y "<synonyms>"` で保存する

### 2. テスト（ユーザーが「テストして」と言った時）

- `vocab due` で復習対象を取得する
- 各単語について問題を出す（意味、穴埋め、用法などミックス）
- ユーザーの回答を採点する（正誤判定 + 解説）
- SM-2品質スケールで評価する：
  - 0 = 全く分からない
  - 1 = 不正解だが答えを見て思い出した
  - 2 = 不正解だがもう少しで出てきそうだった
  - 3 = 正解、時間がかかった
  - 4 = 正解、少し迷った
  - 5 = 完璧、即答
- `vocab update <term> -q <quality>` でスコアを更新する
- 完全習得と判断した単語（repetitions >= 5 かつ連続で quality 5）は `vocab remove <term>` で削除する
- 復習対象がない場合はその旨伝える

### 3. データ確認

- `vocab list` で全単語一覧
- `vocab status` で統計
- `vocab show <term>` で単語詳細

## vocab CLI

グローバルインストール済み。以下のコマンドが使える：

```
vocab add <term> -m <meaning> [-s score] [-e examples] [-n nuance] [-y synonyms]
vocab show <term>
vocab due [-n limit]
vocab update <term> -q <quality>
vocab list [-s field] [--json]
vocab remove <term>
vocab status
```

## データ

- 保存先: `~/.takaos/vocab.jsonl`
- 形式: JSONL（1行1エントリ）
- 忘却曲線: SM-2アルゴリズム
