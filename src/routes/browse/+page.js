import { AnimeApi } from '#lib/services/anime.js';
import { PRESETS, isPresetKey } from '#lib/services/presets.js';

// Filter values follow Jikan's anime search, which Tenrai says it mirrors. The
// type, status, genre, sort, score range, season and date range filters have
// all been checked against the real provider.
const ORDERS = Object.freeze({
    score: { label: 'Highest rated', direction: 'desc' },
    popularity: { label: 'Most popular', direction: 'asc' }, // rank 1 is the most popular
    members: { label: 'Most members', direction: 'desc' },
    favorites: { label: 'Most favorited', direction: 'desc' },
    start_date: { label: 'Newest', direction: 'desc' }
});

const TYPES = Object.freeze({
    tv: 'TV',
    movie: 'Movie',
    ova: 'OVA',
    ona: 'ONA',
    special: 'Special',
    music: 'Music'
});

const STATUSES = Object.freeze({
    airing: 'Airing',
    complete: 'Finished',
    upcoming: 'Upcoming'
});

const SCORES = Object.freeze({ 6: '6+', 7: '7+', 8: '8+', 9: '9+' });

const SEASONS = Object.freeze({
    winter: 'Winter',
    spring: 'Spring',
    summer: 'Summer',
    fall: 'Fall'
});

// MyAnimeList's first anime season.
const FIRST_YEAR = 1917;

/**
 * Only values from the allowlist get through, so a hand-edited URL can't send
 * anything unexpected upstream.
 *
 * @param {string | null} value
 * @param {Record<string, unknown>} allowed
 */
function pick(value, allowed) {
    return value && Object.hasOwn(allowed, value) ? value : '';
}

/** @param {Record<string, string | { label: string }>} map */
function toOptions(map) {
    return Object.entries(map).map(([value, entry]) => ({
        value,
        label: typeof entry === 'string' ? entry : entry.label
    }));
}

/** @type {import('./$types').PageLoad} */
export async function load({ fetch, url }) {
    const maxYear = new Date().getFullYear() + 1;

    const presetParam = url.searchParams.get('preset') ?? '';
    const preset = isPresetKey(presetParam) ? presetParam : '';

    // A preset is its own list, so the filters are ignored while one is active.
    const q = preset ? '' : (url.searchParams.get('q')?.trim().slice(0, 100) ?? '');
    // Genre and theme ids share one id space. Digits only, so a hand-edited URL
    // can't send anything unexpected upstream.
    const genreParam = url.searchParams.get('genre') ?? '';
    const genre = !preset && /^\d{1,6}$/.test(genreParam) ? genreParam : '';
    const type = preset ? '' : pick(url.searchParams.get('type'), TYPES);
    const status = preset ? '' : pick(url.searchParams.get('status'), STATUSES);
    const minScore = preset ? '' : pick(url.searchParams.get('min_score'), SCORES);

    const yearParam = url.searchParams.get('year') ?? '';
    const yearNumber = /^\d{4}$/.test(yearParam) ? Number(yearParam) : 0;
    const year = !preset && yearNumber >= FIRST_YEAR && yearNumber <= maxYear ? yearParam : '';

    // A season only means something together with a year, so alone it is ignored.
    const season = preset || !year ? '' : pick(url.searchParams.get('season'), SEASONS);

    // With a text query, leave ordering to the provider unless one was picked.
    // With no query, default to the highest rated.
    const picked = preset ? '' : pick(url.searchParams.get('order'), ORDERS);
    const order = preset ? '' : picked || (q ? '' : 'score');

    const page = Math.max(1, Number.parseInt(url.searchParams.get('page') ?? '1', 10) || 1);

    const resultsRequest = preset
        ? PRESETS[preset].load(page, { fetch })
        : AnimeApi.search(
            {
                q,
                genres: genre,
                type,
                status,
                min_score: minScore,
                // Season and year together use the provider's season filter. A year
                // alone becomes that calendar year's date range.
                ...(season ? { season, season_year: year } : {}),
                ...(year && !season
                    ? { start_date: `${year}-01-01`, end_date: `${year}-12-31` }
                    : {}),
                order_by: order,
                sort: order ? ORDERS[/** @type {keyof typeof ORDERS} */ (order)].direction : '',
                page,
                limit: 24
            },
            { fetch }
        );

    const [genresResult, resultsResult] = await Promise.allSettled([
        AnimeApi.genres({ fetch }),
        resultsRequest
    ]);

    return {
        preset,
        q,
        genre,
        type,
        status,
        minScore,
        season,
        year,
        order,
        page,
        genres: genresResult.status === 'fulfilled' ? (genresResult.value?.data ?? []) : [],
        anime: resultsResult.status === 'fulfilled' ? resultsResult.value.data : [],
        pagination: resultsResult.status === 'fulfilled' ? resultsResult.value.pagination : null,
        error:
            resultsResult.status === 'rejected'
                ? resultsResult.reason instanceof Error
                    ? resultsResult.reason.message
                    : 'Unable to load anime.'
                : '',
        orderOptions: toOptions(ORDERS),
        typeOptions: toOptions(TYPES),
        statusOptions: toOptions(STATUSES),
        scoreOptions: toOptions(SCORES),
        seasonOptions: toOptions(SEASONS),
        yearOptions: Array.from({ length: maxYear - FIRST_YEAR + 1 }, (_, i) => {
            const value = String(maxYear - i);

            return { value, label: value };
        })
    };
}