<script>
	/** @typedef {import('#lib/services/anime.js').Anime} Anime */

	/** @type {{ data: import('./$types').PageData }} */
	let { data } = $props();

	// `items` holds voice roles or staff credits depending on the active tab.
	const items = $derived(/** @type {any[]} */ (data.items));

	const roleOptions = [
		{ key: 'all', label: 'All roles' },
		{ key: 'main', label: 'Main' },
		{ key: 'supporting', label: 'Supporting' }
	];

	const sortOptions = [
		{ key: 'default', label: 'Default' },
		{ key: 'title', label: 'A to Z' }
	];

	/**
	 * Link to this page with some settings changed. Anything not given keeps its
	 * current value, except the page, which starts over at 1. The role filter
	 * only exists on the voice tab, so it is dropped for staff.
	 *
	 * @param {{ tab?: string, role?: string, sort?: string, q?: string, page?: number }} [change]
	 * @returns {string}
	 */
	function href({
		tab = data.tab,
		role = data.role,
		sort = data.sort,
		q = data.q,
		page = 1
	} = {}) {
		const params = new URLSearchParams({ tab });

		if (tab === 'voice' && role !== 'all') params.set('role', role);
		if (sort !== 'default') params.set('sort', sort);
		if (q) params.set('q', q);
		if (page > 1) params.set('page', String(page));

		return `/people/${data.id}/roles?${params}`;
	}

	/** @param {Anime} anime */
	function animeTitle(anime) {
		return anime.titles.english || anime.titles.default || 'Untitled anime';
	}

	/** @param {Anime} anime */
	function animeImage(anime) {
		return anime.images.large ?? anime.images.image ?? '';
	}

	const tabs = $derived([
		{ key: 'voice', label: 'Voice acting', count: data.counts.voice },
		{ key: 'staff', label: 'Staff', count: data.counts.staff }
	]);

	// Nothing at all on this tab, versus a filter or search that matches nothing.
	const tabTotal = $derived(data.tab === 'voice' ? data.counts.voice : data.counts.staff);
	const narrowed = $derived(data.role !== 'all' || Boolean(data.q));
</script>

<svelte:head>
	<title>Credits · {data.name}</title>
</svelte:head>

<div class="page-container">
	<a class="back-link" href={`/people/${data.id}`}>← Back to {data.name}</a>
	<h1>Credits</h1>

	<nav class="pills tabs" aria-label="Credit type">
		{#each tabs as tab (tab.key)}
			<a href={href({ tab: tab.key })} aria-current={data.tab === tab.key ? 'page' : undefined}>
				{tab.label} <span>{tab.count}</span>
			</a>
		{/each}
	</nav>

	{#if tabTotal > 0}
		<form class="search" method="get" action={`/people/${data.id}/roles`}>
			<input type="hidden" name="tab" value={data.tab} />
			{#if data.tab === 'voice' && data.role !== 'all'}
				<input type="hidden" name="role" value={data.role} />
			{/if}
			{#if data.sort !== 'default'}
				<input type="hidden" name="sort" value={data.sort} />
			{/if}
			<input
				type="search"
				name="q"
				value={data.q}
				maxlength="100"
				placeholder={data.tab === 'voice'
					? 'Search by anime or character'
					: 'Search by anime or position'}
				aria-label="Search credits"
			/>
			<button type="submit">Search</button>
			{#if data.q}
				<a class="clear" href={href({ q: '' })}>Clear search</a>
			{/if}
		</form>

		<div class="controls">
			{#if data.tab === 'voice'}
				<nav class="pills" aria-label="Role">
					<span class="group-label">Role</span>
					{#each roleOptions as option (option.key)}
						<a
							href={href({ role: option.key })}
							aria-current={data.role === option.key ? 'page' : undefined}
						>
							{option.label}
						</a>
					{/each}
				</nav>
			{/if}

			<nav class="pills" aria-label="Sort">
				<span class="group-label">Sort</span>
				{#each sortOptions as option (option.key)}
					<a
						href={href({ sort: option.key })}
						aria-current={data.sort === option.key ? 'page' : undefined}
					>
						{option.label}
					</a>
				{/each}
			</nav>
		</div>
	{/if}

	{#if tabTotal === 0}
		<p class="status-message">No credits of this type are listed.</p>
	{:else if items.length === 0}
		<p class="status-message">
			{data.q ? `No credits match “${data.q}”.` : 'No credits match this filter.'}
		</p>
	{:else}
		{#if narrowed}
			<p class="result-count">
				{data.filteredTotal.toLocaleString('en-US')} of {tabTotal.toLocaleString('en-US')} credits
			</p>
		{/if}

		<ul class="card-grid">
			{#each items as credit}
				<li class="credit">
					<a class="credit-main" href={`/anime/${credit.anime.externalIds.malId}`}>
						<div class="credit-image">
							{#if animeImage(credit.anime)}
								<img src={animeImage(credit.anime)} alt="" loading="lazy" />
							{:else}
								<div class="image-placeholder">No image</div>
							{/if}
						</div>
						<h2>{animeTitle(credit.anime)}</h2>
					</a>

					{#if data.tab === 'voice'}
						<p class="credit-line">
							<a href={`/characters/${credit.character.externalIds.malId}`}>
								{credit.character.name}
							</a>
							{#if credit.role}· {credit.role}{/if}
						</p>
					{:else if credit.position}
						<p class="credit-line">{credit.position}</p>
					{/if}
				</li>
			{/each}
		</ul>

		{#if data.totalPages > 1}
			<nav class="pagination" aria-label="Pagination">
				{#if data.page > 1}
					<a href={href({ page: data.page - 1 })}>Previous</a>
				{/if}
				<span>Page {data.page} of {data.totalPages}</span>
				{#if data.page < data.totalPages}
					<a href={href({ page: data.page + 1 })}>Next</a>
				{/if}
			</nav>
		{/if}
	{/if}
</div>

<style>
	.page-container {
		width: min(1200px, calc(100% - 48px));
		margin: 0 auto;
		padding: 32px 0 80px;
	}

	.back-link {
		color: var(--muted);
		font-size: 0.9rem;
		text-decoration: none;
	}

	.back-link:hover {
		color: var(--accent);
	}

	h1 {
		margin: 16px 0 24px;
		font-size: 2rem;
		letter-spacing: -0.04em;
	}

	.pills {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
	}

	.pills a {
		padding: 7px 14px;
		border: 1px solid var(--border);
		border-radius: 999px;
		color: inherit;
		font-size: 0.88rem;
		text-decoration: none;
	}

	.pills a span {
		margin-left: 4px;
		color: var(--muted);
	}

	.pills a:hover,
	.pills a[aria-current='page'] {
		border-color: var(--accent);
		color: var(--accent);
	}

	.tabs {
		margin-bottom: 20px;
	}

	.search {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px;
		margin-bottom: 16px;
	}

	.search input[type='search'] {
		flex: 1 1 260px;
		max-width: 420px;
		min-height: 44px;
		padding: 0 14px;
		border: 1px solid var(--border);
		border-radius: 10px;
		background: var(--surface);
		color: inherit;
		font: inherit;
	}

	.search button {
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

	.controls {
		display: flex;
		flex-wrap: wrap;
		gap: 12px 32px;
		margin-bottom: 28px;
	}

	.group-label {
		margin-right: 2px;
		color: var(--muted);
		font-size: 0.78rem;
		font-weight: 600;
		letter-spacing: 0.06em;
		text-transform: uppercase;
	}

	.result-count {
		margin: 0 0 16px;
		color: var(--muted);
		font-size: 0.88rem;
	}

	.card-grid {
		display: grid;
		grid-template-columns: repeat(6, minmax(0, 1fr));
		gap: 20px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.credit {
		min-width: 0;
	}

	.credit-main {
		color: inherit;
		text-decoration: none;
	}

	.credit-image {
		overflow: hidden;
		aspect-ratio: 2 / 3;
		border-radius: 12px;
		background: var(--surface);
	}

	.credit-image img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.image-placeholder {
		display: grid;
		width: 100%;
		height: 100%;
		place-items: center;
		color: var(--muted);
		font-size: 0.85rem;
	}

	.credit h2 {
		display: -webkit-box;
		overflow: hidden;
		margin: 10px 0 0;
		font-size: 0.92rem;
		font-weight: 650;
		line-height: 1.35;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
	}

	.credit-line {
		margin: 4px 0 0;
		color: var(--muted);
		font-size: 0.8rem;
		line-height: 1.35;
	}

	.credit-line a {
		color: var(--accent);
		text-decoration: none;
	}

	.credit-line a:hover {
		text-decoration: underline;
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
		.card-grid {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}

	@media (max-width: 800px) {
		.page-container {
			width: min(100% - 32px, 1200px);
		}
	}

	@media (max-width: 600px) {
		.card-grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 16px;
		}
	}
</style>