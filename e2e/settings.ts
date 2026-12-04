import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const API_PORT = 8100;
export const WEB_PORT = 5273;
export const DB = path.join(ROOT, 'data', 'test-e2e.db');
/** A fixed today, so dates, late deals and charts are the same on every run. */
export const TODAY = '2026-12-04';
