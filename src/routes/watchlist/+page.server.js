import { fail, redirect } from '@sveltejs/kit';
import { ApiError } from '#lib/services/api.js';
import { WATCH_STATUSES, WatchlistApi } from '#lib/server/watchlist.js';
import { addAnime } from '#lib/server/watchlistActions.js';
import { safeRedirectPath } from '#lib/server/session.js';

const LOGIN_PATH = '/login?redirectTo=%2Fwatchlist';

/**
 * @param {unknown} value
 * @returns {value is import('#lib/server/watchlist.js').WatchStatus}
 */
function isStatus(value) {
    return typeof value === 'string' && /** @type {readonly string[]} */ (WATCH_STATUSES).includes(value);
}

/**
 * @param {App.Locals} locals
 * @param {string} [returnTo] Where to come back to after signing in.
 * @returns {string}
 */
function requireToken(locals, returnTo = LOGIN_PATH) {
    if (!locals.token) {
        redirect(303, returnTo);
    }

    return locals.token;
}

/**
 * @param {FormData} form
 * @returns {string | null} A numeric MAL id, or null if it looks wrong.
 */
function readMalId(form) {
    const value = form.get('malId');

    return typeof value === 'string' && /^\d{1,9}$/.test(value) ? value : null;
}

/**
 * Cards on other pages post here, so a signed-out visitor is sent to sign in
 * and then back to the page they were on. The referrer is only used if it is
 * a same-site path.
 *
 * @param {Request} request
 * @param {URL} url
 * @returns {string}
 */
function loginPathFor(request, url) {
    const referrer = request.headers.get('referer');

    if (!referrer) {
        return LOGIN_PATH;
    }

    try {
        const from = new URL(referrer);

        if (from.origin !== url.origin) {
            return LOGIN_PATH;
        }

        return `/login?redirectTo=${encodeURIComponent(safeRedirectPath(from.pathname + from.search))}`;
    } catch {
        return LOGIN_PATH;
    }
}

/** @type {import('./$types').PageServerLoad} */
export async function load({ locals, fetch }) {
    if (!locals.token) {
        redirect(303, LOGIN_PATH);
    }

    try {
        const response = await WatchlistApi.list(locals.token, '', { fetch });

        return { entries: response?.data ?? [], failed: false };
    } catch (err) {
        // An expired session goes back to sign-in. Anything else is shown
        // inline, so the page and its navigation still work.
        if (err instanceof ApiError && err.status === 401) {
            redirect(303, LOGIN_PATH);
        }

        return { entries: [], failed: true };
    }
}

/** @type {import('./$types').Actions} */
export const actions = {
    add: async ({ request, locals, url, fetch }) => {
        const token = requireToken(locals, loginPathFor(request, url));
        const form = await request.formData();
        const malId = readMalId(form);

        if (!malId) {
            return fail(400, { error: 'That anime isn’t valid.', malId: null });
        }

        try {
            await addAnime({ token, malId, fetch });
        } catch (err) {
            if (err instanceof ApiError) {
                if (err.status === 401) {
                    redirect(303, loginPathFor(request, url));
                }

                if (err.status === 404) {
                    return fail(404, { error: 'That anime no longer exists.', malId });
                }
            }

            return fail(502, { error: 'Couldn’t add this anime right now. Please try again.', malId });
        }

        return { success: true, malId };
    },

    update: async ({ request, locals, fetch }) => {
        const token = requireToken(locals);
        const form = await request.formData();
        const malId = readMalId(form);

        if (!malId) {
            return fail(400, { error: 'That entry isn’t valid.', malId: null });
        }

        /** @type {{ status?: import('#lib/server/watchlist.js').WatchStatus, progress?: number }} */
        const changes = {};

        const status = form.get('status');

        if (status !== null && status !== '') {
            if (!isStatus(status)) {
                return fail(400, { error: 'Choose a valid status.', malId });
            }

            changes.status = status;
        }

        const progress = form.get('progress');

        if (progress !== null && progress !== '') {
            if (typeof progress !== 'string' || !/^\d{1,5}$/.test(progress)) {
                return fail(400, { error: 'Enter a whole number of episodes.', malId });
            }

            changes.progress = Number(progress);
        }

        if (Object.keys(changes).length === 0) {
            return fail(400, { error: 'There’s nothing to change.', malId });
        }

        try {
            await WatchlistApi.update(token, malId, changes, { fetch });
        } catch (err) {
            if (err instanceof ApiError) {
                if (err.status === 401) {
                    redirect(303, LOGIN_PATH);
                }

                if (err.status === 400) {
                    return fail(400, {
                        error: 'That episode number is higher than this anime’s episode count.',
                        malId
                    });
                }

                if (err.status === 404) {
                    return fail(404, { error: 'This anime isn’t on your list any more.', malId });
                }
            }

            return fail(502, { error: 'Couldn’t save that change. Please try again.', malId });
        }

        return { success: true, malId };
    },

    remove: async ({ request, locals, fetch }) => {
        const token = requireToken(locals);
        const form = await request.formData();
        const malId = readMalId(form);

        if (!malId) {
            return fail(400, { error: 'That entry isn’t valid.', malId: null });
        }

        try {
            await WatchlistApi.remove(token, malId, { fetch });
        } catch (err) {
            if (err instanceof ApiError && err.status === 401) {
                redirect(303, LOGIN_PATH);
            }

            // Already gone counts as removed.
            if (!(err instanceof ApiError && err.status === 404)) {
                return fail(502, { error: 'Couldn’t remove this anime. Please try again.', malId });
            }
        }

        return { success: true, malId };
    }
};