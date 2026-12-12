const DEFAULT_DEV_BASE = 'http://localhost:3000/api';

const configuredBase = import.meta.env.VITE_API_BASE_URL;

// A production build has to be told where the backend is. Quietly falling back
// to localhost there makes every request fail in a way that looks like a
// network problem, so it is reported plainly in the logs instead.
const missingProductionBase = import.meta.env.PROD && !configuredBase;

const API_BASE = (configuredBase || DEFAULT_DEV_BASE).replace(/\/+$/, '');

let reportedMissingBase = false;

export class ApiError extends Error {
    /**
     * @param {string} message
     * @param {number} status HTTP status, or 0 when the server was unreachable.
     * @param {any} [body] Parsed error body, when the server sent one.
     */
    constructor(message, status, body = null) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
        this.body = body;
    }
}

/**
 * @typedef {Record<string, string | number | boolean | null | undefined>} QueryParams
 */

/**
 * @typedef {Omit<RequestInit, 'body'> & {
 *   query?: QueryParams,
 *   json?: unknown,
 *   formData?: FormData,
 *   token?: string | null,
 *   fetch?: typeof fetch
 * }} ApiRequestOptions
 */

/**
 * Builds a query string, skipping empty values.
 *
 * @param {QueryParams} [params]
 * @returns {string} Query string with a leading "?", or an empty string.
 */
export function buildQuery(params = {}) {
    const query = new URLSearchParams();

    for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== null && value !== '') {
            query.set(key, String(value));
        }
    }

    const text = query.toString();

    return text ? `?${text}` : '';
}

/**
 * @param {string} path Path relative to the API base, starting with "/".
 * @param {ApiRequestOptions} [options]
 * @returns {Promise<any>}
 */
export async function apiRequest(path, options = {}) {
    if (missingProductionBase) {
        if (!reportedMissingBase) {
            reportedMissingBase = true;
            console.error(
                '[api] VITE_API_BASE_URL was not set when this app was built, so it has no ' +
                'backend address. Set it in the host environment settings (it must end in ' +
                '/api) and rebuild: the value is baked in at build time.'
            );
        }

        throw new ApiError('Unable to reach the server.', 0);
    }

    const {
        query,
        json,
        formData,
        token,
        fetch: fetchFn = fetch,
        headers: initHeaders,
        ...init
    } = options;

    const headers = new Headers(initHeaders);

    if (!headers.has('Accept')) {
        headers.set('Accept', 'application/json');
    }

    /** @type {string | FormData | undefined} */
    let requestBody;

    if (json !== undefined) {
        headers.set('Content-Type', 'application/json');
        requestBody = JSON.stringify(json);
    } else if (formData !== undefined) {
        // No Content-Type here: the runtime adds it, with the multipart boundary.
        requestBody = formData;
    }

    if (token) {
        headers.set('Authorization', `Bearer ${token}`);
    }

    let response;

    try {
        response = await fetchFn(`${API_BASE}${path}${buildQuery(query)}`, {
            ...init,
            headers,
            body: requestBody
        });
    } catch (cause) {
        // Only the address and path are logged: never the query, a token or a body.
        console.error(`[api] could not reach ${API_BASE}${path}:`, cause);

        throw new ApiError('Unable to reach the server.', 0);
    }

    const text = await response.text();

    /** @type {any} */
    let responseBody = null;

    if (text) {
        try {
            responseBody = JSON.parse(text);
        } catch {
            if (response.ok) {
                throw new ApiError('The server returned an invalid response.', 502);
            }
        }
    }

    if (!response.ok) {
        // 4xx answers are normal (not found, bad input), so only server errors are logged.
        if (response.status >= 500) {
            console.error(`[api] ${init.method ?? 'GET'} ${path} -> ${response.status}`);
        }

        const message =
            responseBody?.error ??
            responseBody?.message ??
            `Request failed with status ${response.status}`;

        throw new ApiError(message, response.status, responseBody);
    }

    return responseBody;
}