const API_BASE = (
    import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api'
).replace(/\/+$/, '');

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
    } catch {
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
        const message =
            responseBody?.error ??
            responseBody?.message ??
            `Request failed with status ${response.status}`;

        throw new ApiError(message, response.status, responseBody);
    }

    return responseBody;
}