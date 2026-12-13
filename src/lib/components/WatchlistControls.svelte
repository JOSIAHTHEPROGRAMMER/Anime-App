<script>
	import { applyAction, enhance } from '$app/forms';
	import { toast } from '#lib/stores/toast.svelte.js';

	/**
	 * The shape of a form action result, as far as this component reads it.
	 *
	 * @typedef {object} FormResult
	 * @property {'success' | 'failure' | 'redirect' | 'error'} type
	 * @property {{ error?: unknown } | undefined} [data]
	 */

	/** @type {{ entry: object | null, failed?: boolean, signedIn: boolean, loginHref: string }} */
	let { entry, failed = false, signedIn, loginHref } = $props();

	let pending = $state(false);

	const saved = $derived(Boolean(entry));
	const label = $derived(saved ? 'Remove from watchlist' : 'Add to watchlist');

	/**
	 * Ignores a second click while a request is in flight.
	 *
	 * @param {{ cancel: () => void }} input
	 */
	function handle({ cancel }) {
		if (pending) {
			cancel();
			return;
		}

		pending = true;

		// The entry changes after the request, so remember which way this click went.
		const removing = saved;

		return (
			/** @param {{ result: FormResult, update: (options?: { reset?: boolean }) => Promise<void> }} outcome */
			async ({ result, update }) => {
				try {
					if (result.type === 'redirect') {
						await applyAction(/** @type {any} */ (result));
						return;
					}

					if (result.type === 'failure' || result.type === 'error') {
						const message = result.type === 'failure' ? result.data?.error : undefined;

						// The action returns fixed, public messages (never backend text).
						toast.error(
							typeof message === 'string' ? message : 'Something went wrong. Please try again.'
						);
						return;
					}

					toast.success(removing ? 'Removed from your watchlist' : 'Added to your watchlist');

					await update({ reset: false });
				} finally {
					pending = false;
				}
			}
		);
	}
</script>

<div class="controls">
	{#if !signedIn}
		<a class="heart" href={loginHref} title="Sign in to add to your watchlist" aria-label="Sign in to add to your watchlist">
			♡
		</a>
	{:else if failed}
		<span class="heart disabled" title="Watchlist unavailable right now" aria-label="Watchlist unavailable right now">♡</span>
	{:else}
		<form method="post" action={saved ? '?/remove' : '?/add'} use:enhance={handle}>
			<button
				type="submit"
				class="heart"
				class:saved
				disabled={pending}
				title={label}
				aria-label={label}
				aria-pressed={saved}
			>
				{saved ? '♥' : '♡'}
			</button>
		</form>
	{/if}
</div>

<style>
	.controls {
		display: flex;
		align-items: center;
		gap: 12px;
		margin: 16px 0 8px;
	}

	.heart {
		display: grid;
		width: 44px;
		height: 44px;
		place-items: center;
		border: 1px solid var(--border);
		border-radius: 50%;
		background: var(--surface);
		color: var(--muted);
		font: inherit;
		font-size: 1.4rem;
		line-height: 1;
		text-decoration: none;
		cursor: pointer;
	}

	.heart:hover:not(:disabled):not(.disabled) {
		border-color: var(--accent);
		color: var(--accent);
	}

	.heart.saved {
		border-color: var(--accent);
		color: var(--accent);
	}

	.heart:disabled {
		cursor: progress;
		opacity: 0.6;
	}

	.heart.disabled {
		cursor: not-allowed;
		opacity: 0.5;
	}
</style>