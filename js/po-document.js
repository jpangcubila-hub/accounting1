(function(){
  const escape=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const display=value=>String(value??'').trim()||'—';
  const date=value=>{
    if(!value) return '—';
    const parsed=new Date(`${String(value).slice(0,10)}T00:00:00`);
    return Number.isNaN(parsed.getTime())?'—':parsed.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
  };
  const money=value=>`₱ ${Number(value||0).toLocaleString('en-PH',{minimumFractionDigits:2,maximumFractionDigits:2})}`;
  const styles=settings=>{
    const paperKey=String(settings?.pdf?.paperSize||'a4').toLowerCase();
    const paperSize=paperKey.toUpperCase();
    const orientation=settings?.pdf?.orientation||'portrait';
    const paperDimensions={a4:[210,297],letter:[216,279],legal:[216,356]}[paperKey]||[210,297];
    const pageWidth=(orientation==='landscape'?paperDimensions[1]:paperDimensions[0])-20;
    const pageHeight=(orientation==='landscape'?paperDimensions[0]:paperDimensions[1])-20;
    return `@page{size:${paperSize} ${orientation};margin:10mm}
      .po-document{box-sizing:border-box;width:min(100%,${pageWidth}mm);min-height:${pageHeight}mm;margin:0 auto;padding:0;background:#fff;color:#161b28;font-family:Arial,Helvetica,sans-serif;font-size:10pt;line-height:1.35;display:flex;flex-direction:column;page-break-after:always;break-after:page}
      .po-document:last-child{page-break-after:auto;break-after:auto}
      .po-document *{box-sizing:border-box}
      .po-document-header{display:flex;align-items:center;justify-content:space-between;gap:20px;padding:0 2px 12px;border-bottom:2px solid #123d72}
      .po-document-header h1{margin:0;color:#123d72;font-size:28pt;font-weight:700;letter-spacing:-.7px;line-height:1.1}
      .po-document-logo{display:block;width:100px;height:76px;object-fit:contain;object-position:center}
      .po-summary-band{display:grid;grid-template-columns:1fr 1fr 1.15fr 1.5fr;margin:10px 0 15px;background:#e8eef6}
      .po-summary-cell{min-width:0;padding:9px 10px}
      .po-summary-label,.po-field-label{display:block;margin:0 0 4px;color:#123d72;font-size:8pt;font-weight:700;text-transform:uppercase;letter-spacing:.02em}
      .po-summary-value{display:block;color:#182132;font-size:11pt;font-weight:700;overflow-wrap:anywhere}
      .po-summary-total{background:#0b376c;color:#fff;text-align:right}
      .po-summary-total .po-summary-label,.po-summary-total .po-summary-value{color:#fff}
      .po-summary-total .po-summary-value{font-size:15pt}
      .po-parties{display:grid;grid-template-columns:1.2fr 1fr 1fr;gap:16px;margin-bottom:12px}
      .po-party{min-width:0}
      .po-party-heading{margin:0 0 5px;padding:0 0 4px;border-bottom:1px solid #99a9bc;color:#123d72;font-size:8pt;font-weight:700;text-transform:uppercase}
      .po-party-name{display:block;margin-bottom:2px;color:#1b2230;font-size:10.5pt;font-weight:700}
      .po-party-line{display:block;min-height:1.35em;overflow-wrap:anywhere}
      .po-terms{display:grid;grid-template-columns:1.2fr 1fr 1fr;gap:12px 16px;margin:12px 0 16px}
      .po-terms-cell{min-width:0}
      .po-terms-value{display:block;min-height:1.35em;overflow-wrap:anywhere}
      .po-items{width:100%;margin:12px 0 0;border-collapse:collapse;table-layout:fixed}
      .po-items th{padding:6px 7px;border-bottom:2px solid #123d72;color:#123d72;font-size:9pt;text-align:left}
      .po-items td{height:27px;padding:5px 7px;border-bottom:1px solid #cbd3dd;overflow-wrap:anywhere}
      .po-items th:nth-child(1){width:17%}.po-items th:nth-child(2){width:36%}
      .po-items th:nth-child(3){width:13%}.po-items th:nth-child(4){width:16%}.po-items th:nth-child(5){width:18%}
      .po-items .po-number{text-align:right;white-space:nowrap}
      html body .form-paper .po-document .po-items{border:0}
      html body .form-paper .po-document .po-items th{padding:6px 7px;border:0;border-bottom:2px solid #123d72;background:#fff;color:#123d72;font-size:9pt;text-align:left}
      html body .form-paper .po-document .po-items td{height:27px;padding:5px 7px;border:0;border-bottom:1px solid #cbd3dd;background:#fff;font-size:9pt}
      html body .form-paper .po-document .po-items th:nth-child(n+3){text-align:right}
      html body .form-paper .po-document .po-totals{border:0}
      html body .form-paper .po-document .po-totals td{padding:5px 8px;border:0;border-bottom:1px solid #cbd3dd;background:#fff;font-size:9pt}
      html body .form-paper .po-document .po-totals .po-total-row td{background:#0b376c;color:#fff}
      .po-bottom{display:grid;grid-template-columns:1.2fr 1fr;gap:20px;margin-top:18px}
      .po-authorization{padding-top:2px}
      .po-authorization-title{margin:0 0 8px;color:#123d72;font-size:8pt;font-weight:700;text-transform:uppercase}
      .po-sign-line{display:flex;align-items:flex-end;gap:8px;min-height:30px}
      .po-sign-line span{width:96px;flex:0 0 96px;color:#526174}
      .po-sign-line strong{min-width:0;flex:1;padding:0 4px 3px;border-bottom:1px solid #aeb8c4;font-weight:500;overflow-wrap:anywhere}
      .po-totals{width:100%;border:0;border-collapse:collapse}
      .po-totals td{padding:5px 8px;border-bottom:1px solid #cbd3dd}
      .po-totals td:last-child{text-align:right;white-space:nowrap}
      .po-totals .po-total-row td{background:#0b376c;color:#fff;font-weight:700}
      .po-notes{margin-top:auto;padding-top:13px}
      .po-notes-label{display:block;margin-bottom:4px;color:#123d72;font-size:8pt;font-weight:700;text-transform:uppercase}
      .po-notes-value{min-height:22px;overflow-wrap:anywhere}
      @media(max-width:600px){
        .po-document-header h1{font-size:21pt}.po-document-logo{width:70px;height:60px}
        .po-summary-band{grid-template-columns:1fr 1fr}.po-parties,.po-terms{grid-template-columns:1fr 1fr}
        .po-bottom{grid-template-columns:1fr}
      }
      @media print{
        .po-document{font-size:9pt}.po-document-header,.po-summary-band,.po-parties,.po-terms,.po-items,.po-bottom,.po-notes{break-inside:avoid}
        .po-summary-band,.po-summary-total,.po-totals .po-total-row td{-webkit-print-color-adjust:exact;print-color-adjust:exact}
      }`;
  };
  const render=(record,settings)=>{
    const organization=settings?.organization||{};
    const items=Array.isArray(record.items)?record.items:[];
    const total=items.reduce((sum,item)=>sum+Number(item.total||Number(item.qty||item.quantity||0)*Number(item.price||item.cost||0)),0);
    const contact=String(record.suppContact||'').trim();
    const buyerLines=[organization.address,organization.phone,organization.email].filter(Boolean);
    const vendorLines=[record.suppAddr,contact?`Contact: ${contact}`:''].filter(Boolean);
    const detailLines=(values)=>values.map(value=>`<span class="po-party-line">${escape(value)}</span>`).join('');
    const logo=organization.logoUrl?`<img class="po-document-logo" src="${escape(organization.logoUrl)}" alt="${escape(organization.name||'Organization logo')}">`:'';
    const itemRows=items.map(item=>{
      const quantity=Number(item.qty||item.quantity||0);
      const unitPrice=Number(item.price||item.cost||0);
      const amount=Number(item.total||quantity*unitPrice);
      return `<tr><td>${escape(item.itemCode||item.code||'')}</td><td>${escape(item.desc||item.description||'')}</td><td class="po-number">${escape(quantity)}</td><td class="po-number">${money(unitPrice)}</td><td class="po-number">${money(amount)}</td></tr>`;
    });
    const ruledRows=Math.max(2,Math.min(8,8-itemRows.length));
    for(let i=0;i<ruledRows;i++) itemRows.push('<tr><td>&nbsp;</td><td></td><td></td><td></td><td></td></tr>');
    const terms=[
      ['Payment terms',record.paymentTerms],
      ['Procurement method',record.mode],
      ['Prepared by',record.preparedBy]
    ];
    const signatories=[
      ['Authorized by',record.approvedBy],
      ['Prepared by',record.preparedBy],
      ['Supplier conformity',record.conformity]
    ];
    return `<article class="po-document">
      <header class="po-document-header"><h1>Purchase Order</h1>${logo}</header>
      <section class="po-summary-band" aria-label="Purchase order summary">
        <div class="po-summary-cell"><span class="po-summary-label">PO Number</span><strong class="po-summary-value">${escape(display(record.poNo||record.ref))}</strong></div>
        <div class="po-summary-cell"><span class="po-summary-label">PO Date</span><strong class="po-summary-value">${escape(date(record.date))}</strong></div>
        <div class="po-summary-cell"><span class="po-summary-label">Delivery Date</span><strong class="po-summary-value">${escape(date(record.deliveryDate))}</strong></div>
        <div class="po-summary-cell po-summary-total"><span class="po-summary-label">PO Total (PHP)</span><strong class="po-summary-value">${escape(money(total))}</strong></div>
      </section>
      <section class="po-parties" aria-label="Buyer, vendor and delivery details">
        <div class="po-party"><h2 class="po-party-heading">Buyer</h2><strong class="po-party-name">${escape(display(organization.name))}</strong>${detailLines(buyerLines)}</div>
        <div class="po-party"><h2 class="po-party-heading">Vendor</h2><strong class="po-party-name">${escape(display(record.supplier))}</strong>${detailLines(vendorLines)}</div>
        <div class="po-party"><h2 class="po-party-heading">Ship To</h2><strong class="po-party-name">${escape(display(record.placeDelivery))}</strong></div>
      </section>
      <section class="po-terms" aria-label="Purchase order terms">${terms.map(([label,value])=>`<div class="po-terms-cell"><span class="po-field-label">${label}</span><span class="po-terms-value">${escape(display(value))}</span></div>`).join('')}</section>
      <table class="po-items"><thead><tr><th>Item Code</th><th>Description</th><th class="po-number">Quantity</th><th class="po-number">Unit Price</th><th class="po-number">Amount</th></tr></thead><tbody>${itemRows.join('')}</tbody></table>
      <section class="po-bottom">
        <div class="po-authorization"><h2 class="po-authorization-title">Authorization</h2>${signatories.map(([label,name])=>`<div class="po-sign-line"><span>${label}</span><strong>${escape(name||'')}</strong></div>`).join('')}<div class="po-sign-line"><span>Signature</span><strong></strong></div><div class="po-sign-line"><span>Date</span><strong></strong></div></div>
        <table class="po-totals"><tbody><tr><td>Subtotal</td><td>${escape(money(total))}</td></tr><tr class="po-total-row"><td>PO Total (PHP)</td><td>${escape(money(total))}</td></tr></tbody></table>
      </section>
      <section class="po-notes"><span class="po-notes-label">Notes and Terms</span><div class="po-notes-value">${escape(display(record.paymentTerms))}</div></section>
    </article>`;
  };
  window.PODocument={render,styles};
})();
