import { ApiError, apiRequest } from '#lib/services/api.js';

/** @typedef {import('#lib/services/api.js').ApiRequestOptions} ApiRequestOptions */

/**
 * @typedef {object} Review
 * @property {string} _id
 * @property {number} rating 1 to 10.
 * @property {string} body Plain text. Render it as text, never as HTML.
 * @property {number} likes
 * @property {boolean} likedByMe
 * @property {{ username: string, avatarUrl: string }} user
 * @property {string} createdAt
 * @property {string} updatedAt
 */

/**
 * @typedef {object} ReviewList
 * @property {Review[]} data Other people's reviews, newest first.
 * @property {Review | null} mine The viewer's own review, if they wrote one.
 * @property {{ count: number, average: number | null }} summary Covers every review, including yours.
 * @property {number} page
 * @property {boolean} hasMore
 */

/**
 * Writes need the session token, which only exists on the server.
 *
 * @param {string} token
 * @param {ApiRequestOptions} options
 * @returns {ApiRequestOptions}
 */
function authed(token, options) {
    if (!token) {
        throw new ApiError('Not signed in.', 401);
    }

    return { ...options, token };
}

export const ReviewsApi = {
    /**
     * Public. A token only makes `mine` and `likedByMe` accurate.
     *
     * @param {number | string} malId
     * @param {{ page?: number, token?: string | null }} [params]
     * @param {ApiRequestOptions} [options]
     * @returns {Promise<ReviewList>}
     */
    list(malId, { page = 1, token = null } = {}, options = {}) {
        return apiRequest(`/reviews/anime/${encodeURIComponent(malId)}`, {
            ...options,
            token,
            query: { page }
        });
    },

    /**
     * Creates the review, or replaces the user's existing one for this anime.
     *
     * @param {string} token
     * @param {{ malId: number | string, rating: number, body: string }} review
     * @param {ApiRequestOptions} [options]
     * @returns {Promise<{ _id: string, rating: number, body: string, createdAt: string, updatedAt: string }>}
     */
    save(token, review, options = {}) {
        return apiRequest('/reviews', {
            ...authed(token, options),
            method: 'POST',
            json: review
        });
    },

    /**
     * @param {string} token
     * @param {number | string} malId
     * @param {ApiRequestOptions} [options]
     * @returns {Promise<null>}
     */
    remove(token, malId, options = {}) {
        return apiRequest(`/reviews/anime/${encodeURIComponent(malId)}`, {
            ...authed(token, options),
            method: 'DELETE'
        });
    },

    /**
     * Likes the review, or removes the like if it is already there.
     *
     * @param {string} token
     * @param {string} reviewId
     * @param {ApiRequestOptions} [options]
     * @returns {Promise<{ likes: number, liked: boolean }>}
     */
    toggleLike(token, reviewId, options = {}) {
        return apiRequest(`/reviews/${encodeURIComponent(reviewId)}/like`, {
            ...authed(token, options),
            method: 'POST',
            // An empty JSON body keeps the request parseable. A POST with no
            // content type is fine from fetch, but this removes any doubt.
            json: {}
        });
    }
};