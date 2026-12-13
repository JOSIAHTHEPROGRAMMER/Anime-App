<script>
	import { enhance } from '$app/forms';
		import { toast } from '#lib/stores/toast.svelte.js';



	const MAX_LENGTH = 5000;

	/**
	 * @type {{
	 *   initial?: { rating: number, body: string } | null,
	 *   failure?: { error?: string, body?: string, rating?: number } | null,
	 *   oncancel?: (() => void) | null,
	 *   onsaved?: () => void
	 * }}
	 */
	let { initial = null, failure = null, oncancel = null, onsaved = () => {} } = $props();

	// A failed save returns what was typed, so it wins over the saved review.
	let rating = $state(0);
	let body = $state('');
	let pending = $state(false);

	$effect(() => {
		rating = failure?.rating ?? initial?.rating ?? 0;
		body = failure?.body ?? initial?.body ?? '';
	});

	const remaining = $derived(MAX_LENGTH - body.length);
	const editing = $derived(Boolean(initial));

	/** @param {number} value */
	function pick(value) {
		rating = value;
	}

	/**
	 * Ignores a second submit while one is in flight.
	 *
	 * @param {{ cancel: () => void }} input
	 */
	function handle({ cancel }) {
		if (pending) {
			cancel();
			return;
		}

		pending = true;
		// Read now: after saving, the page data refreshes and this form may be
		// replaced by the "your review" card.
		const wasEditing = editing;

		return async (/** @type {{ result: any, update: (options?: { reset?: boolean }) => Promise<void> }} */ { result, update }) => {
			try {
				// Keep what was typed on failure, and clear nothing on success: the
				// saved review re-renders from fresh page data.
				await update({ reset: false });

				if (result.type === 'success') {
					toast.success(wasEditing ? 'Review updated' : 'Review posted');
					onsaved();
				}
			} finally {
				pending = false;
			}
		};
	}
</script>

<form class="review-form" method="post" action="?/review" use:enhance={handle}>
	<fieldset>
		<legend>Your rating</legend>
		<div class="ratings">
			{#each Array.from({ length: 10 }, (_, i) => i + 1) as value}
				<label class:active={rating === value}>
					<input
						type="radio"
						name="rating"
						{value}
						checked={rating === value}
						onchange={() => pick(value)}
						required
					/>
					<span>{value}</span>
				</label>
			{/each}
		</div>
	</fieldset>

	<label class="text">
		<span class="label">Your review</span>
		<textarea
			name="body"
			rows="5"
			maxlength={MAX_LENGTH}
			placeholder="What did you think? Avoid spoilers where you can."
			bind:value={body}
			required
		></textarea>
		<span class="counter" class:low={remaining < 200}>
			{remaining.toLocaleString('en-US')} characters left
		</span>
	</label>

	{#if failure?.error}
		<p class="error" role="alert">{failure.error}</p>
	{/if}

	<div class="buttons">
		<button type="submit" class="primary" disabled={pending}>
			{pending ? 'Saving…' : editing ? 'Save changes' : 'Post review'}
		</button>
		{#if oncancel}
			<button type="button" class="secondary" onclick={oncancel} disabled={pending}>Cancel</button>
		{/if}
	</div>
</form>

<style>
	.review-form {
		display: grid;
		gap: 18px;
	}

	fieldset {
		margin: 0;
		padding: 0;
		border: 0;
	}

	legend,
	.label {
		margin-bottom: 8px;
		font-size: 0.85rem;
		font-weight: 600;
	}

	.ratings {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}

	.ratings label {
		position: relative;
		cursor: pointer;
	}

	.ratings input {
		position: absolute;
		inset: 0;
		opacity: 0;
		cursor: pointer;
	}

	.ratings span {
		display: grid;
		width: 40px;
		height: 40px;
		place-items: center;
		border: 1px solid var(--border);
		border-radius: 10px;
		background: var(--surface);
		font-weight: 650;
	}

	.ratings label:hover span,
	.ratings input:focus-visible + span {
		border-color: var(--accent);
		color: var(--accent);
	}

	.ratings label.active span {
		border-color: var(--accent);
		background: var(--accent);
		color: white;
	}

	.text {
		display: grid;
		gap: 6px;
	}

	textarea {
		padding: 12px 14px;
		border: 1px solid var(--border);
		border-radius: 10px;
		background: var(--surface);
		color: inherit;
		font: inherit;
		line-height: 1.6;
		resize: vertical;
	}

	textarea:focus-visible {
		border-color: var(--accent);
		outline: 2px solid var(--accent);
		outline-offset: 1px;
	}

	.counter {
		justify-self: end;
		color: var(--muted);
		font-size: 0.78rem;
	}

	.counter.low {
		color: #ffc53d;
	}

	.error {
		margin: 0;
		padding: 10px 14px;
		border: 1px solid #e5484d;
		border-radius: 10px;
		color: #ff8589;
		font-size: 0.88rem;
	}

	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
	}

	.primary,
	.secondary {
		min-height: 42px;
		padding: 0 22px;
		border-radius: 10px;
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}

	.primary {
		border: 0;
		background: var(--accent);
		color: white;
	}

	.secondary {
		border: 1px solid var(--border);
		background: transparent;
		color: inherit;
	}

	.primary:disabled,
	.secondary:disabled {
		cursor: progress;
		opacity: 0.6;
	}

	@media (max-width: 500px) {
		.ratings span {
			width: 34px;
			height: 34px;
		}
	}
</style>