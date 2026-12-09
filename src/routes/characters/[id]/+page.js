import { error } from '@sveltejs/kit';
import { AnimeApi } from '#lib/services/anime.js';
import { ApiError } from '#lib/services/api.js';

const LANGUAGE_ORDER = ['Japanese', 'English'];

/** @param {string | null} language */
function languageRank(language) {
    const index = LANGUAGE_ORDER.indexOf(language ?? '');

    return index === -1 ? LANGUAGE_ORDER.length : index;
}

/**
 * Main roles first. Array.prototype.sort is stable, so everything else
 * keeps the provider's order.
 *
 * @param {string | null} role
 */
function rolePriority(role) {
    return role === 'Main' ? 0 : 1;
}

/** @type {import('./$types').PageLoad} */
export async function load({ fetch, params }) {
    if (!/^\d+$/.test(params.id)) {
        error(404, 'Character not found');
    }

    let response;

    try {
        response = await AnimeApi.characterById(params.id, { fetch });
    } catch (err) {
        if (err instanceof ApiError && err.status === 404) {
            error(404, 'Character not found');
        }

        error(502, 'Unable to load this character right now.');
    }

    const character = response?.data;

    if (!character) {
        error(502, 'Unable to load this character right now.');
    }

    const {
        animeAppearances = [],
        mangaAppearances = [],
        voiceActors = [],
        ...profile
    } = character;

    return {
        character: profile,

        // Only the fields the page shows, so a character in 200 anime stays small.
        anime: [...animeAppearances]
            .sort((a, b) => rolePriority(a.role) - rolePriority(b.role))
            .map(({ role, anime }) => ({
                malId: anime.externalIds.malId,
                title: anime.titles.english || anime.titles.default || 'Untitled anime',
                image: anime.images.large ?? anime.images.image ?? null,
                role
            })),

        manga: mangaAppearances.map(({ role, manga }) => ({
            malId: manga.externalIds.malId,
            title: manga.titles.default || 'Untitled manga',
            image: manga.images.image ?? manga.images.small ?? null,
            role
        })),

        voiceActors: [...voiceActors].sort(
            (a, b) => languageRank(a.language) - languageRank(b.language)
        )
    };
}