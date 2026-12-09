import { error } from '@sveltejs/kit';
import { AnimeApi } from '#lib/services/anime.js';
import { ApiError } from '#lib/services/api.js';

const PAGE_SIZE = 24;

/** @type {import('./$types').PageLoad} */
export async function load({ fetch, params, url }) {
    if (!/^\d+$/.test(params.malId)) {
        error(404, 'Anime not found');
    }

    const [animeResult, recsResult] = await Promise.allSettled([
        AnimeApi.animeById(params.malId, { fetch }),
        AnimeApi.recommendations(params.malId, { fetch })
    ]);

    if (animeResult.status === 'rejected') {
        if (animeResult.reason instanceof ApiError && animeResult.reason.status === 404) {
            error(404, 'Anime not found');
        }

        error(502, 'Unable to load this anime right now.');
    }

    if (recsResult.status === 'rejected') {
        error(502, 'Recommendations could not be loaded right now.');
    }

    const anime = animeResult.value?.data;

    // Most-recommended first. Entries without a record can't be shown.
    const all = (recsResult.value?.data ?? [])
        .filter((/** @type {{ entry: unknown }} */ r) => r.entry)
        .sort(
            (/** @type {{ votes?: number }} */ a, /** @type {{ votes?: number }} */ b) =>
                (b.votes ?? 0) - (a.votes ?? 0)
        );

    const totalPages = Math.max(1, Math.ceil(all.length / PAGE_SIZE));
    const requestedPage = Number.parseInt(url.searchParams.get('page') ?? '1', 10) || 1;
    const page = Math.min(Math.max(1, requestedPage), totalPages);

    return {
        malId: params.malId,
        title: anime?.titles?.english || anime?.titles?.default || 'Anime',
        page,
        totalPages,
        total: all.length,
        items: all.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
    };
}