'use client';

import { useEffect, useCallback, useState } from 'react';
import Script from 'next/script';

interface GoogleOneTapProps {
  onSuccess?: (user: {
    userId: string;
    email: string;
    name?: string;
    picture?: string;
  }) => void;
  onError?: (error: string) => void;
}

/**
 * Google One Tap ログインコンポーネント
 *
 * 使い方:
 * 1. Google Cloud ConsoleでクライアントIDを取得
 * 2. .env.localにNEXT_PUBLIC_GOOGLE_CLIENT_IDを設定
 * 3. このコンポーネントをページに配置
 */
export function GoogleOneTap({ onSuccess, onError }: GoogleOneTapProps) {
  const [isScriptLoaded, setIsScriptLoaded] = useState(false);

  const handleCredentialResponse = useCallback(
    async (response: any) => {
      try {
        // バックエンドにID Tokenを送信
        const res = await fetch('/api/auth/google', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            credential: response.credential,
          }),
        });

        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.error || 'Authentication failed');
        }

        // 成功コールバック
        if (onSuccess && data.user) {
          onSuccess(data.user);
        }

        // ページをリロードして認証状態を反映
        window.location.reload();
      } catch (error) {
        console.error('Authentication error:', error);
        if (onError) {
          onError(
            error instanceof Error ? error.message : 'Authentication failed'
          );
        }
      }
    },
    [onSuccess, onError]
  );

  useEffect(() => {
    if (!isScriptLoaded) return;

    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

    if (!clientId) {
      console.error('NEXT_PUBLIC_GOOGLE_CLIENT_ID is not set');
      if (onError) {
        onError('Google Client ID is not configured');
      }
      return;
    }

    // Google One Tap を初期化
    if (window.google?.accounts?.id) {
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: handleCredentialResponse,
        auto_select: false,
        cancel_on_tap_outside: true,
      });

      // One Tap プロンプトを表示
      window.google.accounts.id.prompt((notification: any) => {
        if (notification.isNotDisplayed()) {
          console.log('One Tap was not displayed:', notification.getNotDisplayedReason());
        } else if (notification.isSkippedMoment()) {
          console.log('One Tap was skipped:', notification.getSkippedReason());
        }
      });
    }
  }, [isScriptLoaded, handleCredentialResponse, onError]);

  return (
    <>
      <Script
        src="https://accounts.google.com/gsi/client"
        strategy="afterInteractive"
        onLoad={() => setIsScriptLoaded(true)}
      />
    </>
  );
}

/**
 * Google ログインボタンコンポーネント
 */
export function GoogleLoginButton({ onSuccess, onError }: GoogleOneTapProps) {
  const [isScriptLoaded, setIsScriptLoaded] = useState(false);

  const handleCredentialResponse = useCallback(
    async (response: any) => {
      try {
        const res = await fetch('/api/auth/google', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            credential: response.credential,
          }),
        });

        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.error || 'Authentication failed');
        }

        if (onSuccess && data.user) {
          onSuccess(data.user);
        }

        window.location.reload();
      } catch (error) {
        console.error('Authentication error:', error);
        if (onError) {
          onError(
            error instanceof Error ? error.message : 'Authentication failed'
          );
        }
      }
    },
    [onSuccess, onError]
  );

  useEffect(() => {
    if (!isScriptLoaded) return;

    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

    if (!clientId) {
      console.error('NEXT_PUBLIC_GOOGLE_CLIENT_ID is not set');
      if (onError) {
        onError('Google Client ID is not configured');
      }
      return;
    }

    if (window.google?.accounts?.id) {
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: handleCredentialResponse,
      });

      // ボタンをレンダリング
      window.google.accounts.id.renderButton(
        document.getElementById('googleSignInButton'),
        {
          theme: 'outline',
          size: 'large',
          text: 'signin_with',
          shape: 'rectangular',
          width: 250,
        }
      );
    }
  }, [isScriptLoaded, handleCredentialResponse, onError]);

  return (
    <>
      <Script
        src="https://accounts.google.com/gsi/client"
        strategy="afterInteractive"
        onLoad={() => setIsScriptLoaded(true)}
      />
      <div id="googleSignInButton" />
    </>
  );
}

// TypeScript型定義
declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: any) => void;
          prompt: (callback?: (notification: any) => void) => void;
          renderButton: (parent: HTMLElement | null, options: any) => void;
        };
      };
    };
  }
}
