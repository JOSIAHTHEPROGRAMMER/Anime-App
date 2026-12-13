// Client-only toast messages. Module state is shared by every visitor on the
// server, so call these from click handlers and use:enhance callbacks, never
// from load functions or +page.server.js.

const MAX_VISIBLE = 3;
const DURATION_MS = 4000;
const ACTION_DURATION_MS = 8000;

/** @typedef {'success' | 'error' | 'info'} ToastKind */
/** @typedef {{ label: string, run: () => void }} ToastAction */
/** @typedef {{ id: number, message: string, kind: ToastKind, action?: ToastAction }} Toast */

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
 * Shows a short message. Pass fixed strings only, never backend text. An
 * optional action adds a button, such as Undo, and gives it more time.
 *
 * @param {string} message
 * @param {ToastKind} [kind]
 * @param {ToastAction} [action]
 * @returns {number} The toast id.
 */
export function show(message, kind = 'info', action) {
    const id = nextId++;

    toasts.items = [...toasts.items, { id, message, kind, action }];

    // Beyond the cap, the oldest toast makes room.
    while (toasts.items.length > MAX_VISIBLE) {
        dismiss(toasts.items[0].id);
    }

    timers.set(
        id,
        setTimeout(() => dismiss(id), action ? ACTION_DURATION_MS : DURATION_MS)
    );

    return id;
}

export const toast = {
    /** @param {string} message */
    success: (message) => show(message, 'success'),
    /** @param {string} message */
    error: (message) => show(message, 'error'),
    /** @param {string} message @param {ToastAction} [action] */
    info: (message, action) => show(message, 'info', action)
};