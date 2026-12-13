<script>
	import { afterNavigate, goto } from '$app/navigation';
	import { AnimeApi } from '#lib/services/anime.js';

	const MIN_LENGTH = 3;
	const DEBOUNCE_MS = 700;
	const LIMIT = 5;

	/** @type {{ onnavigate?: () => void }} */
	let { onnavigate = () => {} } = $props();

	/**
	 * @typedef {object} Item
	 * @property {string} key
	 * @property {'Anime' | 'Characters'} group
	 * @property {string} label
	 * @property {string} meta
	 * @property {string} image
	 * @property {string} href
	 */

	let query = $state('');
	let open = $state(false);
	let active = $state(-1);
	/** @type {'idle' | 'loading' | 'done' | 'error'} */
	let status = $state('idle');
	/** @type {Item[]} */
	let items = $state([]);

	// Plain counter, not state: only used to drop out-of-date responses.
	let requestId = 0;


	// Finished results by normalized query, so backspacing or retyping a query
	// already searched costs no upstream calls. Plain Map, not state: it is never
	// rendered. Lives until the page reloads, and is capped so it can't grow forever.
	const MAX_CACHED_QUERIES = 30;
	/** @type {Map<string, Item[]>} */
	const resultCache = new Map();




	const trimmed = $derived(query.trim());
	const longEnough = $derived(trimmed.length >= MIN_LENGTH);
	const panelVisible = $derived(open && longEnough);

	// Search after a pause in typing, never on every keystroke.
	$effect(() => {
		const q = trimmed;

		if (q.length < MIN_LENGTH) {
			requestId++;
			items = [];
			active = -1;
			status = 'idle';
			return;
		}

		const timer = setTimeout(() => run(q), DEBOUNCE_MS);

		return () => clearTimeout(timer);
	});

	// Any navigation (a result, Enter, or a link elsewhere) closes and resets the box.
	afterNavigate(() => {
		open = false;
		active = -1;
		query = '';
		onnavigate();
	});

	/** @param {string} q */
	async function run(q) {
		const key = q.toLowerCase();
		const cached = resultCache.get(key);

		if (cached) {
			requestId++;
			items = cached;
			active = -1;
			status = 'done';
			return;
		}




		const id = ++requestId;

		status = 'loading';

		const [animeResult, characterResult] = await Promise.allSettled([
			AnimeApi.search({ q, limit: LIMIT }),
			AnimeApi.characterSearch({ q, limit: LIMIT })
		]);

		if (id !== requestId) return;

		if (animeResult.status === 'rejected' && characterResult.status === 'rejected') {
			items = [];
			status = 'error';
			return;
		}

		/** @type {Item[]} */
		const next = [];

		if (animeResult.status === 'fulfilled') {
			for (const anime of animeResult.value.data.slice(0, LIMIT)) {
				const malId = anime.externalIds.malId;

				if (malId === null) continue;

				next.push({
					key: `anime-${anime.id}`,
					group: 'Anime',
					label: anime.titles.english || anime.titles.default || 'Untitled anime',
					meta: [anime.type, anime.year].filter(Boolean).join(' · '),
					image: anime.images.small ?? anime.images.image ?? '',
					href: `/anime/${malId}`
				});
			}
		}

		if (characterResult.status === 'fulfilled') {
			for (const character of characterResult.value.data.slice(0, LIMIT)) {
				next.push({
					key: `character-${character.externalIds.malId}`,
					group: 'Characters',
					label: character.name,
					meta: character.nameKanji ?? '',
					image: character.images.small ?? character.images.image ?? '',
					href: `/characters/${character.externalIds.malId}`
				});
			}
		}



		// Only complete results are remembered. If one of the two searches failed,
		// a retry should be allowed to fill the gap.
		if (animeResult.status === 'fulfilled' && characterResult.status === 'fulfilled') {
			if (resultCache.size >= MAX_CACHED_QUERIES) {
				resultCache.delete(/** @type {string} */ (resultCache.keys().next().value));
			}

			resultCache.set(key, next);
		}


		items = next;
		active = -1;
		status = 'done';
	}

	/** @param {KeyboardEvent} event */
	function handleKeydown(event) {
		if (event.key === 'Escape') {
			open = false;
			active = -1;
			return;
		}

		if (!longEnough || items.length === 0) return;

		if (event.key === 'ArrowDown') {
			event.preventDefault();
			open = true;
			active = (active + 1) % items.length;
		} else if (event.key === 'ArrowUp') {
			event.preventDefault();
			open = true;
			active = active <= 0 ? items.length - 1 : active - 1;
		} else if (event.key === 'Enter' && active >= 0) {
			// With nothing highlighted, Enter submits the form to /browse instead.
			event.preventDefault();
			goto(items[active].href);
		}
	}

	/** @param {FocusEvent & { currentTarget: HTMLElement }} event */
	function handleFocusOut(event) {
		if (!event.currentTarget.contains(/** @type {Node | null} */ (event.relatedTarget))) {
			open = false;
			active = -1;
		}
	}

	/** @param {string} path */
	function searchLink(path) {
		return `${path}?q=${encodeURIComponent(trimmed)}`;
	}
</script>

<div class="search" role="presentation" onfocusout={handleFocusOut}>
	<form role="search" method="get" action="/browse">
		<input
			type="search"
			name="q"
			placeholder="Search anime and characters"
			aria-label="Search anime and characters"
			autocomplete="off"
			role="combobox"
			aria-expanded={panelVisible}
			aria-controls="site-search-list"
			aria-autocomplete="list"
			aria-activedescendant={active >= 0 ? `site-search-option-${active}` : undefined}
			bind:value={query}
			onfocus={() => (open = true)}
			oninput={() => (open = true)}
			onkeydown={handleKeydown}
		/>
	</form>

	{#if panelVisible}
		<div class="panel">
			<p class="status" role="status">
				{#if status === 'loading'}
					Searching…
				{:else if status === 'error'}
					Search is unavailable right now.
				{:else if status === 'done' && items.length === 0}
					No results for “{trimmed}”.
				{/if}
			</p>

			{#if items.length > 0}
				<ul id="site-search-list" role="listbox" aria-label="Search results">
					{#each items as item, i (item.key)}
						{#if i === 0 || items[i - 1].group !== item.group}
							<li class="group" role="presentation">{item.group}</li>
						{/if}
						<li role="presentation">
							<a
								id={`site-search-option-${i}`}
								role="option"
								aria-selected={i === active}
								class:active={i === active}
								href={item.href}
								tabindex="-1"
								onmouseenter={() => (active = i)}
							>
								{#if item.image}
									<img src={item.image} alt="" loading="lazy" />
								{:else}
									<span class="thumb-placeholder" aria-hidden="true"></span>
								{/if}
								<span class="text">
									<span class="label">{item.label}</span>
									{#if item.meta}<span class="meta">{item.meta}</span>{/if}
								</span>
							</a>
						</li>
					{/each}
				</ul>
			{/if}

			<div class="more">
				<a href={searchLink('/browse')}>All anime</a>
				<a href={searchLink('/characters')}>Characters</a>
				<a href={searchLink('/people')}>People</a>
				<a href={searchLink('/producers')}>Studios</a>
			</div>
		</div>
	{/if}
</div>

<style>
	.search {
		position: relative;
		width: 100%;
	}

	input {
		width: 100%;
		min-height: 40px;
		padding: 0 14px;
		border: 1px solid var(--border);
		border-radius: 10px;
		background: var(--surface);
		color: inherit;
		font: inherit;
		font-size: 0.9rem;
	}

	input:focus-visible {
		border-color: var(--accent);
		outline: 2px solid var(--accent);
		outline-offset: 1px;
	}

	.panel {
		position: absolute;
		top: calc(100% + 8px);
		right: 0;
		z-index: 50;
		width: min(400px, 92vw);
		overflow: hidden;
		border: 1px solid var(--border);
		border-radius: 12px;
		background: var(--surface);
		box-shadow: 0 12px 32px rgb(0 0 0 / 50%);
	}

	.status {
		margin: 0;
		padding: 10px 14px;
		color: var(--muted);
		font-size: 0.85rem;
	}

	.status:empty {
		display: none;
	}

	ul {
		margin: 0;
		padding: 0 6px 6px;
		list-style: none;
	}

	.group {
		padding: 8px 8px 4px;
		color: var(--muted);
		font-size: 0.7rem;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}

	li a {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 6px 8px;
		border-radius: 8px;
		color: inherit;
		text-decoration: none;
	}

	li a.active {
		background: var(--border);
	}

	li img,
	.thumb-placeholder {
		width: 34px;
		height: 46px;
		flex: none;
		border-radius: 5px;
		background: var(--border);
		object-fit: cover;
	}

	.text {
		display: grid;
		min-width: 0;
		line-height: 1.3;
	}

	.label {
		overflow: hidden;
		font-size: 0.88rem;
		font-weight: 600;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.meta {
		overflow: hidden;
		color: var(--muted);
		font-size: 0.76rem;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.more {
		display: flex;
		flex-wrap: wrap;
		gap: 6px 14px;
		padding: 10px 14px;
		border-top: 1px solid var(--border);
	}

	.more a {
		color: var(--accent);
		font-size: 0.8rem;
		font-weight: 600;
		text-decoration: none;
	}

	.more a:hover {
		text-decoration: underline;
	}
</style>