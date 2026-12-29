import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { allocations } from '$lib/data/loader';
import { substrate } from '$lib/data/substrate';
import { CHANNEL_PLANS } from '$lib/spectrum/channels';
import { allocationsDoc, overviewDoc, signalsDoc, spans } from '$lib/reference/documents';
import { exactFreq, wavelength } from '$lib/reference/format';
import { FILES, toMarkdown } from '$lib/reference/markdown';
import { allocationsJson, signalsJson } from '$lib/reference/json';
import { wantsMarkdown } from '../../netlify/edge-functions/markdown';

const UNIT: Record<string, number> = {
	Hz: 1,
	kHz: 1e3,
	MHz: 1e6,
	GHz: 1e9,
	THz: 1e12,
	PHz: 1e15,
	EHz: 1e18,
	ZHz: 1e21,
	YHz: 1e24
};
const docs = [overviewDoc(), signalsDoc(), allocationsDoc()];

describe('written reference', () => {
	it('prints every frequency without rounding it away', () => {
		const all = [
			...allocations.flatMap((a) => [a.hz, ...spans(a).flat(), ...(a.lines ?? [])]),
			...substrate.flatMap((b) => [b.lo, b.hi]),
			...CHANNEL_PLANS.flatMap((p) => p.channels.map((c) => c.hz))
		];
		const off = all.filter((hz) => {
			const [n, unit] = exactFreq(hz).split(' ');
			return Math.abs(Number(n) * UNIT[unit] - hz) > hz * 1e-7;
		});
		expect(off).toEqual([]);
		expect(exactFreq(5.3305e6)).toBe('5.3305 MHz');
	});

	it('gives wavelengths in natural units across the whole chart', () => {
		expect([1, 3e8, 3e16, 1e24].map(wavelength)).toEqual(['300,000 km', '1 m', '10 nm', '300 am']);
	});

	it('gives each part of 60 m its own power limit', () => {
		const rows = overviewDoc()
			.sections.find((s) => s.id === 'amateur-radio')!
			.table.rows.filter((r) => r[0] === '60 m');
		expect(rows.map((r) => r[4])).toEqual([
			'100 W ERP',
			'100 W ERP',
			'9.15 W ERP',
			'100 W ERP',
			'100 W ERP'
		]);
	});

	it('lists every signal and allocation once', () => {
		const rows = signalsDoc()
			.sections.filter((s) => s.id.startsWith('signals-'))
			.flatMap((s) => s.table.rows);
		expect(rows).toHaveLength(allocations.length);
		expect(allocationsDoc().sections[0].table.rows).toHaveLength(substrate.length);
		expect(signalsJson().signals).toHaveLength(allocations.length);
		expect(allocationsJson().allocations).toHaveLength(substrate.length);
	});

	it('renders well-formed tables with no em dashes', () => {
		for (const doc of docs) {
			for (const s of doc.sections)
				for (const r of s.table.rows) expect(r).toHaveLength(s.table.columns.length);
			const md = toMarkdown(doc);
			expect(md).not.toMatch(/\u2014|undefined|NaN/);
			expect(md).toMatch(/^# /);
		}
	});

	it('is linked in full from llms.txt, and every address it lists exists', () => {
		const llms = readFileSync('static/llms.txt', 'utf8');
		for (const [path] of FILES) {
			expect(llms).toContain(`https://emfe.exagrow.com${path}`);
			expect(existsSync(`src/routes${path === '/' ? '' : path}`), path).toBe(true);
		}
	});
});

describe('Markdown negotiation', () => {
	it.each([
		['text/markdown', true],
		['text/markdown, text/html;q=0.9, */*;q=0.1', true],
		['text/html;q=0.8, text/markdown;q=0.5', false],
		['text/markdown;q=0', false],
		['text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8', false],
		['*/*', false],
		[null, false]
	])('%s -> %s', (accept, expected) => {
		expect(wantsMarkdown(accept)).toBe(expected);
	});
});
