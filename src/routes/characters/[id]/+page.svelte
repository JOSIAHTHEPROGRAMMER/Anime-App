<script>
	import PersonCard from '#lib/components/PersonCard.svelte';
	import { parseCharacterAbout } from '#lib/utils/characterAbout.js';

	const PREVIEW = 12;

	/** @type {{ data: import('./$types').PageData }} */
	let { data } = $props();

	let showSpoilers = $state(false);
	let showAllAnime = $state(false);
	let showAllVoices = $state(false);

	const character = $derived(data.character);
	const image = $derived(character.images.image ?? character.images.small ?? '');
	const initial = $derived(character.name.trim().slice(0, 1).toUpperCase() || '?');
	const about = $derived(parseCharacterAbout(character.about));
	const hasSpoilers = $derived(about.blocks.some((block) => block.spoiler));
	const visibleBlocks = $derived(about.blocks.filter((block) => showSpoilers || !block.spoiler));

	const facts = $derived(
		[
			...(typeof character.favorites === 'number' && character.favorites > 0
				? [{ label: 'Favorites', value: character.favorites.toLocaleString('en-US') }]
				: []),
			...about.facts
		].slice(0, 14)
	);

	const anime = $derived(showAllAnime ? data.anime : data.anime.slice(0, PREVIEW));
	const voiceActors = $derived(showAllVoices ? data.voiceActors : data.voiceActors.slice(0, PREVIEW));
</script>

<svelte:head>
	<title>{character.name}</title>
	<meta name="description" content={`Profile, voice actors and appearances for ${character.name}.`} />
</svelte:head>

<div class="page-container">
	<a class="back-link" href="/characters">← All characters</a>

	<div class="detail">
		<div class="portrait">
			{#if image}
				<img src={image} alt={character.name} />
			{:else}
				<div class="portrait-placeholder" aria-hidden="true">{initial}</div>
			{/if}
		</div>

		<div class="info">
			<h1>{character.name}</h1>
			{#if character.nameKanji}
				<p class="alt-title">{character.nameKanji}</p>
			{/if}

			{#if character.nicknames.length > 0}
				<h3 class="group-title">Nicknames</h3>
				<ul class="chips">
					{#each character.nicknames as nickname}
						<li><span>{nickname}</span></li>
					{/each}
				</ul>
			{/if}

			{#if facts.length > 0}
				<dl class="facts">
					{#each facts as fact}
						<div>
							<dt>{fact.label}</dt>
							<dd>{fact.value}</dd>
						</div>
					{/each}
				</dl>
			{/if}

			{#if visibleBlocks.length > 0}
				<h2>About</h2>
				<div class="about">
					{#each visibleBlocks as block}
						<div class:spoiler={block.spoiler}>
							{#each block.paragraphs as paragraph}
								{#if paragraph.heading}
									<h3 class="about-heading">{paragraph.text}</h3>
								{:else}
									<p>{paragraph.text}</p>
								{/if}
							{/each}
						</div>
					{/each}
				</div>
			{:else if !hasSpoilers}
				<p class="status-message">No biography is available for this character.</p>
			{/if}

			{#if hasSpoilers}
				<button type="button" class="spoiler-toggle" onclick={() => (showSpoilers = !showSpoilers)}>
					{showSpoilers ? 'Hide spoilers' : 'Show spoilers'}
				</button>
			{/if}
		</div>
	</div>

	<section class="extra-section">
		<div class="section-title">
			<h2>Voice actors</h2>
		</div>
		{#if data.voiceActors.length === 0}
			<p class="status-message">No voice actors are listed for this character.</p>
		{:else}
			<div class="card-grid">
				{#each voiceActors as actor (`${actor.person.externalIds.malId}-${actor.language}`)}
					<PersonCard person={actor.person} subtitle={actor.language ?? ''} />
				{/each}
			</div>
			{#if data.voiceActors.length > PREVIEW}
				<button type="button" class="more-button" onclick={() => (showAllVoices = !showAllVoices)}>
					{showAllVoices ? 'Show fewer' : `Show all ${data.voiceActors.length}`}
				</button>
			{/if}
		{/if}
	</section>

	<section class="extra-section">
		<div class="section-title">
			<h2>Anime appearances</h2>
		</div>
		{#if data.anime.length === 0}
			<p class="status-message">No anime appearances are listed for this character.</p>
		{:else}
			<ul class="card-grid appearances">
				{#each anime as entry (entry.malId)}
					<li>
						<a href={`/anime/${entry.malId}`}>
							<div class="appearance-image">
								{#if entry.image}
									<img src={entry.image} alt="" loading="lazy" />
								{:else}
									<div class="image-placeholder">No image</div>
								{/if}
							</div>
							<h3>{entry.title}</h3>
						</a>
						{#if entry.role}<p class="role">{entry.role}</p>{/if}
					</li>
				{/each}
			</ul>
			{#if data.anime.length > PREVIEW}
				<button type="button" class="more-button" onclick={() => (showAllAnime = !showAllAnime)}>
					{showAllAnime ? 'Show fewer' : `Show all ${data.anime.length}`}
				</button>
			{/if}
		{/if}
	</section>

	{#if data.manga.length > 0}
		<section class="extra-section">
			<div class="section-title">
				<h2>Manga appearances</h2>
			</div>
			<ul class="manga-list">
				{#each data.manga.slice(0, PREVIEW) as entry (entry.malId)}
					<li>
						{#if entry.image}
							<img src={entry.image} alt="" loading="lazy" />
						{:else}
							<span class="manga-placeholder" aria-hidden="true"></span>
						{/if}
						<div>
							<h3>{entry.title}</h3>
							{#if entry.role}<p>{entry.role}</p>{/if}
						</div>
					</li>
				{/each}
			</ul>
			{#if data.manga.length > PREVIEW}
				<p class="status-message more">and {data.manga.length - PREVIEW} more</p>
			{/if}
		</section>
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

	.detail {
		display: grid;
		grid-template-columns: 280px minmax(0, 1fr);
		gap: 40px;
		margin-top: 24px;
	}

	.portrait {
		overflow: hidden;
		align-self: start;
		aspect-ratio: 3 / 4;
		border-radius: 14px;
		background: var(--surface);
	}

	.portrait img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.portrait-placeholder {
		display: grid;
		width: 100%;
		height: 100%;
		place-items: center;
		color: var(--muted);
		font-size: 4rem;
		font-weight: 700;
	}

	h1 {
		margin: 0;
		font-size: clamp(1.8rem, 4vw, 2.8rem);
		line-height: 1.15;
		letter-spacing: -0.04em;
	}

	h2 {
		margin: 32px 0 12px;
		font-size: 1.15rem;
	}

	.alt-title {
		margin: 6px 0 0;
		color: var(--muted);
	}

	.group-title {
		margin: 24px 0 10px;
		color: var(--muted);
		font-size: 0.78rem;
		font-weight: 600;
		letter-spacing: 0.06em;
		text-transform: uppercase;
	}

	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.chips span {
		display: inline-block;
		padding: 6px 12px;
		border: 1px solid var(--border);
		border-radius: 999px;
		color: var(--muted);
		font-size: 0.85rem;
	}

	.facts {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 16px 24px;
		margin: 24px 0 0;
	}

	.facts dt {
		color: var(--muted);
		font-size: 0.78rem;
		letter-spacing: 0.06em;
		text-transform: uppercase;
	}

	.facts dd {
		margin: 2px 0 0;
	}

	.about p {
		margin: 0 0 14px;
		color: var(--muted);
		line-height: 1.75;
		white-space: pre-line;
	}

	.about-heading {
		margin: 22px 0 8px;
		font-size: 0.95rem;
	}

	.spoiler {
		margin: 0 0 14px;
		padding: 4px 16px;
		border-left: 3px solid var(--accent);
		background: var(--surface);
		border-radius: 0 10px 10px 0;
	}

	.spoiler-toggle,
	.more-button {
		margin-top: 8px;
		padding: 8px 16px;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: transparent;
		color: inherit;
		font: inherit;
		font-size: 0.88rem;
		cursor: pointer;
	}

	.spoiler-toggle:hover,
	.more-button:hover {
		border-color: var(--accent);
		color: var(--accent);
	}

	.more-button {
		margin-top: 20px;
	}

	.extra-section {
		margin-top: 56px;
	}

	.section-title {
		margin-bottom: 20px;
	}

	.section-title h2 {
		margin: 0;
		font-size: 1.5rem;
		letter-spacing: -0.03em;
	}

	.card-grid {
		display: grid;
		grid-template-columns: repeat(6, minmax(0, 1fr));
		gap: 20px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.appearances li {
		min-width: 0;
	}

	.appearances a {
		color: inherit;
		text-decoration: none;
	}

	.appearance-image {
		overflow: hidden;
		aspect-ratio: 2 / 3;
		border-radius: 12px;
		background: var(--surface);
	}

	.appearance-image img {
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

	.appearances h3 {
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

	.role {
		margin: 4px 0 0;
		color: var(--muted);
		font-size: 0.8rem;
	}

	.manga-list {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 10px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.manga-list li {
		display: flex;
		align-items: center;
		gap: 14px;
		padding: 10px 14px;
		border: 1px solid var(--border);
		border-radius: 12px;
		background: var(--surface);
	}

	.manga-list img,
	.manga-placeholder {
		width: 44px;
		height: 60px;
		flex: none;
		border-radius: 6px;
		background: var(--border);
		object-fit: cover;
	}

	.manga-list h3 {
		margin: 0;
		font-size: 0.92rem;
		font-weight: 650;
	}

	.manga-list p {
		margin: 3px 0 0;
		color: var(--muted);
		font-size: 0.8rem;
	}

	.status-message {
		color: var(--muted);
	}

	.more {
		margin: 12px 0 0;
		font-size: 0.85rem;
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

		.detail {
			grid-template-columns: 1fr;
		}

		.portrait {
			width: min(240px, 60%);
		}

		.manga-list,
		.facts {
			grid-template-columns: 1fr;
		}
	}

	@media (max-width: 600px) {
		.card-grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 16px;
		}
	}
</style>