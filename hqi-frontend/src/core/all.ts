/*
 * Every function and value of src/core by name, as the legacy script had them as page globals: for the browser console
 * and the comparison tests (window.__hqiAll, set by main.ts). Nothing in the app reads it.
 */
import * as accounts from './accounts';
import * as ai from './ai';
import * as aiFiles from './aiFiles';
import * as audits from './audits';
import * as base from './base';
import * as complaints from './complaints';
import * as dept from './dept';
import * as domain from './domain';
import * as events from './events';
import * as format from './format';
import * as glossary from './glossary';
import * as guestVoice from './guestVoice';
import * as guests from './guests';
import * as kpi from './kpi';
import * as messaging from './messaging';
import * as nav from './nav';
import * as operations from './operations';
import * as rca from './rca';
import * as reports from './reports';
import * as reviews from './reviews';
import * as rounds from './rounds';
import * as session from './session';
import * as signin from './signin';
import * as tasks from './tasks';
import * as training from './training';
import * as ui from './ui';
import { G } from './state';
import { state as ST } from '../data/session';
import * as collections from '../data/collections';
import * as backend from '../data/backend';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const all: Record<string, any> = Object.assign({}, accounts, ai, aiFiles, audits, base, complaints, dept, domain, events, format, glossary, guestVoice, guests, kpi, messaging, nav, operations, rca, reports, reviews, rounds, session, signin, tasks, training, ui, collections, backend, { G, ST });
