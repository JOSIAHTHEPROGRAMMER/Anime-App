import { ApiError, apiRequest } from '#lib/services/api.js';

/** @typedef {import('#lib/services/api.js').ApiRequestOptions} ApiRequestOptions */

/**
 * @typedef {object} Recommendation
 * @property {import('#lib/services/anime.js').Anime} anime A real, verified anime record.
 * @property {string} reason The AI's explanation. Model output: render as plain text only.
 */

/**
 * @typedef {object} RecommendationList
 * @property {Recommendation[]} data
 * @property {'ok' | 'empty-list' | 'no-matches'} status
 *   empty-list: nothing saved yet. no-matches: the AI answered but none could be verified.
 */

/**
 * Recommendations need the session token, which only exists on the server.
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

export const RecommendationsApi = {
    /**
     * Personalized picks, based on the user's watchlist. The first call after a
     * list change can take several seconds, because the backend asks the AI and
     * then verifies each title. Repeat calls are served from a cache.
     *
     * @param {string} token
     * @param {number} [limit] 1 to 10.
     * @param {ApiRequestOptions} [options]
     * @returns {Promise<RecommendationList>}
     */
    forUser(token, limit = 6, options = {}) {
        return apiRequest('/recommendations', {
            ...authed(token, options),
            query: { limit }
        });
    },

    /**
     * Anime similar to the given one. Not personalized, so it only needs a
     * token because the backend route is protected.
     *
     * @param {string} token
     * @param {number | string} malId
     * @param {number} [limit] 1 to 10.
     * @param {ApiRequestOptions} [options]
     * @returns {Promise<RecommendationList>}
     */
    similarTo(token, malId, limit = 6, options = {}) {
        return apiRequest(`/recommendations/similar/${encodeURIComponent(malId)}`, {
            ...authed(token, options),
            query: { limit }
        });
    },

    /**
     * Hides an anime from the user's personal picks. Repeats are harmless.
     *
     * @param {string} token
     * @param {number | string} malId
     * @param {ApiRequestOptions} [options]
     * @returns {Promise<{ message: string }>}
     */
    dismiss(token, malId, options = {}) {
        return apiRequest(`/recommendations/${encodeURIComponent(malId)}`, {
            ...authed(token, options),
            method: 'DELETE'
        });
    },

    /**
     * Undoes a dismissal. Restoring something never dismissed does nothing.
     *
     * @param {string} token
     * @param {number | string} malId
     * @param {ApiRequestOptions} [options]
     * @returns {Promise<{ message: string }>}
     */
    restore(token, malId, options = {}) {
        return apiRequest(`/recommendations/${encodeURIComponent(malId)}/restore`, {
            ...authed(token, options),
            method: 'POST',
            json: {}
        });
    }
};