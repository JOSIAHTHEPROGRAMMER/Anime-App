import { ApiError, apiRequest } from '#lib/services/api.js';

/** @typedef {import('#lib/services/api.js').ApiRequestOptions} ApiRequestOptions */

/**
 * @typedef {object} FeedItem
 * @property {string} _id
 * @property {string} action A phrase such as "completed" or "reviewed". Render it as plain text.
 * @property {number | null} malId
 * @property {string} animeTitle
 * @property {string} imageUrl
 * @property {string} createdAt
 * @property {{ username: string, avatarUrl: string }} user
 */

/**
 * @typedef {object} Feed
 * @property {FeedItem[]} data Newest first.
 * @property {boolean} hasMore
 */

/**
 * @typedef {object} UserSummary
 * @property {string} _id
 * @property {string} username
 * @property {string} avatarUrl
 */

/**
 * @typedef {UserSummary & { bio: string, isFollowing: boolean }} UserSearchResult
 */

/**
 * The feed is personal, so it needs the session token, which only exists on the server.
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

export const SocialApi = {
    /**
     * Recent activity from the people the user follows. It does not include the
     * user's own activity.
     *
     * @param {string} token
     * @param {number} [page]
     * @param {ApiRequestOptions} [options]
     * @returns {Promise<Feed>}
     */
    feed(token, page = 1, options = {}) {
        return apiRequest('/social/feed', {
            ...authed(token, options),
            query: { page }
        });
    },

    /**
     * Public. Takes the user's id, which a profile response carries as `_id`.
     * Pages of 50, oldest follow first.
     *
     * @param {string} userId
     * @param {number} [page]
     * @param {ApiRequestOptions} [options]
     * @returns {Promise<{ data: UserSummary[], hasMore: boolean }>}
     */
    followers(userId, page = 1, options = {}) {
        return apiRequest(`/social/users/${encodeURIComponent(userId)}/followers`, {
            ...options,
            query: { page }
        });
    },

    /**
     * @param {string} userId
     * @param {number} [page]
     * @param {ApiRequestOptions} [options]
     * @returns {Promise<{ data: UserSummary[], hasMore: boolean }>}
     */
    following(userId, page = 1, options = {}) {
        return apiRequest(`/social/users/${encodeURIComponent(userId)}/following`, {
            ...options,
            query: { page }
        });
    },


    /**
     * Username search. A token only makes `isFollowing` accurate.
     *
     * @param {string} query
     * @param {string | null} token
     * @param {ApiRequestOptions} [options]
     * @returns {Promise<{ data: UserSearchResult[] }>}
     */
    searchUsers(query, token, options = {}) {
        return apiRequest('/social/users', {
            ...options,
            token,
            query: { q: query }
        });
    }
};