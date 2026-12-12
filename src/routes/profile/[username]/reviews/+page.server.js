import { error } from '@sveltejs/kit';
import { ApiError } from '#lib/services/api.js';
import { ProfileApi } from '#lib/server/profile.js';
import { ReviewsApi } from '#lib/server/reviews.js';

const MAX_USERNAME_LENGTH = 100;
const MAX_PAGE = 500;

/** @type {import('./$types').PageServerLoad} */
export async function load({ params, url, locals, fetch }) {
    const username = params.username;

    if (!username || username.length > MAX_USERNAME_LENGTH) {
        error(404, 'User not found');
    }

    const requested = Number.parseInt(url.searchParams.get('page') ?? '1', 10);
    const page = Number.isInteger(requested) ? Math.min(Math.max(1, requested), MAX_PAGE) : 1;

    // The profile gives us the 404 and the total. The reviews are a second call.
    let profile;

    try {
        profile = (await ProfileApi.get(username, locals.token, { fetch }))?.data;
    } catch (err) {
        if (err instanceof ApiError && err.status === 404) {
            error(404, 'User not found');
        }

        error(502, 'Unable to load this profile right now.');
    }

    if (!profile) {
        error(502, 'Unable to load this profile right now.');
    }

    let reviews = /** @type {import('#lib/server/reviews.js').ProfileReview[]} */ ([]);
    let hasMore = false;
    let failed = false;

    try {
        const response = await ReviewsApi.byUser(
            profile.username,
            { page, token: locals.token },
            { fetch }
        );

        reviews = response?.data ?? [];
        hasMore = Boolean(response?.hasMore);
    } catch {
        // The profile still renders, with a message where the list would be.
        failed = true;
    }

    return {
        username: profile.username,
        isMe: profile.isMe,
        total: profile.reviewCount,
        page,
        reviews,
        hasMore,
        failed
    };
}