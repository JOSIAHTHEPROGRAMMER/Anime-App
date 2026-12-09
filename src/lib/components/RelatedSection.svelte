<script>
	const MAX_GROUPS = 6;
	const MAX_ENTRIES = 8;

	/**
	 * @type {{
	 *   related: { failed: boolean, groups: import('#lib/services/anime.js').RelationGroup[] }
	 * }}
	 */
	let { related } = $props();

	let expanded = $state(false);

	const groups = $derived(expanded ? related.groups : related.groups.slice(0, MAX_GROUPS));
	const hiddenGroups = $derived(related.groups.length - MAX_GROUPS);

	/** @param {import('#lib/services/anime.js').RelationGroup} group */
	function visibleEntries(group) {
		return expanded ? group.entries : group.entries.slice(0, MAX_ENTRIES);
	}

	/** @param {import('#lib/services/anime.js').RelationGroup} group */
	function hiddenEntries(group) {
		return group.entries.length - MAX_ENTRIES;
	}

	const anyHidden = $derived(
		hiddenGroups > 0 || related.groups.some((group) => hiddenEntries(group) > 0)
	);
</script>

<section class="related">
	<h2>Related</h2>

	{#if related.failed}
		<p class="status-message">Related anime couldn’t be loaded right now.</p>
	{:else if related.groups.length === 0}
		<p class="status-message">No related anime are listed for this one.</p>
	{:else}
		<dl class="groups">
			{#each groups as group (group.relation)}
				<div class="group">
					<dt>{group.relation}</dt>
					<dd>
						<ul>
							{#each visibleEntries(group) as entry (`${entry.type}-${entry.externalIds.malId}`)}
								<li>
									{#if entry.type === 'anime'}
										<a href={`/anime/${entry.externalIds.malId}`}>{entry.name}</a>
									{:else}
										<span class="manga">{entry.name}</span>
										<span class="tag">Manga</span>
									{/if}
								</li>
							{/each}
						</ul>
					</dd>
				</div>
			{/each}
		</dl>

		{#if anyHidden}
			<button type="button" class="toggle" onclick={() => (expanded = !expanded)}>
				{expanded ? 'Show less' : 'Show everything'}
			</button>
		{/if}
	{/if}
</section>

<style>
	.related {
		margin-top: 56px;
	}

	h2 {
		margin: 0 0 20px;
		font-size: 1.5rem;
		letter-spacing: -0.03em;
	}

	.groups {
		display: grid;
		gap: 14px;
		margin: 0;
	}

	.group {
		display: grid;
		grid-template-columns: 160px minmax(0, 1fr);
		gap: 16px;
		padding: 14px 18px;
		border: 1px solid var(--border);
		border-radius: 12px;
		background: var(--surface);
	}

	dt {
		color: var(--muted);
		font-size: 0.78rem;
		font-weight: 700;
		letter-spacing: 0.06em;
		text-transform: uppercase;
	}

	dd {
		margin: 0;
	}

	ul {
		display: grid;
		gap: 6px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 4px 10px;
		font-size: 0.92rem;
		line-height: 1.4;
	}

	li a {
		color: var(--accent);
		font-weight: 600;
		text-decoration: none;
	}

	li a:hover {
		text-decoration: underline;
	}

	.manga {
		color: var(--muted);
	}

	.tag {
		padding: 1px 8px;
		border: 1px solid var(--border);
		border-radius: 999px;
		color: var(--muted);
		font-size: 0.7rem;
		font-weight: 700;
	}

	.toggle {
		margin-top: 16px;
		padding: 8px 16px;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: transparent;
		color: inherit;
		font: inherit;
		font-size: 0.88rem;
		cursor: pointer;
	}

	.status-message {
		margin: 0;
		color: var(--muted);
	}

	@media (max-width: 600px) {
		.group {
			grid-template-columns: 1fr;
			gap: 8px;
		}
	}
</style>