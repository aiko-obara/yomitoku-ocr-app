import { getAuthUser } from "@/lib/auth";
import { GoogleLogoutButton } from "./google-logout-button";
import { GoogleLoginButton } from "./google-one-tap";

/**
 * Google認証用のヘッダーボタン
 * ログイン状態によってボタンを切り替えます
 */
export async function GoogleAuthButton() {
  const user = await getAuthUser();

  if (user) {
    return (
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          {user.picture && (
            <img
              src={user.picture}
              alt={user.name || user.email}
              className="w-8 h-8 rounded-full"
            />
          )}
          <span className="text-sm">
            {user.name || user.email}
          </span>
        </div>
        <GoogleLogoutButton />
      </div>
    );
  }

  return (
    <div className="flex gap-2">
      <GoogleLoginButton />
    </div>
  );
}
