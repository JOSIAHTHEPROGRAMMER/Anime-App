import { AnimeApi } from '#lib/services/anime.js';

const SEASONS = ['winter', 'spring', 'summer', 'fall'];

// MyAnimeList has seasons from 1917 onward.
const FIRST_YEAR = 1917;

/**
 * MyAnimeList's calendar: winter Jan–Mar, spring Apr–Jun, summer Jul–Sep, fall Oct–Dec.
 *
 * @param {Date} date
 */
function seasonOf(date) {
    return SEASONS[Math.floor(date.getMonth() / 3)];
}

/** @type {import('./$types').PageLoad} */
export async function load({ fetch, url }) {
    const now = new Date();
    const maxYear = now.getFullYear() + 1;

    const page = Math.max(1, Number.parseInt(url.searchParams.get('page') ?? '1', 10) || 1);

    const seasonParam = url.searchParams.get('season') ?? '';
    const yearParam = Number.parseInt(url.searchParams.get('year') ?? '', 10);

    const isPast =
        SEASONS.includes(seasonParam) &&
        Number.isInteger(yearParam) &&
        yearParam >= FIRST_YEAR &&
        yearParam <= maxYear;

    /** @type {'now' | 'upcoming' | 'past'} */
    const view = isPast ? 'past' : url.searchParams.get('view') === 'upcoming' ? 'upcoming' : 'now';

    let anime = /** @type {import('#lib/services/anime.js').Anime[]} */ ([]);
    let pagination = null;
    let error = '';

    try {
        const response =
            view === 'past'
                ? await AnimeApi.seasonPast(yearParam, seasonParam, page, { fetch })
                : view === 'upcoming'
                    ? await AnimeApi.seasonUpcoming(page, { fetch })
                    : await AnimeApi.seasonNow(page, { fetch });

        anime = response.data;
        pagination = response.pagination;
    } catch {
        error = 'Unable to load this season right now.';
    }

    // Defaults for the season picker: the selected season, or the current one.
    const pickerSeason = isPast ? seasonParam : seasonOf(now);
    const pickerYear = isPast ? yearParam : now.getFullYear();

    return {
        view,
        page,
        anime,
        pagination,
        error,
        seasons: SEASONS,
        years: Array.from({ length: maxYear - FIRST_YEAR + 1 }, (_, i) => maxYear - i),
        pickerSeason,
        pickerYear,
        season: isPast ? seasonParam : null,
        year: isPast ? yearParam : null
    };
}