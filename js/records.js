function recordAction(href, icon, label, className, target = '_self') {
  const link = document.createElement('a');
  link.href = href;
  link.className = `btn btn-sm ${className}`;
  link.title = label;
  link.setAttribute('aria-label', label);
  if (target === '_blank') {
    link.target = target;
    link.rel = 'noopener';
  }
  const iconElement = document.createElement('i');
  iconElement.className = `bi bi-${icon}`;
  iconElement.setAttribute('aria-hidden', 'true');
  link.appendChild(iconElement);
  return link;
}

const selectedRecordKeys=new Set();
let cachedRecords=getRecords();
const recordKey=record=>`${String(record.type||'').toUpperCase()}:${String(record.id??'')}`;
const recordTypeName=record=>String(record.type||'').toUpperCase();
const exportModal=new bootstrap.Modal(document.getElementById('exportOptionsModal'));

function filteredRecords(){
  const query=document.getElementById('search').value.trim().toLowerCase();
  const type=document.getElementById('filterType').value.toUpperCase();
  const status=document.getElementById('filterStatus').value.toLowerCase();
  const from=document.getElementById('filterFrom').value;
  const to=document.getElementById('filterTo').value;
  return getRecords().filter(record=>
    (!type||recordTypeName(record)===type)&&
    (!status||String(record.status||'Saved').toLowerCase()===status)&&
    (!from||String(record.date||record.created||'').slice(0,10)>=from)&&
    (!to||String(record.date||record.created||'').slice(0,10)<=to)&&
    (!query||JSON.stringify(record).toLowerCase().includes(query))
  );
}

function selectedRecords(){
  return cachedRecords.filter(record=>selectedRecordKeys.has(recordKey(record)));
}

function updateSelectionControls(records=filteredRecords()){
  const selectedCount=selectedRecordKeys.size;
  document.getElementById('selectionCount').textContent=`${selectedCount} selected`;
  const selectAll=document.getElementById('selectAllRecords');
  const visibleSelected=records.filter(record=>selectedRecordKeys.has(recordKey(record))).length;
  selectAll.checked=records.length>0&&visibleSelected===records.length;
  selectAll.indeterminate=visibleSelected>0&&visibleSelected<records.length;
  selectAll.disabled=records.length===0;
}

function appendRecordCheckbox(row,record){
  const cell=document.createElement('td');
  cell.className='records-check-column';
  const checkbox=document.createElement('input');
  checkbox.type='checkbox';
  checkbox.className='form-check-input record-select-checkbox';
  checkbox.checked=selectedRecordKeys.has(recordKey(record));
  checkbox.setAttribute('aria-label',`Select ${recordTypeName(record)} record ${record.ref||record.id}`);
  checkbox.addEventListener('change',()=>{
    const key=recordKey(record);
    if(checkbox.checked) selectedRecordKeys.add(key);
    else selectedRecordKeys.delete(key);
    updateSelectionControls();
  });
  cell.appendChild(checkbox);
  row.appendChild(cell);
}

function renderRecords(){
  const records=filteredRecords();
  const tableBody=document.getElementById('recTbl');
  tableBody.replaceChildren();

  if(records.length===0){
    const row=document.createElement('tr');
    const cell=document.createElement('td');
    cell.className='records-empty';
    cell.colSpan=8;
    cell.textContent=document.getElementById('search').value||document.getElementById('filterType').value||document.getElementById('filterStatus').value||document.getElementById('filterFrom').value||document.getElementById('filterTo').value
      ?'No matching records found.'
      :'No records yet. Create a form to get started.';
    row.appendChild(cell);
    tableBody.appendChild(row);
    updateSelectionControls(records);
    return;
  }

  records.forEach(record=>{
    const row=document.createElement('tr');
    appendRecordCheckbox(row,record);
    const type=recordTypeName(record);
    const typeClass={DR:'type-dr',PR:'type-pr',PO:'type-po'}[type]||'status-default';
    const editPage={DR:'dr-form',PR:'pr-form',PO:'po-form'}[type];
    const recordId=encodeURIComponent(String(record.id??''));
    const cells=[
      record.ref||record.dvNo||record.prNo||record.poNo||'—',
      type,
      fmtDate(record.date||record.created)||'—',
      record.desc||record.particulars||record.purpose||record.supplier||record.payee||'—',
      record.requestedBy||record.createdBy||'Admin'
    ];
    cells.forEach((value,index)=>{
      const cell=document.createElement('td');
      cell.textContent=value;
      if(index===0) cell.className='record-reference';
      if(index===1){
        const badge=document.createElement('span');
        badge.className=`type-badge ${typeClass}`;
        badge.textContent=value||'—';
        cell.replaceChildren(badge);
      }
      if(index===3) cell.className='record-description';
      row.appendChild(cell);
    });

    const status=String(record.status||'Saved');
    const statusClass={
      saved:'status-saved',approved:'status-approved',issued:'status-issued',completed:'status-completed',
      processed:'status-processing',pending:'status-pending',processing:'status-processing',
      rejected:'status-rejected',cancelled:'status-cancelled'
    }[status.toLowerCase()]||'status-default';
    const statusCell=document.createElement('td');
    const statusBadge=document.createElement('span');
    statusBadge.className=`status-badge ${statusClass}`;
    statusBadge.textContent=status;
    statusCell.appendChild(statusBadge);
    row.appendChild(statusCell);

    const actionsCell=document.createElement('td');
    const actions=document.createElement('div');
    actions.className='record-actions';
    actions.appendChild(recordAction(`preview?id=${recordId}`,'eye','View record','btn-outline-primary'));
    if(editPage) actions.appendChild(recordAction(`${editPage}?id=${recordId}`,'pencil','Edit record','btn-outline-secondary'));
    actions.appendChild(recordAction(`preview?id=${recordId}`,'file-pdf','Open PDF preview','btn-outline-danger','_blank'));
    const deleteButton=document.createElement('button');
    deleteButton.type='button';
    deleteButton.className='btn btn-sm btn-outline-secondary';
    deleteButton.title='Delete record';
    deleteButton.setAttribute('aria-label','Delete record');
    deleteButton.innerHTML='<i class="bi bi-trash" aria-hidden="true"></i>';
    deleteButton.addEventListener('click',()=>delRec(record.id,record.type));
    actions.appendChild(deleteButton);
    actionsCell.appendChild(actions);
    row.appendChild(actionsCell);
    tableBody.appendChild(row);
  });
  updateSelectionControls(records);
}

function recordDocumentHtml(record,settings){
  return window.OfficialDocuments.render(record,settings);
}

function itemTotal(item){
  const quantity=Number(item.qty||item.quantity||0);
  const unitPrice=Number(item.price||item.cost||item.unit_price||item.estimated_unit_cost||0);
  return Number(item.total||item.total_price||item.estimated_total_cost||quantity*unitPrice);
}

function recordDocumentStyles(settings){
  return `body{margin:0;background:#fff;color:#161616;font-family:Arial,Helvetica,sans-serif}${window.OfficialDocuments.styles(settings)}`;
}

function printSelectedRecords(){
  const records=selectedRecords();
  if(!records.length){
    notify('Select at least one record before printing.','warning');
    return;
  }
  const popup=window.open('','_blank');
  if(!popup){
    notify('Allow pop-ups to print the selected records.','error');
    return;
  }
  const settings=getAppSettings();
  const documents=records.map(record=>recordDocumentHtml(record,settings)).join('');
  popup.document.open();
  popup.document.write(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Selected form records</title><style>${recordDocumentStyles(settings)}</style></head><body>${documents}</body></html>`);
  popup.document.close();
  Promise.all([
    popup.document.fonts?.ready||Promise.resolve(),
    ...[...popup.document.images].map(image=>image.complete?Promise.resolve():new Promise(resolve=>{
      image.onload=resolve;
      image.onerror=resolve;
    }))
  ]).then(()=>popup.print()).catch(error=>{
    notify(error.message||'Unable to prepare selected records for printing.','error');
    console.error('Unable to prepare selected records for printing',error);
  });
}

async function exportSelectedPdf(){
  const records=selectedRecords();
  if(!records.length){
    notify('Select at least one record before exporting.','warning');
    return;
  }
  if(!window.jspdf||!window.html2canvas) throw new Error('PDF export tools did not load. Check your internet connection and reload.');
  const settings=getAppSettings();
  const iframe=document.createElement('iframe');
  iframe.className='records-export-frame';
  iframe.setAttribute('title','Selected records PDF export');
  document.body.appendChild(iframe);
  try{
    await new Promise((resolve,reject)=>{
      iframe.onload=resolve;
      iframe.onerror=()=>reject(new Error('Unable to prepare selected records for PDF export.'));
      iframe.srcdoc=`<!doctype html><html lang="en"><head><meta charset="utf-8"><style>${recordDocumentStyles(settings)}</style></head><body>${records.map(record=>recordDocumentHtml(record,settings)).join('')}</body></html>`;
    });
    await iframe.contentDocument.fonts.ready;
    await Promise.all([...iframe.contentDocument.images].map(image=>{
      if(image.complete) return Promise.resolve();
      return new Promise(resolve=>{image.onload=resolve;image.onerror=resolve;});
    }));
    const {jsPDF}=window.jspdf;
    const pdf=new jsPDF(settings.pdf?.orientation||'portrait','mm',settings.pdf?.paperSize||'a4');
    const pageWidth=pdf.internal.pageSize.getWidth();
    const pageHeight=pdf.internal.pageSize.getHeight();
    const sheets=[...iframe.contentDocument.querySelectorAll('.official-document')];
    for(let index=0;index<sheets.length;index++){
      const canvas=await html2canvas(sheets[index],{scale:2,useCORS:true,backgroundColor:'#ffffff'});
      const image=canvas.toDataURL('image/png');
      if(index>0) pdf.addPage();
      const maxWidth=pageWidth-20;
      const maxHeight=pageHeight-20;
      const scale=Math.min(maxWidth/canvas.width,maxHeight/canvas.height);
      const width=canvas.width*scale;
      const height=canvas.height*scale;
      pdf.addImage(image,'PNG',(pageWidth-width)/2,10,width,height);
    }
    pdf.save(`selected-records-${new Date().toISOString().slice(0,10)}.pdf`);
  }finally{
    iframe.remove();
  }
}

function exportSelectedExcel(){
  const records=selectedRecords();
  if(!records.length){
    notify('Select at least one record before exporting.','warning');
    return;
  }
  if(!window.XLSX) throw new Error('Excel export tools did not load. Check your internet connection and reload.');
  const rows=[];
  records.forEach(record=>{
    const type=recordTypeName(record);
    const items=(record.items||[]).filter(item=>
      item.itemCode||item.stockNo||item.desc||item.description||item.particulars||
      Number(item.qty||item.quantity||0)||Number(item.price||item.cost||item.amount||0)
    );
    if(items.length){
      items.forEach(item=>{
        const qty=Number(item.qty||item.quantity||0);
        const unitPrice=Number(item.price||item.cost||item.unit_price||item.estimated_unit_cost||0);
        rows.push({
          'Form type':type,
          'Item code':item.itemCode||item.stockNo||item.code||'',
          'PO number':type==='PO'?(record.poNo||record.ref||''):'',
          'Reference number':record.ref||record.dvNo||record.prNo||record.poNo||'',
          Date:record.date||'',
          'Supplier / Payee':type==='PO'?(record.supplier||''):type==='DR'?(record.payee||''):'',
          'Item description':item.particulars||item.desc||item.description||'',
          Quantity:type==='DR'?'':qty||'',
          'Unit price':type==='DR'?'':unitPrice||'',
          'Total amount':type==='DR'?Number(item.amount||0):itemTotal(item)
        });
      });
    }else{
      rows.push({
        'Form type':type,
        'Item code':'',
        'PO number':type==='PO'?(record.poNo||record.ref||''):'',
        'Reference number':record.ref||record.dvNo||record.prNo||record.poNo||'',
        Date:record.date||'',
        'Supplier / Payee':type==='PO'?(record.supplier||''):type==='DR'?(record.payee||''):'',
        'Item description':record.particulars||record.purpose||record.desc||'',
        Quantity:'',
        'Unit price':'',
        'Total amount':Number(record.amount||0)
      });
    }
  });
  const workbook=window.XLSX.utils.book_new();
  const sheet=window.XLSX.utils.json_to_sheet(rows);
  sheet['!cols']=[
    {wch:12},{wch:16},{wch:20},{wch:24},{wch:14},{wch:30},{wch:48},{wch:12},{wch:16},{wch:18}
  ];
  window.XLSX.utils.book_append_sheet(workbook,sheet,'Selected records');
  window.XLSX.writeFile(workbook,`selected-records-${new Date().toISOString().slice(0,10)}.xlsx`);
}

function delRec(id,type){
  if(!confirm('Delete this record?')) return;
  const records=getRecords();
  const deletedRecord=records.find(record=>record.id===id&&(!type||record.type===type));
  if(!deletedRecord) return;
  saveRecords(records.filter(record=>record!==deletedRecord));
  selectedRecordKeys.delete(recordKey(deletedRecord));
  cachedRecords=getRecords();
  renderRecords();
  notify('Record deleted.');
}

document.addEventListener('DOMContentLoaded',()=>{
  const queryType=new URLSearchParams(location.search).get('type');
  if(['DR','PR','PO'].includes(String(queryType||'').toUpperCase())) document.getElementById('filterType').value=String(queryType).toUpperCase();
  cachedRecords=getRecords();
  renderRecords();
  ['search','filterType','filterStatus','filterFrom','filterTo'].forEach(id=>{
    document.getElementById(id).addEventListener(id==='search'?'input':'change',renderRecords);
  });
  document.getElementById('clearRecordFilters').addEventListener('click',()=>{
    document.getElementById('search').value='';
    document.getElementById('filterType').value='';
    document.getElementById('filterStatus').value='';
    document.getElementById('filterFrom').value='';
    document.getElementById('filterTo').value='';
    renderRecords();
  });
  document.getElementById('selectAllRecords').addEventListener('change',event=>{
    filteredRecords().forEach(record=>{
      if(event.target.checked) selectedRecordKeys.add(recordKey(record));
      else selectedRecordKeys.delete(recordKey(record));
    });
    renderRecords();
  });
  document.getElementById('printSelected').addEventListener('click',printSelectedRecords);
  document.getElementById('exportSelected').addEventListener('click',()=>{
    const records=selectedRecords();
    if(!records.length){
      notify('Select at least one record before exporting.','warning');
      return;
    }
    document.getElementById('exportSelectionSummary').textContent=`${records.length} record${records.length===1?'':'s'} selected`;
    exportModal.show();
  });
  document.getElementById('exportSelectedPdf').addEventListener('click',async()=>{
    const button=document.getElementById('exportSelectedPdf');
    button.disabled=true;
    try{
      await exportSelectedPdf();
      exportModal.hide();
    }catch(error){
      notify(error.message||'Unable to export the selected records as PDF.','error');
      console.error('Unable to export selected records as PDF',error);
    }finally{
      button.disabled=false;
    }
  });
  document.getElementById('exportSelectedExcel').addEventListener('click',()=>{
    try{
      exportSelectedExcel();
      exportModal.hide();
    }catch(error){
      notify(error.message||'Unable to export the selected records as Excel.','error');
      console.error('Unable to export selected records as Excel',error);
    }
  });
});
window.delRec=delRec;
