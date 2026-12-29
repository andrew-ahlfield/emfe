/**
 * Exact formatting for the written reference. The chart's labels round for legibility; a table
 * someone may quote from must not. Pure module: no DOM, no Svelte, no app state.
 */

import { freqToWavelength } from '$lib/spectrum/scale';

const UNITS: ReadonlyArray<readonly [string, number]> = [
	['YHz', 1e24],
	['ZHz', 1e21],
	['EHz', 1e18],
	['PHz', 1e15],
	['THz', 1e12],
	['GHz', 1e9],
	['MHz', 1e6],
	['kHz', 1e3],
	['Hz', 1]
];

/** A frequency in its natural unit, to eight significant figures: `5.3305 MHz`, `161.9625 MHz`. */
export function exactFreq(hz: number): string {
	const [unit, scale] = UNITS.find(([, s]) => hz >= s) ?? ['Hz', 1];
	return `${Number((hz / scale).toPrecision(8))} ${unit}`;
}

/** A span written out in full, so a reader never has to infer the first unit. */
export function freqRange([lo, hi]: readonly [number, number]): string {
	return lo === hi ? exactFreq(lo) : `${exactFreq(lo)} to ${exactFreq(hi)}`;
}

const LENGTHS: ReadonlyArray<readonly [string, number]> = [
	['km', 1e3],
	['m', 1],
	['cm', 1e-2],
	['mm', 1e-3],
	['µm', 1e-6],
	['nm', 1e-9],
	['pm', 1e-12],
	['fm', 1e-15],
	['am', 1e-18]
];

/** A wavelength to three significant figures. Band edges are set at round frequencies on the
 *  convention that light covers 300,000 km a second, so a length within 0.1% of a round one is
 *  given as the round one: 300 MHz is `1 m`, not `99.9 cm`. */
export function wavelength(hz: number): string {
	const exact = freqToWavelength(hz);
	const round = Number(exact.toPrecision(1));
	const metres = Math.abs(round - exact) < exact * 1e-3 ? round : exact;
	const [unit, scale] =
		LENGTHS.find(([, s]) => metres >= s * (1 - 1e-9)) ?? LENGTHS[LENGTHS.length - 1];
	return `${Number((metres / scale).toPrecision(3)).toLocaleString('en-US')} ${unit}`;
}

/** The wavelengths of a span, longest first (the order the frequencies run). */
export function wavelengthRange([lo, hi]: readonly [number, number]): string {
	const [a, b] = [wavelength(lo), wavelength(hi)];
	return a === b ? a : `${a} to ${b}`;
}
