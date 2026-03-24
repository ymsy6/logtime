# LogTime

![Screenshot](./assets/image.png)

Vite + React + Express + SQLite (better-sqlite3) で構築された、**ローカル環境専用**の学習時間計測ツール。
PC上のローカルDBに直接データを保存し、自分だけの学習ログを管理します。

## Quick Start

1. **セットアップ（初回のみ）**:
   ```bash
   npm install
   npm run init
   ```
2. **起動**:
   ```bash
   npm start
   ```
3. **アクセス**:
   ブラウザで [http://localhost:5173](http://localhost:5173) を開いてください。
   ※ポート番号などは `.env` ファイルで適宜カスタマイズ可能です。

---

## 特徴

- Real Persistence: PC上の data/database.sqlite ファイルに直接保存。
- Minimal Design: 余計な装飾を削ぎ落とした、白のミニマルデザイン。
- Study Session Logic: 開始中のセッションは1つのみ許可。重複開始はできません。


---

## 開発者向け情報

- **データベース設計**: [src/schema.ts](src/schema.ts) を参照してください。DBスキーマに合わせて手動更新し、型チェックで不整合を検知する運用にしています。
- **AIエージェント・開発ガイドライン**: [AGENTS.md](AGENTS.md) を参照してください。
- **技術スタック**:
  - Backend: Express, better-sqlite3
  - Frontend: Vite, React, TypeScript
