import { error, fail, redirect } from '@sveltejs/kit';
import { ApiError } from '#lib/services/api.js';
import { ProfileApi } from '#lib/server/profile.js';

const MAX_USERNAME_LENGTH = 100;

/** @param {URL} url */
function loginPath(url) {
    return `/login?redirectTo=${encodeURIComponent(url.pathname)}`;
}

/** @type {import('./$types').PageServerLoad} */
export async function load({ params, locals, fetch }) {
    const username = params.username;

    if (!username || username.length > MAX_USERNAME_LENGTH) {
        error(404, 'User not found');
    }

    let response;

    try {
        response = await ProfileApi.get(username, locals.token, { fetch });
    } catch (err) {
        if (err instanceof ApiError && err.status === 404) {
            error(404, 'User not found');
        }

        error(502, 'Unable to load this profile right now.');
    }

    if (!response?.data) {
        error(502, 'Unable to load this profile right now.');
    }

    return { profile: response.data };
}

/**
 * Both actions read the target from the profile being viewed, never from the
 * form, so the browser can't point a follow at a different account.
 *
 * @param {'follow' | 'unfollow'} kind
 * @returns {import('./$types').Action}
 */
function followAction(kind) {
    return async ({ params, locals, url, fetch }) => {
        if (!locals.token) {
            redirect(303, loginPath(url));
        }

        let userId;

        try {
            const response = await ProfileApi.get(params.username, locals.token, { fetch });

            userId = response?.data?._id;

            if (response?.data?.isMe) {
                return fail(400, { error: 'You can’t follow yourself.' });
            }
        } catch (err) {
            if (err instanceof ApiError && err.status === 404) {
                return fail(404, { error: 'That user no longer exists.' });
            }

            return fail(502, { error: 'Couldn’t update that. Please try again.' });
        }

        if (typeof userId !== 'string') {
            return fail(502, { error: 'Couldn’t update that. Please try again.' });
        }

        try {
            if (kind === 'follow') {
                await ProfileApi.follow(locals.token, userId, { fetch });
            } else {
                await ProfileApi.unfollow(locals.token, userId, { fetch });
            }
        } catch (err) {
            if (err instanceof ApiError) {
                if (err.status === 401) {
                    redirect(303, loginPath(url));
                }

                // Already following is the state the user wanted.
                if (kind === 'follow' && err.status === 409) {
                    return { success: true };
                }
            }

            return fail(502, { error: 'Couldn’t update that. Please try again.' });
        }

        return { success: true };
    };
}

/** @type {import('./$types').Actions} */
export const actions = {
    follow: followAction('follow'),
    unfollow: followAction('unfollow')
};