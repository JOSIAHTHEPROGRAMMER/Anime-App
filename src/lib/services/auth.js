import { apiRequest } from './api.js';

/** @typedef {import('./api.js').ApiRequestOptions} ApiRequestOptions */

/**
 * @typedef {object} User
 * @property {string} _id
 * @property {string} username
 * @property {string} email
 * @property {string | null} [avatarUrl]
 * @property {string | null} [bio]
 */

export const AuthApi = {
    /**
     * @param {{ username: string, email: string, password: string }} payload
     * @param {ApiRequestOptions} [options]
     * @returns {Promise<{ token: string, user: User }>}
     */
    register(payload, options = {}) {
        return apiRequest('/auth/register', { ...options, method: 'POST', json: payload });
    },

    /**
     * @param {{ email: string, password: string }} payload
     * @param {ApiRequestOptions} [options]
     * @returns {Promise<{ token: string, user: User }>}
     */
    login(payload, options = {}) {
        return apiRequest('/auth/login', { ...options, method: 'POST', json: payload });
    },

    /**
     * @param {ApiRequestOptions} options Must include `token`.
     * @returns {Promise<{ user: User }>}
     */
    me(options) {
        return apiRequest('/auth/me', options);
    }
};