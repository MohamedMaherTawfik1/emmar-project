import { describe,it,expect } from 'vitest';
import { arabicError,eventLabel } from './i18n';
describe('Arabic interface messages',()=>{it('translates duplicate and validation messages',()=>{expect(arabicError('Duplicate review')).toBe('تقييم مكرر');expect(arabicError('email must be an email')).toContain('البريد الإلكتروني');expect(arabicError('stars: stars must be a number')).toContain('النجوم');});it('translates event codes',()=>{expect(eventLabel('guest_reopened')).toContain('فتح');expect(eventLabel('department_reply')).toContain('القسم');});});
