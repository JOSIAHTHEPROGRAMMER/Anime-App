export const AUTH_COOKIE = 'wgw_session';

// Matches the backend's 7-day JWT expiry.
const MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

/**
 * @param {import('@sveltejs/kit').Cookies} cookies
 * @param {string} token
 */
export function setSessionCookie(cookies, token) {
    // `secure` is left to SvelteKit's default: on, except for http://localhost.
    cookies.set(AUTH_COOKIE, token, {
        path: '/',
        httpOnly: true,
        sameSite: 'lax',
        maxAge: MAX_AGE_SECONDS
    });
}

/** @param {import('@sveltejs/kit').Cookies} cookies */
export function clearSessionCookie(cookies) {
    cookies.delete(AUTH_COOKIE, { path: '/' });
}

/**
 * Only allows same-site relative paths, so ?redirectTo= can't bounce users off-site.
 *
 * @param {unknown} value
 * @param {string} [fallback]
 * @returns {string}
 */
export function safeRedirectPath(value, fallback = '/') {
    if (
        typeof value !== 'string' ||
        !value.startsWith('/') ||
        value.startsWith('//') ||
        value.startsWith('/\\')
    ) {
        return fallback;
    }

    return value;
}