<script>
	import Dropdown from '#lib/components/Dropdown.svelte';

	/** @type {{ data: import('./$types').PageData }} */
	let { data } = $props();

	const characters = $derived(/** @type {any[]} */ (data.characters));

	const roleOptions = [
		{ value: 'all', label: 'All roles' },
		{ value: 'main', label: 'Main' },
		{ value: 'supporting', label: 'Supporting' }
	];

	const sortOptions = [
		{ value: 'default', label: 'Default order' },
		{ value: 'title', label: 'A to Z' },
		{ value: 'favorites', label: 'Most favorited' }
	];

	const languageOptions = $derived([
		{ value: '', label: 'All languages' },
		...data.languages.map((/** @type {string} */ lang) => ({ value: lang, label: lang }))
	]);

	const narrowed = $derived(
		data.role !== 'all' || data.sort !== 'default' || Boolean(data.language) || Boolean(data.q)
	);

	/** With a language picked, each row shows only the voices in that language. */
	/** @param {any} character */
	function visibleActors(character) {
		return data.language
			? character.voiceActors.filter((/** @type {any} */ v) => v.language === data.language)
			: character.voiceActors;
	}

	/** @param {{ images: { image: string | null, small: string | null } }} entity */
	function photo(entity) {
		return entity.images.image ?? entity.images.small ?? '';
	}

	/** @param {string} name */
	function initial(name) {
		return name.trim().slice(0, 1).toUpperCase() || '?';
	}
</script>

<svelte:head>
	<title>Characters &amp; voice actors · {data.title}</title>
</svelte:head>

<div class="page-container">
	<a class="back-link" href={`/anime/${data.malId}`}>← Back to {data.title}</a>
	<h1>Characters &amp; voice actors</h1>

	{#if data.total === 0}
		<p class="status-message">No characters are listed for this anime yet.</p>
	{:else}
		<form class="filters" method="get" action={`/anime/${data.malId}/characters`}>
			<div class="row">
				<input
					type="search"
					name="q"
					value={data.q}
					maxlength="100"
					placeholder="Search by character or voice actor"
					aria-label="Search characters and voice actors"
				/>
				<button type="submit">Apply</button>
				{#if narrowed}
					<a class="clear" href={`/anime/${data.malId}/characters`}>Clear all</a>
				{/if}
			</div>

			<div class="row dropdowns">
				<Dropdown name="role" label="Role" options={roleOptions} value={data.role} />
				<Dropdown name="sort" label="Sort by" options={sortOptions} value={data.sort} />
				{#if data.languages.length > 0}
					<Dropdown
						name="language"
						label="Voice language"
						options={languageOptions}
						value={data.language}
					/>
				{/if}
			</div>
		</form>

		<p class="count">
			{#if narrowed}
				{characters.length.toLocaleString('en-US')} of {data.total.toLocaleString('en-US')} characters
			{:else}
				{data.total.toLocaleString('en-US')} characters
			{/if}
		</p>

		{#if characters.length === 0}
			<p class="status-message">
				{data.q ? `No characters match “${data.q}”.` : 'No characters match these filters.'}
			</p>
		{:else}
			<ul class="rows">
				{#each characters as character (character.externalIds.malId)}
					<li class="row-item">
						<a class="character" href={`/characters/${character.externalIds.malId}`}>
							{#if photo(character)}
								<img src={photo(character)} alt="" loading="lazy" />
							{:else}
								<span class="thumb-placeholder" aria-hidden="true">{initial(character.name)}</span>
							{/if}
							<div>
								<h2>{character.name}</h2>
								{#if character.role}<p>{character.role}</p>{/if}
								{#if character.favorites}
									<p>♥ {character.favorites.toLocaleString('en-US')}</p>
								{/if}
							</div>
						</a>

						<ul class="actors">
							{#each visibleActors(character) as actor}
								<li>
									<a href={`/people/${actor.person.externalIds.malId}`}>
										<div>
											<h3>{actor.person.name}</h3>
											{#if actor.language}<p>{actor.language}</p>{/if}
										</div>
										{#if photo(actor.person)}
											<img src={photo(actor.person)} alt="" loading="lazy" />
										{:else}
											<span class="thumb-placeholder" aria-hidden="true">
												{initial(actor.person.name)}
											</span>
										{/if}
									</a>
								</li>
							{/each}
						</ul>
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

	.filters {
		display: grid;
		gap: 12px;
		margin-bottom: 16px;
	}

	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px;
	}

	.dropdowns {
		--dropdown-min-width: 170px;
	}

	.filters input[type='search'] {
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

	.count {
		margin: 0 0 16px;
		color: var(--muted);
		font-size: 0.9rem;
	}

	.rows,
	.actors {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.rows {
		display: grid;
		gap: 12px;
	}

	.row-item {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		gap: 20px;
		padding: 14px;
		border: 1px solid var(--border);
		border-radius: 12px;
		background: var(--surface);
	}

	.character,
	.actors a {
		display: flex;
		align-items: center;
		gap: 14px;
		padding: 4px;
		border-radius: 10px;
		color: inherit;
		text-decoration: none;
	}

	.actors {
		display: grid;
		align-content: start;
		gap: 6px;
	}

	.actors a {
		justify-content: flex-end;
		text-align: right;
	}

	.row-item img,
	.thumb-placeholder {
		display: grid;
		width: 56px;
		height: 76px;
		flex: none;
		place-items: center;
		border-radius: 8px;
		background: var(--border);
		color: var(--muted);
		font-weight: 700;
		object-fit: cover;
	}

	h2,
	h3 {
		margin: 0;
		font-size: 0.95rem;
		font-weight: 650;
	}

	.row-item p {
		margin: 3px 0 0;
		color: var(--muted);
		font-size: 0.8rem;
	}

	.status-message {
		color: var(--muted);
	}

	@media (max-width: 700px) {
		.page-container {
			width: min(100% - 32px, 1000px);
		}

		.row-item {
			grid-template-columns: 1fr;
		}

		.actors a {
			flex-direction: row-reverse;
			justify-content: flex-end;
			text-align: left;
		}
	}
</style>