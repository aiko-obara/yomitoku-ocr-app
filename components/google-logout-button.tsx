'use client';

import { Button } from "./ui/button";

/**
 * Google認証用のログアウトボタン
 */
export function GoogleLogoutButton() {
  const handleLogout = async () => {
    try {
      const response = await fetch('/api/auth/logout', {
        method: 'POST',
      });

      if (response.ok) {
        // ログアウト成功したらホームページにリダイレクト
        window.location.href = '/';
      } else {
        console.error('Logout failed');
      }
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  return (
    <Button onClick={handleLogout} size="sm" variant="outline">
      ログアウト
    </Button>
  );
}
