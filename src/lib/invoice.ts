import { toast } from '../stores/feedbackStore';
import { useThemeStore } from '../stores/themeStore';
import type { Order } from '../types/platform';
import { formatDate, formatMoney, humanize, PAYMENT_METHOD_LABEL } from './format';

function esc(value: string | number | undefined): string {
  return String(value ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  );
}

/** Opens the invoice in its own window and starts printing. */
export function printInvoice(order: Order): void {
  const win = window.open('', '_blank', 'width=800,height=900');
  if (!win) {
    toast.error('The browser blocked the invoice window. Allow pop-ups for this site.');
    return;
  }
  const store = useThemeStore.getState().store;
  const { pricing, shippingAddress: to, payment } = order;
  const line = (label: string, amount: number) =>
    `<tr><td colspan="3" class="r">${label}</td><td class="r">${esc(formatMoney(amount))}</td></tr>`;
  const taxLabel = store?.taxConfig.pricesIncludeTax ? 'Tax (included in prices)' : 'Tax';

  win.document.write(`<!doctype html><html><head><meta charset="utf-8">
<title>Invoice ${esc(order.orderNumber)}</title>
<style>
body{font:14px system-ui,sans-serif;color:#111;margin:40px}
h1{font-size:22px;margin:0}table{width:100%;border-collapse:collapse;margin-top:24px}
th,td{padding:8px;border-bottom:1px solid #ddd;text-align:left}.r{text-align:right}
.top{display:flex;justify-content:space-between;margin-bottom:24px}.muted{color:#555}
</style></head><body>
<div class="top"><div><h1>${esc(store?.name)}</h1>
<div class="muted">${esc([store?.supportEmail, store?.supportPhone].filter(Boolean).join(' · '))}</div></div>
<div class="r"><strong>Invoice ${esc(order.orderNumber)}</strong><br>${esc(formatDate(order.createdAt))}</div></div>
<strong>Deliver to</strong><br>${[
    to.name,
    to.line1,
    to.line2,
    `${to.city}, ${to.state} ${to.postalCode}`,
    to.country,
    to.phone,
  ]
    .filter(Boolean)
    .map(esc)
    .join('<br>')}
<table><thead><tr><th>Item</th><th class="r">Price</th><th class="r">Qty</th><th class="r">Amount</th></tr></thead>
<tbody>${order.items
    .map(
      (i) =>
        `<tr><td>${esc(i.title)}<div class="muted">${esc(i.variantTitle)} · ${esc(i.sku)}</div></td>
<td class="r">${esc(formatMoney(i.price))}</td><td class="r">${i.quantity}</td><td class="r">${esc(formatMoney(i.subtotal))}</td></tr>`,
    )
    .join('')}
${line('Subtotal', pricing.subtotal)}
${pricing.discountTotal ? line('Discount', -pricing.discountTotal) : ''}
${line('Delivery', pricing.shippingTotal)}
${pricing.taxTotal ? line(taxLabel, pricing.taxTotal) : ''}
${line('<strong>Total</strong>', pricing.grandTotal)}
${payment.refundedAmount ? line('Refunded', -payment.refundedAmount) : ''}
</tbody></table>
<p>Payment: ${esc(PAYMENT_METHOD_LABEL[payment.method])}, ${esc(humanize(payment.status).toLowerCase())}</p>
</body></html>`);
  win.document.close();
  win.focus();
  win.print();
}
