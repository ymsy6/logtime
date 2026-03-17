# LogTime

Vite + React + Express + SQLite (better-sqlite3) で構築された学習時間計測ツール。
StudyRecord オブジェクトにより開始時刻と終了時刻を管理します。

## 特徴

- Real Persistence: PC上の data/database.sqlite ファイルに直接保存。
- Minimal Design: 余計な装飾を削ぎ落とした、白のミニマルデザイン。
- Study Session Logic: 開始中のセッションは1つのみ許可。重複開始はできません。

## マイグレーションルール

本プロジェクトでは、データベースの変更を以下のルールに従って管理します。

### ディレクトリ構成

- `migration/to_be_migrated/`: 未適用のマイグレーションファイル（`yymmddhhmm_xxxx.sql` 形式）を配置します。
- `migration/migrated/`: 適用済みのマイグレーションファイルが自動的に移動・蓄積されます。

### 実行ルール

1. **実行コマンド**: `npm run migrate`
2. **原子性 (Atomicity)**: 各SQLファイルは「完全に実行される」か「一切実行されない」かのどちらかです。ファイル単位でトランザクションが張られます。
3. **成功時の処理**: 実行に成功したファイルは、`to_be_migrated/` から `migrated/` ディレクトリへ移動されます。

### 初期化プロセス

`npm run db:init` は、「基本構成の作成」＋「`migration/migrated/` にある全SQLファイルの直列実行」として動作します。実行後、**レコードは全て空になりますが、スキーマ（テーブル構造）はアプリケーションを即座に動かせる最新の状態**になります。

## データベース設計

### テーブル: `study_records`

学習セッションの記録を管理します。

| カラム名 | 型 | 説明 |
| :--- | :--- | :--- |
| `id` | INTEGER | プライマリキー（自動インクリメント） |
| `started_at` | DATETIME | セッション開始時刻（ISO 8601形式） |
| `ended_at` | DATETIME | セッション終了時刻（ISO 8601形式）。計測中は NULL |

## セットアップ

### 1. 依存関係のインストール

```bash
npm install
```

### 2. サーバーとフロントエンドの起動

ターミナルを2つ開いて、それぞれ以下を実行してください。

**ターミナル 1 (API Server):**
```bash
npm run server
```

**ターミナル 2 (Frontend):**
```bash
npm run dev
```

### 3. (任意) データベースの初期化

テーブルを再作成してデータをリセットしたい場合は以下を実行してください。
※サーバーを停止してから実行する必要があります。

```bash
npm run db:init
```

## 主要構成

- server.js: SQLite 操作を代行する Express サーバー (Port: 3001)
- src/App.tsx: API 経由でデータを読み書きする React UI (Timer & History)
- data/database.sqlite: データベースファイル
- scripts/init_db.js: データベース初期化スクリプト
