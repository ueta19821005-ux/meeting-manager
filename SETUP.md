# セットアップガイド

## 1. Firebase のセットアップ

### 1-1. プロジェクト作成
1. https://console.firebase.google.com/ にアクセス（Googleアカウントでログイン）
2. 「プロジェクトを追加」→ プロジェクト名を入力 → 作成

### 1-2. Firestore 有効化
1. 左メニュー「Firestore Database」→「データベースを作成」
2. 「本番環境モードで開始」→ ロケーション「asia-northeast1（東京）」→ 有効にする

### 1-3. Firestore セキュリティルール
Firestore コンソール → ルール → 以下に変更して「公開」:
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if true; // 開発用。本番では認証を追加
    }
  }
}
```

### 1-4. アプリ登録・設定値取得
1. プロジェクト設定（歯車アイコン）→「アプリを追加」→ Web (`</>`)
2. アプリ名を入力 → 登録
3. 表示される `firebaseConfig` の値をコピー

### 1-5. .env.local に設定
```
NEXT_PUBLIC_FIREBASE_API_KEY=コピーした値
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=コピーした値
NEXT_PUBLIC_FIREBASE_PROJECT_ID=コピーした値
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=コピーした値
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=コピーした値
NEXT_PUBLIC_FIREBASE_APP_ID=コピーした値
```

---

## 2. Gemini API キーの取得

1. https://aistudio.google.com/ にアクセス（Googleアカウントでログイン）
2. 「Get API key」→「APIキーを作成」
3. 取得したキーを `.env.local` に設定:
```
GEMINI_API_KEY=取得したキー
```

---

## 3. ローカル起動

```bash
npm install
npm run dev
```
→ http://localhost:3000 を開く

---

## 4. Vercel へのデプロイ（チーム共有）

1. https://vercel.com にアクセス（GitHubアカウントで登録）
2. 「New Project」→ このフォルダを GitHub にプッシュして連携
3. 環境変数（`.env.local` の内容）を Vercel のプロジェクト設定で登録
4. デプロイ → 発行されたURLをチームに共有

チームメンバーはURLにアクセスするだけで使えます。
