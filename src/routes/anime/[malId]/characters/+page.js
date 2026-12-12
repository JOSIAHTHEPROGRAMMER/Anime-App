import { error } from '@sveltejs/kit';
import { AnimeApi } from '#lib/services/anime.js';
import { ApiError } from '#lib/services/api.js';

const ROLES = ['all', 'main', 'supporting'];
const SORTS = ['default', 'title', 'favorites'];

/**
 * Case-insensitive match on the character name or any of their voice actors.
 *
 * @param {any} character
 * @param {string} needle Already lowercased.
 * @returns {boolean}
 */
function matchesSearch(character, needle) {
    const names = [character.name, ...character.voiceActors.map((/** @type {any} */ v) => v.person?.name)];

    return names.some((name) => typeof name === 'string' && name.toLowerCase().includes(needle));
}

/** @type {import('./$types').PageLoad} */
export async function load({ fetch, params, url }) {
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

    /** @type {any[]} */
    const all = charsResult.value?.data ?? [];

    // Built from the whole cast, so the choices don't shrink as filters apply.
    const languages = [
        ...new Set(
            all.flatMap((character) =>
                character.voiceActors.map((/** @type {any} */ v) => v.language).filter(Boolean)
            )
        )
    ].sort();

    // Only values from the allowlists get through.
    const requestedRole = url.searchParams.get('role') ?? '';
    const requestedSort = url.searchParams.get('sort') ?? '';
    const requestedLanguage = url.searchParams.get('language') ?? '';

    const role = ROLES.includes(requestedRole) ? requestedRole : 'all';
    const sort = SORTS.includes(requestedSort) ? requestedSort : 'default';
    const language = languages.includes(requestedLanguage) ? requestedLanguage : '';
    const q = (url.searchParams.get('q') ?? '').trim().slice(0, 100);

    let list = all;

    if (role === 'main') list = list.filter((character) => character.role === 'Main');
    if (role === 'supporting') list = list.filter((character) => character.role !== 'Main');

    // With a language picked, keep only characters voiced in that language.
    if (language) {
        list = list.filter((character) =>
            character.voiceActors.some((/** @type {any} */ v) => v.language === language)
        );
    }

    if (q) {
        const needle = q.toLowerCase();
        list = list.filter((character) => matchesSearch(character, needle));
    }

    if (sort === 'title') {
        list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    }

    if (sort === 'favorites') {
        list = [...list].sort((a, b) => (b.favorites ?? 0) - (a.favorites ?? 0));
    }

    return {
        malId: params.malId,
        title: anime?.titles?.english || anime?.titles?.default || 'Anime',
        characters: list,
        total: all.length,
        languages,
        q,
        role,
        sort,
        language
    };
}