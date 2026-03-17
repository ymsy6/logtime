# LogTime

Vite + React + Express + SQLite (better-sqlite3) で構築された学習時間計測ツール。
StudyRecord オブジェクトにより開始時刻と終了時刻を管理します。

## 特徴

- Real Persistence: PC上の data/database.sqlite ファイルに直接保存。
- Minimal Design: 余計な装飾を削ぎ落とした、白のミニマルデザイン。
- Study Session Logic: 開始中のセッションは1つのみ許可。重複開始はできません。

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
