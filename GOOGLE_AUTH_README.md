# Google One Tap 認証実装ガイド

このプロジェクトでは、Google Identity Services の One Tap ログインを使用した認証システムが実装されています。

## アーキテクチャ

```
フロントエンド (Google One Tap)
  → ID Token取得
  → API Route (/api/auth/google)
  → Google ID Token検証
  → JWT発行
  → Cookie保存
```

## セットアップ手順

### 1. Google Cloud Console でクライアントIDを取得

1. [Google Cloud Console](https://console.cloud.google.com/) にアクセス
2. プロジェクトを作成または選択
3. 「APIとサービス」→「認証情報」に移動
4. 「認証情報を作成」→「OAuth 2.0 クライアントID」を選択
5. アプリケーションの種類: 「ウェブアプリケーション」
6. 承認済みのJavaScript生成元に追加:
   - `http://localhost:3000` (開発環境)
   - `https://yourdomain.com` (本番環境)
7. クライアントIDをコピー

### 2. 環境変数を設定

`.env.local` ファイルを編集:

```bash
# Google OAuth 2.0設定
NEXT_PUBLIC_GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com

# JWT設定
JWT_SECRET=your-very-secure-random-secret-key-here
JWT_EXPIRES_IN=7d
```

**JWT_SECRETの生成方法:**
```bash
openssl rand -base64 32
```

### 3. 依存パッケージの確認

既にインストール済み:
- `google-auth-library` - Google ID Token検証用
- `jsonwebtoken` - JWT発行・検証用
- `cookie` - Cookie処理用
- `@types/jsonwebtoken`
- `@types/cookie`

## 使用方法

### 方法1: One Tap プロンプト（自動表示）

ページにアクセスすると自動的にGoogle One Tapプロンプトが表示されます。

```tsx
import { GoogleOneTap } from '@/components/google-one-tap';

export default function Page() {
  return (
    <div>
      <h1>ログインページ</h1>
      <GoogleOneTap
        onSuccess={(user) => {
          console.log('ログイン成功:', user);
        }}
        onError={(error) => {
          console.error('ログイン失敗:', error);
        }}
      />
    </div>
  );
}
```

### 方法2: ログインボタン

明示的なボタンを配置する場合:

```tsx
import { GoogleLoginButton } from '@/components/google-one-tap';

export default function LoginPage() {
  return (
    <div>
      <h1>ログイン</h1>
      <GoogleLoginButton
        onSuccess={(user) => {
          console.log('ログイン成功:', user);
        }}
        onError={(error) => {
          console.error('ログイン失敗:', error);
        }}
      />
    </div>
  );
}
```

### サーバーサイドで認証状態を確認

```tsx
import { getAuthUser } from '@/lib/auth';

export default async function ProtectedPage() {
  const user = await getAuthUser();

  if (!user) {
    redirect('/login');
  }

  return (
    <div>
      <h1>保護されたページ</h1>
      <p>ようこそ、{user.name}さん</p>
      <p>メールアドレス: {user.email}</p>
    </div>
  );
}
```

### ログアウト実装

```tsx
'use client';

export function LogoutButton() {
  const handleLogout = async () => {
    try {
      const response = await fetch('/api/auth/logout', {
        method: 'POST',
      });

      if (response.ok) {
        window.location.href = '/';
      }
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  return (
    <button onClick={handleLogout}>
      ログアウト
    </button>
  );
}
```

## API エンドポイント

### POST /api/auth/google

Google One TapからのID Tokenを検証してJWTを発行します。

**リクエスト:**
```json
{
  "credential": "eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**レスポンス（成功）:**
```json
{
  "success": true,
  "user": {
    "userId": "1234567890",
    "email": "user@example.com",
    "name": "山田太郎",
    "picture": "https://..."
  }
}
```

**Cookie:** `auth_token` にJWTトークンが設定されます

### POST /api/auth/logout

ログアウト処理を行い、認証Cookieを削除します。

**レスポンス:**
```json
{
  "success": true,
  "message": "Logged out successfully"
}
```

## ファイル構成

```
├── app/
│   └── api/
│       └── auth/
│           ├── google/
│           │   └── route.ts          # Google認証API
│           └── logout/
│               └── route.ts          # ログアウトAPI
├── components/
│   └── google-one-tap.tsx           # Google One Tapコンポーネント
├── lib/
│   └── auth.ts                      # JWT検証ユーティリティ
└── .env.local                       # 環境変数
```

## セキュリティ考慮事項

1. **JWT_SECRET**: 本番環境では強力なランダム文字列を使用
2. **HTTPS**: 本番環境では必ずHTTPSを使用
3. **Cookie設定**:
   - `httpOnly: true` - JavaScriptからアクセス不可
   - `secure: true` - HTTPS経由のみ（本番環境）
   - `sameSite: 'lax'` - CSRF対策
4. **トークン有効期限**: デフォルト7日間（環境変数で調整可能）

## トラブルシューティング

### One Tapが表示されない

1. `NEXT_PUBLIC_GOOGLE_CLIENT_ID`が正しく設定されているか確認
2. Google Cloud Consoleで承認済みJavaScript生成元が正しいか確認
3. ブラウザのコンソールでエラーを確認

### 認証エラーが発生する

1. クライアントIDが正しいか確認
2. `JWT_SECRET`が設定されているか確認
3. サーバーログを確認

### Cookieが保存されない

1. ブラウザのCookie設定を確認
2. 開発環境では`secure: false`になっているか確認
3. ブラウザの開発者ツールでCookieを確認

## 参考リンク

- [Google Identity Services](https://developers.google.com/identity/gsi/web)
- [Google One Tap](https://developers.google.com/identity/gsi/web/guides/overview)
- [Next.js API Routes](https://nextjs.org/docs/app/building-your-application/routing/route-handlers)
