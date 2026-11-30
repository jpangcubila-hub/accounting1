(function(){
  const escape=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const display=value=>String(value??'').trim()||'';
  const money=value=>`₱ ${Number(value||0).toLocaleString('en-PH',{minimumFractionDigits:2,maximumFractionDigits:2})}`;
  const date=value=>{
    if(!value) return '';
    const formatted=window.fmtDate?.(value);
    if(formatted) return formatted;
    const parsed=new Date(`${String(value).slice(0,10)}T00:00:00`);
    return Number.isNaN(parsed.getTime())?'':parsed.toLocaleDateString();
  };
  const field=(label,value)=>`<div class="official-field"><strong>${escape(label)}</strong><span>${escape(display(value))||'&nbsp;'}</span></div>`;
  const signature=(label,name='',designation='')=>`<div class="official-signature"><div class="official-signature-space"></div><strong>${escape(display(name))||'&nbsp;'}</strong><span>${escape(label)}</span>${designation?`<small>${escape(designation)}</small>`:''}</div>`;
  const organizationHeader=(record,settings)=>{
    const organization=settings?.organization||{};
    const name=display(record.entityName)||display(organization.name);
    const details=[organization.address,organization.phone,organization.email].filter(Boolean).map(escape).join(' | ');
    const logo=organization.logoUrl?`<img class="official-logo" src="${escape(organization.logoUrl)}" alt="${escape(name||'Organization logo')}">`:'';
    return `<header class="official-header">${logo}<div><strong>${escape(name)||'Entity Name'}</strong>${details?`<small>${details}</small>`:''}</div></header>`;
  };
  const blankRows=(rows,width)=>Array.from({length:Math.max(2,Math.min(8,rows))},()=>`<tr>${Array.from({length:width},()=>'<td>&nbsp;</td>').join('')}</tr>`).join('');
  const totalItems=items=>items.reduce((sum,item)=>sum+Number(item.total||Number(item.qty||item.quantity||0)*Number(item.price||item.cost||0)),0);

  function renderDR(record,settings){
    const items=Array.isArray(record.items)?record.items:[];
    const amount=Number(record.amount||0);
    const modes=Array.isArray(record.modeOfPayment)?record.modeOfPayment:[];
    const modeNames=[...modes.filter(value=>value!=='Other'),...(modes.includes('Other')?[record.paymentModeOther||'Other']:[])];
    const modeMarkup=['MDS Check','Commercial Check','ADA'].map(mode=>`<span class="official-check ${modeNames.includes(mode)?'is-checked':''}">${modeNames.includes(mode)?'✓':''}</span>${escape(mode)}`).join('');
    const other=modeNames.filter(mode=>!['MDS Check','Commercial Check','ADA'].includes(mode)).join(', ');
    const particulars=items.filter(item=>item.particulars||item.desc||item.responsibilityCenter||item.mfoPap||Number(item.amount)).map(item=>`<tr><td>${escape(item.particulars||item.desc)}</td><td>${escape(item.responsibilityCenter)}</td><td>${escape(item.mfoPap)}</td><td class="official-number">${money(item.amount)}</td></tr>`);
    if(!particulars.length&&record.particulars) particulars.push(`<tr><td>${escape(record.particulars)}</td><td></td><td></td><td class="official-number">${money(amount)}</td></tr>`);
    particulars.push(blankRows(5-particulars.length,4));
    const entries=(Array.isArray(record.accountingEntries)?record.accountingEntries:[]).filter(item=>item.accountTitle||item.uacsCode||Number(item.debit)||Number(item.credit));
    const entryRows=entries.map(item=>`<tr><td>${escape(item.accountTitle)}</td><td>${escape(item.uacsCode)}</td><td class="official-number">${item.debit?money(item.debit):''}</td><td class="official-number">${item.credit?money(item.credit):''}</td></tr>`);
    entryRows.push(blankRows(3-entryRows.length,4));
    return `<article class="official-document official-dr">
      <div class="official-appendix">Disbursement Voucher</div>${organizationHeader(record,settings)}
      <header class="official-title"><h1>DISBURSEMENT VOUCHER</h1><div class="official-title-meta">${field('Fund Cluster',record.fundCluster)}${field('Date',date(record.date))}${field('DV No.',record.dvNo||record.ref)}</div></header>
      <section class="official-grid official-payment"><strong>Mode of Payment</strong><div>${modeMarkup}<span class="official-check ${other?'is-checked':''}">${other?'✓':''}</span>Others: ${escape(other)}</div></section>
      <section class="official-grid official-payee">${field('Payee',record.payee)}${field('TIN / Employee No.',record.tinEmployeeNo)}${field('ORS/BURS No.',record.orsBursNo)}${field('Address',record.address)}</section>
      <table class="official-table"><thead><tr><th>Particulars</th><th>Responsibility Center</th><th>MFO/PAP</th><th>Amount</th></tr></thead><tbody>${particulars.join('')}</tbody><tfoot><tr><th colspan="3">Amount Due</th><th class="official-number">${money(amount)}</th></tr></tfoot></table>
      <section class="official-certification"><strong>A. Certified</strong><span>${escape(display(record.supervisorCertification)||'Expenses/cash advance are necessary, lawful, and incurred under my direct supervision.')}</span></section>
      <div class="official-signature-row">${signature('Printed name, designation and signature of supervisor',record.supervisorName,record.supervisorDesignation)}</div>
      <section class="official-section-label"><strong>B. Accounting Entry</strong></section>
      <table class="official-table"><thead><tr><th>Account Title</th><th>UACS Code</th><th>Debit</th><th>Credit</th></tr></thead><tbody>${entryRows.join('')}</tbody></table>
      <div class="official-two-column">
        <section><strong>C. Certified</strong><p>${escape(display(record.accountingCertification)||'Supporting documents are complete and the amount claimed is proper.')}</p>${signature('Prepared by',record.preparedBy)}${signature('Checked by',record.checkedBy)}${field('Position',record.approverDesignation)}${field('Date',date(record.approvalDate))}</section>
        <section><strong>D. Approved for Payment</strong><div class="official-approval-space"></div>${signature('Signature',record.approvedBy,record.approverDesignation)}${field('Date',date(record.approvalDate))}</section>
      </div>
      <section class="official-section-label"><strong>E. Receipt of Payment</strong></section>
      <div class="official-grid official-receipt">${field('Payment details',record.paymentDetails)}${field('Check / ADA No.',record.checkAdaNo)}${field('Date',date(record.paymentDate))}${field('Bank name & account number',record.bankAccount)}${field('JEV No.',record.jevNo)}${field('JEV Date',date(record.jevDate))}${field('Official receipt / supporting documents',record.officialReceipt)}${field('Received by',record.receivedBy)}</div>
    </article>`;
  }

  function renderPR(record,settings){
    const items=Array.isArray(record.items)?record.items:[];
    const total=totalItems(items);
    const rows=items.map(item=>`<tr><td>${escape(item.stockNo||item.itemCode)}</td><td>${escape(item.unit)}</td><td>${escape(item.desc||item.description)}</td><td class="official-number">${escape(item.qty||item.quantity)}</td><td class="official-number">${money(item.cost||item.price)}</td><td class="official-number">${money(item.total||Number(item.qty||item.quantity||0)*Number(item.cost||item.price||0))}</td></tr>`);
    rows.push(blankRows(10-rows.length,6));
    return `<article class="official-document">
      <div class="official-appendix">Purchase Request</div>${organizationHeader(record,settings)}
      <h1 class="official-document-title">PURCHASE REQUEST</h1>
      <div class="official-grid official-pr-meta">${field('Office / Section',record.dept)}${field('PR No.',record.prNo||record.ref)}${field('Date',date(record.date))}${field('Fund Cluster',record.fundCluster)}${field('Responsibility Center Code',record.responsibilityCenterCode)}</div>
      <table class="official-table official-items-pr"><thead><tr><th>Stock / Property No.</th><th>Unit</th><th>Item Description</th><th>Quantity</th><th>Unit Cost</th><th>Total Cost</th></tr></thead><tbody>${rows.join('')}</tbody><tfoot><tr><th colspan="5">Estimated Total</th><th class="official-number">${money(total)}</th></tr></tfoot></table>
      <section class="official-purpose"><strong>Purpose</strong><p>${escape(display(record.purpose))||'&nbsp;'}</p></section>
      <div class="official-two-column official-pr-signatures">
        ${signature('Requested by',record.requestedBy,record.requestedByDesignation)}
        ${signature('Approved by',record.approvedBy,record.approvedByDesignation)}
      </div>
    </article>`;
  }

  function renderPO(record,settings){
    const items=Array.isArray(record.items)?record.items:[];
    const total=totalItems(items);
    const rows=items.map(item=>`<tr><td>${escape(item.itemCode||item.code)}</td><td>${escape(item.unit)}</td><td>${escape(item.desc||item.description)}</td><td class="official-number">${escape(item.qty||item.quantity)}</td><td class="official-number">${money(item.price||item.cost)}</td><td class="official-number">${money(item.total||Number(item.qty||item.quantity||0)*Number(item.price||item.cost||0))}</td></tr>`);
    rows.push(blankRows(10-rows.length,6));
    return `<article class="official-document">
      <div class="official-appendix">Purchase Order</div>${organizationHeader(record,settings)}
      <h1 class="official-document-title">PURCHASE ORDER</h1>
      <div class="official-grid official-po-meta">${field('Supplier',record.supplier)}${field('P.O. No.',record.poNo||record.ref)}${field('Address',record.suppAddr)}${field('Date',date(record.date))}${field('TIN',record.supplierTin)}${field('Mode of Procurement',record.mode)}</div>
      <p class="official-order-instruction">Please furnish this office the following articles subject to the applicable terms and conditions.</p>
      <div class="official-grid official-delivery">${field('Place of Delivery',record.placeDelivery)}${field('Delivery Term',record.deliveryTerms)}${field('Date of Delivery',date(record.deliveryDate))}${field('Payment Term',record.paymentTerms)}</div>
      <table class="official-table official-items-po"><thead><tr><th>Stock / Property No.</th><th>Unit</th><th>Description</th><th>Quantity</th><th>Unit Cost</th><th>Amount</th></tr></thead><tbody>${rows.join('')}</tbody><tfoot><tr><th colspan="5">Total Amount</th><th class="official-number">${money(total)}</th></tr></tfoot></table>
      <p class="official-amount-words"><strong>Total amount in words:</strong> ${escape(window.moneyInWords?.(total)||money(total))}</p>
      <p class="official-terms">Delivery shall be completed within the agreed period. Applicable procurement terms and institutional requirements remain in effect.</p>
      <div class="official-two-column official-po-signatures">
        ${signature('Conforme: supplier signature over printed name',record.conformity,'Supplier')}${field('Date',date(record.conformityDate))}
        ${signature('Authorized official',record.approvedBy,record.approvedByDesignation)}${signature('Prepared by',record.preparedBy)}
      </div>
      <div class="official-two-column official-funds">
        <section><strong>Fund Cluster</strong>${field('Fund Cluster',record.fundCluster)}${field('Funds Available',record.fundsAvailable)}${signature('Chief Accountant / Authorized Representative')}</section>
        <section><strong>ORS/BURS</strong>${field('ORS/BURS No.',record.orsBursNo)}${field('Date',date(record.orsBursDate))}${field('Amount',record.orsBursAmount?money(record.orsBursAmount):'')}</section>
      </div>
    </article>`;
  }

  function render(record,settings){
    const type=String(record.type||'').toUpperCase();
    if(type==='DR') return renderDR(record,settings);
    if(type==='PR') return renderPR(record,settings);
    if(type==='PO') return renderPO(record,settings);
    throw new Error(`Unsupported document type: ${type||'unknown'}`);
  }

  function styles(settings){
    const paperKey=String(settings?.pdf?.paperSize||'a4').toLowerCase();
    const paperSize=paperKey.toUpperCase();
    const orientation=settings?.pdf?.orientation||'portrait';
    const pageDimensions={a4:[210,297],letter:[216,279],legal:[216,356]}[paperKey]||[210,297];
    const pageWidth=orientation==='landscape'?pageDimensions[1]:pageDimensions[0];
    return `@page{size:${paperSize} ${orientation};margin:9mm}
      *{box-sizing:border-box}
      body{margin:0;background:#fff;color:#161616;font-family:Arial,Helvetica,sans-serif}
      .official-document{width:100%;max-width:${pageWidth-18}mm;min-height:0;margin:0 auto;padding:0 0 3mm;font-size:9pt;line-height:1.25;color:#111;page-break-after:always;break-after:page}
      .official-document:last-child{page-break-after:auto;break-after:auto}
      .official-document-title{text-align:center;margin:3mm 0 4mm;font-size:15pt;font-weight:700}
      .official-header{min-height:15mm;display:flex;align-items:center;justify-content:center;gap:4mm;margin-bottom:3mm;text-align:center}
      .official-header>div{display:flex;flex-direction:column;gap:1mm}.official-header strong{font-size:11pt}.official-header small{font-size:7pt}
      .official-logo{width:15mm;height:15mm;object-fit:contain}
      .official-appendix{text-align:right;font-size:8pt;font-style:italic}
      .official-title{display:grid;grid-template-columns:1fr 1fr;align-items:stretch;border:1px solid #222}
      .official-title h1{align-self:center;text-align:center;margin:2mm;font-size:14pt}
      .official-title>.official-field{border-left:1px solid #222}
      .official-title-meta{display:grid;grid-template-columns:1fr 1fr}
      .official-grid{display:grid;border-left:1px solid #222;border-top:1px solid #222}
      .official-field{min-width:0;min-height:9mm;display:flex;flex-direction:column;justify-content:center;gap:1mm;padding:1.2mm 2mm;border-right:1px solid #222;border-bottom:1px solid #222;overflow-wrap:anywhere}
      .official-field strong{font-size:7pt}
      .official-field span{min-height:3mm}
      .official-payment{grid-template-columns:24mm 1fr;border-right:1px solid #222;border-bottom:1px solid #222}
      .official-payment>strong{padding:2mm;border-right:1px solid #222}
      .official-payment>div{display:flex;align-items:center;flex-wrap:wrap;gap:1.5mm;padding:2mm}
      .official-check{width:4mm;height:4mm;display:inline-grid;place-items:center;border:1px solid #222;font-size:8pt;line-height:1}
      .official-check.is-checked{font-weight:700}
      .official-payee{grid-template-columns:2fr 1fr 1fr}
      .official-payee .official-field:last-child{grid-column:1/-1}
      .official-table{width:100%;margin:0;border-collapse:collapse;table-layout:fixed}
      .official-table th,.official-table td{height:8mm;padding:1.3mm 1.5mm;border:1px solid #222;text-align:left;overflow-wrap:anywhere;vertical-align:middle}
      .official-table th{text-align:center;font-size:7.5pt}
      .official-table td{height:7mm;font-size:8pt}
      .official-table tfoot th{font-weight:700}
      .official-number{text-align:right!important;white-space:nowrap}
      .official-certification,.official-section-label{display:flex;gap:2mm;align-items:flex-start;padding:1.5mm 2mm;border:1px solid #222;border-top:0}
      .official-certification strong,.official-section-label strong{flex:0 0 auto}
      .official-signature-row{display:flex;justify-content:center;padding:2mm 8mm}
      .official-signature{min-height:17mm;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;text-align:center}
      .official-signature-space{width:90%;min-height:10mm;border-bottom:1px solid #222}
      .official-signature strong{min-height:4mm;margin-top:1mm;font-size:8pt}
      .official-signature span,.official-signature small{font-size:7pt}
      .official-two-column{display:grid;grid-template-columns:1fr 1fr;border:1px solid #222}
      .official-two-column>section{min-width:0;padding:2mm;border-right:1px solid #222}
      .official-two-column>section:last-child{border-right:0}
      .official-two-column>section>strong{display:block;margin-bottom:1mm}
      .official-two-column .official-field{min-height:7mm;border-left:1px solid #222}
      .official-approval-space{height:12mm}
      .official-receipt{grid-template-columns:1fr 1fr 1fr;border-right:1px solid #222;border-bottom:1px solid #222}
      .official-pr-meta{grid-template-columns:1.3fr 1fr 1fr;border-right:1px solid #222;border-bottom:1px solid #222}
      .official-pr-meta .official-field:first-child{grid-column:span 2}
      .official-pr-meta .official-field:nth-child(4){grid-column:span 1}
      .official-items-pr th:nth-child(1){width:18%}.official-items-pr th:nth-child(2){width:10%}.official-items-pr th:nth-child(3){width:34%}.official-items-pr th:nth-child(4){width:13%}.official-items-pr th:nth-child(5),.official-items-pr th:nth-child(6){width:12.5%}
      .official-purpose{border:1px solid #222;border-top:0;padding:2mm}
      .official-purpose p{min-height:14mm;margin:1mm 0 0;white-space:pre-wrap}
      .official-pr-signatures{margin-top:0;border-top:0}
      .official-pr-signatures .official-signature{min-height:24mm}
      .official-po-meta{grid-template-columns:1.3fr 1fr 1fr;border-right:1px solid #222;border-bottom:1px solid #222}
      .official-order-instruction{margin:0;padding:2mm;border:1px solid #222;border-top:0}
      .official-delivery{grid-template-columns:1fr 1fr;border-right:1px solid #222;border-bottom:1px solid #222}
      .official-items-po th:nth-child(1){width:17%}.official-items-po th:nth-child(2){width:10%}.official-items-po th:nth-child(3){width:33%}.official-items-po th:nth-child(4){width:12%}.official-items-po th:nth-child(5),.official-items-po th:nth-child(6){width:14%}
      .official-amount-words{padding:1.5mm 2mm;border:1px solid #222;border-top:0}
      .official-terms{padding:2mm;border:1px solid #222}
      .official-po-signatures{border-top:0}
      .official-po-signatures .official-signature{min-height:20mm}
      .official-funds{margin-top:2mm}
      .official-funds>section{padding:2mm;border-right:1px solid #222}
      .official-funds>section:last-child{border-right:0}
      .official-dr{font-size:8pt;line-height:1.15}
      .official-dr .official-field{min-height:7mm;padding:.8mm 1.5mm}
      .official-dr .official-table th,.official-dr .official-table td{height:6mm;padding:.8mm 1mm}
      .official-dr .official-table td{height:5.5mm}
      .official-dr .official-signature-row{padding:1mm 8mm}
      .official-dr .official-signature{min-height:13mm}
      .official-dr .official-signature-space{min-height:7mm}
      .official-dr .official-two-column>section{padding:1.5mm}
      .official-dr .official-approval-space{height:8mm}
      .official-dr .official-receipt .official-field{min-height:7mm}
      @media(max-width:600px){.official-document{font-size:7pt}.official-table th,.official-table td{padding:1mm;font-size:6.5pt}.official-field{padding:1mm}.official-signature span{font-size:6pt}}
      .preview-page .form-paper .official-document{max-width:${pageWidth-18}mm;margin:0 auto;padding:0;border:0;border-radius:0;box-shadow:none;font-family:Arial,Helvetica,sans-serif}
      .preview-page .form-paper .official-document .official-table th,.preview-page .form-paper .official-document .official-table td{padding:1.3mm 1.5mm;border:1px solid #222;background:#fff;color:#111;font-size:8pt}
      .preview-page .form-paper .official-document .official-table th{font-size:7.5pt}
      .preview-page .form-paper .official-document .official-field{font-size:9pt}
      @media print{.official-document{font-size:8pt}.official-table tr,.official-two-column,.official-header{break-inside:avoid}}`;
  }

  window.OfficialDocuments={render,styles};
})();
