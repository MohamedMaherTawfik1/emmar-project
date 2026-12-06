import { useState } from 'react';
import { hqi } from '../bridge/hqi';
import { Icon } from '../components/Icon';
import { PageHeader } from '../components/PageHeader';
import { gloss } from '../components/gloss';

/** قاموس المصطلحات — replaces legacy V.gloss */
export function GlossaryView() {
  const [q, setQ] = useState('');
  const { GLOSS, VIEWS } = hqi();
  const needle = q.trim().toLowerCase();
  const list = GLOSS.filter((g) => !needle || (g.k + g.full + g.def + g.ex).toLowerCase().includes(needle));

  return gloss(
    <>
      <PageHeader
        title="قاموس المصطلحات"
        sub="المصطلحات المستخدمة في التطبيق بمعنى بسيط ومثال من الفندق. مرّري المؤشر على أي مصطلح منقّط في التطبيق لترَي شرحه."
      />
      <section className="card">
        <label className="fld" style={{ maxWidth: 360 }}>
          بحث
          <input placeholder="مثال: SLA أو السبب" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
      </section>
      <div className="gl-grid">
        {list.length ? (
          list.map((g) => (
            <article className="card gl-card" key={g.k}>
              <h3>{g.k}</h3>
              <div className="full">{g.full}</div>
              <div className="lab">المعنى</div>
              <div>{g.def}</div>
              <div className="ex">
                <div className="lab">مثال من الفندق</div>
                {g.ex}
              </div>
              <a className="go" href={`#${g.go}`}>
                <Icon name="back" />
                أين تجدينه: {VIEWS[g.go]?.title}
              </a>
            </article>
          ))
        ) : (
          <div className="card empty">لا يوجد مصطلح مطابق.</div>
        )}
      </div>
    </>
  );
}
