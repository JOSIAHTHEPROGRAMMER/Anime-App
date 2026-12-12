import { ApiError } from '#lib/services/api.js';
import { AuthApi } from '#lib/services/auth.js';
import { AUTH_COOKIE, clearSessionCookie } from '#lib/server/session.js';

/** @type {import('@sveltejs/kit/hooks').Handle} */
export const handle = async ({ event, resolve }) => {
    event.locals.user = null;
    event.locals.token = null;

    const token = event.cookies.get(AUTH_COOKIE);

    if (token) {
        try {
            const { user } = await AuthApi.me({ token, fetch: event.fetch });

            event.locals.user = user;
            event.locals.token = token;
        } catch (err) {
            // An expired or invalid token ends the session. If the backend is just
            // unreachable, the user is treated as signed out for this request only.
            if (err instanceof ApiError && err.status === 401) {
                clearSessionCookie(event.cookies);
            }
        }
    }

    return resolve(event);
}