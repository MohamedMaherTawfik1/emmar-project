/* eslint-disable @typescript-eslint/no-explicit-any */
/*
 * Shared pieces: list + detail, the show-password eye, the photo viewer, photo strips.
 *
 * Moved from the legacy app.legacy.js (tools/carve.cjs) and still loosely typed (tsconfig.core.json): parameters
 * are `any`, and `as any` marks the places that need a real type.
 */

import { LIBS, loadLib } from './reports';
import { toast } from './messaging';
import { loadPhotoData } from './rounds';
import { RAW } from '../data/collections';
import { newId } from './base';
import { aState } from './domain';
import { $, esc, icon, today } from './format';
import { PHOTOS, PIXEL, patch, photoUrl, save, saveFile } from './session';
import { G } from './state';

/* ---------- list + detail: records show as a short list, the chosen one opens beside it (no wide tables) ---------- */
export const LD: Record<string, any> = {};
export const kvRow = (k?: any, v?: any) => v == null || v === '' ? '' : `<div class="ud-row"><span>${k}</span><b>${v}</b></div>`;
export function listDetail(key?: any, items?: any, o: any = {}){
  if (!items.length) return `<div class="empty">${o.empty || 'لا توجد بيانات.'}</div>`;
  const sel = items.find((x?: any) => x.id === LD[key]) || items[0], all = items;
  if (o.limit && !G.LD_ALL[key] && items.length > o.limit){ items = items.slice(0, o.limit); if (!items.includes(sel)) items.push(sel); }
  const more = o.limit && all.length > o.limit ? `<button type="button" class="btn sm ghost more-btn" data-act="ld-more" data-k="${key}">${G.LD_ALL[key] ? `عرض آخر ${o.limit} فقط` : `عرض الكل (<span class="num">${all.length}</span>)`}</button>` : '';
  return `<div class="rl-wrap ld">${'' }<aside class="rl-side">${items.length > 8 ? `<input class="rl-q ld-q" type="search" data-k="${key}" placeholder="بحث" aria-label="بحث">` : ''}
    <div class="rl-list" role="listbox">${items.map((x?: any) => `<button type="button" class="rl-item ld-item${x.id === sel.id ? ' on' : ''}${x.late ? ' late' : ''}" role="option" aria-selected="${x.id === sel.id}" data-act="ld-pick" data-k="${key}" data-id="${esc(x.id)}" data-s="${esc((x.search || '').toLowerCase())}">
      ${x.lead ? `<span class="ld-lead">${x.lead}</span>` : ''}<span class="rl-n"><span class="ld-t">${x.title}</span>${x.sub ? `<small>${x.sub}</small>` : ''}</span>${x.badge ? `<span class="pill ${x.badge[0]} ld-b">${x.badge[1]}</span>` : ''}</button>`).join('')}</div>${more}</aside>
    <div class="rl-detail ld-detail">${sel.detail()}</div></div>`;
}
export function ldBind(root?: any){ (root || document).querySelectorAll('.ld-q').forEach((inp?: any) => inp.addEventListener('input', () => { const q = inp.value.trim().toLowerCase();
  inp.closest('.rl-side').querySelectorAll('.ld-item').forEach((x?: any) => { x.hidden = !!q && !x.dataset.s.includes(q) && !x.textContent.toLowerCase().includes(q); }); })); }
export const CAPA_SRC: any[] = [['round', 'الجولات الميدانية'], ['walk', 'جولات الملاحظات'], ['rca', 'تحليل السبب الجذري'], ['incident', 'الحوادث'], ['manual', 'مضافة يدوياً']];
export const capaSrc = (a?: any) => a.walkId ? 'walk' : a.rcaLinked ? 'rca' : a.auditId || a.auto || (a.source === 'جولة' && !a.sopUpd && !a.aiRef) ? 'round' : a.source === 'حادثة' ? 'incident' : 'manual';
export const capaOk = (a?: any, f?: any) => (!f.hotel || a.hotel === f.hotel) && (!f.src || capaSrc(a) === f.src) && (!f.st || (f.st === 'active' ? aState(a).k !== 'closed' : aState(a).k === f.st));

/* ---------- show / hide password (eye button on every password field) ---------- */
export const EYE_ON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
export const EYE_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l18 18"/><path d="M10.6 5.1A10.4 10.4 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6A17 17 0 0 0 2 12s3.6 7 10 7a10 10 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
export function pwEyes(root?: any){
  if (!root || root.nodeType !== 1) return;
  const list = root.matches?.('input[type=password]') ? [root] : [...root.querySelectorAll('input[type=password]')];
  list.filter((inp?: any) => !inp.dataset.eye).forEach((inp?: any) => {
    inp.dataset.eye = '1';
    const w = document.createElement('span'); w.className = 'pw-wrap';
    inp.parentNode.insertBefore(w, inp); w.appendChild(inp);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'pw-eye'; b.tabIndex = 0;
    const paint = () => { const shown = inp.type === 'text'; b.innerHTML = shown ? EYE_OFF : EYE_ON; b.setAttribute('aria-label', shown ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'); b.setAttribute('aria-pressed', (shown as any)); b.title = b.getAttribute('aria-label'); };
    b.addEventListener('click', (e?: any) => { e.preventDefault(); const pos = inp.selectionStart; inp.type = inp.type === 'password' ? 'text' : 'password'; paint(); inp.focus(); try { inp.setSelectionRange(pos, pos); } catch {} });
    inp.form?.addEventListener('submit', () => { inp.type = 'password'; paint(); });
    paint(); w.appendChild(b);
  });
}

/* ---------- photo viewer: the picture large, the others of the same record with arrows, and download (one, or all as a ZIP) ---------- */
export async function photoView(ids?: any, start?: any){
  let i = Math.max(0, ids.indexOf(start)); const name = (k?: any) => `صورة-${today()}-${k + 1}.jpg`;
  const ov = document.createElement('div'); ov.className = 'phv'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'عرض الصورة');
  ov.innerHTML = `<div class="phv-bar"><span class="num" id="phvN"></span><span class="phv-acts"><button class="btn sm pri" id="phvDl">${icon('download')}تنزيل الصورة</button>${ids.length > 1 ? `<button class="btn sm" id="phvAll">${icon('download')}تنزيل الكل (${ids.length})</button>` : ''}<button class="btn sm" id="phvX" aria-label="إغلاق">${icon('x')}إغلاق</button></span></div>
    <div class="phv-stage">${ids.length > 1 ? `<button class="phv-nav prev" aria-label="السابقة">‹</button>` : ''}<img id="phvImg" alt="صورة"><span class="phv-load" id="phvL">جارٍ التحميل…</span>${ids.length > 1 ? `<button class="phv-nav next" aria-label="التالية">›</button>` : ''}</div>`;
  document.body.appendChild(ov);
  const show = async () => { $('#phvN').textContent = ids.length > 1 ? `${i + 1} من ${ids.length}` : ''; $('#phvL').hidden = false; const src = await loadPhotoData(ids[i]); if (!ov.isConnected) return; $('#phvImg').src = src; $('#phvL').hidden = true; };
  const blobOf = async (id?: any) => { const d = await loadPhotoData(id); return d && d !== PIXEL ? await (await fetch(d)).blob() : null; };
  const close = () => { ov.remove(); document.removeEventListener('keydown', key); };
  const key = (e?: any) => { if (e.key === 'Escape') close(); if (ids.length > 1 && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')){ i = (i + (e.key === 'ArrowLeft' ? 1 : -1) + ids.length) % ids.length; show(); } };
  document.addEventListener('keydown', key);
  ov.querySelector('#phvX').addEventListener('click', close); ov.addEventListener('click', (e?: any) => { if (e.target === ov || e.target.classList.contains('phv-stage')) close(); });
  ov.querySelector('.prev')?.addEventListener('click', () => { i = (i - 1 + ids.length) % ids.length; show(); }); ov.querySelector('.next')?.addEventListener('click', () => { i = (i + 1) % ids.length; show(); });
  ov.querySelector('#phvDl').addEventListener('click', async () => { const bl = await blobOf(ids[i]); if (bl) await saveFile(name(i), bl); else toast('تعذّر تنزيل الصورة'); });
  ov.querySelector('#phvAll')?.addEventListener('click', async (e?: any) => { const bt = e.currentTarget; bt.disabled = true; try { await loadLib(LIBS.jszip); const z = new window.JSZip();
      for (let k = 0; k < ids.length; k++){ const bl = await blobOf(ids[k]); if (bl) z.file(name(k), bl); }
      await saveFile(`صور-${today()}.zip`, await z.generateAsync({ type:'blob' })); } catch (er){ console.error(er); toast('تعذّر تنزيل الصور'); } finally { bt.disabled = false; } });
  show();
}

/* ---------- generic photo strip (work orders) ---------- */
export const PH_UP: Record<string, any> = {};
export function phStrip(col?: any, id?: any, field?: any, list?: any, canEdit?: any, label?: any, tag?: any){
  const up = PH_UP[`${id}_${field}`] || 0;
  return `<div><h4><span class="tag ${tag}">${label}</span></h4><div class="thumbs">${(list||[]).map((pid?: any) => `<span class="th" data-act="ph-view" data-pid="${pid}" role="button" tabindex="0"><img data-ph="${pid}" src="${PHOTOS[pid] && PHOTOS[pid] !== PIXEL ? PHOTOS[pid] : PIXEL}" alt="">${canEdit ? `<button type="button" class="rm" data-act="ph-rm" data-col="${col}" data-id="${id}" data-f="${field}" data-pid="${pid}" aria-label="حذف الصورة">×</button>` : ''}</span>`).join('')}
    ${up ? `<span class="add">جارٍ الرفع… <span class="num">${up}</span></span>` : ''}
    ${canEdit ? `<label class="add">${icon('camera')}<span>إضافة صورة</span><input type="file" accept="image/*" multiple data-phup="${col}|${id}|${field}"></label>` : ''}</div></div>`;
}
export function bindPhStrips(root?: any, repaint?: any){
  root.querySelectorAll('img[data-ph]').forEach(async (im?: any) => { im.src = await loadPhotoData(im.dataset.ph); });
  root.querySelectorAll('[data-phup]').forEach((inp?: any) => inp.addEventListener('change', async () => {
    const files: any[] = [...inp.files]; inp.value = ''; if (!files.length) return;
    const [col, id, field] = inp.dataset.phup.split('|'), k = `${id}_${field}`;
    PH_UP[k] = (PH_UP[k] || 0) + files.length; repaint();
    const added: any[] = [];
    for (const file of files){
      try { const data = await photoUrl(file);
        const rec = (RAW[col] || ([] as any[])).find((x?: any) => x.id === id) || ({} as any), pid = newId('ph'); PHOTOS[pid] = data;
        await save('photos', pid, { data, hotel:rec.hotel || '', [col === 'workorders' ? 'woId' : 'refId']:id, createdAt:new Date().toISOString() }); added.push(pid);
      } catch { toast('تعذّر رفع إحدى الصور'); } finally { PH_UP[k]--; }
    }
    const rec = (RAW[col] || ([] as any[])).find((x?: any) => x.id === id);
    if (added.length && rec) await patch(col, id, { [field]:[...(rec[field] || ([] as any[])), ...added] });
    setTimeout(repaint, 300);
  }));
}
