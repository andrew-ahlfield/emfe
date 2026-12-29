import { json } from '@sveltejs/kit';
import { allocationsJson } from '$lib/reference/json';

export const prerender = true;
export const GET = () => json(allocationsJson());
