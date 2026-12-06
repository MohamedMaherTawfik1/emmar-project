import { hqi } from '../bridge/hqi';
import { Icon } from './Icon';
import { gloss } from './gloss';

/** The hotel's sending and calling numbers. Legacy hNumsCard(), shared by «رسائل النزلاء» and «مكالمات المجاملة». */
export function HotelNumbers({ id }: { id: string }) {
  const h = hqi();
  if (!id) return null;
  const x = h.hotelOf(id);
  return gloss(
    <div className="alert hn-card">
      <Icon name="phone" />
      <div style={{ flex: 1 }}>
        <b>{`أرقام التواصل — ${x.name || h.hName(id)}`}</b>
        <span className="hn-row">
          <span>واتساب الرسائل: {x.waFrom
            ? <a href={`https://wa.me/${String(x.waFrom).replace(/\D/g, '')}`} target="_blank" rel="noopener" dir="ltr" className="num">{x.waFrom}</a>
            : <span className="mut">الرقم العام</span>}</span>
          <span>مكالمات المجاملة: {x.callFrom
            ? <a href={`tel:${x.callFrom}`} dir="ltr" className="num">{x.callFrom}</a>
            : <span className="mut">غير مضاف</span>}</span>
        </span>
        {!x.waFrom || !x.callFrom ? <small className="note">الأرقام الناقصة تُضاف من حساب المسؤول: الحساب والإعدادات ← الفنادق ← تعديل الفندق.</small> : null}
      </div>
    </div>,
  );
}
