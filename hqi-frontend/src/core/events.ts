/* eslint-disable @typescript-eslint/no-explicit-any */
/*
 * Finding a record by id.
 *
 * Moved from the legacy app.legacy.js (tools/carve.cjs) and still loosely typed (tsconfig.core.json): parameters
 * are `any`, and `as any` marks the places that need a real type.
 */

import { S } from '../data/collections';

/* ---------- events ---------- */
export const find = (col?: any, id?: any) => S[col].find((x?: any) => x.id === id);
