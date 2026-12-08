import { describe,it,expect } from 'vitest';
import { translateUiText } from './language';
import { initials } from './initials';
describe('shared header language and identity',()=>{it('translates API permission labels without changing unknown user content',()=>{expect(translateUiText('عرض الشكاوى')).toBe('View complaints');expect(translateUiText('اسم شخص غير معروف')).toBe('اسم شخص غير معروف');});it('derives avatar initials without a hardcoded person',()=>{expect(initials('Mohamed Maher')).toBe('MM');expect(initials('محمد علي')).toBe('مع');});});
