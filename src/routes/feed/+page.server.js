import { redirect } from '@sveltejs/kit';
import { ApiError } from '#lib/services/api.js';
import { SocialApi } from '#lib/server/social.js';

const LOGIN_PATH = '/login?redirectTo=%2Ffeed';
const MAX_PAGE = 500;
const MIN_SEARCH_LENGTH = 2;
const MAX_SEARCH_LENGTH = 50;

/** @type {import('./$types').PageServerLoad} */
export async function load({ locals, fetch, url }) {
    if (!locals.token || !locals.user) {
        redirect(303, LOGIN_PATH);
    }

    const requested = Number.parseInt(url.searchParams.get('page') ?? '1', 10);
    const page = Number.isInteger(requested) ? Math.min(Math.max(1, requested), MAX_PAGE) : 1;

    const find = (url.searchParams.get('find') ?? '').trim().slice(0, MAX_SEARCH_LENGTH);
    const searching = find.length >= MIN_SEARCH_LENGTH;

    // Neither request touches the anime provider, so they cost no upstream calls.
    const [feedResult, peopleResult] = await Promise.allSettled([
        SocialApi.feed(locals.token, page, { fetch }),
        searching ? SocialApi.searchUsers(find, locals.token, { fetch }) : Promise.resolve(null)
    ]);

    // An expired session goes back to sign-in. Anything else is shown on the page.
    if (
        feedResult.status === 'rejected' &&
        feedResult.reason instanceof ApiError &&
        feedResult.reason.status === 401
    ) {
        redirect(303, LOGIN_PATH);
    }

    const username = locals.user.username;

    return {
        page,
        items: feedResult.status === 'fulfilled' ? (feedResult.value?.data ?? []) : [],
        hasMore: feedResult.status === 'fulfilled' ? Boolean(feedResult.value?.hasMore) : false,
        failed: feedResult.status === 'rejected',
        find,
        searching,
        people:
            peopleResult.status === 'fulfilled' && peopleResult.value
                ? peopleResult.value.data.filter((/** @type {{ username: string }} */ user) => user.username !== username)
                : [],
        peopleFailed: peopleResult.status === 'rejected'
    };
}