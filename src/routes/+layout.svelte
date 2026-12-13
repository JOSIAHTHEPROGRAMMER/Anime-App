<script>
	import '../lib/styles/interactions.css';
	import './layout.css';
	import { tick } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import SearchBox from '#lib/components/SearchBox.svelte';
	import Toasts from '#lib/components/Toasts.svelte';
	import NavProgress from '#lib/components/NavProgress.svelte';



	/** @type {{ data: import('./$types').LayoutData, children: import('svelte').Snippet }} */
	let { data, children } = $props();

	// Studios points at /producers: MyAnimeList treats them as one entity type.
	const navigation = [
		{ label: 'Home', href: '/' },
		{ label: 'Browse', href: '/browse' },
		{ label: 'Seasonal', href: '/seasonal' },
		{ label: 'Characters', href: '/characters' },
		{ label: 'People', href: '/people' },
		{ label: 'Studios', href: '/producers' }
	];

	let menuOpen = $state(false);
	let userOpen = $state(false);

	/** @type {HTMLElement | undefined} */
	let userMenu = $state();
	/** @type {HTMLButtonElement | undefined} */
	let userButton = $state();

	/** @param {string} href */
	function isActive(href) {
		const path = page.url.pathname;

		return href === '/' ? path === '/' : path === href || path.startsWith(`${href}/`);
	}

	afterNavigate(() => {
		menuOpen = false;
		userOpen = false;
	});

	function menuItems() {
		return userMenu
			? /** @type {HTMLElement[]} */ ([...userMenu.querySelectorAll('[role="menuitem"]')])
			: [];
	}

	/** @param {boolean} [restoreFocus] */
	function closeUserMenu(restoreFocus = false) {
		userOpen = false;

		if (restoreFocus) userButton?.focus();
	}

	async function openUserMenuWithKeyboard() {
		userOpen = true;
		await tick();
		menuItems()[0]?.focus();
	}

	/** @param {KeyboardEvent} event */
	function handleButtonKeydown(event) {
		if (event.key === 'ArrowDown') {
			event.preventDefault();
			openUserMenuWithKeyboard();
		}
	}

	/** @param {KeyboardEvent} event */
	function handleMenuKeydown(event) {
		const items = menuItems();
		const current = items.indexOf(/** @type {HTMLElement} */ (document.activeElement));

		if (event.key === 'ArrowDown') {
			event.preventDefault();
			items[(current + 1) % items.length]?.focus();
		} else if (event.key === 'ArrowUp') {
			event.preventDefault();
			items[(current - 1 + items.length) % items.length]?.focus();
		} else if (event.key === 'Home') {
			event.preventDefault();
			items[0]?.focus();
		} else if (event.key === 'End') {
			event.preventDefault();
			items[items.length - 1]?.focus();
		} else if (event.key === 'Tab') {
			closeUserMenu();
		}
	}

	/** @param {MouseEvent} event */
	function handleWindowClick(event) {
		if (userOpen && userMenu && !userMenu.contains(/** @type {Node} */ (event.target))) {
			closeUserMenu();
		}
	}

	/** @param {KeyboardEvent} event */
	function handleWindowKeydown(event) {
		if (event.key === 'Escape') {
			if (userOpen) closeUserMenu(true);

			menuOpen = false;
		}
	}



</script>

<svelte:window onclick={handleWindowClick} onkeydown={handleWindowKeydown} />

<svelte:head>
	<title>WGWAnime | Discover your next anime</title>
	<meta
		name="description"
		content="Discover anime, explore characters, find studios and keep track of what you watch."
	/>
	<meta name="theme-color" content="#09090b" />
</svelte:head>

<a class="skip-link" href="#main-content">Skip to content</a>

<div class="site-shell">
	<header class="site-header">
		<div class="header-inner">
			<a class="brand" href="/" aria-label="WGWAnime home">
				<span class="brand-mark">W</span>
				<span>WGW<span class="brand-accent">Anime</span></span>
			</a>

			<button
				type="button"
				class="menu-toggle"
				aria-label="Menu"
				aria-expanded={menuOpen}
				aria-controls="main-nav"
				onclick={() => (menuOpen = !menuOpen)}
			>
				<span aria-hidden="true">{menuOpen ? '✕' : '☰'}</span>
			</button>

			<nav id="main-nav" class="main-nav" class:open={menuOpen} aria-label="Main navigation">
				{#each navigation as item}
					<a
						href={item.href}
						class:active={isActive(item.href)}
						aria-current={isActive(item.href) ? 'page' : undefined}
					>
						{item.label}
					</a>
				{/each}
			</nav>

			<div class="header-search">
				<SearchBox />
			</div>

			<div class="header-actions">
				{#if data.user}
					<div class="user-menu" bind:this={userMenu}>
						<button
							type="button"
							class="user-button"
							aria-haspopup="menu"
							aria-expanded={userOpen}
							aria-controls="user-menu"
							bind:this={userButton}
							onclick={() => (userOpen = !userOpen)}
							onkeydown={handleButtonKeydown}
						>
							{#if data.user.avatarUrl}
								<img class="avatar" src={data.user.avatarUrl} alt="" />
							{:else}
								<span class="avatar" aria-hidden="true">
									{data.user.username.slice(0, 1).toUpperCase()}
								</span>
							{/if}
							<span class="username">{data.user.username}</span>
							<span class="caret" aria-hidden="true">▾</span>
						</button>

						{#if userOpen}
							<div
								id="user-menu"
								class="dropdown"
								role="menu"
								tabindex="-1"
								onkeydown={handleMenuKeydown}
							>
								<p class="dropdown-user">
									<strong>{data.user.username}</strong>
									<span>{data.user.email}</span>
								</p>

								<a
									class="menu-link"
									href={`/profile/${encodeURIComponent(data.user.username)}`}
									role="menuitem"
								>
									My profile
								</a>
								<a class="menu-link" href="/watchlist" role="menuitem">My watchlist</a>
								<a class="menu-link" href="/recommendations" role="menuitem">Recommended for you</a>
																<a class="menu-link" href="/feed" role="menuitem">Activity feed</a>
								<a class="menu-link" href="/settings" role="menuitem">Settings</a>

								<form method="post" action="/logout">
									<button type="submit" role="menuitem" class="menu-link logout">Log out</button>
								</form>
							</div>
						{/if}
					</div>
				{:else}
					<a class="login-link" href="/login">Sign in</a>
					<a class="register-link" href="/register">Get started</a>
				{/if}
			</div>
		</div>
	</header>

	<main id="main-content">
		{@render children()}
	</main>

	<footer class="site-footer">
		<div class="footer-inner">
			<a class="brand footer-brand" href="/">
				<span class="brand-mark">W</span>
				<span>WGW<span class="brand-accent">Anime</span></span>
			</a>
			<p>Discover more. Watch more. Find your next favorite.</p>
			<span class="copyright">© {new Date().getFullYear()} WGWAnime</span>
		</div>
	</footer>

</div>
<Toasts />
<NavProgress />

<style>
	.skip-link {
		position: absolute;
		top: -48px;
		left: 12px;
		z-index: 100;
		padding: 10px 16px;
		border-radius: 8px;
		background: var(--accent);
		color: white;
		font-weight: 600;
		text-decoration: none;
	}

	.skip-link:focus {
		top: 12px;
	}

	.header-search {
		width: min(280px, 100%);
		flex: 0 1 280px;
	}

	.menu-toggle {
		display: none;
		min-width: 40px;
		min-height: 40px;
		border: 1px solid var(--border);
		border-radius: 10px;
		background: transparent;
		color: inherit;
		font: inherit;
		cursor: pointer;
	}

	.user-menu {
		position: relative;
	}

	.user-button {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 4px 10px 4px 4px;
		border: 1px solid transparent;
		border-radius: 999px;
		background: transparent;
		color: inherit;
		font: inherit;
		cursor: pointer;
	}

	.user-button:hover,
	.user-button[aria-expanded='true'] {
		border-color: var(--border);
	}

	.avatar {
		display: grid;
		width: 34px;
		height: 34px;
		place-items: center;
		overflow: hidden;
		border-radius: 50%;
		background: var(--accent);
		color: white;
		font-size: 0.85rem;
		font-weight: 700;
		object-fit: cover;
	}

	.username {
		max-width: 140px;
		overflow: hidden;
		font-size: 0.9rem;
		font-weight: 600;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.caret {
		color: var(--muted);
		font-size: 0.75rem;
	}

	.dropdown {
		position: absolute;
		top: calc(100% + 8px);
		right: 0;
		z-index: 60;
		display: grid;
		width: 240px;
		gap: 2px;
		padding: 8px;
		border: 1px solid var(--border);
		border-radius: 12px;
		background: var(--surface);
		box-shadow: 0 12px 32px rgb(0 0 0 / 50%);
	}

	.dropdown-user {
		display: grid;
		gap: 2px;
		margin: 0 0 6px;
		padding: 8px 10px 10px;
		border-bottom: 1px solid var(--border);
		font-size: 0.9rem;
	}

	.dropdown-user strong {
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.dropdown-user span {
		overflow: hidden;
		color: var(--muted);
		font-size: 0.8rem;
		text-overflow: ellipsis;
	}

	.menu-link {
		display: block;
		width: 100%;
		padding: 9px 10px;
		border: 0;
		border-radius: 8px;
		background: transparent;
		color: inherit;
		font: inherit;
		font-size: 0.9rem;
		text-align: left;
		text-decoration: none;
		cursor: pointer;
	}

	.menu-link:hover,
	.menu-link:focus-visible {
		background: var(--border);
		color: var(--accent);
	}

	.dropdown form {
		margin: 6px 0 0;
		padding-top: 6px;
		border-top: 1px solid var(--border);
	}

	@media (max-width: 900px) {
		.menu-toggle {
			display: inline-grid;
			place-items: center;
			margin-left: auto;
		}

		.main-nav {
			display: none;
			order: 10;
			width: 100%;
			flex-direction: column;
			align-items: stretch;
			gap: 2px;
			padding-top: 8px;
		}

		.main-nav.open {
			display: flex;
		}

		.header-search {
			order: 9;
			width: 100%;
			flex: 1 1 100%;
		}

		.username,
		.caret {
			display: none;
		}
	}
</style>