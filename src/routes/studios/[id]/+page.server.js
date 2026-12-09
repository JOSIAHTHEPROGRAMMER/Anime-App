import { redirect } from '@sveltejs/kit';

/** @type {import('./$types').PageServerLoad} */
export function load({ params, url }) {
    // Same entity as /producers/[id]. Only numeric ids are forwarded, so a
    // crafted path can't turn this into an open redirect.
    if (!/^\d+$/.test(params.id)) {
        redirect(308, '/producers');
    }

    redirect(308, `/producers/${params.id}${url.search}`);
}