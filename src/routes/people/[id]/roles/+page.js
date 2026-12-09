import { error } from '@sveltejs/kit';
import { AnimeApi } from '#lib/services/anime.js';
import { ApiError } from '#lib/services/api.js';

const PAGE_SIZE = 24;
const TABS = ['voice', 'staff'];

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

    const list = tab === 'voice' ? voiceRoles : staffCredits;
    const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
    const requestedPage = Number.parseInt(url.searchParams.get('page') ?? '1', 10) || 1;
    const page = Math.min(Math.max(1, requestedPage), totalPages);

    return {
        id: params.id,
        name: person.name,
        tab,
        page,
        totalPages,
        pageSize: PAGE_SIZE,
        counts: { voice: voiceRoles.length, staff: staffCredits.length },
        items: list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
    };
}