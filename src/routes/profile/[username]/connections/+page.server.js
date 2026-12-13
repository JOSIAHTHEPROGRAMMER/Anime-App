import { error } from '@sveltejs/kit';
import { ApiError } from '#lib/services/api.js';
import { ProfileApi } from '#lib/server/profile.js';
import { SocialApi } from '#lib/server/social.js';

const MAX_USERNAME_LENGTH = 100;
// Matches the backend's page limit, which answers 400 beyond it.
const MAX_PAGE = 500;
const TABS = ['followers', 'following'];

/** @type {import('./$types').PageServerLoad} */
export async function load({ params, url, fetch }) {
    const username = params.username;

    if (!username || username.length > MAX_USERNAME_LENGTH) {
        error(404, 'User not found');
    }

    // The list endpoints take the user's id, which the profile carries.
    let profile;

    try {
        profile = (await ProfileApi.get(username, null, { fetch }))?.data;
    } catch (err) {
        if (err instanceof ApiError && err.status === 404) {
            error(404, 'User not found');
        }

        error(502, 'Unable to load this profile right now.');
    }

    if (!profile) {
        error(502, 'Unable to load this profile right now.');
    }

    const requested = url.searchParams.get('tab') ?? '';
    const tab = TABS.includes(requested) ? requested : 'followers';

    const requestedPage = Number.parseInt(url.searchParams.get('page') ?? '1', 10) || 1;
    const page = Math.min(Math.max(1, requestedPage), MAX_PAGE);

    let people = /** @type {import('#lib/server/social.js').UserSummary[]} */ ([]);
    let hasMore = false;
    let failed = false;

    try {
        const response =
            tab === 'following'
                ? await SocialApi.following(profile._id, page, { fetch })
                : await SocialApi.followers(profile._id, page, { fetch });

        people = response?.data ?? [];
        hasMore = response?.hasMore === true;
    } catch {
        // The profile still renders, with a message where the list would be.
        failed = true;
    }

    return {
        username: profile.username,
        avatarUrl: profile.avatarUrl,
        counts: { followers: profile.followersCount, following: profile.followingCount },
        tab,
        page,
        people,
        hasMore,
        failed
    };
}