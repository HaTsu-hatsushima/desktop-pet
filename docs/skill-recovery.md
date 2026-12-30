# desktop-pet-maker スキルの保管と復旧

このスキルは、実働版と復旧用コピーの二重管理です。Codexが普段使うのは `C:\Users\sweet\.codex\skills\desktop-pet-maker` の実働版です。リポジトリ内の [復旧用コピー](../skills/desktop-pet-maker/SKILL.md) は、実働版を失ったときに復元するためのものです。

通常の更新では、まず実働フォルダー全体の控えを `C:\Users\sweet\.codex\skill-backups\desktop-pet-maker` 配下の日時別フォルダーなど、スキル探索対象外に取ります。実働版を修正して `skill-creator` の `python -X utf8 <skill-creator>/scripts/quick_validate.py <実働スキルのパス>` で形式を確認したあと、`SKILL.md` と同梱ファイルを復旧用フォルダーに同期します。両方の相対パスとファイルのSHA-256を照合してください。

実働版を作り直す場合は、このリポジトリの `skills/desktop-pet-maker` フォルダー全体をCodexのスキルディレクトリへ復元します。すでに実働版が存在する場合は、その控えを先に取ります。復旧用コピーにはT3 Codeのトークン、通知履歴、稼働中のstatusキューを含めません。T3 Codeとの接続を再設定する場合は、[Mioの自動通知設定](automatic-notifications.md)を参照してください。
