<script>
	/**
	 * @typedef {object} Character
	 * @property {{ malId: number }} externalIds
	 * @property {string} name
	 * @property {{ image: string | null, small: string | null }} images
	 * @property {string | null} role
	 * @property {number | null} favorites
	 * @property {{
	 *   person: {
	 *     externalIds: { malId: number },
	 *     name: string,
	 *     images: { image: string | null, small: string | null }
	 *   },
	 *   language: string | null
	 * }[]} voiceActors
	 */

	const MAX_LISTED = 6;
	const LANGUAGE_ORDER = ['Japanese', 'English'];

	/** @type {{ character: Character, moreHref?: string }} */
	let { character, moreHref = '' } = $props();

	const image = $derived(character.images.image ?? character.images.small ?? '');
	const href = $derived(`/characters/${character.externalIds.malId}`);

	// Japanese first, then English, then everyone else in the provider's order.
	const actors = $derived(
		[...character.voiceActors].sort(
			(a, b) => languageRank(a.language) - languageRank(b.language)
		)
	);
	const primary = $derived(actors[0]);
	const listed = $derived(actors.slice(0, MAX_LISTED));
	const hiddenCount = $derived(actors.length - listed.length);

	/** @param {string | null} language */
	function languageRank(language) {
		const index = LANGUAGE_ORDER.indexOf(language ?? '');

		return index === -1 ? LANGUAGE_ORDER.length : index;
	}

	/** @param {{ images: { image: string | null, small: string | null } }} person */
	function photo(person) {
		return person.images.image ?? person.images.small ?? '';
	}

	/** @param {string} name */
	function initial(name) {
		return name.trim().slice(0, 1).toUpperCase() || '?';
	}
</script>

<article class="character-card">
	<div class="media">
		<!-- The name below is the accessible link; this one is the larger click target. -->
		<a class="portrait" {href} tabindex="-1" aria-hidden="true">
			{#if image}
				<img src={image} alt="" loading="lazy" />
			{:else}
				<div class="placeholder">No image</div>
			{/if}
		</a>

		{#if primary}
			<div class="va">
				<a
					class="va-thumb"
					href={`/people/${primary.person.externalIds.malId}`}
					aria-label={`${primary.person.name}, voice actor${primary.language ? ` (${primary.language})` : ''}`}
				>
					{#if photo(primary.person)}
						<img src={photo(primary.person)} alt="" loading="lazy" />
					{:else}
						<span aria-hidden="true">{initial(primary.person.name)}</span>
					{/if}
				</a>

				{#if actors.length > 1}
					<div class="popover">
						<ul>
							{#each listed as actor (`${actor.person.externalIds.malId}-${actor.language}`)}
								<li>
									<a href={`/people/${actor.person.externalIds.malId}`}>
										{#if photo(actor.person)}
											<img src={photo(actor.person)} alt="" loading="lazy" />
										{:else}
											<span class="mini-placeholder" aria-hidden="true">
												{initial(actor.person.name)}
											</span>
										{/if}
										<span class="who">
											<span class="who-name">{actor.person.name}</span>
											{#if actor.language}
												<span class="who-language">{actor.language}</span>
											{/if}
										</span>
									</a>
								</li>
							{/each}
						</ul>
						{#if hiddenCount > 0}
							<p class="more">
								{#if moreHref}
									<a href={moreHref}>+{hiddenCount} more</a>
								{:else}
									+{hiddenCount} more
								{/if}
							</p>
						{/if}
					</div>
				{/if}
			</div>
		{/if}
	</div>

	<div class="info">
		<h3><a {href}>{character.name}</a></h3>
		{#if character.role}
			<p class="role">{character.role}</p>
		{/if}
		{#if primary}
			<p class="va-name">
				<a href={`/people/${primary.person.externalIds.malId}`}>{primary.person.name}</a>{primary.language
					? ` (${primary.language})`
					: ''}
			</p>
		{/if}
	</div>
</article>

<style>
	.character-card {
		min-width: 0;
	}

	.media {
		position: relative;
	}

	.portrait {
		display: block;
		overflow: hidden;
		aspect-ratio: 3 / 4;
		border-radius: 12px;
		background: var(--surface);
	}

	.portrait img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		
	}


	.placeholder {
		display: grid;
		width: 100%;
		height: 100%;
		place-items: center;
		color: var(--muted);
		font-size: 0.85rem;
	}

	.va-thumb {
		position: absolute;
		right: 8px;
		bottom: 8px;
		display: grid;
		width: 44px;
		height: 44px;
		place-items: center;
		overflow: hidden;
		border: 2px solid var(--surface);
		border-radius: 50%;
		background: var(--border);
		color: var(--muted);
		font-weight: 700;
	}

	.va-thumb img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	/* Anchored to .media (the .va wrapper is not positioned), so it can span the card. */
	.popover {
		position: absolute;
		right: 8px;
		bottom: 52px;
		left: 8px;
		z-index: 5;
		padding-bottom: 8px; /* bridges the gap so hover isn't lost between thumb and list */
		visibility: hidden;
		opacity: 0;
		transition:
			opacity 140ms ease,
			visibility 140ms;
	}

	.va:hover .popover,
	.va:focus-within .popover {
		visibility: visible;
		opacity: 1;
	}

	.popover ul {
		display: grid;
		gap: 2px;
		margin: 0;
		padding: 6px;
		border: 1px solid var(--border);
		border-radius: 10px;
		background: var(--surface);
		box-shadow: 0 8px 24px rgb(0 0 0 / 45%);
		list-style: none;
	}

	.popover li a {
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 4px;
		border-radius: 8px;
		color: inherit;
		text-decoration: none;
	}

	.popover li a:hover,
	.popover li a:focus-visible {
		background: var(--border);
	}

	.popover img,
	.mini-placeholder {
		display: grid;
		width: 28px;
		height: 28px;
		flex: none;
		place-items: center;
		border-radius: 50%;
		background: var(--border);
		color: var(--muted);
		font-size: 0.75rem;
		font-weight: 700;
		object-fit: cover;
	}

	.who {
		display: grid;
		min-width: 0;
		line-height: 1.25;
	}

	.who-name,
	.who-language {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.who-name {
		font-size: 0.78rem;
		font-weight: 600;
	}

	.who-language {
		color: var(--muted);
		font-size: 0.7rem;
	}

	.more {
		margin: 4px 0 0;
		padding: 4px 10px;
		border-radius: 8px;
		background: var(--surface);
		color: var(--muted);
		font-size: 0.75rem;
	}

	.more a {
		color: var(--accent);
		text-decoration: none;
	}

	.info {
		padding-top: 10px;
	}

	h3 {
		margin: 0;
		font-size: 0.92rem;
		font-weight: 650;
		line-height: 1.35;
	}

	h3 a,
	.va-name a {
		color: inherit;
		text-decoration: none;
	}

	h3 a:hover,
	.va-name a:hover {
		color: var(--accent);
	}

	.role,
	.va-name {
		margin: 4px 0 0;
		color: var(--muted);
		font-size: 0.8rem;
	}

	/* Touch screens have no hover, so the list would be unreachable. */
	@media (hover: none) {
		.popover {
			display: none;
		}
	}
</style>