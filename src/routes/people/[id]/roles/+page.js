import { error } from '@sveltejs/kit';
import { AnimeApi } from '#lib/services/anime.js';
import { ApiError } from '#lib/services/api.js';

const PAGE_SIZE = 24;
const TABS = ['voice', 'staff'];
const ROLES = ['all', 'main', 'supporting'];
const SORTS = ['default', 'title'];

/**
 * Main roles first. Array.prototype.sort is stable, so everything else
 * keeps the provider's order.
 *
 * @param {string | null} role
 * @returns {number}
 */
function rolePriority(role) {
    return role === 'Main' ? 0 : 1;
}

/**
 * @param {{ anime: { titles: { english?: string | null, default?: string | null } } }} credit
 * @returns {string}
 */
function creditTitle(credit) {
    return credit.anime.titles.english || credit.anime.titles.default || '';
}


/**
 * Case-insensitive match on the anime title and, depending on the tab, the
 * character name or the staff position.
 *
 * @param {any} credit
 * @param {string} needle Already lowercased.
 * @returns {boolean}
 */
function matchesSearch(credit, needle) {
    const titles = credit.anime.titles;
    const fields = [
        titles.english,
        titles.default,
        titles.japanese,
        credit.character?.name,
        credit.position
    ];

    return fields.some((field) => typeof field === 'string' && field.toLowerCase().includes(needle));
}




/** @type {import('./$types').PageLoad} */
export async function load({ fetch, params, url }) {
    if (!/^\d+$/.test(params.id)) {
        error(404, 'Person not found');
    }

    let response;

    try {
        response = await AnimeApi.personById(params.id, { fetch });
    } catch (err) {
        if (err instanceof ApiError && err.status === 404) {
            error(404, 'Person not found');
        }

        error(502, 'Unable to load this person right now.');
    }

    const person = response?.data;

    if (!person) {
        error(502, 'Unable to load this person right now.');
    }

    const voiceRoles = [...person.voiceRoles].sort(
        (a, b) => rolePriority(a.role) - rolePriority(b.role)
    );
    const staffCredits = person.staffCredits;

    // Default to whichever list actually has entries.
    const requestedTab = url.searchParams.get('tab') ?? '';
    const tab = TABS.includes(requestedTab)
        ? requestedTab
        : voiceRoles.length >= staffCredits.length
            ? 'voice'
            : 'staff';

    const requestedRole = url.searchParams.get('role') ?? '';
    const requestedSort = url.searchParams.get('sort') ?? '';

    // The role filter only means something for voice credits.
    const role = tab === 'voice' && ROLES.includes(requestedRole) ? requestedRole : 'all';
    const sort = SORTS.includes(requestedSort) ? requestedSort : 'default';
    const q = (url.searchParams.get('q') ?? '').trim().slice(0, 100);

    // Voice roles and staff credits have different shapes, and the role filter
    // only runs on voice ones, so the list is typed loosely here. The page
    // already treats `items` the same way.
    /** @type {any[]} */
    let list = tab === 'voice' ? voiceRoles : staffCredits;

    if (role === 'main') list = list.filter((credit) => credit.role === 'Main');
    if (role === 'supporting') list = list.filter((credit) => credit.role !== 'Main');

    if (q) {
        const needle = q.toLowerCase();
        list = list.filter((credit) => matchesSearch(credit, needle));
    }

    if (sort === 'title') {
        list = [...list].sort((a, b) => creditTitle(a).localeCompare(creditTitle(b)));
    }

    const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
    const requestedPage = Number.parseInt(url.searchParams.get('page') ?? '1', 10) || 1;
    const page = Math.min(Math.max(1, requestedPage), totalPages);

    return {
        id: params.id,
        name: person.name,
        tab,
        role,
        sort,
        q,
        page,
        totalPages,
        pageSize: PAGE_SIZE,
        // Tab counts stay unfiltered; filteredTotal is what the current view holds.
        counts: { voice: voiceRoles.length, staff: staffCredits.length },
        filteredTotal: list.length,
        items: list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
    };
}