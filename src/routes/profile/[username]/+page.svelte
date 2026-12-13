<script>
	import { applyAction, enhance } from '$app/forms';
	import { refreshAll } from '$app/navigation';
	import { toast } from '#lib/stores/toast.svelte.js';



	const STATUS_LABELS = [
		{ value: 'watching', label: 'Watching' },
		{ value: 'completed', label: 'Completed' },
		{ value: 'planning', label: 'Plan to watch' },
		{ value: 'paused', label: 'Paused' },
		{ value: 'dropped', label: 'Dropped' }
	];

	/**
	 * @type {{
	 *   data: import('./$types').PageData & { user: any },
	 *   form: { error?: string } | null
	 * }}
	 */
	let { data, form } = $props();

	let tab = $state('');
	let pending = $state(false);

	const profile = $derived(data.profile);
	const signedIn = $derived(Boolean(data.user));
	const initial = $derived(profile.username.trim().slice(0, 1).toUpperCase() || '?');
	const joined = $derived(formatDate(profile.createdAt));
	const entries = $derived(/** @type {any[]} */ (profile.watchlist ?? []));
	const visible = $derived(tab ? entries.filter((entry) => entry.status === tab) : entries);

	const loginHref = $derived(`/login?redirectTo=${encodeURIComponent(`/profile/${profile.username}`)}`);

	/** @param {string | null | undefined} value */
	function formatDate(value) {
		if (!value) return '';

		const date = new Date(value);

		if (Number.isNaN(date.getTime())) return '';

		return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long' });
	}

	/** @param {number | undefined} value */
	function plural(value, word = '') {
		return `${(value ?? 0).toLocaleString('en-US')}${word}`;
	}

	/**
	 * Ignores a second click while a request is in flight, then refreshes the
	 * page data so the counts and the button reflect the new state.
	 *
	 * @param {{ cancel: () => void }} input
	 */
	function handle({ cancel }) {
		if (pending) {
			cancel();
			return;
		}

		pending = true;
		// Read now: after the refresh, isFollowing has already flipped.
		const unfollowing = profile.isFollowing;
		const name = profile.username;



		return async (/** @type {{ result: any }} */ { result }) => {
			try {
				if (result.type === 'redirect') {
					await applyAction(result);
					return;
				}

				if (result.type === 'success') {
					toast.success(unfollowing ? `Unfollowed ${name}` : `Following ${name}`);
					await refreshAll();
				} else {
					// The failure message also shows inline under the button.
					toast.error(
						typeof result.data?.error === 'string'
							? result.data.error
							: 'Couldn’t update that. Please try again.'
					);
					await applyAction(result);
				}


			} finally {
				pending = false;
			}
		};
	}
</script>

<svelte:head>
	<title>{profile.username}</title>
	<meta name="description" content={`${profile.username}'s profile on WGWAnime.`} />
</svelte:head>

<div class="page-container">
	<header class="head">
		<div class="avatar">
			{#if profile.avatarUrl}
				<img src={profile.avatarUrl} alt={profile.username} />
			{:else}
				<span aria-hidden="true">{initial}</span>
			{/if}
		</div>

		<div class="who">
			<h1>{profile.username}</h1>
			{#if joined}
				<p class="joined">Joined {joined}</p>
			{/if}

			<p class="counts">
				<a href={`/profile/${encodeURIComponent(profile.username)}/connections?tab=followers`}>
					<strong>{plural(profile.followersCount)}</strong> followers
				</a>
				<a href={`/profile/${encodeURIComponent(profile.username)}/connections?tab=following`}>
					<strong>{plural(profile.followingCount)}</strong> following
				</a>
								<a href={`/profile/${encodeURIComponent(profile.username)}/reviews`}>
					<strong>{plural(profile.reviewCount)}</strong> reviews
				</a>
			</p>

			{#if profile.bio}
				<p class="bio">{profile.bio}</p>
			{/if}

			<div class="actions">
				{#if profile.isMe}
					<a class="button" href="/settings">Edit profile</a>
				{:else if !signedIn}
					<a class="button primary" href={loginHref}>Sign in to follow</a>
				{:else if profile.isFollowing}
					<form method="post" action="?/unfollow" use:enhance={handle}>
						<button type="submit" class="button" disabled={pending}>
							{pending ? 'Updating…' : 'Following ✓'}
						</button>
					</form>
				{:else}
					<form method="post" action="?/follow" use:enhance={handle}>
						<button type="submit" class="button primary" disabled={pending}>
							{pending ? 'Updating…' : 'Follow'}
						</button>
					</form>
				{/if}
			</div>

			
		</div>
	</header>

	<section class="section">
		<h2>Watchlist</h2>

		{#if profile.watchlist === null}
			<p class="private">
				{profile.username} keeps their watchlist private.
			</p>
		{:else if entries.length === 0}
			<p class="status-message">
				{profile.isMe ? 'Your watchlist is empty.' : 'Nothing on this watchlist yet.'}
			</p>
		{:else}
			{#if profile.isMe && !profile.watchlistPublic}
				<p class="note">
					Only you can see this. <a href="/settings">Make it public</a> to show it here.
				</p>
			{/if}

			<nav class="tabs" aria-label="Filter by status">
				<button type="button" aria-pressed={tab === ''} onclick={() => (tab = '')}>
					All <span>{profile.stats?.total ?? entries.length}</span>
				</button>
				{#each STATUS_LABELS as item (item.value)}
					{#if (profile.stats?.[item.value] ?? 0) > 0}
						<button
							type="button"
							aria-pressed={tab === item.value}
							onclick={() => (tab = item.value)}
						>
							{item.label} <span>{profile.stats?.[item.value]}</span>
						</button>
					{/if}
				{/each}
			</nav>

			<ul class="grid">
				{#each visible as entry (entry.malId)}
					<li>
						<a href={`/anime/${entry.malId}`}>
							<div class="poster">
								{#if entry.imageUrl}
									<img src={entry.imageUrl} alt="" loading="lazy" />
								{/if}
							</div>
							<h3>{entry.title}</h3>
							<p class="progress">
								{entry.progress}{entry.totalEpisodes > 0 ? ` / ${entry.totalEpisodes}` : ''} episodes
							</p>
						</a>
					</li>
				{/each}
			</ul>
		{/if}
	</section>
</div>

<style>
	.page-container {
		width: min(1000px, calc(100% - 48px));
		margin: 0 auto;
		padding: 48px 0 80px;
	}

	.counts a {
		color: inherit;
		text-decoration: none;
	}

	.head {
		display: flex;
		align-items: flex-start;
		gap: 28px;
	}

	.avatar {
		display: grid;
		width: 120px;
		height: 120px;
		flex: none;
		place-items: center;
		overflow: hidden;
		border-radius: 50%;
		background: var(--accent);
		color: white;
		font-size: 3rem;
		font-weight: 700;
	}

	.avatar img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.who {
		min-width: 0;
	}

	h1 {
		margin: 0;
		font-size: 2.2rem;
		letter-spacing: -0.04em;
		overflow-wrap: anywhere;
	}

	.joined {
		margin: 4px 0 0;
		color: var(--muted);
		font-size: 0.88rem;
	}

	.counts {
		display: flex;
		flex-wrap: wrap;
		gap: 6px 20px;
		margin: 14px 0 0;
		color: var(--muted);
		font-size: 0.9rem;
	}

	.counts strong {
		color: inherit;
		font-weight: 700;
	}

	.bio {
		max-width: 560px;
		margin: 14px 0 0;
		line-height: 1.6;
		white-space: pre-line;
		overflow-wrap: anywhere;
	}

	.actions {
		margin-top: 18px;
	}

	.button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-height: 42px;
		padding: 0 22px;
		border: 1px solid var(--border);
		border-radius: 10px;
		background: transparent;
		color: inherit;
		font: inherit;
		font-weight: 700;
		text-decoration: none;
		cursor: pointer;
	}

	.button.primary {
		border-color: var(--accent);
		background: var(--accent);
		color: white;
	}

	.button:disabled {
		cursor: progress;
		opacity: 0.6;
	}



	.section {
		margin-top: 56px;
	}

	h2 {
		margin: 0 0 20px;
		font-size: 1.5rem;
		letter-spacing: -0.03em;
	}

	.private,
	.status-message {
		margin: 0;
		padding: 28px 24px;
		border: 1px dashed var(--border);
		border-radius: 14px;
		color: var(--muted);
		text-align: center;
	}

	.note {
		margin: 0 0 16px;
		color: var(--muted);
		font-size: 0.85rem;
	}

	.note a {
		color: var(--accent);
		font-weight: 600;
		text-decoration: none;
	}

	.tabs {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin-bottom: 24px;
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

	.grid {
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 1fr));
		gap: 20px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.grid li {
		min-width: 0;
	}

	.grid a {
		color: inherit;
		text-decoration: none;
	}

	.poster {
		overflow: hidden;
		aspect-ratio: 2 / 3;
		border-radius: 12px;
		background: var(--surface);
	}

	.poster img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	h3 {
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

	.progress {
		margin: 4px 0 0;
		color: var(--muted);
		font-size: 0.8rem;
	}

	@media (max-width: 800px) {
		.grid {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}

	@media (max-width: 600px) {
		.page-container {
			width: min(100% - 32px, 1000px);
			padding-top: 24px;
		}

		.head {
			flex-direction: column;
			gap: 18px;
		}

		.avatar {
			width: 96px;
			height: 96px;
			font-size: 2.4rem;
		}

		.grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 16px;
		}
	}
</style>