import { apiRequest } from '#lib/services/api.js';

/** @typedef {import('#lib/services/api.js').ApiRequestOptions} ApiRequestOptions */

/**
 * @typedef {object} PublicProfile
 * @property {string} _id
 * @property {string} username
 * @property {string} avatarUrl
 * @property {string} bio
 * @property {string} createdAt
 * @property {number} followersCount
 * @property {number} followingCount
 * @property {boolean} watchlistPublic
 * @property {boolean} isMe
 * @property {boolean} isFollowing
 * @property {number} reviewCount
 * @property {Record<string, number> | null} stats Status counts. Null when the list is private.
 * @property {import('#lib/server/watchlist.js').WatchlistEntry[] | null} watchlist Null when the list is private.
 */

/**
 * @typedef {object} SettingsChanges
 * @property {string} [username]
 * @property {string} [bio]
 * @property {boolean} [watchlistPublic]
 */

export const ProfileApi = {
    /**
     * Public, but a token makes `isMe` and `isFollowing` accurate and lets the
     * owner see their own private list.
     *
     * @param {string} username
     * @param {string | null} token
     * @param {ApiRequestOptions} [options]
     * @returns {Promise<{ data: PublicProfile }>}
     */
    get(username, token, options = {}) {
        return apiRequest(`/social/users/${encodeURIComponent(username)}`, {
            ...options,
            token
        });
    },

    /**
     * @param {string} token
     * @param {string} userId
     * @param {ApiRequestOptions} [options]
     */
    follow(token, userId, options = {}) {
        return apiRequest(`/social/follow/${encodeURIComponent(userId)}`, {
            ...options,
            token,
            method: 'POST'
        });
    },

    /**
     * @param {string} token
     * @param {string} userId
     * @param {ApiRequestOptions} [options]
     */
    unfollow(token, userId, options = {}) {
        return apiRequest(`/social/follow/${encodeURIComponent(userId)}`, {
            ...options,
            token,
            method: 'DELETE'
        });
    },

    /**
     * @param {string} token
     * @param {SettingsChanges} changes
     * @param {ApiRequestOptions} [options]
     * @returns {Promise<{ user: import('#lib/services/auth.js').User }>}
     */
    updateSettings(token, changes, options = {}) {
        return apiRequest('/auth/me', {
            ...options,
            token,
            method: 'PATCH',
            json: changes
        });
    },



    /**
     * Uploads a new avatar. The backend resizes it and stores it on Cloudinary.
     *
     * @param {string} token
     * @param {File} file
     * @param {ApiRequestOptions} [options]
     * @returns {Promise<{ avatarUrl: string, user: import('#lib/services/auth.js').User }>}
     */
    uploadAvatar(token, file, options = {}) {
        const formData = new FormData();

        formData.append('file', file);

        return apiRequest('/auth/upload-avatar', {
            ...options,
            token,
            method: 'POST',
            formData
        });
    },

};