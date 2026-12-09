import { AnimeApi } from './anime.js';

/** @typedef {import('./api.js').ApiRequestOptions} ApiRequestOptions */
/** @typedef {import('./anime.js').AnimeListResponse} AnimeListResponse */

/**
 * Named discovery lists shown on /browse via ?preset=<key>.
 *
 * @type {Readonly<Record<string, {
 *   label: string,
 *   load: (page: number, options?: ApiRequestOptions) => Promise<AnimeListResponse>
 * }>>}
 */
export const PRESETS = Object.freeze({
    top: {
        label: 'Top rated',
        load: (page, options) => AnimeApi.top('', page, options)
    },
    popular: {
        label: 'Most popular',
        load: (page, options) => AnimeApi.top('bypopularity', page, options)
    },
    favorites: {
        label: 'Most favorited',
        load: (page, options) => AnimeApi.top('favorite', page, options)
    },
    airing: {
        label: 'Airing now',
        load: (page, options) => AnimeApi.seasonNow(page, options)
    },
    upcoming: {
        label: 'Upcoming',
        load: (page, options) => AnimeApi.seasonUpcoming(page, options)
    }
});

/**
 * @param {string} key
 * @returns {boolean}
 */
export function isPresetKey(key) {
    return Object.hasOwn(PRESETS, key);
}