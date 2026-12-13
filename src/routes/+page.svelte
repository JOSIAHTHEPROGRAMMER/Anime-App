<script>
	import { onMount } from 'svelte';

	import AnimeCard from '#lib/components/AnimeCard.svelte';
	import { AnimeApi } from '#lib/services/anime.js';
    import SkeletonGrid from '#lib/components/SkeletonGrid.svelte';
    import { applyAction, enhance } from '$app/forms';
	import { goto, invalidate } from '$app/navigation';
	import { page } from '$app/state';
	import { toast } from '#lib/stores/toast.svelte.js';


	/** @type {{ data: import('./$types').PageData }} */
	let { data } = $props();

	let picking = $state(false);
	let randomError = $state('');


	let heartPending = $state(false);

	// Supplied by the root layout's server load, same as the card hearts.
	const session = $derived(
		/** @type {{ user?: object | null, savedIds?: number[], savedKnown?: boolean }} */ (page.data)
	);
	const heroMalId = $derived(data.hero?.malId ?? null);
	const heroSaved = $derived(
		heroMalId !== null && (session.savedIds ?? []).includes(heroMalId)
	);

	const heroLabel = $derived(heroSaved ? 'Remove from watchlist' : 'Add to watchlist');

	/**
	 * Ignores a second click while a request is in flight.
	 *
	 * @param {{ cancel: () => void }} input
	 */
	function handleHeart({ cancel }) {
		if (heartPending) {
			cancel();
			return;
		}

		heartPending = true;

		// The list changes after the request, so remember which way this click went.
		const removing = heroSaved;

		return async (/** @type {{ result: any }} */ { result }) => {
			try {
				if (result.type === 'redirect') {
					await applyAction(result);
					return;
				}

				if (result.type === 'failure' || result.type === 'error') {
					toast.error('Couldn’t update your watchlist. Please try again.');
					return;
				}

				toast.success(removing ? 'Removed from your watchlist' : 'Added to your watchlist');
				await invalidate('app:watchlist');
			} finally {
				heartPending = false;
			}
		};
	}



	// Trailer background. Every condition below must hold before a video loads.
	/** @type {HTMLElement | undefined} */
	let heroEl = $state();
	let ready = $state(false); // the page has settled, so the video won't compete with it
	let allowed = $state(false); // no reduced motion, no data saver, a wide enough screen
	let inView = $state(true); // the banner is on screen
	let userPaused = $state(false);
	let started = $state(false); // the video has loaded and had time to start
	/** @type {ReturnType<typeof setTimeout> | undefined} */
	let startTimer;

	// The server already validated this id. Checking again costs nothing.
		const trailerId = $derived.by(() => {
		const id = data.hero?.trailerId ?? '';

		// The server already validated this id. Checking again costs nothing.
		return /^[\w-]{11}$/.test(id) ? id : '';
	});
	const canPlay = $derived(Boolean(trailerId) && ready && allowed);
	const showVideo = $derived(canPlay && inView && !userPaused);
	const videoSrc = $derived(
		trailerId
			? `https://www.youtube-nocookie.com/embed/${trailerId}?autoplay=1&mute=1&controls=0&loop=1&playlist=${trailerId}&playsinline=1&modestbranding=1&rel=0&disablekb=1&iv_load_policy=3`
			: ''
	);

	// Leaving the playing state resets the fade, so the next start fades in again.
	$effect(() => {
		if (!showVideo) {
			clearTimeout(startTimer);
			started = false;
		}
	});

	function onVideoLoad() {
		// The iframe loading is not the video playing. A short wait lets playback
		// begin and YouTube's own title overlay fade out before we reveal it.
		clearTimeout(startTimer);
		startTimer = setTimeout(() => (started = true), 1200);
	}

	onMount(() => {
		const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
		const wide = window.matchMedia('(min-width: 801px)');

		function evaluate() {
			const connection = /** @type {any} */ (navigator).connection;

			allowed = !reduce.matches && wide.matches && connection?.saveData !== true;
		}

		evaluate();
		reduce.addEventListener('change', evaluate);
		wide.addEventListener('change', evaluate);

		const settle = setTimeout(() => (ready = true), 1500);

		/** @type {IntersectionObserver | undefined} */
		let observer;

		if (heroEl && 'IntersectionObserver' in window) {
			observer = new IntersectionObserver(
				([entry]) => {
					inView = entry.isIntersecting;
				},
				{ threshold: 0.2 }
			);
			observer.observe(heroEl);
		}

		return () => {
			clearTimeout(settle);
			clearTimeout(startTimer);
			reduce.removeEventListener('change', evaluate);
			wide.removeEventListener('change', evaluate);
			observer?.disconnect();
		};
	});

	const sections = $derived([
		{
			key: 'airing',
			eyebrow: 'Fresh releases',
			title: 'Airing now',
			href: '/browse?preset=airing',
			link: 'Browse airing anime',
			ranked: false,
			section: data.airing,
			empty: 'No airing anime could be loaded.'
		},
		{
			key: 'top',
			eyebrow: 'Highest rated',
			title: 'Top anime',
			href: '/browse?preset=top',
			link: 'Explore more',
			ranked: true,
			section: data.top,
			empty: 'No top anime could be loaded.'
		},
		{
			key: 'popular',
			eyebrow: 'Popular right now',
			title: 'Most popular',
			href: '/browse?preset=popular',
			link: 'See all popular',
			ranked: true,
			section: data.popular,
			empty: 'No popular anime could be loaded.'
		},
		{
			key: 'upcoming',
			eyebrow: 'Coming soon',
			title: 'Upcoming',
			href: '/browse?preset=upcoming',
			link: 'See what’s next',
			ranked: false,
			section: data.upcoming,
			empty: 'No upcoming anime could be loaded.'
		}
	]);

	async function surprise() {
		if (picking) return;

		picking = true;
		randomError = '';

		try {
			const response = await AnimeApi.random();
			const malId = response?.data?.externalIds?.malId;

			if (!malId) {
				randomError = 'Couldn’t pick one right now. Try again.';
				return;
			}

			await goto(`/anime/${malId}`);
		} catch {
			randomError = 'Couldn’t pick one right now. Try again.';
		} finally {
			picking = false;
		}
	}
</script>

<svelte:head>
	<title>Discover Anime</title>
	<meta
		name="description"
		content="Discover popular anime, explore seasonal releases, and find your next series."
	/>
</svelte:head>

<div class="page-container">
	{#if data.hero}
		<h1 class="sr-only">Discover your next favourite anime</h1>

		<section class="hero featured" aria-labelledby="hero-title" bind:this={heroEl}>
			{#if showVideo}
				<!-- Decorative: a muted background that carries no information of its own. -->
				<div class="video" class:shown={started} aria-hidden="true">
					<iframe
						src={videoSrc}
						title="Trailer background"
						allow="autoplay; encrypted-media"
						referrerpolicy="strict-origin-when-cross-origin"
						tabindex="-1"
						onload={onVideoLoad}
					></iframe>
					<div class="shade"></div>
				</div>
			{/if}

			<div class="hero-content">
				<p class="eyebrow">Airing now</p>
				<h2 id="hero-title" class="featured-title">{data.hero.title}</h2>

				<p class="hero-meta">
					{#if data.hero.score}
						<span class="score"
							><span class="star" aria-hidden="true">★</span> {data.hero.score.toFixed(2)}</span
						>
					{/if}
					{#if data.hero.meta}<span>{data.hero.meta}</span>{/if}
				</p>

				{#if data.hero.genres.length > 0}
					<ul class="hero-genres" aria-label="Genres">
						{#each data.hero.genres as genre}
							<li>{genre}</li>
						{/each}
					</ul>
				{/if}

				<p class="hero-synopsis">{data.hero.synopsis}</p>

				<div class="hero-actions">
					<a class="primary-button" href={`/anime/${data.hero.malId}`}>View details</a>
					<button type="button" class="secondary-button" disabled={picking} onclick={surprise}>
						{picking ? 'Picking…' : 'Surprise me'}
					</button>

										{#if session.user}
						{#if session.savedKnown === true}
							<form
								class="heart-form"
								method="post"
								action={heroSaved ? '/watchlist?/remove' : '/watchlist?/add'}
								use:enhance={handleHeart}
							>
								<input type="hidden" name="malId" value={data.hero.malId} />
								<button
									type="submit"
									class="heart"
									class:saved={heroSaved}
									disabled={heartPending}
									title={heroLabel}
									aria-label={heroLabel}
									aria-pressed={heroSaved}
								>
									{heroSaved ? '♥' : '♡'}
								</button>
							</form>
						{/if}
					{:else}
						<a
							class="heart"
							href="/login?redirectTo=%2F"
							title="Sign in to add to your watchlist"
							aria-label="Sign in to add to your watchlist"
						>
							♡
						</a>
					{/if}
				</div>
				{#if randomError}
					<p class="random-error" role="alert">{randomError}</p>
				{/if}
			</div>

			<a class="hero-poster" href={`/anime/${data.hero.malId}`} tabindex="-1" aria-hidden="true">
				<img src={data.hero.image} alt="" />
			</a>

			{#if canPlay}
				<button type="button" class="trailer-toggle" onclick={() => (userPaused = !userPaused)}>
					{userPaused ? '▶ Play trailer' : '❚❚ Pause trailer'}
				</button>
			{/if}
		</section>
	{:else}
		<section class="hero">
			<div class="hero-content">
				<p class="eyebrow">Your next story starts here</p>
				<h1>Discover your next <span>favourite anime.</span></h1>
				<p>
					Explore thousands of anime, discover seasonal releases, and find something worth watching.
				</p>
				<div class="hero-actions">
					<a class="primary-button" href="/browse">Explore anime</a>
					<button type="button" class="secondary-button" disabled={picking} onclick={surprise}>
						{picking ? 'Picking…' : 'Surprise me'}
					</button>
				</div>
				{#if randomError}
					<p class="random-error" role="alert">{randomError}</p>
				{/if}
			</div>
		</section>
	{/if}

	{#if data.picks}
		<section class="content-section">
			<div class="section-heading">
				<div>
					<p class="eyebrow">For you</p>
					<h2>Recommended for you</h2>
				</div>
				<a href="/recommendations">See all picks</a>
			</div>

			{#await data.picks}
				<p class="sr-only" role="status">Finding picks for you…</p>
				<SkeletonGrid count={6} />
			{:then picks}
				{#if picks.state === 'ok' && picks.items.length > 0}
					<ul class="anime-grid picks">
						{#each picks.items as item (item.anime.id)}
							<li>
								<AnimeCard anime={item.anime} />
								{#if item.reason}
									<p class="reason">{item.reason}</p>
								{/if}
							</li>
						{/each}
					</ul>
					<p class="explore">
						Want more? <a href="/browse">Explore the full catalogue</a>
					</p>
				{:else if picks.state === 'empty-list'}
					<p class="status-message">
						Add a few anime to your watchlist and we’ll suggest what to watch next.
						<a href="/browse">Browse anime</a>
					</p>
				{:else if picks.state === 'slow'}
					<p class="status-message">
						Still working on your picks. <a href="/recommendations">Check the full page</a> in a
						minute.
					</p>
				{:else}
					<p class="status-message">
						Recommendations aren’t available right now. <a href="/browse">Browse anime</a> in the
						meantime.
					</p>
				{/if}
			{:catch}
				<p class="status-message">Recommendations aren’t available right now.</p>
			{/await}
		</section>
	{/if}

	{#each sections as row (row.key)}
		<section class="content-section">
			<div class="section-heading">
				<div>
					<p class="eyebrow">{row.eyebrow}</p>
					<h2>{row.title}</h2>
				</div>
				<a href={row.href}>{row.link}</a>
			</div>

			{#if row.section.failed}
				<p class="status-message">This section couldn’t be loaded right now.</p>
			{:else if row.section.items.length === 0}
				<p class="status-message">{row.empty}</p>
			{:else}
				<div class="anime-grid">
					{#each row.section.items as anime, index (anime.id)}
						<AnimeCard {anime} rank={row.ranked ? index + 1 : undefined} />
					{/each}
				</div>
			{/if}
		</section>
	{/each}
</div>

<style>
	.page-container {
		width: min(1200px, calc(100% - 48px));
		margin: 0 auto;
		padding: 48px 0 80px;
	}

	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
	}

	.hero {
		position: relative;
		display: flex;
		align-items: center;
		min-height: 390px;
		padding: 64px;
		overflow: hidden;
		border: 1px solid var(--border);
		border-radius: 24px;
		background:
			radial-gradient(ellipse at 85% 20%, rgb(124 92 255 / 20%), transparent 45%), var(--surface);
	}

	.hero-content {
		position: relative;
		z-index: 2;
		max-width: 620px;
	}

	.eyebrow {
		margin: 0 0 12px;
		color: var(--accent);
		font-size: 0.78rem;
		font-weight: 700;
		letter-spacing: 0.12em;
		text-transform: uppercase;
	}

	.hero h1 {
		margin: 0;
		font-size: clamp(2.5rem, 6vw, 4.5rem);
		line-height: 1.08;
		letter-spacing: -0.05em;
	}

	.hero h1 span {
		color: var(--accent);
	}

	.hero-content > p:not(.eyebrow):not(.random-error) {
		max-width: 480px;
		margin: 20px 0 28px;
		color: var(--muted);
		font-size: 1.05rem;
		line-height: 1.7;
	}

	.hero-actions {
		display: flex;
		flex-wrap: wrap;
		gap: 12px;
	}

	.primary-button,
	.secondary-button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-height: 46px;
		padding: 0 22px;
		border-radius: 10px;
		font: inherit;
		font-weight: 700;
		text-decoration: none;
		cursor: pointer;
		transition: opacity 160ms ease;
	}

	.primary-button {
		border: 0;
		background: var(--accent);
		color: white;
	}

	.secondary-button {
		border: 1px solid var(--border);
		background: transparent;
		color: inherit;
	}

	.primary-button:hover {
		opacity: 0.85;
	}

	.secondary-button:hover:not(:disabled) {
		border-color: var(--accent);
		color: var(--accent);
	}

	.secondary-button:disabled {
		cursor: progress;
		opacity: 0.6;
	}

		.heart-form {
		margin: 0;
	}

	.heart {
		display: grid;
		width: 46px;
		height: 46px;
		place-items: center;
		padding: 0;
		border: 1px solid var(--border);
		border-radius: 50%;
		background: transparent;
		color: var(--muted);
		font: inherit;
		font-size: 1.4rem;
		line-height: 1;
		text-decoration: none;
		cursor: pointer;
	}

	.heart.saved {
		border-color: var(--accent);
		color: var(--accent);
	}

	.heart:disabled {
		cursor: progress;
		opacity: 0.6;
	}

	.random-error {
		margin: 14px 0 0;
		color: #ff8589;
		font-size: 0.9rem;
	}

	/* The featured banner */
	.hero.featured {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 220px;
		gap: 48px;
		align-items: center;
	}

	.featured-title {
		margin: 0;
		font-size: clamp(2rem, 4.5vw, 3.4rem);
		line-height: 1.1;
		letter-spacing: -0.04em;
		overflow-wrap: anywhere;
	}

	.hero.featured .hero-content > p.hero-meta {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 6px 14px;
		max-width: none;
		margin: 14px 0 0;
		color: var(--muted);
		font-size: 0.92rem;
		line-height: 1.4;
	}

	.hero-meta .score {
		color: inherit;
		font-weight: 700;
	}

	.hero-meta .star {
		color: #ffc53d;
	}

	.hero-genres {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin: 14px 0 0;
		padding: 0;
		list-style: none;
	}

	.hero-genres li {
		padding: 4px 12px;
		border: 1px solid var(--border);
		border-radius: 999px;
		font-size: 0.8rem;
	}

	.hero.featured .hero-content > p.hero-synopsis {
		max-width: 560px;
		margin: 18px 0 26px;
		color: var(--muted);
		font-size: 1rem;
		line-height: 1.65;
	}

	.hero-poster {
		position: relative;
		z-index: 2;
		display: block;
		overflow: hidden;
		aspect-ratio: 2 / 3;
		border-radius: 14px;
		box-shadow: 0 18px 50px rgb(0 0 0 / 50%);
	}

	.hero-poster img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	/* The trailer layer: behind the text and poster, and clipped to the banner. */
	.video {
		position: absolute;
		inset: 0;
		z-index: 0;
		overflow: hidden;
		border-radius: inherit;
		container-type: size;
		opacity: 0;
		transition: opacity 900ms ease;
	}

	.video.shown {
		opacity: 1;
	}

	.video iframe {
		position: absolute;
		top: 50%;
		left: 50%;
		/* Covers the banner at 16:9, 25% oversized so YouTube's title bar and
		   controls land outside the clipped area. */
		width: max(125cqw, calc(125cqh * 16 / 9));
		height: max(125cqh, calc(125cqw * 9 / 16));
		border: 0;
		transform: translate(-50%, -50%);
		pointer-events: none;
	}

	/* Keeps the text readable over any footage. */
	.shade {
		position: absolute;
		inset: 0;
		background: linear-gradient(
			90deg,
			rgb(9 9 11 / 90%) 0%,
			rgb(9 9 11 / 68%) 50%,
			rgb(9 9 11 / 40%) 100%
		);
	}

	.trailer-toggle {
		position: absolute;
		right: 18px;
		bottom: 16px;
		z-index: 3;
		padding: 6px 14px;
		border: 1px solid rgb(255 255 255 / 25%);
		border-radius: 999px;
		background: rgb(0 0 0 / 55%);
		color: white;
		font: inherit;
		font-size: 0.78rem;
		cursor: pointer;
	}

	.content-section {
		margin-top: 64px;
	}

	.section-heading {
		display: flex;
		align-items: end;
		justify-content: space-between;
		gap: 20px;
		margin-bottom: 24px;
	}

	.section-heading h2 {
		margin: 0;
		font-size: 1.8rem;
		letter-spacing: -0.03em;
	}

	.section-heading a {
		color: var(--accent);
		font-size: 0.9rem;
		font-weight: 600;
		text-decoration: none;
	}

	.anime-grid {
		display: grid;
		grid-template-columns: repeat(6, minmax(0, 1fr));
		gap: 20px;
	}

	.picks {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.picks li {
		min-width: 0;
	}

	.reason {
		display: -webkit-box;
		overflow: hidden;
		margin: 8px 0 0;
		color: var(--muted);
		font-size: 0.82rem;
		line-height: 1.5;
		overflow-wrap: anywhere;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 3;
		line-clamp: 3;
	}

	.explore {
		margin: 24px 0 0;
		color: var(--muted);
		font-size: 0.9rem;
	}

	.explore a,
	.status-message a {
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

	@media (max-width: 800px) {
		.hero.featured {
			grid-template-columns: 1fr;
		}

		.hero-poster {
			display: none;
		}
	}

	@media (max-width: 600px) {
		.page-container {
			width: min(100% - 32px, 1200px);
			padding-top: 24px;
		}

		.hero {
			min-height: 340px;
			padding: 32px 24px;
		}

		.anime-grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 16px;
		}

		.content-section {
			margin-top: 44px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.video {
			transition: none;
		}
	}
</style>