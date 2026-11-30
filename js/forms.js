function params(){ return new URLSearchParams(location.search); }
const idParam = params().get('id');
const formRecordId = idParam || Date.now();

function itemInput(value,{type='text',step,label,calculate}={}){
  const input=document.createElement('input');
  input.className='form-control form-control-sm';
  input.type=type;
  input.value=String(value??'');
  if(step) input.step=step;
  if(label) input.setAttribute('aria-label',label);
  if(calculate) input.addEventListener('input',calculate);
  return input;
}

function appendItemInput(row,value,options){
  const cell=document.createElement('td');
  cell.appendChild(itemInput(value,options));
  row.appendChild(cell);
}

function appendRemoveItemButton(row,calculate){
  const cell=document.createElement('td');
  const button=document.createElement('button');
  button.type='button';
  button.className='btn btn-sm btn-danger';
  button.textContent='x';
  button.setAttribute('aria-label','Remove item');
  button.addEventListener('click',()=>{row.remove();calculate();});
  cell.appendChild(button);
  row.appendChild(cell);
}

function addDRRow(particulars='',responsibilityCenter='',mfoPap='',amount=0){
  const tb=document.querySelector('#drItems tbody');
  const tr=document.createElement('tr');
  appendItemInput(tr,particulars,{label:'Particulars'});
  appendItemInput(tr,responsibilityCenter,{label:'Responsibility center'});
  appendItemInput(tr,mfoPap,{label:'MFO/PAP'});
  appendItemInput(tr,amount,{type:'number',step:'0.01',min:'0',label:'Amount',calculate:calcDR});
  appendRemoveItemButton(tr,()=>calcDR(true));
  tb.appendChild(tr);
  calcDR();
}

function calcDR(resetEmpty=false){
  const rows=document.querySelectorAll('#drItems tbody tr');
  if(!rows.length){
    if(resetEmpty) document.getElementById('amount').value='0.00';
    return;
  }
  const total=[...rows].reduce((sum,row)=>sum+(Number(row.cells[3].querySelector('input').value)||0),0);
  document.getElementById('amount').value=total.toFixed(2);
}

function addDRAccountingRow(accountTitle='',uacsCode='',debit='',credit=''){
  const tb=document.querySelector('#drAccounting tbody');
  const tr=document.createElement('tr');
  appendItemInput(tr,accountTitle,{label:'Account title'});
  appendItemInput(tr,uacsCode,{label:'UACS code'});
  appendItemInput(tr,debit,{type:'number',step:'0.01',min:'0',label:'Debit'});
  appendItemInput(tr,credit,{type:'number',step:'0.01',min:'0',label:'Credit'});
  appendRemoveItemButton(tr,()=>{});
  tb.appendChild(tr);
}

function addPRRow(stockNo='',unit='',desc='',qty=1,cost=0){
  const tb=document.querySelector('#prItems tbody');
  const tr=document.createElement('tr');
  appendItemInput(tr,stockNo,{label:'Stock or property number'});
  appendItemInput(tr,unit);
  appendItemInput(tr,desc,{label:'Item description'});
  appendItemInput(tr,qty,{type:'number',min:'0',calculate:calcPR});
  appendItemInput(tr,cost,{type:'number',step:'0.01',min:'0',calculate:calcPR});
  const total=document.createElement('td');
  total.className='total';
  total.textContent='0.00';
  tr.appendChild(total);
  appendRemoveItemButton(tr,calcPR);
  tb.appendChild(tr); calcPR();
}
function calcPR(){
  let g=0; document.querySelectorAll('#prItems tbody tr').forEach(tr=>{
    const qty=parseFloat(tr.cells[3].querySelector('input').value)||0;
    const cost=parseFloat(tr.cells[4].querySelector('input').value)||0;
    const t=qty*cost; tr.cells[5].textContent=t.toFixed(2); g+=t;
  });
  document.getElementById('prTotal').textContent=fmtMoney(g);
}
function addPORow(itemCode='',unit='',desc='',qty=1,price=0){
  const tb=document.querySelector('#poItems tbody');
  const tr=document.createElement('tr');
  appendItemInput(tr,itemCode,{label:'Item code'});
  appendItemInput(tr,unit,{label:'Unit'});
  appendItemInput(tr,desc,{label:'Item description'});
  appendItemInput(tr,qty,{type:'number',label:'Quantity',calculate:calcPO});
  appendItemInput(tr,price,{type:'number',step:'0.01',label:'Unit price',calculate:calcPO});
  const total=document.createElement('td');
  total.className='total';
  total.textContent='0.00';
  tr.appendChild(total);
  appendRemoveItemButton(tr,calcPO);
  tb.appendChild(tr); calcPO();
}
function calcPO(){
  let g=0; document.querySelectorAll('#poItems tbody tr').forEach(tr=>{
    const qty=parseFloat(tr.cells[3].querySelector('input').value)||0;
    const price=parseFloat(tr.cells[4].querySelector('input').value)||0;
    const t=qty*price; tr.cells[5].textContent=t.toFixed(2); g+=t;
  });
  document.getElementById('poTotal').textContent=fmtMoney(g);
  document.getElementById('poWords').textContent=moneyInWords(g);
}

function collectDR(){ return {id:formRecordId,type:'DR',ref:document.getElementById('dvNo').value||genRef('DV'),created:new Date().toISOString(),desc:document.getElementById('particulars').value,createdBy:currentUser(),
  dvNo:document.getElementById('dvNo').value,date:document.getElementById('date').value,entityName:document.getElementById('entityName').value,fundCluster:document.getElementById('fundCluster').value,orsBursNo:document.getElementById('orsBursNo').value,modeOfPayment:[...document.querySelectorAll('#drForm [name="paymentMode"]:checked')].map(input=>input.value),paymentModeOther:document.getElementById('paymentModeOther').value,paymentDetails:document.getElementById('paymentDetails').value,payee:document.getElementById('payee').value,tinEmployeeNo:document.getElementById('tinEmployeeNo').value,address:document.getElementById('address').value,amount:document.getElementById('amount').value,particulars:document.getElementById('particulars').value,items:[...document.querySelectorAll('#drItems tbody tr')].map(tr=>({particulars:tr.cells[0].querySelector('input').value,responsibilityCenter:tr.cells[1].querySelector('input').value,mfoPap:tr.cells[2].querySelector('input').value,amount:tr.cells[3].querySelector('input').value})),supervisorCertification:document.getElementById('supervisorCertification').value,supervisorName:document.getElementById('supervisorName').value,supervisorDesignation:document.getElementById('supervisorDesignation').value,accountingEntries:[...document.querySelectorAll('#drAccounting tbody tr')].map(tr=>({accountTitle:tr.cells[0].querySelector('input').value,uacsCode:tr.cells[1].querySelector('input').value,debit:tr.cells[2].querySelector('input').value,credit:tr.cells[3].querySelector('input').value})),accountingCertification:document.getElementById('accountingCertification').value,preparedBy:document.getElementById('preparedBy').value,checkedBy:document.getElementById('checkedBy').value,approvedBy:document.getElementById('approvedBy').value,receivedBy:document.getElementById('receivedBy').value,approverDesignation:document.getElementById('approverDesignation').value,approvalDate:document.getElementById('approvalDate').value,checkAdaNo:document.getElementById('checkAdaNo').value,paymentDate:document.getElementById('paymentDate').value,bankAccount:document.getElementById('bankAccount').value,jevNo:document.getElementById('jevNo').value,jevDate:document.getElementById('jevDate').value,officialReceipt:document.getElementById('officialReceipt').value}; }
function collectPR(){ const items=[]; document.querySelectorAll('#prItems tbody tr').forEach(tr=>{items.push({stockNo:tr.cells[0].querySelector('input').value,unit:tr.cells[1].querySelector('input').value,desc:tr.cells[2].querySelector('input').value,qty:tr.cells[3].querySelector('input').value,cost:tr.cells[4].querySelector('input').value,total:tr.cells[5].textContent});}); return {id:formRecordId,type:'PR',ref:document.getElementById('prNo').value||genRef('PR'),created:new Date().toISOString(),desc:document.getElementById('purpose').value,createdBy:currentUser(),entityName:document.getElementById('entityName').value,fundCluster:document.getElementById('fundCluster').value,prNo:document.getElementById('prNo').value,date:document.getElementById('date').value,dept:document.getElementById('dept').value,responsibilityCenterCode:document.getElementById('responsibilityCenterCode').value,requestedBy:document.getElementById('requestedBy').value,requestedByDesignation:document.getElementById('requestedByDesignation').value,approvedBy:document.getElementById('approvedBy').value,approvedByDesignation:document.getElementById('approvedByDesignation').value,purpose:document.getElementById('purpose').value,amount:items.reduce((sum,item)=>sum+Number(item.total||0),0),items}; }
function collectPO(){ const items=[]; document.querySelectorAll('#poItems tbody tr').forEach(tr=>{items.push({itemCode:tr.cells[0].querySelector('input').value,unit:tr.cells[1].querySelector('input').value,desc:tr.cells[2].querySelector('input').value,qty:tr.cells[3].querySelector('input').value,price:tr.cells[4].querySelector('input').value,total:tr.cells[5].textContent});}); return {id:formRecordId,type:'PO',ref:document.getElementById('poNo').value||genRef('PO'),created:new Date().toISOString(),desc:document.getElementById('supplier').value,createdBy:currentUser(),entityName:document.getElementById('entityName').value,fundCluster:document.getElementById('fundCluster').value,poNo:document.getElementById('poNo').value,date:document.getElementById('date').value,mode:document.getElementById('mode').value,supplier:document.getElementById('supplier').value,suppAddr:document.getElementById('suppAddr').value,supplierTin:document.getElementById('supplierTin').value,suppContact:document.getElementById('suppContact').value,placeDelivery:document.getElementById('placeDelivery').value,deliveryDate:document.getElementById('deliveryDate').value,deliveryTerms:document.getElementById('deliveryTerms').value,paymentTerms:document.getElementById('paymentTerms').value,preparedBy:document.getElementById('preparedBy').value,approvedBy:document.getElementById('approvedBy').value,approvedByDesignation:document.getElementById('approvedByDesignation').value,conformity:document.getElementById('conformity').value,conformityDate:document.getElementById('conformityDate').value,fundsAvailable:document.getElementById('fundsAvailable').value,orsBursNo:document.getElementById('orsBursNo').value,orsBursDate:document.getElementById('orsBursDate').value,orsBursAmount:document.getElementById('orsBursAmount').value,amount:items.reduce((sum,item)=>sum+Number(item.total||0),0),items}; }

function loadForm(type){
  if(!idParam) return;
  const records=getRecords();
  const rec=records.find(r=>String(r.id)===idParam);
  if(!rec) throw new Error('This form was not found in this browser.');
  if(type==='DR'){ Object.keys(rec).forEach(k=>{const el=document.getElementById(k); if(el) el.value=rec[k];}); }
  const fields={PR:['entityName','fundCluster','prNo','date','dept','responsibilityCenterCode','requestedBy','requestedByDesignation','approvedBy','approvedByDesignation','purpose'],PO:['entityName','fundCluster','poNo','date','mode','supplier','suppAddr','supplierTin','suppContact','placeDelivery','deliveryDate','deliveryTerms','paymentTerms','preparedBy','approvedBy','approvedByDesignation','conformity','conformityDate','fundsAvailable','orsBursNo','orsBursDate','orsBursAmount']};
  if(fields[type]) fields[type].forEach(key=>{const element=document.getElementById(key);if(element)element.value=rec[key]||'';});
  if(type==='DR'){
    Object.keys(rec).forEach(key=>{const element=document.getElementById(key);if(element&&'value'in element)element.value=rec[key]||'';});
    const modes=new Set(rec.modeOfPayment||[]);
    document.querySelectorAll('#drForm [name="paymentMode"]').forEach(input=>{input.checked=modes.has(input.value);});
    (rec.items||[]).forEach(item=>addDRRow(item.particulars||item.desc||'',item.responsibilityCenter||'',item.mfoPap||'',item.amount||0));
    (rec.accountingEntries||[]).forEach(item=>addDRAccountingRow(item.accountTitle,item.uacsCode,item.debit,item.credit));
  }
  if(type==='PR')(rec.items||[]).forEach(item=>addPRRow(item.stockNo||'',item.unit||'',item.desc,item.qty,item.cost));
  if(type==='PO')(rec.items||[]).forEach(item=>addPORow(item.itemCode||'',item.unit||'',item.desc,item.qty,item.price));
}

document.addEventListener('DOMContentLoaded',async()=>{
  try{
  await window.appSettingsReady;
  const signatories=getAppSettings().signatories;
  if(document.getElementById('drForm')){
    if(!idParam){
      document.getElementById('dvNo').value=genRef('DV');
      document.getElementById('date').value=new Date().toISOString().slice(0,10);
      document.getElementById('preparedBy').value=signatories.drPreparedBy;
      document.getElementById('checkedBy').value=signatories.drCheckedBy;
      document.getElementById('approvedBy').value=signatories.drApprovedBy;
      document.getElementById('receivedBy').value=signatories.drReceivedBy;
    }
    loadForm('DR');
    if(!idParam){addDRRow();addDRAccountingRow();}
    document.getElementById('drForm').addEventListener('submit',e=>{e.preventDefault();const recs=getRecords().filter(r=>String(r.id)!==String(formRecordId));recs.push(collectDR());saveRecords(recs);notify('Disbursement voucher saved.');});
  }
  if(document.getElementById('prForm')){
    if(!idParam){
      document.getElementById('prNo').value=genRef('PR');
      document.getElementById('date').value=new Date().toISOString().slice(0,10);
      document.getElementById('requestedBy').value=signatories.prRequestedBy;
      document.getElementById('approvedBy').value=signatories.prApprovedBy;
    }
    loadForm('PR');
    if(!idParam) addPRRow();
    document.getElementById('prForm').addEventListener('submit',e=>{e.preventDefault();const recs=getRecords().filter(r=>String(r.id)!==String(formRecordId));recs.push(collectPR());saveRecords(recs);notify('Purchase request saved.');});
  }
  if(document.getElementById('poForm')){
    if(!idParam){
      document.getElementById('poNo').value=genRef('PO');
      document.getElementById('date').value=new Date().toISOString().slice(0,10);
      document.getElementById('preparedBy').value=signatories.poPreparedBy;
      document.getElementById('approvedBy').value=signatories.poApprovedBy;
      document.getElementById('conformity').value=signatories.poConformity;
    }
    loadForm('PO');
    if(!idParam) addPORow();
    document.getElementById('poForm').addEventListener('submit',e=>{e.preventDefault();const recs=getRecords().filter(r=>String(r.id)!==String(formRecordId));recs.push(collectPO());saveRecords(recs);notify('Purchase order saved.');});
  }
  }catch(error){
    notify(error.message||'Unable to initialize the form.','error');
    console.error('Unable to initialize form',error);
  }
});

function previewDR(){ const r=collectDR(); sessionStorage.setItem('preview',JSON.stringify(r)); location.href='preview.html'; }
function previewPR(){ const r=collectPR(); sessionStorage.setItem('preview',JSON.stringify(r)); location.href='preview.html'; }
function previewPO(){ const r=collectPO(); sessionStorage.setItem('preview',JSON.stringify(r)); location.href='preview.html'; }
window.addDRRow=addDRRow; window.calcDR=calcDR; window.addDRAccountingRow=addDRAccountingRow; window.addPRRow=addPRRow; window.addPORow=addPORow; window.calcPR=calcPR; window.calcPO=calcPO; window.previewDR=previewDR; window.previewPR=previewPR; window.previewPO=previewPO;
