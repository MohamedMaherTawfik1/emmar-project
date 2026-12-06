/** Loading screen guard, ported from the original inline boot script: shows a message instead of a blank page. */
export function installBootGuard() {
  const fail = (msg: string, detail?: unknown) => {
    const b = document.getElementById('boot');
    if (!b || b.hidden) return;
    const m = document.getElementById('bootMsg');
    if (m) m.textContent = msg;
    const e = document.getElementById('bootErr');
    if (detail && e) e.textContent = String(detail).slice(0, 200);
    const r = document.getElementById('bootRetry');
    if (r) r.hidden = false;
  };
  window.__bootFail = fail;
  window.addEventListener('error', (e) =>
    fail('تعذّر تشغيل الموقع على هذا المتصفح. افتحي الرابط في Chrome أو Safari، أو حدّثي المتصفح.', e.message),
  );
  // guest links (?g=c / ?g=s) have their own page
  if (/[?&]g=[cs]\b/.test(location.search)) return;
  setTimeout(
    () => fail('التحميل يستغرق وقتاً طويلاً. تأكدي من الاتصال بالإنترنت، أو افتحي الرابط في Chrome أو Safari بدلاً من متصفح الواتساب.'),
    15000,
  );
}
