import { fail, redirect } from '@sveltejs/kit';
import { ApiError } from '#lib/services/api.js';
import { RecommendationsApi } from '#lib/server/recommendations.js';

const LOGIN_PATH = '/login?redirectTo=%2Frecommendations';
const PAGE_LIMIT = 10;

/** @type {import('./$types').PageServerLoad} */
export async function load({ locals, fetch }) {
    if (!locals.token) {
        redirect(303, LOGIN_PATH);
    }

    try {
        const response = await RecommendationsApi.forUser(locals.token, PAGE_LIMIT, { fetch });

        return {
            items: response?.data ?? [],
            // ok | empty-list | no-matches, straight from the backend.
            state: response?.status ?? 'no-matches'
        };
    } catch (err) {
        // An expired session goes back to sign-in. Anything else is shown on the
        // page, so a slow or failing AI never takes the whole site down.
        if (err instanceof ApiError && err.status === 401) {
            redirect(303, LOGIN_PATH);
        }

        return { items: [], state: 'failed' };
    }
}

/**
 * Reads the MAL id from the form. Only digits get through, so nothing
 * unexpected reaches the backend.
 *
 * @param {FormData} form
 * @returns {string | null}
 */
function readMalId(form) {
    const value = form.get('malId');

    return typeof value === 'string' && /^\d{1,9}$/.test(value) && Number(value) >= 1 ? value : null;
}

/**
 * Both actions share one shape: validate, call the backend, and answer with a
 * fixed message so backend wording never reaches the page.
 *
 * @param {'dismiss' | 'restore'} kind
 * @returns {import('./$types').Action}
 */
function change(kind) {
    return async ({ request, locals, fetch }) => {
        if (!locals.token) {
            redirect(303, LOGIN_PATH);
        }

        const malId = readMalId(await request.formData());

        if (malId === null) {
            return fail(400, { error: 'That anime isn’t valid.' });
        }

        try {
            if (kind === 'dismiss') {
                await RecommendationsApi.dismiss(locals.token, malId, { fetch });
            } else {
                await RecommendationsApi.restore(locals.token, malId, { fetch });
            }
        } catch (err) {
            if (err instanceof ApiError && err.status === 401) {
                redirect(303, LOGIN_PATH);
            }

            return fail(502, { error: 'Couldn’t update that. Please try again.' });
        }

        // The id is echoed back so the page can offer Undo for exactly this one.
        return { success: true, kind, malId };
    };
}

/** @type {import('./$types').Actions} */
export const actions = {
    dismiss: change('dismiss'),
    restore: change('restore')
};