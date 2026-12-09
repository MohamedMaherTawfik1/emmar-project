import {renderToStaticMarkup} from 'react-dom/server';
import {describe,it,expect} from 'vitest';
import {TrainingMetricsCards} from './TrainingMetricsPanel';
import type {TrainingMetrics} from './training-metrics-api';
const data:TrainingMetrics={month:'2026-12',hotelId:null,departmentId:null,timezone:'Asia/Riyadh',planned:4,completed:2,overdue:1,executionPercent:50,reportCount:2};
describe('actual training metric cards',()=>{it('renders API numbers and translated labels',()=>{const en=renderToStaticMarkup(<TrainingMetricsCards data={data} en/>);expect(en).toContain('Published plans');expect(en).toContain('50%');expect(en).toContain('Saved reports');expect(renderToStaticMarkup(<TrainingMetricsCards data={data} en={false}/>)).toContain('الخطط المنشورة');});it('distinguishes empty denominator and withheld report count',()=>{const html=renderToStaticMarkup(<TrainingMetricsCards data={{...data,planned:0,executionPercent:null,reportCount:null}} en/>);expect(html).toContain('No eligible plans');expect(html).not.toContain('Saved reports');expect(html).not.toContain('0%');});});
