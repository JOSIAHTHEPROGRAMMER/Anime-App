<script>
	import { navigating } from '$app/state';

	// Fast navigations finish before this delay, so the bar never flashes.
	const SHOW_AFTER_MS = 120;

	const active = $derived(Boolean(navigating?.to));

	let visible = $state(false);

	$effect(() => {
		if (!active) {
			visible = false;
			return;
		}

		const timer = setTimeout(() => (visible = true), SHOW_AFTER_MS);

		return () => clearTimeout(timer);
	});
</script>

{#if visible}
	<div class="bar" aria-hidden="true"></div>
	<p class="sr-only" role="status">Loading page…</p>
{/if}

<style>
	.bar {
		position: fixed;
		top: 0;
		left: 0;
		z-index: 95;
		width: 0;
		height: 3px;
		background: var(--accent);
		/* Climbs toward 90% and waits there until the page arrives. */
		animation: climb 8s cubic-bezier(0.1, 0.6, 0.2, 1) forwards;
		pointer-events: none;
	}

	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: 0;
		overflow: hidden;
		clip-path: inset(50%);
	}

	@keyframes climb {
		to {
			width: 90%;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.bar {
			width: 60%;
			animation: none;
		}
	}
</style>