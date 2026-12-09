import { error } from '@sveltejs/kit';
import { AnimeApi } from '#lib/services/anime.js';
import { ApiError } from '#lib/services/api.js';

/** @type {import('./$types').PageLoad} */
export async function load({ fetch, params }) {
    if (!/^\d+$/.test(params.malId)) {
        error(404, 'Anime not found');
    }

    const [animeResult, charsResult] = await Promise.allSettled([
        AnimeApi.animeById(params.malId, { fetch }),
        AnimeApi.characters(params.malId, { fetch })
    ]);

    if (animeResult.status === 'rejected') {
        if (animeResult.reason instanceof ApiError && animeResult.reason.status === 404) {
            error(404, 'Anime not found');
        }

        error(502, 'Unable to load this anime right now.');
    }

    if (charsResult.status === 'rejected') {
        error(502, 'Characters could not be loaded right now.');
    }

    const anime = animeResult.value?.data;

    return {
        malId: params.malId,
        title: anime?.titles?.english || anime?.titles?.default || 'Anime',
        characters: charsResult.value?.data ?? []
    };
}