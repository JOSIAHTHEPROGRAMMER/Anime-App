// Client-only toast messages. Module state is shared by every visitor on the
// server, so call these from click handlers and use:enhance callbacks, never
// from load functions or +page.server.js.

const MAX_VISIBLE = 3;
const DURATION_MS = 4000;

/** @typedef {'success' | 'error' | 'info'} ToastKind */
/** @typedef {{ id: number, message: string, kind: ToastKind }} Toast */

/** @type {{ items: Toast[] }} */
export const toasts = $state({ items: [] });

let nextId = 1;

/** @type {Map<number, ReturnType<typeof setTimeout>>} */
const timers = new Map();

/**
 * @param {number} id
 */
export function dismiss(id) {
    const timer = timers.get(id);

    if (timer) {
        clearTimeout(timer);
        timers.delete(id);
    }

    toasts.items = toasts.items.filter((toast) => toast.id !== id);
}

/**
 * Shows a short message. Pass fixed strings only, never backend text.
 *
 * @param {string} message
 * @param {ToastKind} [kind]
 * @returns {number} The toast id.
 */
export function show(message, kind = 'info') {
    const id = nextId++;

    toasts.items = [...toasts.items, { id, message, kind }];

    // Beyond the cap, the oldest toast makes room.
    while (toasts.items.length > MAX_VISIBLE) {
        dismiss(toasts.items[0].id);
    }

    timers.set(
        id,
        setTimeout(() => dismiss(id), DURATION_MS)
    );

    return id;
}

export const toast = {
    /** @param {string} message */
    success: (message) => show(message, 'success'),
    /** @param {string} message */
    error: (message) => show(message, 'error'),
    /** @param {string} message */
    info: (message) => show(message, 'info')
};