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

/** @type {import('./$types').PageLoad} */
export async function load({ fetch, params, data }) {
    // The backend keys detail routes on the MAL id, which is always numeric.
    if (!/^\d+$/.test(params.malId)) {
        error(404, 'Anime not found');
    }

    const [animeResult, recsResult, charsResult, staffResult, relationsResult] =
        await Promise.allSettled([
            AnimeApi.animeById(params.malId, { fetch }),
            AnimeApi.recommendations(params.malId, { fetch }),
            AnimeApi.characters(params.malId, { fetch }),
            AnimeApi.staff(params.malId, { fetch }),
            AnimeApi.relations(params.malId, { fetch })
        ]);

    if (animeResult.status === 'rejected') {
        const reason = animeResult.reason;

        if (reason instanceof ApiError && reason.status === 404) {
            error(404, 'Anime not found');
        }

        error(502, 'Unable to load this anime right now.');
    }

    if (!animeResult.value?.data) {
        error(502, 'Unable to load this anime right now.');
    }

    const characters = charsResult.status === 'fulfilled' ? (charsResult.value?.data ?? []) : [];
    const staff = staffResult.status === 'fulfilled' ? (staffResult.value?.data ?? []) : [];

    const recommendations = (
        recsResult.status === 'fulfilled' ? (recsResult.value?.data ?? []) : []
    )
        .filter((/** @type {{ entry: unknown }} */ r) => r.entry)
        .sort(
            (/** @type {{ votes?: number }} */ a, /** @type {{ votes?: number }} */ b) =>
                (b.votes ?? 0) - (a.votes ?? 0)
        );



    // Supplementary sections: a failure is reported separately from "nothing to show".
    return {
        anime: animeResult.value.data,
        watchEntry: data.watchEntry,
        watchFailed: data.watchFailed,
        reviews: data.reviews,
        recommendations: {
            failed: recsResult.status === 'rejected',
            total: recommendations.length,
            items: recommendations.slice(0, PREVIEW_RECOMMENDATIONS)
        },
        characters: {
            failed: charsResult.status === 'rejected',
            total: characters.length,
            items: characters.slice(0, PREVIEW_CHARACTERS)
        },
        staff: {
            failed: staffResult.status === 'rejected',
            total: staff.length,
            // Array.prototype.sort is stable, so equal priorities keep their original order.
            items: [...staff].sort((a, b) => staffPriority(a) - staffPriority(b)).slice(0, PREVIEW_STAFF)
        },

        relations: {
            failed: relationsResult.status === 'rejected',
            groups: relationsResult.status === 'fulfilled' ? (relationsResult.value?.data ?? []) : []
        },
    };
}