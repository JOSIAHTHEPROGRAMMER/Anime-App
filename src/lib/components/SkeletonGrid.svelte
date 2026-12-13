<script>
	/** @type {{ count?: number, picks?: boolean }} */
	let { count = 12 } = $props();
</script>

<div class="grid" aria-hidden="true">
	{#each Array.from({ length: count }, (_, i) => i) as index (index)}
		<div class="card">
			<div class="poster"></div>
			<div class="line"></div>
			<div class="line short"></div>
		</div>
	{/each}
</div>

<style>
	.grid {
		display: grid;
		grid-template-columns: repeat(6, minmax(0, 1fr));
		gap: 20px;
	}

	.card {
		min-width: 0;
	}

	.poster,
	.line {
		background: var(--surface);
		animation: pulse 1.4s ease-in-out infinite;
	}

	/* Same ratio and radius as AnimeCard, so the page doesn't jump when real cards arrive. */
	.poster {
		aspect-ratio: 2 / 3;
		border-radius: 12px;
	}

	.line {
		height: 12px;
		margin-top: 11px;
		border-radius: 6px;
	}

	.line.short {
		width: 60%;
		margin-top: 8px;
	}

	@keyframes pulse {
		50% {
			opacity: 0.5;
		}
	}

	@media (max-width: 1000px) {
		.grid {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}

	@media (max-width: 600px) {
		.grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 16px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.poster,
		.line {
			animation: none;
		}
	}
</style>