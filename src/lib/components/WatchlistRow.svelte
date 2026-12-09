<script>
	import { tick } from 'svelte';
	import { applyAction, enhance } from '$app/forms';
	import Dropdown from '#lib/components/Dropdown.svelte';

	/**
	 * @typedef {object} Entry
	 * @property {number | null} malId
	 * @property {string} title
	 * @property {string} imageUrl
	 * @property {number} totalEpisodes 0 means the total is unknown.
	 * @property {number} progress Episodes watched.
	 * @property {string} status
	 */

	/**
	 * The shape of a form action result, as far as this component reads it.
	 *
	 * @typedef {object} FormResult
	 * @property {'success' | 'failure' | 'redirect' | 'error'} type
	 * @property {{ error?: unknown } | undefined} [data]
	 */

	const STATUS_OPTIONS = [
		{ value: 'watching', label: 'Watching' },
		{ value: 'completed', label: 'Completed' },
		{ value: 'planning', label: 'Plan to watch' },
		{ value: 'paused', label: 'Paused' },
		{ value: 'dropped', label: 'Dropped' }
	];

	// Matches the backend's upper bound, used when the episode total is unknown.
	const MAX_UNKNOWN_TOTAL = 20000;

	/** @type {{ entry: Entry }} */
	let { entry } = $props();

	let pending = $state(false);
	let error = $state('');
	let progressValue = $state(0);
	// Bumped after a failed status change, so the dropdown remounts on the saved value.
	let statusKey = $state(0);

	/** @type {HTMLFormElement | undefined} */
	let statusForm = $state();
	/** @type {HTMLFormElement | undefined} */
	let progressForm = $state();

	// The backend keys entries on the MAL id, so entries without one are read-only.
	const editable = $derived(entry.malId !== null);
	const known = $derived(entry.totalEpisodes > 0);
	const max = $derived(entry.totalEpisodes > 0 ? entry.totalEpisodes : MAX_UNKNOWN_TOTAL);

	// Keep the number field in step with the saved value after every update.
	$effect(() => {
		progressValue = entry.progress;
	});

	async function changeStatus() {
		// Let the dropdown's hidden input pick up the new value before submitting.
		await tick();
		statusForm?.requestSubmit();
	}

	/** @param {number} delta */
	function step(delta) {
		const next = Math.min(max, Math.max(0, (Number(progressValue) || 0) + delta));

		if (next === progressValue) return;

		progressValue = next;
		progressForm?.requestSubmit();
	}

	function commitProgress() {
		const rounded = Math.round(Number(progressValue));

		progressValue = Number.isFinite(rounded)
			? Math.min(max, Math.max(0, rounded))
			: entry.progress;

		if (progressValue !== entry.progress) {
			progressForm?.requestSubmit();
		}
	}

	/**
	 * Shared by every form in the row. Ignores a second submit while one is in flight.
	 *
	 * @param {{ cancel: () => void }} input
	 */
	function handle({ cancel }) {
		if (pending) {
			cancel();
			return;
		}

		pending = true;
		error = '';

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

						error = typeof message === 'string' ? message : 'Something went wrong. Please try again.';
						progressValue = entry.progress;
						statusKey += 1;
						return;
					}

					await update({ reset: false });
				} finally {
					pending = false;
				}
			}
		);
	}
</script>

<li class="row" class:busy={pending}>
	{#if editable}
		<a class="poster" href={`/anime/${entry.malId}`} tabindex="-1" aria-hidden="true">
			{#if entry.imageUrl}
				<img src={entry.imageUrl} alt="" loading="lazy" />
			{/if}
		</a>
	{:else}
		<div class="poster" aria-hidden="true">
			{#if entry.imageUrl}
				<img src={entry.imageUrl} alt="" loading="lazy" />
			{/if}
		</div>
	{/if}

	<div class="main">
		<h2>
			{#if editable}
				<a href={`/anime/${entry.malId}`}>{entry.title}</a>
			{:else}
				{entry.title}
			{/if}
		</h2>

		{#if editable}
			<div class="controls">
				<form bind:this={statusForm} method="post" action="?/update" use:enhance={handle}>
					<input type="hidden" name="malId" value={entry.malId} />
					{#key statusKey}
						<Dropdown
							name="status"
							label="Status"
							options={STATUS_OPTIONS}
							value={entry.status}
							onchange={changeStatus}
						/>
					{/key}
					<noscript><button type="submit">Save</button></noscript>
				</form>

				<form bind:this={progressForm} method="post" action="?/update" use:enhance={handle}>
					<input type="hidden" name="malId" value={entry.malId} />
					<div class="stepper">
						<button
							type="button"
							aria-label="One episode less"
							disabled={pending || progressValue <= 0}
							onclick={() => step(-1)}
						>
							−
						</button>
						<input
							type="number"
							name="progress"
							aria-label="Episodes watched"
							min="0"
							{max}
							step="1"
							inputmode="numeric"
							bind:value={progressValue}
							onchange={commitProgress}
						/>
						<button
							type="button"
							aria-label="One episode more"
							disabled={pending || progressValue >= max}
							onclick={() => step(1)}
						>
							+
						</button>
						{#if known}
							<span class="total">/ {entry.totalEpisodes}</span>
						{/if}
					</div>
					<noscript><button type="submit">Save</button></noscript>
				</form>

				<form method="post" action="?/remove" use:enhance={handle}>
					<input type="hidden" name="malId" value={entry.malId} />
					<button type="submit" class="remove" disabled={pending}>Remove</button>
				</form>
			</div>

			{#if known}
				<progress value={entry.progress} max={entry.totalEpisodes} aria-label="Watch progress">
					{entry.progress} of {entry.totalEpisodes}
				</progress>
			{/if}
		{:else}
			<p class="readonly">
				This entry has no MyAnimeList ID, so it can’t be edited from here.
			</p>
		{/if}

		{#if error}
			<p class="error" role="alert">{error}</p>
		{/if}
	</div>
</li>

<style>
	.row {
		display: flex;
		gap: 16px;
		padding: 14px;
		border: 1px solid var(--border);
		border-radius: 14px;
		background: var(--surface);
		list-style: none;
	}

	.row.busy {
		opacity: 0.75;
	}

	.poster {
		display: block;
		width: 72px;
		height: 104px;
		flex: none;
		overflow: hidden;
		border-radius: 8px;
		background: var(--border);
	}

	.poster img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.main {
		display: grid;
		flex: 1;
		min-width: 0;
		align-content: start;
		gap: 12px;
	}

	h2 {
		margin: 0;
		font-size: 1rem;
		font-weight: 650;
		line-height: 1.35;
	}

	h2 a {
		color: inherit;
		text-decoration: none;
	}

	.controls {
		--dropdown-min-width: 160px;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px;
	}

	.stepper {
		display: flex;
		align-items: center;
		gap: 6px;
	}

	.stepper button {
		width: 40px;
		height: 44px;
		border: 1px solid var(--border);
		border-radius: 10px;
		background: transparent;
		color: inherit;
		font: inherit;
		font-size: 1.2rem;
		cursor: pointer;
	}

	.stepper button:disabled {
		cursor: not-allowed;
		opacity: 0.4;
	}

	.stepper input {
		width: 70px;
		min-height: 44px;
		padding: 0 8px;
		border: 1px solid var(--border);
		border-radius: 10px;
		background: var(--surface);
		color: inherit;
		font: inherit;
		font-size: 0.9rem;
		text-align: center;
	}

	.total {
		color: var(--muted);
		font-size: 0.9rem;
	}

	.remove {
		min-height: 44px;
		padding: 0 14px;
		border: 1px solid var(--border);
		border-radius: 10px;
		background: transparent;
		color: var(--muted);
		font: inherit;
		font-size: 0.85rem;
		cursor: pointer;
	}

	.remove:disabled {
		cursor: progress;
		opacity: 0.6;
	}

	progress {
		width: 100%;
		max-width: 420px;
		height: 6px;
		accent-color: var(--accent);
	}

	.readonly {
		margin: 0;
		color: var(--muted);
		font-size: 0.85rem;
	}

	.error {
		margin: 0;
		color: #ff8589;
		font-size: 0.85rem;
	}

	@media (max-width: 600px) {
		.poster {
			width: 56px;
			height: 80px;
		}
	}
</style>