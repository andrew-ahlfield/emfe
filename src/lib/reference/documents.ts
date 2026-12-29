/**
 * The chart, written out: every region, band, signal, and allocation as plain tables, for AI
 * agents, screen readers, search engines, and anyone who would rather read than zoom.
 *
 * Each document is data (sections of prose and tables). `markdown.ts` renders it as Markdown and
 * the /table page renders the same sections as HTML, so the two cannot disagree, and both are
 * built from the JSON under data/, so neither can drift from the chart.
 */

import { allocations, referencedSources } from '$lib/data/loader';
import { substrate, substrateRevision } from '$lib/data/substrate';
import type { Allocation, LicenseRank } from '$lib/data/types';
import { ITU_BANDS, REGIONS } from '$lib/spectrum/bands';
import { CHANNEL_PLANS, type Channel } from '$lib/spectrum/channels';
import {
	hasPrivilegePlan,
	isAmateurBand,
	powerLimit,
	privilegeBands,
	RANK_LABELS,
	type PrivilegeMode
} from '$lib/spectrum/license';
import { LAYER_LABELS } from '$lib/state/layers';
import { exactFreq, freqRange, wavelengthRange } from './format';

export const SITE = 'https://emfe.exagrow.com';

export interface Table {
	columns: string[];
	rows: string[][];
}

export interface Section {
	heading: string;
	/** Stable anchor for the HTML page. */
	id: string;
	text?: string;
	table: Table;
}

export interface Doc {
	title: string;
	/** Opening paragraphs. */
	intro: string[];
	sections: Section[];
}

const REGION_NAMES: Record<string, string> = { uv: 'Ultraviolet', gamma: 'Gamma rays' };
const regionName = (r: { id: string; label: string }) => REGION_NAMES[r.id] ?? r.label;

const MODES: Record<PrivilegeMode, string> = {
	cw: 'CW and data',
	data: 'CW and data',
	phone: 'Phone'
};

const TAGS: Record<NonNullable<Channel['tag']>, string> = {
	gmrs: 'GMRS license required',
	distress: 'Emergency',
	calling: 'Calling frequency'
};

const SCOPE =
	'Allocations and licenses are those of the United States. Emfe is an educational reference: check the source before you transmit or build on a figure.';

/** Bands open to every mode from edge to edge, where the plan's single "phone" label undersells. */
const ALL_MODE_BANDS = new Set(['ham160m', 'ham60m']);
const ALL_MODES = 'CW, data, and phone';

/** The power limit of one part of a band: only 60 m has a different one per part. */
function partPower(id: string, loHz: number, rank: LicenseRank): string {
	if (id !== 'ham60m') return powerLimit(id, rank);
	return loHz === 5351500 ? '9.15 W ERP' : '100 W ERP';
}

/** The occupied spans of a signal: its separate segments when it has them, else its band. */
export function spans(a: Allocation): readonly (readonly [number, number])[] {
	return a.segments ?? [a.band ?? [a.hz, a.hz]];
}

function signalRow(a: Allocation): string[] {
	const note = a.lines ? `${a.note} Emission lines: ${a.lines.map(exactFreq).join(', ')}.` : a.note;
	return [
		a.name,
		spans(a).map(freqRange).join('; '),
		exactFreq(a.hz),
		wavelengthRange(a.band ?? [a.hz, a.hz]),
		[a.layer, ...(a.altLayer ? [a.altLayer] : [])].map((l) => LAYER_LABELS[l]).join('; '),
		a.reqLicense ? RANK_LABELS[a.reqLicense] : '',
		note,
		a.extraSource ? `${a.source.title}; ${a.extraSource.title}` : a.source.title
	];
}

const sourcesSection = (): Section => ({
	heading: 'Sources',
	id: 'sources',
	table: {
		columns: ['Source', 'Address', 'Retrieved'],
		rows: referencedSources().map((s) => [s.title, s.url ?? '', s.retrieved ?? ''])
	}
});

/** Regions, ITU bands, and U.S. amateur privileges: the short document that comes first. */
export function overviewDoc(): Doc {
	const ham = allocations.filter((a) => isAmateurBand(a.id));
	return {
		title: 'Emfe: EM Frequency Explorer',
		intro: [
			'Emfe is an interactive FCC spectrum chart: the whole electromagnetic spectrum, from 1 Hz to 1 YHz, on one logarithmic scale. This is the same information as text.',
			`The chart shows ${allocations.length} signals and uses, plus ${substrate.length} radio service allocations. ${SCOPE}`
		],
		sections: [
			{
				heading: 'Regions of the electromagnetic spectrum',
				id: 'regions',
				text: 'Region boundaries are conventions, and sources differ on them. These are the ones the chart draws.',
				table: {
					columns: ['Region', 'Frequency', 'Wavelength', 'Signals charted'],
					rows: REGIONS.map((r) => [
						regionName(r),
						freqRange([r.lo, r.hi]),
						wavelengthRange([r.lo, r.hi]),
						String(allocations.filter((a) => a.region === r.id).length)
					])
				}
			},
			{
				heading: 'ITU radio bands',
				id: 'itu-bands',
				table: {
					columns: ['Band', 'Name', 'Frequency', 'Wavelength'],
					rows: ITU_BANDS.map((b) => [
						b.abbr,
						b.name,
						freqRange([b.lo, b.hi]),
						wavelengthRange([b.lo, b.hi])
					])
				}
			},
			{
				heading: 'U.S. amateur radio bands and license classes',
				id: 'amateur-radio',
				text: 'The lowest license class that may transmit in each part of each band, with the maximum power for that class (47 CFR Part 97). PEP is measured at the transmitter; ERP and EIRP are radiated power, which includes the antenna’s gain. Higher classes include the privileges of lower ones: Technician, then General, then Extra. Technicians are limited to CW in the 80, 40, and 15 m segments shown.',
				table: {
					columns: ['Band', 'Frequency', 'Lowest class', 'Modes', 'Maximum power'],
					rows: ham.flatMap((a) => {
						const rank = a.reqLicense ?? 'technician';
						return hasPrivilegePlan(a.id)
							? privilegeBands(a.id, 'extra').map((p) => [
									a.name,
									freqRange([p.loHz, p.hiHz]),
									RANK_LABELS[p.minLicense],
									ALL_MODE_BANDS.has(a.id) ? ALL_MODES : MODES[p.mode],
									partPower(a.id, p.loHz, p.minLicense)
								])
							: [
									[
										a.name,
										spans(a).map(freqRange).join('; '),
										RANK_LABELS[rank],
										ALL_MODES,
										powerLimit(a.id, rank)
									]
								];
					})
				}
			},
			sourcesSection()
		]
	};
}

/** Every marker on the chart, by region, then the numbered channel plans. */
export function signalsDoc(): Doc {
	const nameOf = new Map(allocations.map((a) => [a.id, a.name]));
	return {
		title: 'Signals and uses of the electromagnetic spectrum',
		intro: [
			`All ${allocations.length} signals and uses on the Emfe chart, from the Schumann resonances to cosmic gamma rays, in order of frequency. ${SCOPE}`
		],
		sections: [
			...REGIONS.map((r) => ({
				heading: `${regionName(r)}, ${freqRange([r.lo, r.hi])}`,
				id: `signals-${r.id}`,
				table: {
					columns: [
						'Name',
						'Range',
						'Representative frequency',
						'Wavelength',
						'Group',
						'Amateur license',
						'Notes',
						'Source'
					],
					rows: allocations.filter((a) => a.region === r.id).map(signalRow)
				}
			})),
			{
				heading: 'Channels and designated frequencies',
				id: 'channels',
				text: 'Center frequencies. Bandwidth is given where the chart draws one.',
				table: {
					columns: ['Service', 'Channel', 'Frequency', 'Bandwidth', 'Designation'],
					rows: CHANNEL_PLANS.flatMap((p) =>
						p.channels.map((c) => [
							nameOf.get(p.id) ?? p.service,
							c.n,
							exactFreq(c.hz),
							c.bw ? exactFreq(c.bw) : '',
							c.tag ? TAGS[c.tag] : ''
						])
					)
				}
			},
			sourcesSection()
		]
	};
}

/** The gap-free ribbon of radio services from the U.S. table. */
export function allocationsDoc(): Doc {
	return {
		title: 'U.S. radio frequency allocations',
		intro: [
			`The radio services allocated to each band from ${exactFreq(substrate[0].lo)} to ${exactFreq(substrate[substrate.length - 1].hi)}, without gaps: ${substrate.length} bands, curated from the U.S. Table of Frequency Allocations (47 CFR §2.106), revision of ${substrateRevision}.`,
			'Primary services are protected from interference by secondary ones. The table is condensed for reading, so it is not a substitute for the regulation. “Federal” marks bands charted as government use; the rest are charted as non-federal (FCC).'
		],
		sections: [
			{
				heading: 'Allocations by band',
				id: 'allocations',
				table: {
					columns: ['Band', 'Primary services', 'Secondary services', 'Use', 'Notes'],
					rows: substrate.map((b) => [
						freqRange([b.lo, b.hi]),
						b.primary.join('; '),
						b.secondary?.join('; ') ?? '',
						b.federal ? 'Federal' : 'Non-federal',
						b.note ?? ''
					])
				}
			}
		]
	};
}
