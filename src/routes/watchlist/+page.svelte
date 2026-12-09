<script>
	import Dropdown from '#lib/components/Dropdown.svelte';
	import WatchlistRow from '#lib/components/WatchlistRow.svelte';

	const TABS = [
		{ value: '', label: 'All' },
		{ value: 'watching', label: 'Watching' },
		{ value: 'completed', label: 'Completed' },
		{ value: 'planning', label: 'Plan to watch' },
		{ value: 'paused', label: 'Paused' },
		{ value: 'dropped', label: 'Dropped' }
	];

	const SORTS = [
		{ value: 'updated', label: 'Recently updated' },
		{ value: 'added', label: 'Recently added' },
		{ value: 'title', label: 'Title (A–Z)' },
		{ value: 'progress', label: 'Most episodes watched' }
	];

	/** @type {{ data: import('./$types').PageData }} */
	let { data } = $props();

	let tab = $state('');
	let search = $state('');
	let sort = $state('updated');

	const entries = $derived(/** @type {any[]} */ (data.entries));

	const counts = $derived(
		Object.fromEntries(
			TABS.map((item) => [
				item.value,
				item.value ? entries.filter((entry) => entry.status === item.value).length : entries.length
			])
		)
	);

	const visible = $derived.by(() => {
		const query = search.trim().toLowerCase();

		const matches = entries.filter(
			(entry) =>
				(!tab || entry.status === tab) && (!query || entry.title.toLowerCase().includes(query))
		);

		// The server already returns entries newest-updated first.
		if (sort === 'added') {
			return [...matches].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
		}

		if (sort === 'title') {
			return [...matches].sort((a, b) => a.title.localeCompare(b.title));
		}

		if (sort === 'progress') {
			return [...matches].sort((a, b) => b.progress - a.progress);
		}

		return matches;
	});

	const tabLabel = $derived(TABS.find((item) => item.value === tab)?.label ?? 'All');
</script>

<svelte:head>
	<title>My watchlist</title>
</svelte:head>

<div class="page-container">
	<header>
		<p class="eyebrow">Your list</p>
		<h1>My watchlist</h1>
	</header>

	{#if data.failed}
		<p class="status-message" role="alert">
			Your watchlist couldn’t be loaded right now. Try refreshing the page.
		</p>
	{:else if entries.length === 0}
		<div class="empty">
			<p>Your watchlist is empty.</p>
			<p class="hint">Tap the heart on any anime page to add it here.</p>
			<a class="primary-link" href="/browse">Browse anime</a>
		</div>
	{:else}
		<nav class="tabs" aria-label="Filter by status">
			{#each TABS as item (item.value)}
				<button
					type="button"
					aria-pressed={tab === item.value}
					onclick={() => (tab = item.value)}
				>
					{item.label}
					<span>{counts[item.value]}</span>
				</button>
			{/each}
		</nav>

		<div class="toolbar">
			<input
				type="search"
				placeholder="Search your list"
				aria-label="Search your watchlist"
				bind:value={search}
			/>

			<Dropdown label="Sort by" options={SORTS} bind:value={sort} />

			<span class="count" aria-live="polite">
				{visible.length}
				{visible.length === 1 ? 'title' : 'titles'}
			</span>
		</div>

		{#if visible.length === 0}
			<p class="status-message">
				{#if search.trim()}
					No titles match “{search.trim()}”{tab ? ` in ${tabLabel}` : ''}.
				{:else}
					Nothing in {tabLabel} yet.
				{/if}
			</p>
		{:else}
			<ul class="rows">
				{#each visible as entry (entry._id)}
					<WatchlistRow {entry} />
				{/each}
			</ul>
		{/if}
	{/if}
</div>

<style>
	.page-container {
		width: min(1000px, calc(100% - 48px));
		margin: 0 auto;
		padding: 48px 0 80px;
	}

	.eyebrow {
		margin: 0 0 12px;
		color: var(--accent);
		font-size: 0.78rem;
		font-weight: 700;
		letter-spacing: 0.12em;
		text-transform: uppercase;
	}

	h1 {
		margin: 0;
		font-size: 2.2rem;
		letter-spacing: -0.04em;
	}

	.tabs {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin-top: 28px;
	}

	.tabs button {
		padding: 7px 14px;
		border: 1px solid var(--border);
		border-radius: 999px;
		background: transparent;
		color: inherit;
		font: inherit;
		font-size: 0.88rem;
		cursor: pointer;
	}

	.tabs button span {
		margin-left: 4px;
		color: var(--muted);
	}

	.tabs button[aria-pressed='true'] {
		border-color: var(--accent);
		color: var(--accent);
	}

	.toolbar {
		--dropdown-min-width: 210px;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px;
		margin: 20px 0 24px;
	}

	.toolbar input {
		flex: 1 1 220px;
		min-height: 44px;
		padding: 0 14px;
		border: 1px solid var(--border);
		border-radius: 10px;
		background: var(--surface);
		color: inherit;
		font: inherit;
	}

	.count {
		margin-left: auto;
		color: var(--muted);
		font-size: 0.85rem;
	}

	.rows {
		display: grid;
		gap: 12px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.empty {
		margin-top: 40px;
		padding: 40px 24px;
		border: 1px dashed var(--border);
		border-radius: 14px;
		text-align: center;
	}

	.empty p {
		margin: 0;
		font-weight: 650;
	}

	.empty .hint {
		margin-top: 6px;
		color: var(--muted);
		font-size: 0.9rem;
		font-weight: 400;
	}

	.primary-link {
		display: inline-block;
		margin-top: 20px;
		padding: 11px 22px;
		border-radius: 10px;
		background: var(--accent);
		color: white;
		font-weight: 700;
		text-decoration: none;
	}

	.status-message {
		margin-top: 28px;
		color: var(--muted);
	}

	@media (max-width: 600px) {
		.page-container {
			width: min(100% - 32px, 1000px);
			padding-top: 24px;
		}

		.count {
			width: 100%;
			margin-left: 0;
		}
	}
</style>