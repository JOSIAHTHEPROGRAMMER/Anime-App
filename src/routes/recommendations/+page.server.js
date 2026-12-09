import { redirect } from '@sveltejs/kit';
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