import { describe,it,expect } from 'vitest';
import {businessMonth,achievement} from './kpi-model';
describe('Riyadh KPI month and local targets',()=>{it('uses Riyadh month independent of locale ordering',()=>expect(businessMonth(new Date('2026-12-31T22:30:00Z'))).toBe('2027-01'));it('never rates missing metrics',()=>expect(achievement('sla',null)).toBe('neutral'));it('compares to the legacy local threshold',()=>{expect(achievement('sla',90)).toBe('ok');expect(achievement('sla',89)).toBe('bad');});});
