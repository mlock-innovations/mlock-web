import { readApiBaseUrl } from './read-api-base-url';

// Next.js replaces `process.env.NEXT_PUBLIC_API_URL` with its value while building the app, but only
// when it is written out in full exactly like this. Do not pass `process.env` or a variable name here.
export const API_BASE_URL = readApiBaseUrl(process.env.NEXT_PUBLIC_API_URL);
