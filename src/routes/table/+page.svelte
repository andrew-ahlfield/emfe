<script lang="ts">
	import { resolve } from '$app/paths';
	import { allocationsDoc, overviewDoc, signalsDoc } from '$lib/reference/documents';

	const overview = overviewDoc();
	const docs = [signalsDoc(), allocationsDoc()];
	const slug = (title: string) => title.toLowerCase().replace(/[^a-z]+/g, '-');
	// The sources close the page once, not once per document.
	const isSources = (s: { id: string }) => s.id === 'sources';
	const parts = [
		{ ...overview, title: 'Overview', sections: overview.sections.filter((s) => !isSources(s)) },
		...docs.map((d) => ({ ...d, sections: d.sections.filter((s) => !isSources(s)) })),
		{ title: 'Sources', intro: [], sections: overview.sections.filter(isSources) }
	];
</script>

<svelte:head>
	<title>Emfe: Electromagnetic Spectrum and FCC Allocation Tables</title>
	<meta
		name="description"
		content="Emfe’s FCC spectrum chart as plain tables: spectrum regions, ITU bands, U.S. frequency allocations, ham radio bands by license class, and every signal charted."
	/>
	<link rel="canonical" href="https://emfe.exagrow.com/table" />
	<link rel="alternate" type="text/markdown" href="https://emfe.exagrow.com/index.md" />
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content="Emfe" />
	<meta property="og:title" content="Emfe: the electromagnetic spectrum in tables" />
	<meta
		property="og:description"
		content="Regions, ITU bands, U.S. (FCC) allocations, amateur radio privileges, and every signal charted, as plain tables."
	/>
	<meta property="og:url" content="https://emfe.exagrow.com/table" />
	<meta property="og:image" content="https://emfe.exagrow.com/og-image.png" />
	<meta name="twitter:card" content="summary_large_image" />
</svelte:head>

<main>
	<p class="back"><a href={resolve('/')}>Open the interactive chart</a></p>
	<h1>The Electromagnetic Spectrum in Tables</h1>

	<nav aria-label="On this page">
		<ul>
			{#each parts as p (p.title)}
				<li>
					<a href="#{slug(p.title)}">{p.title}</a>
					{#if p.sections.length > 1}
						<ul>
							{#each p.sections as s (s.id)}
								<li><a href="#{s.id}">{s.heading}</a></li>
							{/each}
						</ul>
					{/if}
				</li>
			{/each}
		</ul>
	</nav>

	{#each parts as p (p.title)}
		<h2 id={slug(p.title)}>{p.title}</h2>
		{#each p.intro as para (para)}
			<p>{para}</p>
		{/each}
		{#each p.sections as s (s.id)}
			{#if p.sections.length > 1}
				<h3 id={s.id}>{s.heading}</h3>
			{/if}
			{#if s.text}<p>{s.text}</p>{/if}
			<!-- Focusable so a keyboard can scroll a table wider than the screen. -->
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<div class="scroll" role="region" aria-label={s.heading} tabindex="0">
				<table class:wide={s.table.columns.includes('Notes')}>
					<thead>
						<tr>
							{#each s.table.columns as c (c)}<th scope="col">{c}</th>{/each}
						</tr>
					</thead>
					<tbody>
						{#each s.table.rows as r, i (i)}
							<tr>
								{#each r as value, c (c)}
									{#if c === 0}
										<th scope="row">{value}</th>
									{:else if value.startsWith('https://')}
										<!-- External source URL, not an internal SvelteKit route. -->
										<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
										<td><a href={value} rel="external">{value}</a></td>
									{:else}
										<td class:notes={s.table.columns[c] === 'Notes'}>{value}</td>
									{/if}
								{/each}
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/each}
	{/each}

	<h2 id="files">Files and license</h2>
	<p>
		The same tables as Markdown:
		<a href={resolve('/index.md')}>overview</a>,
		<a href={resolve('/signals.md')}>signals</a>, and
		<a href={resolve('/allocations.md')}>allocations</a>. As JSON:
		<a href={resolve('/data/signals.json')}>signals</a> and
		<a href={resolve('/data/allocations.json')}>allocations</a>.
	</p>
	<p>
		Data by Exagrow Studios and Andrew SC Ahlfield, licensed under
		<a href="https://creativecommons.org/licenses/by/4.0/" rel="external">CC BY 4.0</a>.
	</p>
</main>

<style>
	main {
		max-width: 1240px;
		margin: 0 auto;
		padding: 40px 24px 80px;
		line-height: 1.6;
	}
	h1,
	h2 {
		font-family: var(--font-serif);
		font-weight: 500;
		letter-spacing: -0.01em;
		line-height: 1.2;
	}
	h1 {
		margin: 8px 0 24px;
		font-size: clamp(28px, 5vw, 40px);
	}
	h2 {
		margin: 64px 0 12px;
		font-size: 28px;
	}
	h3 {
		margin: 36px 0 10px;
		font-size: 17px;
		font-weight: 600;
	}
	p {
		max-width: 72ch;
		margin: 0 0 14px;
		color: var(--sub);
	}
	a {
		color: var(--ink);
		text-underline-offset: 3px;
		text-decoration-color: var(--faint);
	}
	a:hover {
		text-decoration-color: currentColor;
	}
	.back {
		font-size: 14px;
	}
	nav ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	nav > ul {
		columns: 260px 3;
		font-size: 14px;
	}
	nav > ul > li {
		break-inside: avoid;
		margin-bottom: 12px;
		font-weight: 600;
	}
	nav ul ul {
		padding-left: 14px;
		font-weight: 400;
	}
	.scroll {
		overflow-x: auto;
		border: 1px solid var(--line);
		border-radius: 12px;
		background: var(--panel);
	}
	table {
		width: 100%;
		border-collapse: collapse;
		font-size: 13.5px;
		line-height: 1.45;
		font-variant-numeric: tabular-nums;
	}
	table.wide {
		min-width: 1080px;
	}
	/* The short tables scroll sideways on a phone rather than break "2200 m" over two lines. */
	table:not(.wide) :is(th, td) {
		white-space: nowrap;
	}
	th,
	td {
		padding: 9px 14px;
		text-align: left;
		vertical-align: top;
		border-bottom: 1px solid var(--line);
	}
	tbody tr:last-child > * {
		border-bottom: none;
	}
	thead th {
		background: var(--panel2);
		color: var(--sub);
		font-weight: 600;
		white-space: nowrap;
	}
	tbody th {
		font-weight: 600;
	}
	.notes {
		min-width: 320px;
		color: var(--sub);
	}
</style>
