import { json } from '@sveltejs/kit';
import { signalsJson } from '$lib/reference/json';

export const prerender = true;
export const GET = () => json(signalsJson());
