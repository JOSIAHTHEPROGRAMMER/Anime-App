<script>
	/** @typedef {import('#lib/services/anime.js').PersonRef} PersonRef */

	/**
	 * @type {{
	 *   person: PersonRef,
	 *   subtitle?: string,
	 *   detail?: string
	 * }}
	 */
	let { person, subtitle = '', detail = '' } = $props();

	const image = $derived(person.images.image ?? person.images.small ?? '');
	const href = $derived(`/people/${person.externalIds.malId}`);
	const initial = $derived(person.name.trim().slice(0, 1).toUpperCase() || '?');
</script>

<a class="person-card" {href} aria-label={`View ${person.name}`}>
	<div class="portrait">
		{#if image}
			<img src={image} alt="" loading="lazy" />
		{:else}
			<div class="placeholder" aria-hidden="true">{initial}</div>
		{/if}
	</div>
	<div class="info">
		<h3>{person.name}</h3>
		{#if subtitle}
			<p class="subtitle">{subtitle}</p>
		{/if}
		{#if detail}
			<p class="detail">{detail}</p>
		{/if}
	</div>
</a>

<style>
	.person-card {
		min-width: 0;
		color: inherit;
		text-decoration: none;
	}

	.portrait {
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
		font-size: 2.2rem;
		font-weight: 700;
	}

	.info {
		padding-top: 10px;
	}

	h3 {
		display: -webkit-box;
		overflow: hidden;
		margin: 0;
		font-size: 0.92rem;
		font-weight: 650;
		line-height: 1.35;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
	}

	.subtitle,
	.detail {
		margin: 4px 0 0;
		color: var(--muted);
		font-size: 0.8rem;
		line-height: 1.35;
	}

	.subtitle {
		display: -webkit-box;
		overflow: hidden;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
	}
</style>