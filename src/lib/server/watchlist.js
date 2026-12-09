import { ApiError, apiRequest } from '#lib/services/api.js';

/** @typedef {import('#lib/services/api.js').ApiRequestOptions} ApiRequestOptions */

export const WATCH_STATUSES = /** @type {const} */ ([
    'watching',
    'completed',
    'planning',
    'paused',
    'dropped'
]);

/** @typedef {typeof WATCH_STATUSES[number]} WatchStatus */

/**
 * @typedef {object} WatchlistEntry
 * @property {string} _id
 * @property {string} provider
 * @property {string} providerId
 * @property {number | null} malId
 * @property {string} title
 * @property {string} imageUrl
 * @property {number} totalEpisodes 0 means the total is unknown.
 * @property {number} progress Episodes watched.
 * @property {WatchStatus} status
 * @property {string} createdAt
 * @property {string} updatedAt
 */

/**
 * @typedef {object} NewEntry
 * @property {string} provider
 * @property {string} providerId
 * @property {number | null} malId
 * @property {string} title
 * @property {string} imageUrl
 * @property {number} totalEpisodes
 * @property {WatchStatus} [status]
 * @property {number} [progress]
 */

/**
 * Every call needs the session token, which only exists on the server.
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

export const WatchlistApi = {
    /**
     * @param {string} token
     * @param {WatchStatus | ''} [status]
     * @param {ApiRequestOptions} [options]
     * @returns {Promise<{ data: WatchlistEntry[] }>}
     */
    list(token, status = '', options = {}) {
        return apiRequest('/watchlist', {
            ...authed(token, options),
            query: { status }
        });
    },

    /**
     * Returns null when the anime isn't on the user's list, rather than throwing.
     *
     * @param {string} token
     * @param {number | string} malId
     * @param {ApiRequestOptions} [options]
     * @returns {Promise<WatchlistEntry | null>}
     */
    async find(token, malId, options = {}) {
        try {
            return await apiRequest(
                `/watchlist/${encodeURIComponent(malId)}`,
                authed(token, options)
            );
        } catch (err) {
            if (err instanceof ApiError && err.status === 404) {
                return null;
            }

            throw err;
        }
    },

    /**
     * Adds an anime, or updates it if it is already on the list.
     *
     * @param {string} token
     * @param {NewEntry} entry
     * @param {ApiRequestOptions} [options]
     * @returns {Promise<WatchlistEntry>}
     */
    add(token, entry, options = {}) {
        return apiRequest('/watchlist', {
            ...authed(token, options),
            method: 'POST',
            json: entry
        });
    },

    /**
     * @param {string} token
     * @param {number | string} malId
     * @param {{ status?: WatchStatus, progress?: number }} changes
     * @param {ApiRequestOptions} [options]
     * @returns {Promise<WatchlistEntry>}
     */
    update(token, malId, changes, options = {}) {
        return apiRequest(`/watchlist/${encodeURIComponent(malId)}`, {
            ...authed(token, options),
            method: 'PATCH',
            json: changes
        });
    },

    /**
     * @param {string} token
     * @param {number | string} malId
     * @param {ApiRequestOptions} [options]
     * @returns {Promise<null>}
     */
    remove(token, malId, options = {}) {
        return apiRequest(`/watchlist/${encodeURIComponent(malId)}`, {
            ...authed(token, options),
            method: 'DELETE'
        });
    }
};