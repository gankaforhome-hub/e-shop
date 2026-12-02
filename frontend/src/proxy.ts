import { type NextRequest, NextResponse } from 'next/server';

import createMiddleware from 'next-intl/middleware';

import { refreshSessionRequest } from '@/shared/api/auth-api';
import { routes } from '@/shared/config/routes';
import { locales, routing } from '@/shared/i18n/routing';
import {
  ACCESS_TOKEN_COOKIE,
  getSessionCookies,
  REFRESH_TOKEN_COOKIE,
} from '@/shared/lib/session';

const handleI18nRouting = createMiddleware(routing);

/** `/account` and its sections, with an optional locale prefix: [, prefix, account path]. */
const ACCOUNT_PATH = new RegExp(
  `^(/(?:${locales.join('|')}))?(/account(?:/.*)?)$`,
);

//with geo
// export default function proxy(request: NextRequest) {
//   const { pathname } = request.nextUrl;

//   const geoCountry =
//     request.headers.get('cf-ipcountry')?.toLowerCase() || // Cloudflare
//     request.headers.get('x-geo-country')?.toLowerCase() || // Nginx / Custom Proxy
//     request.headers.get('x-country-code')?.toLowerCase() || // Fastly / AWS / DigitalOcean
//     request.headers.get('x-vercel-ip-country')?.toLowerCase() || // Vercel
//     'ua';

//   if (pathname === '/ua' || pathname.startsWith('/ua/')) {
//     const newPathname = pathname.replace(/^\/ua(\/|$)/, '/uk$1');
//     const url = request.nextUrl.clone();
//     url.pathname = newPathname;

//     const redirectResponse = NextResponse.redirect(url, 301);
//     redirectResponse.cookies.set('user-country', geoCountry, {
//       path: '/',
//       maxAge: 60 * 60 * 24 * 30, // 30 днів
//       sameSite: 'lax',
//     });
//     return redirectResponse;
//   }

//   const response = handleI18nRouting(request);

//   const currentCookie = request.cookies.get('user-country')?.value;
//   if (currentCookie !== geoCountry) {
//     response.cookies.set('user-country', geoCountry, {
//       path: '/',
//       maxAge: 60 * 60 * 24 * 30,
//       sameSite: 'lax',
//     });
//   }

//   return response;
// }

export default async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Accurate interceptor for /ua та /ua/...
  if (pathname === '/ua' || pathname.startsWith('/ua/')) {
    // Replaces only the independent segment /ua
    const newPathname = pathname.replace(/^\/ua(\/|$)/, '/uk$1');
    const url = request.nextUrl.clone();
    url.pathname = newPathname;
    // 301 Permanent Redirect для SEO (Google will understand the redirect to /uk)
    return NextResponse.redirect(url, 301);
  }

  // Customer session: the access token expired but the refresh token is there, so renew it
  // silently. Visitors without a session never reach the API from here.
  const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;
  const hasAccessToken = request.cookies.has(ACCESS_TOKEN_COOKIE);

  // A guest (no session cookies at all) goes to sign-in before the account page renders, so
  // its static shell (section nav) never flashes. `AccountGuard` still checks real sessions.
  if (!refreshToken && !hasAccessToken) {
    const account = ACCOUNT_PATH.exec(pathname);
    if (account) {
      const [, localePrefix = '', accountPath = routes.account] = account;
      return NextResponse.redirect(
        new URL(
          `${localePrefix}${routes.signInReturn(accountPath)}`,
          request.url,
        ),
      );
    }
  }

  if (!refreshToken || hasAccessToken) {
    return handleI18nRouting(request);
  }

  const result = await refreshSessionRequest(refreshToken);
  if (result.ok) {
    const cookies = getSessionCookies(result.data);
    // This render must see the new token too, not only the next request
    cookies.forEach(({ name, value }) => request.cookies.set(name, value));

    const response = handleI18nRouting(request);
    cookies.forEach(cookie => response.cookies.set(cookie));
    return response;
  }

  const response = handleI18nRouting(request);
  // A rejected token is gone for good; keep it when the API was only unreachable
  if (result.status === 401) {
    response.cookies.delete(REFRESH_TOKEN_COOKIE);
  }
  return response;
}

export const config = {
  matcher: [
    '/((?!api|trpc|_next/static|_next/image|_vercel|favicon.ico|.*\\..*).*)',
  ],
};
