import { error, fail, redirect } from '@sveltejs/kit';
import { ApiError } from '#lib/services/api.js';
import { WATCH_STATUSES, WatchlistApi } from '#lib/server/watchlist.js';
import { addAnime } from '#lib/server/watchlistActions.js';
import { ReviewsApi } from '#lib/server/reviews.js';

const MAX_REVIEW_LENGTH = 5000;

/**
 * @param {unknown} value
 * @returns {value is import('#lib/server/watchlist.js').WatchStatus}
 */
function isStatus(value) {
    return typeof value === 'string' && /** @type {readonly string[]} */ (WATCH_STATUSES).includes(value);
}

/** @param {URL} url */
function loginPath(url) {
    return `/login?redirectTo=${encodeURIComponent(url.pathname)}`;
}

/**
 * Signed-out visitors are sent to sign in and brought back here afterwards.
 *
 * @param {App.Locals} locals
 * @param {URL} url
 * @returns {string}
 */
function requireToken(locals, url) {
    if (!locals.token) {
        redirect(303, loginPath(url));
    }

    return locals.token;
}

/** @param {Record<string, string>} params */
function requireMalId(params) {
    if (!/^\d+$/.test(params.malId)) {
        error(404, 'Anime not found');
    }

    return params.malId;
}

/**
 * Turns an API failure into a form error with a fixed message, so backend
 * wording never reaches the page. An expired session goes back to sign-in.
 *
 * @param {unknown} err
 * @param {URL} url
 * @param {{ notFound: string, fallback: string }} messages
 * @param {Record<string, unknown>} [extra] Merged into the failure data.
 */
function failFrom(err, url, messages, extra = {}) {
    if (err instanceof ApiError) {
        if (err.status === 401) {
            redirect(303, loginPath(url));
        }

        if (err.status === 404) {
            return fail(404, { error: messages.notFound, ...extra });
        }

        if (err.status === 400) {
            return fail(400, { error: 'That change isn’t valid.', ...extra });
        }
    }

    return fail(502, { error: messages.fallback, ...extra });
}

/** @type {import('./$types').PageServerLoad} */
export async function load({ locals, params, fetch, url }) {
    const malId = params.malId;
    const valid = /^\d+$/.test(malId);

    const page = Math.max(1, Number.parseInt(url.searchParams.get('reviews') ?? '1', 10) || 1);

    // Watchlist and reviews are independent, so one failing never hides the other.
    const [watchResult, reviewResult] = await Promise.allSettled([
        locals.token && valid ? WatchlistApi.find(locals.token, malId, { fetch }) : Promise.resolve(null),
        valid ? ReviewsApi.list(malId, { page, token: locals.token }, { fetch }) : Promise.resolve(null)
    ]);

    const reviewList = reviewResult.status === 'fulfilled' ? reviewResult.value : null;

    return {
        // A watchlist hiccup must not break the anime page. The heart says so
        // instead of offering "Add", which could overwrite an entry that exists.
        watchEntry: watchResult.status === 'fulfilled' ? watchResult.value : null,
        watchFailed: watchResult.status === 'rejected',
        reviews: {
            failed: reviewResult.status === 'rejected',
            items: reviewList?.data ?? [],
            mine: reviewList?.mine ?? null,
            summary: reviewList?.summary ?? { count: 0, average: null },
            page: reviewList?.page ?? page,
            hasMore: reviewList?.hasMore ?? false
        }
    };
}

/** @type {import('./$types').Actions} */
export const actions = {
    add: async ({ request, params, locals, url, fetch }) => {
        const token = requireToken(locals, url);
        const malId = requireMalId(params);
        const form = await request.formData();

        const requested = form.get('status');
        const status = requested === null || requested === '' ? 'planning' : requested;

        if (!isStatus(status)) {
            return fail(400, { error: 'Choose a valid status.' });
        }

        try {
            await addAnime({ token, malId, status, fetch });
        } catch (err) {
            return failFrom(err, url, {
                notFound: 'That anime no longer exists.',
                fallback: 'Couldn’t add this anime right now. Please try again.'
            });
        }

        return { success: true };
    },

    update: async ({ request, params, locals, url, fetch }) => {
        const token = requireToken(locals, url);
        const malId = requireMalId(params);
        const form = await request.formData();

        /** @type {{ status?: import('#lib/server/watchlist.js').WatchStatus, progress?: number }} */
        const changes = {};

        const status = form.get('status');

        if (status !== null && status !== '') {
            if (!isStatus(status)) {
                return fail(400, { error: 'Choose a valid status.' });
            }

            changes.status = status;
        }

        const progress = form.get('progress');

        if (progress !== null && progress !== '') {
            // Whole numbers only. The backend also enforces the episode total.
            if (typeof progress !== 'string' || !/^\d{1,5}$/.test(progress)) {
                return fail(400, { error: 'Enter a whole number of episodes.' });
            }

            changes.progress = Number(progress);
        }

        if (Object.keys(changes).length === 0) {
            return fail(400, { error: 'There’s nothing to change.' });
        }

        try {
            await WatchlistApi.update(token, malId, changes, { fetch });
        } catch (err) {
            if (err instanceof ApiError && err.status === 400) {
                return fail(400, {
                    error: 'That episode number is higher than this anime’s episode count.'
                });
            }

            return failFrom(err, url, {
                notFound: 'This anime isn’t on your list.',
                fallback: 'Couldn’t save that change. Please try again.'
            });
        }

        return { success: true };
    },

    remove: async ({ params, locals, url, fetch }) => {
        const token = requireToken(locals, url);
        const malId = requireMalId(params);

        try {
            await WatchlistApi.remove(token, malId, { fetch });
        } catch (err) {
            // Already gone counts as removed.
            if (!(err instanceof ApiError && err.status === 404)) {
                return failFrom(err, url, {
                    notFound: 'This anime isn’t on your list.',
                    fallback: 'Couldn’t remove this anime. Please try again.'
                });
            }
        }

        return { success: true };
    },

    review: async ({ request, params, locals, url, fetch }) => {
        const token = requireToken(locals, url);
        const malId = requireMalId(params);
        const form = await request.formData();

        const rawRating = form.get('rating');
        const body = String(form.get('body') ?? '').trim();
        const rating = typeof rawRating === 'string' && /^\d{1,2}$/.test(rawRating) ? Number(rawRating) : 0;
        const values = { section: 'review', body, rating };

        if (rating < 1 || rating > 10) {
            return fail(400, { ...values, error: 'Choose a rating from 1 to 10.' });
        }

        if (!body) {
            return fail(400, { ...values, error: 'Write something about it first.' });
        }

        if (body.length > MAX_REVIEW_LENGTH) {
            return fail(400, {
                ...values,
                error: `Keep your review under ${MAX_REVIEW_LENGTH.toLocaleString('en-US')} characters.`
            });
        }

        try {
            await ReviewsApi.save(token, { malId, rating, body }, { fetch });
        } catch (err) {
            return failFrom(
                err,
                url,
                {
                    notFound: 'That anime no longer exists.',
                    fallback: 'Couldn’t save your review. Please try again.'
                },
                values
            );
        }

        return { section: 'review', success: true };
    },

    deleteReview: async ({ params, locals, url, fetch }) => {
        const token = requireToken(locals, url);
        const malId = requireMalId(params);

        try {
            await ReviewsApi.remove(token, malId, { fetch });
        } catch (err) {
            // Already gone counts as deleted.
            if (!(err instanceof ApiError && err.status === 404)) {
                return failFrom(
                    err,
                    url,
                    {
                        notFound: 'You haven’t reviewed this anime.',
                        fallback: 'Couldn’t delete your review. Please try again.'
                    },
                    { section: 'review' }
                );
            }
        }

        return { section: 'review', success: true, deleted: true };
    },

    like: async ({ request, locals, url, fetch }) => {
        const token = requireToken(locals, url);
        const form = await request.formData();
        const reviewId = form.get('reviewId');

        if (typeof reviewId !== 'string' || !/^[a-f0-9]{24}$/i.test(reviewId)) {
            return fail(400, { section: 'like', error: 'That review isn’t valid.', reviewId: null });
        }

        try {
            await ReviewsApi.toggleLike(token, reviewId, { fetch });
        } catch (err) {
            if (err instanceof ApiError && err.status === 400) {
                return fail(400, {
                    section: 'like',
                    error: 'You can’t like your own review.',
                    reviewId
                });
            }

            return failFrom(
                err,
                url,
                {
                    notFound: 'That review no longer exists.',
                    fallback: 'Couldn’t update that. Please try again.'
                },
                { section: 'like', reviewId }
            );
        }

        return { section: 'like', success: true, reviewId };
    }
};