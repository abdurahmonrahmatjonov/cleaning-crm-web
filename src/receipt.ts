import { fmtMoneyExact, formatPhone } from './format';
import type { Branding, Order } from './types';

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function receiptHtml(o: Order, brand: Pick<Branding, 'name' | 'logo'>): string {
  const delivered = o.status === 'Yetkazib berildi';
  const row = (label: string, v: string, cls = '') => `<div class="r ${cls}"><span>${esc(label)}</span><b>${esc(v)}</b></div>`;
  const lines = o.lines.map((l) => {
    const sizes = l.sizes.map((s) => `${s.width}×${s.length}`).join(', ');
    const qty = l.quantity || l.expectedQuantity;
    const measured = delivered && l.unit !== 'dona' ? ` · ${l.sqm} ${l.unit}` : '';
    return `<div class="line">${row(l.serviceName, delivered ? fmtMoneyExact(l.lineTotal) : '')}
      <small>${esc(`${qty ? `${qty} dona` : ''}${measured} × ${fmtMoneyExact(l.price)}/${l.unit}`.replace(/^ [·×] /, ''))}</small>
      ${sizes ? `<small>O'lchamlar: ${esc(sizes)} m</small>` : ''}</div>`;
  }).join('');
  // saygak orders are paid in lump sums on the client page, so per-order paid/debt would mislead
  const money = !delivered ? '' : `<hr>${row('Jami', fmtMoneyExact(o.docTotal), 'big')}
    ${o.discount > 0 ? row('Chegirma', `− ${fmtMoneyExact(o.discount)}`) : ''}
    ${o.kind === 'partner' ? '' : row("To'langan", fmtMoneyExact(o.paid)) + row('Qarz', fmtMoneyExact(o.debt))}`;
  return `<!doctype html><html lang="uz"><head><meta charset="utf-8"><title>Chek #${o.docNum}</title><style>
    @page { margin: 4mm; }
    body { font: 13px/1.4 system-ui, sans-serif; color: #000; background: #fff; width: 100%; max-width: 72mm; margin: 0 auto; }
    header { text-align: center; } img { max-height: 48px; max-width: 48px; } h1 { font-size: 17px; margin: 2px 0; }
    .r { display: flex; justify-content: space-between; gap: 8px; } .r b { text-align: right; } .big { font-size: 16px; }
    .line { margin: 4px 0; break-inside: avoid; } small { display: block; font-size: 11px; }
    hr { border: 0; border-top: 1px dashed #000; margin: 6px 0; }
  </style></head><body>
    <header>${brand.logo ? `<img src="${esc(brand.logo)}" alt="">` : ''}<h1>${esc(brand.name)}</h1></header><hr>
    ${row('Zakaz', `#${o.docNum}`, 'big')}${row('Status', o.kind === 'partner' && delivered ? 'Topshirildi' : o.status)}
    ${row('Mijoz', o.clientName)}${row('Telefon', formatPhone(o.clientPhone))}
    ${row('Qabul qilindi', o.createdAt)}${o.waybillNumber ? row('Nakladnoy', o.waybillNumber) : ''}
    ${delivered ? row('Topshirildi', o.deliveredDate) : o.deliveryTime ? row('Yetkazish', o.deliveryTime.slice(0, 16)) : ''}
    <hr>${lines}${money}<hr><header>Rahmat!</header></body></html>`;
}

/** Print an order receipt (fits an 80mm roll, fine on A4) from a hidden iframe, so pop-up blockers don't matter. */
export function printReceipt(o: Order, brand: Pick<Branding, 'name' | 'logo'>) {
  const f = document.createElement('iframe');
  f.setAttribute('aria-hidden', 'true');
  f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  f.onload = () => {
    const w = f.contentWindow;
    if (!w) return f.remove();
    w.onafterprint = () => setTimeout(() => f.remove(), 0);
    w.focus();
    w.print();
  };
  f.srcdoc = receiptHtml(o, brand);
  document.body.appendChild(f);
}
