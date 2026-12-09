<script>
	import Dropdown from '#lib/components/Dropdown.svelte';

	/** @type {{ data: import('./$types').PageData }} */
	let { data } = $props();

	let search = $state('');
	let position = $state('');

	const staff = $derived(/** @type {any[]} */ (data.staff));

	// Distinct jobs across the whole list, for the filter dropdown.
	const positionOptions = $derived([
		{ value: '', label: 'All jobs' },
		...[...new Set(staff.flatMap((entry) => entry.positions))]
			.sort()
			.map((job) => ({ value: job, label: job }))
	]);

	const filtered = $derived.by(() => {
		const query = search.trim().toLowerCase();

		return staff.filter((entry) => {
			if (position && !entry.positions.includes(position)) {
				return false;
			}

			return !query || entry.person.name.toLowerCase().includes(query);
		});
	});

	const hasFilters = $derived(Boolean(search.trim() || position));

	function clearFilters() {
		search = '';
		position = '';
	}
</script>

<svelte:head>
	<title>Staff · {data.title}</title>
</svelte:head>

<div class="page-container">
	<a class="back-link" href={`/anime/${data.malId}`}>← Back to {data.title}</a>
	<h1>Staff</h1>

	{#if staff.length === 0}
		<p class="status-message">No staff are listed for this anime yet.</p>
	{:else}
		<div class="toolbar">
			<input type="search" placeholder="Search by name" aria-label="Search staff" bind:value={search} />

			<Dropdown label="Filter by job" options={positionOptions} bind:value={position} />

			{#if hasFilters}
				<button type="button" class="clear" onclick={clearFilters}>Clear</button>
			{/if}

			<span class="count" aria-live="polite">
				{filtered.length} of {staff.length}
			</span>
		</div>

		{#if filtered.length === 0}
			<p class="status-message">No staff match your search.</p>
		{:else}
			<ul class="rows">
				{#each filtered as entry (entry.person.externalIds.malId)}
					<li>
						<a class="row" href={`/people/${entry.person.externalIds.malId}`}>
							{#if entry.person.images.image ?? entry.person.images.small}
								<img
									src={entry.person.images.image ?? entry.person.images.small}
									alt=""
									loading="lazy"
								/>
							{:else}
								<span class="thumb-placeholder" aria-hidden="true">
									{entry.person.name.trim().slice(0, 1).toUpperCase() || '?'}
								</span>
							{/if}
							<div>
								<h2>{entry.person.name}</h2>
								{#if entry.positions.length > 0}
									<p>{entry.positions.join(', ')}</p>
								{/if}
							</div>
						</a>
					</li>
				{/each}
			</ul>
		{/if}
	{/if}
</div>

<style>
	.page-container {
		width: min(1000px, calc(100% - 48px));
		margin: 0 auto;
		padding: 32px 0 80px;
	}

	.back-link {
		color: var(--muted);
		font-size: 0.9rem;
		text-decoration: none;
	}

	h1 {
		margin: 16px 0 24px;
		font-size: 2rem;
		letter-spacing: -0.04em;
	}

	.toolbar {
		--dropdown-min-width: 220px;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px;
		margin-bottom: 20px;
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

	.clear {
		padding: 8px 14px;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: transparent;
		color: var(--muted);
		font: inherit;
		font-size: 0.85rem;
		cursor: pointer;
	}

	.count {
		margin-left: auto;
		color: var(--muted);
		font-size: 0.85rem;
	}

	.rows {
		display: grid;
		gap: 10px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.row {
		display: flex;
		align-items: center;
		gap: 14px;
		padding: 12px 14px;
		border: 1px solid var(--border);
		border-radius: 12px;
		background: var(--surface);
		color: inherit;
		text-decoration: none;
	}

	.row img,
	.thumb-placeholder {
		display: grid;
		width: 52px;
		height: 68px;
		flex: none;
		place-items: center;
		border-radius: 8px;
		background: var(--border);
		color: var(--muted);
		font-weight: 700;
		object-fit: cover;
	}

	h2 {
		margin: 0;
		font-size: 0.95rem;
		font-weight: 650;
	}

	.row p {
		margin: 4px 0 0;
		color: var(--muted);
		font-size: 0.82rem;
		line-height: 1.4;
	}

	.status-message {
		color: var(--muted);
	}

	@media (max-width: 700px) {
		.page-container {
			width: min(100% - 32px, 1000px);
		}

		.count {
			width: 100%;
			margin-left: 0;
		}
	}
</style>