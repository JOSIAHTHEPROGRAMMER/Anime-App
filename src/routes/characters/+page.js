import { AnimeApi } from '#lib/services/anime.js';

const PAGE_SIZE = 24;

// Jikan's character search sorts on these two, and Tenrai says it follows
// Jikan's schema. Favorites sorting has been checked against the real provider.
const ORDERS = Object.freeze({
    favorites: { label: 'Most favorited', direction: 'desc' },
    name: { label: 'Name (A–Z)', direction: 'asc' }
});

// Checked against the provider: the filter narrows results to characters with
// at least this many favorites.
const POPULARITY = Object.freeze({
    1000: '1,000+ favorites',
    10000: '10,000+ favorites',
    50000: '50,000+ favorites'
});

const LETTERS = Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i));

/** @type {import('./$types').PageLoad} */
export async function load({ fetch, url }) {
    const q = url.searchParams.get('q')?.trim().slice(0, 100) ?? '';

    // A letter is a way to browse without searching, so a text query wins over it.
    const letterParam = (url.searchParams.get('letter') ?? '').toUpperCase();
    const letter = !q && LETTERS.includes(letterParam) ? letterParam : '';

    // With a text query, leave ordering to the provider unless the user picked one.
    const orderParam = url.searchParams.get('order') ?? '';
    const order = Object.hasOwn(ORDERS, orderParam) ? orderParam : q ? '' : 'favorites';

    // Only values from the allowlist get through.
    const popularityParam = url.searchParams.get('min_favorites') ?? '';
    const minFavorites = Object.hasOwn(POPULARITY, popularityParam) ? popularityParam : '';

    const page = Math.max(1, Number.parseInt(url.searchParams.get('page') ?? '1', 10) || 1);

    let characters = /** @type {import('#lib/services/anime.js').CharacterProfile[]} */ ([]);
    let pagination = null;
    let error = '';

    try {
        const response = await AnimeApi.characterSearch(
            {
                q,
                letter,
                min_favorites: minFavorites,
                order_by: order,
                sort: order ? ORDERS[/** @type {keyof typeof ORDERS} */ (order)].direction : '',
                page,
                limit: PAGE_SIZE
            },
            { fetch }
        );

        characters = response.data;
        pagination = response.pagination;
    } catch {
        error = 'Unable to load characters right now.';
    }

    return {
        q,
        letter,
        letters: LETTERS,
        order,
        minFavorites,
        page,
        characters,
        pagination,
        error,
        orderOptions: Object.entries(ORDERS).map(([value, { label }]) => ({ value, label })),
        popularityOptions: Object.entries(POPULARITY).map(([value, label]) => ({ value, label }))
    };
}