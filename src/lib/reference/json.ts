/** The dataset as published JSON: the committed records plus what a reader needs to use them. */

import { allocations, referencedSources } from '$lib/data/loader';
import { substrate, substrateRevision } from '$lib/data/substrate';
import { SITE } from './documents';

const about = {
	publisher: 'Exagrow Studios',
	attribution: 'Exagrow Studios and Andrew SC Ahlfield, Emfe: EM Frequency Explorer',
	homepage: `${SITE}/`,
	license: 'CC BY 4.0',
	licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
	version: __APP_VERSION__,
	country: 'US',
	frequencyUnit: 'Hz'
};

export function signalsJson() {
	return {
		name: 'Emfe signals and uses of the electromagnetic spectrum',
		...about,
		sources: referencedSources(),
		// `minLod` only tells the chart when to draw a marker; it says nothing about the signal.
		signals: allocations.map((a) => ({
			...a,
			minLod: undefined, // dropped by JSON.stringify
			source: a.source.id
		}))
	};
}

export function allocationsJson() {
	return {
		name: 'Emfe U.S. radio frequency allocations',
		...about,
		sources: referencedSources().filter((s) => s.id === 'fcc-tofa'),
		tableRevision: substrateRevision,
		allocations: substrate
	};
}
