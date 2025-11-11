import { NextRequest, NextResponse } from 'next/server';
import { OAuth2Client } from 'google-auth-library';
import { generateToken, getCookieName, getCookieOptions } from '@/lib/auth';

const client = new OAuth2Client(process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID);

/**
 * Google One TapからのID Tokenを検証してJWTを発行
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { credential } = body;

    if (!credential) {
      return NextResponse.json(
        { error: 'ID token is required' },
        { status: 400 }
      );
    }

    // Google ID Tokenを検証
    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();

    if (!payload) {
      return NextResponse.json(
        { error: 'Invalid token payload' },
        { status: 401 }
      );
    }

    const { sub: userId, email, name, picture } = payload;

    if (!email) {
      return NextResponse.json(
        { error: 'Email not found in token' },
        { status: 401 }
      );
    }

    // JWTトークンを生成
    const jwtToken = generateToken({
      userId,
      email,
      name,
      picture,
    });

    // レスポンスを作成してCookieをセット
    const response = NextResponse.json(
      {
        success: true,
        user: {
          userId,
          email,
          name,
          picture,
        },
      },
      { status: 200 }
    );

    // CookieにJWTトークンを設定
    response.cookies.set(getCookieName(), jwtToken, getCookieOptions());

    return response;
  } catch (error) {
    console.error('Google authentication error:', error);
    return NextResponse.json(
      { error: 'Authentication failed' },
      { status: 500 }
    );
  }
}
