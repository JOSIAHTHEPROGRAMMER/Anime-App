import { apiRequest } from './api.js';

// Paths are relative to the API base (which ends in /api).
const BASE = '';


/**
 * A genre, theme, demographic, studio or producer.
 *
 * @typedef {object} NamedEntity
 * @property {{ malId: number }} externalIds
 * @property {string} name
 */

/**
 * @typedef {object} Trailer
 * @property {string} youtubeId
 * @property {boolean} playable Public, embeddable and not region-locked.
 */







/**
 * Normalized anime, as produced by the backend's animeNormalizer.
 * `id`, `provider` and `providerId` are opaque identity fields to send back
 * to the API when needed. They are not for display or routing.
 *
 * @typedef {object} Anime
 * @property {string} id
 * @property {string} provider
 * @property {string} providerId
 * @property {{ malId: number | null }} externalIds
 * @property {{ default: string, english: string | null, japanese: string | null }} titles
 * @property {string} synopsis
 * @property {{ image: string | null, small: string | null, large: string | null }} images
 * @property {number | null} score
 * @property {number | null} episodes
 * @property {string | null} status
 * @property {number | null} year
 * @property {string | null} season
 * @property {NamedEntity[]} genres
 * @property {NamedEntity[]} themes
 * @property {NamedEntity[]} demographics
 * @property {NamedEntity[]} studios
 * @property {NamedEntity[]} producers
 * @property {Trailer | null} trailer
 * @property {{ from: string | null, to: string | null, label: string | null } | null} aired
* @property {string | null} type
 * @property {number | null} scoredBy
 * @property {number | null} rank
 * @property {number | null} popularity
 * @property {number | null} members
 * @property {number | null} favorites
 * @property {string | null} duration
 * @property {string | null} source
 * @property {string | null} rating
*/

/**
 * @typedef {object} Pagination
 * @property {number} last_visible_page
 * @property {boolean} has_next_page
 * @property {number} current_page
 * @property {{ count: number, total: number, per_page: number }} [items]
 */

/**
 * @typedef {{ image: string | null, small: string | null }} Images
 */

/**
 * @typedef {object} PersonRef
 * @property {{ malId: number }} externalIds
 * @property {string} name
 * @property {Images} images
 * @property {string | null} url
 */

/**
 * @typedef {PersonRef & {
 *   givenName?: string | null,
 *   familyName?: string | null,
 *   alternateNames?: string[],
 *   birthday?: string | null,
 *   favorites?: number | null,
 *   about?: string,
 *   websiteUrl?: string | null
 * }} Person
 */

/**
 * @typedef {object} CharacterRef
 * @property {{ malId: number }} externalIds
 * @property {string} name
 * @property {Images} images
 * @property {string | null} url
 */

/**
 * @typedef {object} VoiceActor
 * @property {PersonRef} person
 * @property {string | null} language
 */

/**
 * Character in an anime's cast list.
 *
 * @typedef {CharacterRef & {
 *   role: string | null,
 *   favorites: number | null,
 *   voiceActors: VoiceActor[]
 * }} CastCharacter
 */

/**
 * @typedef {object} MangaRef
 * @property {{ malId: number }} externalIds
 * @property {{ default: string }} titles
 * @property {Images} images
 * @property {string | null} url
 */

/**
 * @typedef {CharacterRef & {
 *   nameKanji: string | null,
 *   nicknames: string[],
 *   favorites: number | null,
 *   about?: string,
 *   animeAppearances?: { role: string | null, anime: Anime }[],
 *   mangaAppearances?: { role: string | null, manga: MangaRef }[],
 *   voiceActors?: VoiceActor[]
 * }} CharacterProfile
 */

/**
 * @typedef {Person & {
 *   staffCredits: { position: string | null, anime: Anime }[],
 *   mangaCredits: { position: string | null, manga: MangaRef }[],
 *   voiceRoles: { role: string | null, anime: Anime, character: CharacterRef }[]
 * }} PersonProfile
 */

/**
 * Studios and producers are one entity type.
 *
 * @typedef {object} Producer
 * @property {{ malId: number }} externalIds
 * @property {string} name
 * @property {string | null} japaneseName
 * @property {string[]} alternateNames
 * @property {Images} images
 * @property {number | null} favorites
 * @property {string | null} established
 * @property {string} about
 * @property {number | null} animeCount
 * @property {string | null} url
 */

/**
 * @typedef {object} StaffEntry
 * @property {PersonRef} person
 * @property {string[]} positions
 */



/**
 * @typedef {object} RelationEntry
 * @property {'anime' | 'manga'} type
 * @property {{ malId: number }} externalIds
 * @property {string} name
 * @property {string | null} url
 */

/**
 * @typedef {{ relation: string, entries: RelationEntry[] }} RelationGroup
 */





/**
 * @typedef {{ data: Anime[], pagination: Pagination | null }} AnimeListResponse
 */

/** @typedef {import('./api.js').ApiRequestOptions} ApiRequestOptions */
/** @typedef {import('./api.js').QueryParams} QueryParams */







export const AnimeApi = {
    /**
     * @param {number} [page]
     * @param {ApiRequestOptions} [options]
     * @returns {Promise<AnimeListResponse>}
     */
    seasonNow(page = 1, options = {}) {
        return apiRequest(`${BASE}/seasons/now`, { ...options, query: { page } });
    },

    /**
     * @param {number} [page]
     * @param {ApiRequestOptions} [options]
     * @returns {Promise<AnimeListResponse>}
     */
    seasonUpcoming(page = 1, options = {}) {
        return apiRequest(`${BASE}/seasons/upcoming`, { ...options, query: { page } });
    },

    /**
     * @param {number} year
     * @param {string} season
     * @param {number} [page]
     * @param {ApiRequestOptions} [options]
     * @returns {Promise<AnimeListResponse>}
     */
    seasonPast(year, season, page = 1, options = {}) {
        return apiRequest(
            `${BASE}/seasons/${encodeURIComponent(year)}/${encodeURIComponent(season)}`,
            { ...options, query: { page } }
        );
    },

    /**
     * @param {number | string} id MAL id (`externalIds.malId`), as the backend route expects.
     * @param {ApiRequestOptions} [options]
     */
    animeById(id, options = {}) {
        return apiRequest(`${BASE}/anime/${encodeURIComponent(id)}/full`, options);
    },

    /**
     * @param {QueryParams} [params]
     * @param {ApiRequestOptions} [options]
     * @returns {Promise<AnimeListResponse>}
     */
    search(params = {}, options = {}) {
        return apiRequest(`${BASE}/anime`, { ...options, query: params });
    },

    /**
     * @param {number | string} genreId
     * @param {number} [page]
     * @param {ApiRequestOptions} [options]
     * @returns {Promise<AnimeListResponse>}
     */
    byGenre(genreId, page = 1, options = {}) {
        return this.search(
            { genres: genreId, page, order_by: 'score', sort: 'desc' },
            options
        );
    },

    /** @param {ApiRequestOptions} [options] */
    genres(options = {}) {
        return apiRequest(`${BASE}/genres/anime`, options);
    },

    /**
     * @param {string} [filter]
     * @param {number} [page]
     * @param {ApiRequestOptions} [options]
     * @returns {Promise<AnimeListResponse>}
     */
    top(filter = '', page = 1, options = {}) {
        return apiRequest(`${BASE}/top/anime`, { ...options, query: { filter, page } });
    },

    /**
     * @param {number | string} id
     * @param {ApiRequestOptions} [options]
     */
    recommendations(id, options = {}) {
        return apiRequest(`${BASE}/anime/${encodeURIComponent(id)}/recommendations`, options);
    },

    /** @param {ApiRequestOptions} [options] */
    random(options = {}) {
        return apiRequest(`${BASE}/random/anime`, options);
    },

    /**
     * @param {number | string} id
     * @param {ApiRequestOptions} [options]
     * @returns {Promise<{ data: CastCharacter[] }>}
     */
    characters(id, options = {}) {
        return apiRequest(`${BASE}/anime/${encodeURIComponent(id)}/characters`, options);
    },

    /**
     * @param {number | string} id
     * @param {ApiRequestOptions} [options]
     * @returns {Promise<{ data: StaffEntry[] }>}
     */
    staff(id, options = {}) {
        return apiRequest(`${BASE}/anime/${encodeURIComponent(id)}/staff`, options);
    },


    /**
     * @param {number | string} id
     * @param {ApiRequestOptions} [options]
     * @returns {Promise<{ data: RelationGroup[] }>}
     */
    relations(id, options = {}) {
        return apiRequest(`${BASE}/anime/${encodeURIComponent(id)}/relations`, options);
    },


    /**
     * @param {QueryParams} [params]
     * @param {ApiRequestOptions} [options]
     * @returns {Promise<{ data: CharacterProfile[], pagination: Pagination | null }>}
     */
    characterSearch(params = {}, options = {}) {
        return apiRequest(`${BASE}/characters`, { ...options, query: params });
    },

    /**
     * @param {number | string} id
     * @param {ApiRequestOptions} [options]
     * @returns {Promise<{ data: CharacterProfile }>}
     */
    characterById(id, options = {}) {
        return apiRequest(`${BASE}/characters/${encodeURIComponent(id)}`, options);
    },

    /**
     * @param {QueryParams} [params]
     * @param {ApiRequestOptions} [options]
     * @returns {Promise<{ data: Person[], pagination: Pagination | null }>}
     */
    peopleSearch(params = {}, options = {}) {
        return apiRequest(`${BASE}/people`, { ...options, query: params });
    },

    /**
     * @param {number | string} id
     * @param {ApiRequestOptions} [options]
     * @returns {Promise<{ data: PersonProfile }>}
     */
    personById(id, options = {}) {
        return apiRequest(`${BASE}/people/${encodeURIComponent(id)}`, options);
    },

    /**
     * @param {QueryParams} [params]
     * @param {ApiRequestOptions} [options]
     * @returns {Promise<{ data: Producer[], pagination: Pagination | null }>}
     */
    producerSearch(params = {}, options = {}) {
        return apiRequest(`${BASE}/producers`, { ...options, query: params });
    },

    /**
     * @param {number | string} id
     * @param {ApiRequestOptions} [options]
     * @returns {Promise<{ data: Producer }>}
     */
    producerById(id, options = {}) {
        return apiRequest(`${BASE}/producers/${encodeURIComponent(id)}`, options);
    }
};