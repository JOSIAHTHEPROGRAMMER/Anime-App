import { error } from '@sveltejs/kit';
import { AnimeApi } from '#lib/services/anime.js';
import { ApiError } from '#lib/services/api.js';

const PAGE_SIZE = 24;

// Only orders checked against the provider. Rank 1 is the most popular, so that
// one runs ascending.
const ORDERS = Object.freeze({
    score: { label: 'Highest rated', direction: 'desc' },
    popularity: { label: 'Most popular', direction: 'asc' },
    start_date: { label: 'Newest', direction: 'desc' }
});

/**
 * True when the anime lists the company as a studio or producer. Licensors
 * also match the provider's filter but aren't in these arrays, so this is a
 * sanity check across a whole page, never a per-item filter.
 *
 * @param {import('#lib/services/anime.js').Anime} anime
 * @param {number} id
 */
function involvesCompany(anime, id) {
    const companies = [
        ...(/** @type {any[]} */ (anime.studios ?? [])),
        ...(/** @type {any[]} */ (anime.producers ?? []))
    ];

    return companies.some((company) => company.externalIds.malId === id);
}

/** @type {import('./$types').PageLoad} */
export async function load({ fetch, params, url }) {
    if (!/^\d+$/.test(params.id)) {
        error(404, 'Company not found');
    }

    const id = Number(params.id);
    const page = Math.max(1, Number.parseInt(url.searchParams.get('page') ?? '1', 10) || 1);
    const q = (url.searchParams.get('q') ?? '').trim().slice(0, 100);

    // Only values from the allowlist get through; anything else is the default.
    const requestedOrder = url.searchParams.get('order') ?? '';
    const order = /** @type {keyof typeof ORDERS} */ (
        Object.hasOwn(ORDERS, requestedOrder) ? requestedOrder : 'score'
    );

    const [producerResult, animeResult] = await Promise.allSettled([
        AnimeApi.producerById(params.id, { fetch }),
        AnimeApi.search(
            {
                producers: params.id,
                q,
                order_by: order,
                sort: ORDERS[order].direction,
                page,
                limit: PAGE_SIZE
            },
            { fetch }
        )
    ]);

    if (producerResult.status === 'rejected') {
        if (producerResult.reason instanceof ApiError && producerResult.reason.status === 404) {
            error(404, 'Company not found');
        }

        error(502, 'Unable to load this company right now.');
    }

    const producer = producerResult.value?.data;

    if (!producer) {
        error(502, 'Unable to load this company right now.');
    }

    let anime = /** @type {import('#lib/services/anime.js').Anime[]} */ ([]);
    let pagination = null;
    let animeError = '';

    if (animeResult.status === 'fulfilled') {
        const results = animeResult.value.data;

        // If nothing on the page involves this company, the provider ignored the
        // filter. Showing unrelated anime as this company's catalogue would be
        // worse than showing nothing.
        if (results.length > 0 && !results.some((item) => involvesCompany(item, id))) {
            animeError = "This company's anime list isn't available right now.";
        } else {
            anime = results;
            pagination = animeResult.value.pagination;
        }
    } else {
        animeError = "This company's anime list couldn't be loaded right now.";
    }

    return {
        producer,
        page,
        q,
        order,
        orderOptions: Object.entries(ORDERS).map(([value, entry]) => ({
            value,
            label: entry.label
        })),
        anime,
        pagination,
        animeError
    };
}