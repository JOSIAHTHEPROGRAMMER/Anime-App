import { AnimeApi } from '#lib/services/anime.js';

const PAGE_SIZE = 24;

// Sort fields from the provider's people-search docs. `direction` is the
// natural order for each: most-first for counts, A to Z for names.
const ORDERS = Object.freeze({
    favorites: { label: 'Most favorited', direction: 'desc' },
    voice_roles: { label: 'Most voice roles', direction: 'desc' },
    anime_credits: { label: 'Most anime credits', direction: 'desc' },
    name: { label: 'Name (A–Z)', direction: 'asc' }
});

const CREDITS = Object.freeze({
    voice: 'Voice actors',
    staff: 'Anime staff',
    author: 'Manga authors'
});

// Checked against the provider: narrows results to people with at least this
// many favorites. Works alone and together with a credit type.
const POPULARITY = Object.freeze({
    1000: '1,000+ favorites',
    10000: '10,000+ favorites',
    50000: '50,000+ favorites'
});

/** @type {import('./$types').PageLoad} */
export async function load({ fetch, url }) {
    const q = url.searchParams.get('q')?.trim().slice(0, 100) ?? '';

    const creditParam = url.searchParams.get('credit') ?? '';
    const credit = Object.hasOwn(CREDITS, creditParam) ? creditParam : '';

    // With a text query, leave ordering to the provider unless the user picked one.
    const orderParam = url.searchParams.get('order') ?? '';
    const order = Object.hasOwn(ORDERS, orderParam) ? orderParam : q ? '' : 'favorites';

    // Only values from the allowlist get through.
    const popularityParam = url.searchParams.get('min_favorites') ?? '';
    const minFavorites = Object.hasOwn(POPULARITY, popularityParam) ? popularityParam : '';

    const page = Math.max(1, Number.parseInt(url.searchParams.get('page') ?? '1', 10) || 1);

    let people = /** @type {import('#lib/services/anime.js').Person[]} */ ([]);
    let pagination = null;
    let error = '';

    try {
        const response = await AnimeApi.peopleSearch(
            {
                q,
                credit,
                min_favorites: minFavorites,
                order_by: order,
                sort: order ? ORDERS[/** @type {keyof typeof ORDERS} */ (order)].direction : '',
                page,
                limit: PAGE_SIZE
            },
            { fetch }
        );

        people = response.data;
        pagination = response.pagination;
    } catch {
        error = 'Unable to load people right now.';
    }

    return {
        q,
        credit,
        order,
        minFavorites,
        page,
        people,
        pagination,
        error,
        orderOptions: Object.entries(ORDERS).map(([value, { label }]) => ({ value, label })),
        creditOptions: Object.entries(CREDITS).map(([value, label]) => ({ value, label })),
        popularityOptions: Object.entries(POPULARITY).map(([value, label]) => ({ value, label }))
    };
}