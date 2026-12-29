import { overviewDoc } from '$lib/reference/documents';
import { markdownResponse } from '$lib/reference/markdown';

export const prerender = true;
export const GET = () => markdownResponse(overviewDoc());
