<script>
	import AnimeCard from '#lib/components/AnimeCard.svelte';
	import Dropdown from '#lib/components/Dropdown.svelte';
	import SkeletonGrid from '#lib/components/SkeletonGrid.svelte';
	import { navigating } from '$app/state';
	import { PRESETS } from '#lib/services/presets.js';

	/** @type {{ data: import('./$types').PageData }} */
	let { data } = $props();

	const presetEntries = Object.entries(PRESETS);



	// True only while moving from one browse URL to another (a filter, sort,
	// search or page change). Arriving from another page is covered by the
	// progress bar, since this page isn't mounted yet.
	const loading = $derived(
		navigating?.from?.url.pathname === '/browse' && navigating?.to?.url.pathname === '/browse'
	);


	const heading = $derived(
		data.preset ? PRESETS[data.preset].label : data.q ? `Results for “${data.q}”` : 'Find anime'
	);

	const genreOptions = $derived([
		{ value: '', label: 'All genres' },
		
		...data.genres.map(
			(/** @type {{ externalIds: { malId: number }, name: string }} */ genre) => ({
				value: String(genre.externalIds.malId),
				label: genre.name
			})
		)

		
	]);

	const typeOptions = $derived([{ value: '', label: 'Any type' }, ...data.typeOptions]);
	const statusOptions = $derived([{ value: '', label: 'Any status' }, ...data.statusOptions]);
	const scoreOptions = $derived([{ value: '', label: 'Any score' }, ...data.scoreOptions]);
	const seasonOptions = $derived([{ value: '', label: 'Any season' }, ...data.seasonOptions]);
	const yearOptions = $derived([{ value: '', label: 'Any year' }, ...data.yearOptions]);

	const orderOptions = $derived([
		...(data.q ? [{ value: '', label: 'Best match' }] : []),
		...data.orderOptions
	]);

	/**
	 * @param {{ value: string, label: string }[]} options
	 * @param {string} value
	 */
	function labelOf(options, value) {
		return options.find((option) => option.value === value)?.label ?? '';
	}

	/** Filters that are currently narrowing the results, each with a link that removes it. */
	const active = $derived(
		[
			data.q && { label: `“${data.q}”`, remove: hrefWithout('q') },
			data.genre && { label: labelOf(genreOptions, data.genre), remove: hrefWithout('genre') },
			data.type && { label: labelOf(typeOptions, data.type), remove: hrefWithout('type') },
			data.status && { label: labelOf(statusOptions, data.status), remove: hrefWithout('status') },
			data.minScore && {
				label: `Score ${labelOf(scoreOptions, data.minScore)}`,
				remove: hrefWithout('min_score')
			},
			data.season && { label: labelOf(seasonOptions, data.season), remove: hrefWithout('season') },
			data.year && { label: data.year, remove: hrefWithout('year') }
		].filter((chip) => chip && chip.label)
	);

	/**
	 * Current filters as URL parameters, optionally without one of them.
	 *
	 * @param {string} [omit]
	 * @returns {URLSearchParams}
	 */
	function filterParams(omit = '') {
		const params = new URLSearchParams();

		if (data.q && omit !== 'q') params.set('q', data.q);
		if (data.genre && omit !== 'genre') params.set('genre', data.genre);
		if (data.type && omit !== 'type') params.set('type', data.type);
		if (data.status && omit !== 'status') params.set('status', data.status);
		if (data.minScore && omit !== 'min_score') params.set('min_score', data.minScore);
		// A season only means something with a year, so removing the year removes both.
		if (data.year && omit !== 'year') params.set('year', data.year);
		if (data.season && data.year && omit !== 'season' && omit !== 'year') {
			params.set('season', data.season);
		}
		if (data.order && omit !== 'order') params.set('order', data.order);

		return params;
	}

	/** @param {string} omit */
	function hrefWithout(omit) {
		const query = filterParams(omit).toString();

		return query ? `/browse?${query}` : '/browse';
	}

	/**
	 * @param {number} page
	 * @returns {string}
	 */
	function pageHref(page) {
		const params = data.preset ? new URLSearchParams({ preset: data.preset }) : filterParams();

		if (page > 1) params.set('page', String(page));

		const query = params.toString();

		return query ? `/browse?${query}` : '/browse';
	}
</script>

<svelte:head>
	<title>{data.preset ? `${PRESETS[data.preset].label} anime` : 'Browse Anime'}</title>
</svelte:head>

<div class="page-container">
	<header class="page-header">
		<p class="eyebrow">Browse</p>
		<h1>{heading}</h1>
	</header>

	<nav class="presets" aria-label="Quick lists">
		{#each presetEntries as [key, preset]}
			<a href={`/browse?preset=${key}`} aria-current={data.preset === key ? 'page' : undefined}>
				{preset.label}
			</a>
		{/each}
	</nav>

	<form class="filters" method="get" action="/browse">
		<div class="row">
			<input
				type="search"
				name="q"
				value={data.q}
				placeholder="Search by title"
				aria-label="Search anime"
			/>
			<button type="submit">Search</button>
			{#if data.preset || active.length > 0}
				<a class="clear" href="/browse">Clear all</a>
			{/if}
		</div>

		<div class="row dropdowns">
			<Dropdown name="genre" label="Genre" options={genreOptions} value={data.genre} />
			<Dropdown name="type" label="Type" options={typeOptions} value={data.type} />
			<Dropdown name="status" label="Status" options={statusOptions} value={data.status} />
			<Dropdown name="min_score" label="Minimum score" options={scoreOptions} value={data.minScore} />
			<Dropdown name="season" label="Season" options={seasonOptions} value={data.season} />
			<Dropdown name="year" label="Year" options={yearOptions} value={data.year} />
			<Dropdown name="order" label="Sort by" options={orderOptions} value={data.order} />
		</div>
	</form>

	{#if data.preset}
		<p class="note">
			Quick lists are fixed. Pick a filter above or clear this list to search the full catalogue.
		</p>
	{:else if active.length > 0}
		<ul class="chips" aria-label="Active filters">
			{#each active as chip}
				{#if chip}
					<li>
						<a href={chip.remove} aria-label={`Remove filter ${chip.label}`}>{chip.label} ✕</a>
					</li>
				{/if}
			{/each}
		</ul>
	{/if}

	{#if loading}
		<p class="sr-only" role="status">Loading results…</p>
		<SkeletonGrid count={24} />
	{:else if data.error}
		<p class="status-message" role="alert">{data.error}</p>
	{:else if data.anime.length === 0}
		<p class="status-message">No anime found. Try a different search or clear a filter.</p>
	{:else}
		{#if data.pagination?.items?.total}
			<p class="result-count">
				{data.pagination.items.total.toLocaleString('en-US')} results
			</p>
		{/if}

		<div class="anime-grid">
			{#each data.anime as anime (anime.id)}
				<AnimeCard {anime} />
			{/each}
		</div>

		{#if data.pagination && (data.pagination.has_next_page || data.page > 1)}
			<nav class="pagination" aria-label="Pagination">
				{#if data.page > 1}
					<a href={pageHref(data.page - 1)}>Previous</a>
				{/if}
				<span>
					Page {data.pagination.current_page} of {data.pagination.last_visible_page}
				</span>
				{#if data.pagination.has_next_page}
					<a href={pageHref(data.page + 1)}>Next</a>
				{/if}
			</nav>
		{/if}
	{/if}
</div>

<style>
	.page-container {
		width: min(1200px, calc(100% - 48px));
		margin: 0 auto;
		padding: 48px 0 80px;
	}

	.page-header h1 {
		margin: 0;
		font-size: 2.2rem;
		letter-spacing: -0.04em;
	}

	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
	}

	.eyebrow {
		margin: 0 0 12px;
		color: var(--accent);
		font-size: 0.78rem;
		font-weight: 700;
		letter-spacing: 0.12em;
		text-transform: uppercase;
	}

	.presets {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin-top: 24px;
	}

	.presets a {
		padding: 7px 14px;
		border: 1px solid var(--border);
		border-radius: 999px;
		color: inherit;
		font-size: 0.88rem;
		text-decoration: none;
	}

	.presets a[aria-current='page'] {
		border-color: var(--accent);
		color: var(--accent);
	}

	.filters {
		display: grid;
		gap: 12px;
		margin: 20px 0 16px;
	}

	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px;
	}

	.dropdowns {
		--dropdown-min-width: 150px;
	}

	.filters input {
		flex: 1 1 260px;
		min-height: 44px;
		padding: 0 14px;
		border: 1px solid var(--border);
		border-radius: 10px;
		background: var(--surface);
		color: inherit;
		font: inherit;
	}

	.filters button {
		min-height: 44px;
		padding: 0 22px;
		border: 0;
		border-radius: 10px;
		background: var(--accent);
		color: white;
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}

	.clear {
		color: var(--muted);
		font-size: 0.9rem;
		text-decoration: none;
	}

	.note {
		margin: 0 0 24px;
		color: var(--muted);
		font-size: 0.88rem;
	}

	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin: 0 0 24px;
		padding: 0;
		list-style: none;
	}

	.chips a {
		display: inline-block;
		padding: 5px 12px;
		border: 1px solid var(--accent);
		border-radius: 999px;
		color: var(--accent);
		font-size: 0.82rem;
		text-decoration: none;
	}

	.result-count {
		margin: 0 0 16px;
		color: var(--muted);
		font-size: 0.88rem;
	}

	.anime-grid {
		display: grid;
		grid-template-columns: repeat(6, minmax(0, 1fr));
		gap: 20px;
	}

	.pagination {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 20px;
		margin-top: 40px;
		color: var(--muted);
	}

	.pagination a {
		color: var(--accent);
		font-weight: 600;
		text-decoration: none;
	}

	.status-message {
		color: var(--muted);
	}

	@media (max-width: 1000px) {
		.anime-grid {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}

	@media (max-width: 600px) {
		.page-container {
			width: min(100% - 32px, 1200px);
			padding-top: 24px;
		}

		.anime-grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 16px;
		}
	}
</style>