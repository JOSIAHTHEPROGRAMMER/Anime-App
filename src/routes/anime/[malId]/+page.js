import { error } from '@sveltejs/kit';
import { AnimeApi } from '#lib/services/anime.js';
import { ApiError } from '#lib/services/api.js';

const PREVIEW_CHARACTERS = 6;
const PREVIEW_STAFF = 6;
const PREVIEW_RECOMMENDATIONS = 6;

// Jobs shown first in the staff preview. MAL lists staff in no useful order,
// and a long list of producers would bury the people viewers look for.
const KEY_POSITIONS = [
    'director',
    'original creator',
    'series composition',
    'character design',
    'music',
    'script',
    'sound director'
];

/**
 * Lower is more important. Entries with no key job sort after those that have one.
 *
 * @param {import('#lib/services/anime.js').StaffEntry} entry
 * @returns {number}
 */
function staffPriority(entry) {
    let best = KEY_POSITIONS.length;

    for (const position of entry.positions) {
        const index = KEY_POSITIONS.findIndex((key) => position.toLowerCase().startsWith(key));

        if (index !== -1 && index < best) {
            best = index;
        }
    }

    return best;
}

/**
 * Wraps a provider request as a section that never rejects, so an unawaited
 * one can't raise an unhandled rejection. A failure is reported as
 * `failed: true`, separately from a section that is simply empty.
 *
 * @template {object} T
 * @param {Promise<any>} request
 * @param {(list: any[]) => T} build
 * @returns {Promise<T & { failed: boolean }>}
 */
function section(request, build) {
    return request.then(
        (response) => ({ failed: false, ...build(response?.data ?? []) }),
        () => ({ failed: true, ...build([]) })
    );
}

/** @type {import('./$types').PageLoad} */
export async function load({ fetch, params, data }) {
    // The backend keys detail routes on the MAL id, which is always numeric.
    if (!/^\d+$/.test(params.malId)) {
        error(404, 'Anime not found');
    }

    // The details are started first, so they take the first upstream slot. The
    // other sections start right behind them but are not awaited.
    const animeRequest = AnimeApi.animeById(params.malId, { fetch });

    const recommendations = section(AnimeApi.recommendations(params.malId, { fetch }), (list) => {
        const sorted = list
            .filter((/** @type {{ entry: unknown }} */ r) => r.entry)
            .sort(
                (/** @type {{ votes?: number }} */ a, /** @type {{ votes?: number }} */ b) =>
                    (b.votes ?? 0) - (a.votes ?? 0)
            );

        return { total: sorted.length, items: sorted.slice(0, PREVIEW_RECOMMENDATIONS) };
    });

    const characters = section(AnimeApi.characters(params.malId, { fetch }), (list) => ({
        total: list.length,
        items: list.slice(0, PREVIEW_CHARACTERS)
    }));

    const staff = section(AnimeApi.staff(params.malId, { fetch }), (list) => ({
        total: list.length,
        // Array.prototype.sort is stable, so equal priorities keep their original order.
        items: [...list].sort((a, b) => staffPriority(a) - staffPriority(b)).slice(0, PREVIEW_STAFF)
    }));

    const relations = section(AnimeApi.relations(params.malId, { fetch }), (list) => ({
        groups: list
    }));

    let animeResponse;

    try {
        animeResponse = await animeRequest;
    } catch (err) {
        if (err instanceof ApiError && err.status === 404) {
            error(404, 'Anime not found');
        }

        error(502, 'Unable to load this anime right now.');
    }

    if (!animeResponse?.data) {
        error(502, 'Unable to load this anime right now.');
    }

    return {
        anime: animeResponse.data,
        watchEntry: data.watchEntry,
        watchFailed: data.watchFailed,
        reviews: data.reviews,
        // Streamed: each resolves to `{ failed, ... }` and never rejects.
        recommendations,
        characters,
        staff,
        relations
    };
}