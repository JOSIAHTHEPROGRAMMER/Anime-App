import { fail, redirect } from '@sveltejs/kit';
import { ApiError } from '#lib/services/api.js';
import { ProfileApi } from '#lib/server/profile.js';

const LOGIN_PATH = '/login?redirectTo=%2Fsettings';

const MAX_USERNAME_LENGTH = 30;
const MAX_BIO_LENGTH = 300;
const MAX_AVATAR_BYTES = 5 * 1024 * 1024; // matches the backend's multipart limit
const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/**
 * @param {App.Locals} locals
 * @returns {string}
 */
function requireToken(locals) {
    if (!locals.token) {
        redirect(303, LOGIN_PATH);
    }

    return locals.token;
}

/**
 * Turns an API failure into a form error with a fixed message, so backend
 * wording never reaches the page. An expired session goes back to sign-in.
 *
 * @param {unknown} err
 * @param {string} section Which form on the page the error belongs to.
 * @param {{ conflict?: string, fallback: string }} messages
 */
function failFrom(err, section, messages) {
    if (err instanceof ApiError) {
        if (err.status === 401) {
            redirect(303, LOGIN_PATH);
        }

        if (err.status === 409 && messages.conflict) {
            return fail(409, { section, error: messages.conflict });
        }

        if (err.status === 400) {
            return fail(400, { section, error: 'Those details aren’t valid.' });
        }
    }

    return fail(502, { section, error: messages.fallback });
}

/** @type {import('./$types').PageServerLoad} */
export function load({ locals }) {
    if (!locals.user) {
        redirect(303, LOGIN_PATH);
    }

    // The layout's user object already carries everything the page shows.
    return {};
}

/** @type {import('./$types').Actions} */
export const actions = {
    profile: async ({ request, locals, fetch }) => {
        const token = requireToken(locals);
        const form = await request.formData();

        const username = String(form.get('username') ?? '').trim();
        const bio = String(form.get('bio') ?? '').trim();

        if (!username) {
            return fail(400, { section: 'profile', error: 'Enter a username.', username, bio });
        }

        if (username.length > MAX_USERNAME_LENGTH || !/^[\w.-]+$/.test(username)) {
            return fail(400, {
                section: 'profile',
                error: 'Use up to 30 letters, numbers, dots, dashes or underscores.',
                username,
                bio
            });
        }

        if (bio.length > MAX_BIO_LENGTH) {
            return fail(400, {
                section: 'profile',
                error: `Keep your bio under ${MAX_BIO_LENGTH} characters.`,
                username,
                bio
            });
        }

        try {
            await ProfileApi.updateSettings(token, { username, bio }, { fetch });
        } catch (err) {
            const failure = failFrom(err, 'profile', {
                conflict: 'That username is already taken.',
                fallback: 'Couldn’t save your profile. Please try again.'
            });

            return fail(failure.status, { ...failure.data, username, bio });
        }

        return { section: 'profile', success: true };
    },

    privacy: async ({ request, locals, fetch }) => {
        const token = requireToken(locals);
        const form = await request.formData();

        // An unchecked checkbox sends nothing, so presence means "public".
        const watchlistPublic = form.get('watchlistPublic') === 'on';

        try {
            await ProfileApi.updateSettings(token, { watchlistPublic }, { fetch });
        } catch (err) {
            return failFrom(err, 'privacy', {
                fallback: 'Couldn’t save that setting. Please try again.'
            });
        }

        return { section: 'privacy', success: true };
    },

    avatar: async ({ request, locals, fetch }) => {
        const token = requireToken(locals);
        const form = await request.formData();
        const file = form.get('avatar');

        if (!(file instanceof File) || file.size === 0) {
            return fail(400, { section: 'avatar', error: 'Choose an image to upload.' });
        }

        if (!AVATAR_TYPES.includes(file.type)) {
            return fail(400, { section: 'avatar', error: 'Use a JPG, PNG or WebP image.' });
        }

        if (file.size > MAX_AVATAR_BYTES) {
            return fail(400, { section: 'avatar', error: 'That image is over 5 MB.' });
        }

        try {
            await ProfileApi.uploadAvatar(token, file, { fetch });
        } catch (err) {
            return failFrom(err, 'avatar', {
                fallback: 'Couldn’t upload that image. Please try again.'
            });
        }

        return { section: 'avatar', success: true };
    }
};