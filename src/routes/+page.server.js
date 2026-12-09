import { AnimeApi } from '#lib/services/anime.js';
import { ApiError } from '#lib/services/api.js';
import { RecommendationsApi } from '#lib/server/recommendations.js';

const ROW_SIZE = 6;
// Past this, the row says "still working" instead of spinning forever. The
// backend keeps going and caches the result, so the next visit is fast.
const PICKS_TIMEOUT_MS = 20000;

const HERO_TYPES = ['TV', 'ONA', 'Movie'];
const HERO_MIN_SYNOPSIS = 60;
const HERO_SYNOPSIS_MAX = 240;
// MyAnimeList's mature ratings: "R+ - Mild Nudity" and "Rx - Hentai".
const MATURE_RATINGS = ['R+', 'Rx'];

/**
 * Unwraps one settled request into the shape the page needs, so a failure in
 * one section is reported separately from "nothing to show".
 *
 * @param {PromiseSettledResult<import('#lib/services/anime.js').AnimeListResponse>} result
 */
function toSection(result) {
    return {
        failed: result.status === 'rejected',
        items: result.status === 'fulfilled' ? (result.value?.data ?? []).slice(0, ROW_SIZE) : []
    };
}

/**
 * MyAnimeList synopses end with attributions that read oddly in a banner.
 *
 * @param {string} text
 */
function cleanSynopsis(text) {
    return text
        .replace(/\[Written by [^\]]*\]/gi, '')
        .replace(/\(Source:[^)]*\)/gi, '')
        .replace(/\s+/g, ' ')
        .trim();
}

/**
 * Cuts at a word boundary so the banner never ends mid-word.
 *
 * @param {string} text
 */
function excerpt(text) {
    if (text.length <= HERO_SYNOPSIS_MAX) return text;

    const cut = text.slice(0, HERO_SYNOPSIS_MAX);
    const space = cut.lastIndexOf(' ');
    const end = space > HERO_SYNOPSIS_MAX / 2 ? space : HERO_SYNOPSIS_MAX;

    return `${cut.slice(0, end).replace(/[\s,;:.\-–—]+$/, '')}…`;
}

/** @param {string | null} rating */
function isMature(rating) {
    return typeof rating === 'string' && MATURE_RATINGS.some((prefix) => rating.startsWith(prefix));
}





/**
 * The YouTube id of a trailer that can safely play as a muted background, or ''.
 * The backend decides what counts as playable.
 *
 * @param {import('#lib/services/anime.js').Anime} anime
 */
function trailerIdOf(anime) {
    return anime.trailer?.playable ? anime.trailer.youtubeId : '';
}

/**
 * Picks one currently-airing anime at random for the banner. It needs artwork,
 * a real synopsis and an id, and mature ratings are left out. Anime with a
 * playable trailer are preferred. Returns the card the page shows, and the
 * original so it can be removed from the row below.
 *
 * @param {import('#lib/services/anime.js').Anime[]} list
 */
function pickHero(list) {
    const candidates = list
        .map((anime) => ({
            anime,
            synopsis: cleanSynopsis(anime.synopsis ?? ''),
            trailerId: trailerIdOf(anime)
        }))
        .filter(
            ({ anime, synopsis }) =>
                HERO_TYPES.includes(anime.type ?? '') &&
                synopsis.length >= HERO_MIN_SYNOPSIS &&
                typeof anime.images?.large === 'string' &&
                anime.images.large.startsWith('https://') &&
                typeof anime.externalIds?.malId === 'number' &&
                !isMature(anime.rating)
        );

    if (candidates.length === 0) {
        return null;
    }

    const withTrailer = candidates.filter((candidate) => candidate.trailerId);
    const pool = withTrailer.length > 0 ? withTrailer : candidates;

    const { anime, synopsis, trailerId } = pool[Math.floor(Math.random() * pool.length)];

    const when =
        anime.season && anime.year
            ? `${anime.season.charAt(0).toUpperCase()}${anime.season.slice(1)} ${anime.year}`
            : anime.year
                ? String(anime.year)
                : '';

    return {
        anime,
        card: {
            malId: anime.externalIds.malId,
            title: anime.titles.english || anime.titles.default || 'Untitled anime',
            image: anime.images.large,
            trailerId,
            synopsis: excerpt(synopsis),
            score: anime.score,
            meta: [anime.type, when, anime.episodes ? `${anime.episodes} episodes` : '']
                .filter(Boolean)
                .join(' · '),
            genres: (anime.genres ?? [])
                .map((/** @type {{ name?: string }} */ genre) => genre.name)
                .filter(Boolean)
                .slice(0, 3)
        }
    };
}

/**
 * Never rejects, so an unawaited streamed promise can't become an unhandled
 * rejection. Every outcome is a state the page knows how to show.
 *
 * @param {string} token
 * @returns {Promise<{ state: string, items: import('#lib/server/recommendations.js').Recommendation[] }>}
 */
function loadPicks(token) {
    /** @type {ReturnType<typeof setTimeout> | undefined} */
    let timer;

    // This runs after the response has started, so it uses the plain global
    // fetch (the default) and not the request's own.
    const request = RecommendationsApi.forUser(token, ROW_SIZE)
        .then((response) => ({
            state: response?.status ?? 'no-matches',
            items: response?.data ?? []
        }))
        .catch((err) => ({
            state: err instanceof ApiError && err.status === 401 ? 'signed-out' : 'failed',
            items: []
        }));

    const timeout = new Promise((resolve) => {
        timer = setTimeout(() => resolve({ state: 'slow', items: [] }), PICKS_TIMEOUT_MS);
    });

    return /** @type {Promise<{ state: string, items: any[] }>} */ (
        Promise.race([request, timeout]).finally(() => clearTimeout(timer))
    );
}

/** @type {import('./$types').PageServerLoad} */
export async function load({ fetch, locals }) {
    // The four sections are started first, so they take the first upstream slots.
    const sections = Promise.allSettled([
        AnimeApi.seasonNow(1, { fetch }),
        AnimeApi.top('', 1, { fetch }),
        AnimeApi.top('bypopularity', 1, { fetch }),
        AnimeApi.seasonUpcoming(1, { fetch })
    ]);

    // Signed-out visitors get no row at all. Signed-in ones get a promise that
    // is deliberately not awaited here, so it streams in later.
    const picks = locals.token ? loadPicks(locals.token) : null;

    const [airing, top, popular, upcoming] = await sections;

    // The banner comes from the airing list, which is already loaded, and is
    // then taken out of the "Airing now" row so it never shows twice.
    const airingList = airing.status === 'fulfilled' ? (airing.value?.data ?? []) : [];
    const hero = pickHero(airingList);

    return {
        hero: hero ? hero.card : null,
        airing: {
            failed: airing.status === 'rejected',
            items: airingList.filter((anime) => anime !== hero?.anime).slice(0, ROW_SIZE)
        },
        top: toSection(top),
        popular: toSection(popular),
        upcoming: toSection(upcoming),
        picks
    };
}