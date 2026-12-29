/** Renders a reference document as Markdown (GitHub-style tables). Pure module. */

import { SITE, type Doc, type Table } from './documents';

const cell = (s: string) => s.replace(/\s+/g, ' ').replaceAll('|', '\\|').trim();
const row = (cells: string[]) => `| ${cells.map(cell).join(' | ')} |`;

function table({ columns, rows }: Table): string {
	return [row(columns), `|${columns.map(() => ' --- |').join('')}`, ...rows.map(row)].join('\n');
}

/** Every file of the reference, for the list that closes each one. */
export const FILES: readonly (readonly [string, string])[] = [
	['/index.md', 'overview: regions, ITU bands, and U.S. amateur radio privileges'],
	['/signals.md', 'every signal and use on the chart, with notes, sources, and channel plans'],
	['/allocations.md', 'the radio services allocated to each U.S. band'],
	['/data/signals.json', 'the signals as JSON, frequencies in hertz'],
	['/data/allocations.json', 'the allocations as JSON, frequencies in hertz'],
	['/table', 'all of these tables on one web page'],
	['/', 'the interactive chart']
];

export function toMarkdown(doc: Doc): string {
	return (
		[
			`# ${doc.title}`,
			...doc.intro,
			...doc.sections.flatMap((s) => [
				`## ${s.heading}`,
				...(s.text ? [s.text] : []),
				table(s.table)
			]),
			'## Files and license',
			FILES.map(([path, what]) => `- ${SITE}${path}: ${what}`).join('\n'),
			'Data by Exagrow Studios and Andrew SC Ahlfield, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Source: https://github.com/andrew-ahlfield/emfe'
		].join('\n\n') + '\n'
	);
}

export function markdownResponse(doc: Doc): Response {
	return new Response(toMarkdown(doc), {
		headers: { 'Content-Type': 'text/markdown; charset=utf-8' }
	});
}
