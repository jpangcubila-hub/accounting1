function reportDateValue(record){
  const value=String(record.date||record.created||'');
  if(/^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(0,10);
  const date=new Date(value);
  return Number.isNaN(date.getTime())?'':date.toISOString().slice(0,10);
}

function dateInputValue(date){
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
}

function reportStatusClass(status){
  return {
    saved:'status-saved',approved:'status-approved',issued:'status-issued',completed:'status-completed',
    processed:'status-processing',pending:'status-pending',processing:'status-processing',
    rejected:'status-rejected',cancelled:'status-cancelled'
  }[String(status||'Saved').toLowerCase()]||'status-default';
}

function reportCell(row,value,className=''){
  const cell=document.createElement('td');
  cell.textContent=value;
  if(className) cell.className=className;
  row.appendChild(cell);
  return cell;
}

let cachedReportRecords=[];

function getFilteredReportRecords(){
  const start=document.getElementById('reportStart').value;
  const end=document.getElementById('reportEnd').value;
  const type=document.getElementById('reportType').value;
  if(start&&end&&start>end){
    notify('The start date must be on or before the end date.','error');
    return null;
  }
  return cachedReportRecords.filter(record=>{
    const date=reportDateValue(record);
    return (!start||date>=start)&&(!end||date<=end)&&(!type||record.type===type);
  });
}

function renderYearlyActivity(){
  const selectedType=document.getElementById('reportType').value;
  const records=cachedReportRecords.filter(record=>!selectedType||record.type===selectedType);
  const select=document.getElementById('reportYear');
  const years=new Set([new Date().getFullYear()]);
  records.forEach(record=>{
    const date=reportDateValue(record);
    if(date) years.add(Number(date.slice(0,4)));
  });
  const previous=select.value;
  select.replaceChildren();
  [...years].sort((a,b)=>b-a).forEach(year=>{
    const option=document.createElement('option');
    option.value=String(year);
    option.textContent=String(year);
    select.appendChild(option);
  });
  if(years.has(Number(previous))) select.value=previous;
  const year=Number(select.value);
  const counts=Array.from({length:12},(_,month)=>records.filter(record=>{
    const date=reportDateValue(record);
    return date&&Number(date.slice(0,4))===year&&Number(date.slice(5,7))===month+1;
  }).length);
  const maximum=Math.max(1,...counts);
  const monthNames=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const chart=document.getElementById('monthlyChart');
  chart.setAttribute('aria-label',`Monthly record totals for ${year}: ${counts.reduce((sum,count)=>sum+count,0)} records`);
  chart.innerHTML=counts.map((count,index)=>`<div class="report-month-column" aria-label="${monthNames[index]}: ${count} records"><div class="report-month-track"><span class="report-month-bar" style="height:${count?Math.max(7,count/maximum*100):0}%"></span></div><strong>${count}</strong><small>${monthNames[index]}</small></div>`).join('');
}

function renderStatusSummary(records){
  const counts=new Map();
  records.forEach(record=>{
    const status=String(record.status||'Saved');
    const normalized=status.toLowerCase();
    const item=counts.get(normalized)||{label:status,count:0};
    item.count++;
    counts.set(normalized,item);
  });
  const root=document.getElementById('reportStatusSummary');
  root.replaceChildren();
  if(!counts.size){
    const empty=document.createElement('p');
    empty.className='text-muted small mb-0';
    empty.textContent='No statuses to summarize for this period.';
    root.appendChild(empty);
    return;
  }
  [...counts.values()].sort((a,b)=>b.count-a.count).forEach(({label,count})=>{
    const item=document.createElement('div');
    item.className='report-status-item';
    const badge=document.createElement('span');
    badge.className=`status-badge ${reportStatusClass(label)}`;
    badge.textContent=label;
    const value=document.createElement('strong');
    value.textContent=count;
    item.append(badge,value);
    root.appendChild(item);
  });
}

function renderReport(records){
  const body=document.getElementById('reportResults');
  body.replaceChildren();
  const counts={
    DR:records.filter(record=>record.type==='DR').length,
    PR:records.filter(record=>record.type==='PR').length,
    PO:records.filter(record=>record.type==='PO').length
  };
  document.getElementById('reportTotal').textContent=records.length;
  document.getElementById('reportDR').textContent=counts.DR;
  document.getElementById('reportPR').textContent=counts.PR;
  document.getElementById('reportPO').textContent=counts.PO;
  document.getElementById('reportResultCount').textContent=`${records.length} ${records.length===1?'record':'records'}`;
  renderStatusSummary(records);

  if(records.length===0){
    const row=document.createElement('tr');
    const cell=reportCell(row,'No records match the selected filters.','records-empty');
    cell.colSpan=7;
    body.appendChild(row);
  }else{
    records.forEach(record=>{
      const row=document.createElement('tr');
      reportCell(row,record.ref||record.dvNo||record.prNo||record.poNo||'—','record-reference');
      const typeCell=document.createElement('td');
      const typeBadge=document.createElement('span');
      typeBadge.className=`type-badge type-${String(record.type||'').toLowerCase()}`;
      typeBadge.textContent=record.type||'—';
      typeCell.appendChild(typeBadge);
      row.appendChild(typeCell);
      reportCell(row,fmtDate(reportDateValue(record))||'—');
      reportCell(row,record.desc||record.particulars||record.purpose||record.supplier||'—','record-description');
      reportCell(row,record.requestedBy||record.createdBy||'Admin');
      const statusCell=document.createElement('td');
      const status=document.createElement('span');
      status.className=`status-badge ${reportStatusClass(record.status)}`;
      status.textContent=record.status||'Saved';
      statusCell.appendChild(status);
      row.appendChild(statusCell);
      const actionCell=document.createElement('td');
      const view=document.createElement('a');
      view.className='btn btn-sm btn-outline-primary report-view-button';
      view.href=`preview?id=${encodeURIComponent(String(record.id??''))}`;
      view.setAttribute('aria-label',`View ${record.ref||'record'}`);
      view.title='View record';
      view.innerHTML='<i class="bi bi-eye" aria-hidden="true"></i>';
      actionCell.appendChild(view);
      row.appendChild(actionCell);
      body.appendChild(row);
    });
  }

  const start=document.getElementById('reportStart').value;
  const end=document.getElementById('reportEnd').value;
  const rangeLabel=start||end
    ? `Showing records${start?` from ${fmtDate(start)}`:''}${end?` through ${fmtDate(end)}`:''}`
    : 'Showing records for all dates';
  document.getElementById('reportRangeLabel').textContent=rangeLabel;
}

function applyReportFilters(){
  const records=getFilteredReportRecords();
  if(records){
    renderReport(records);
    renderYearlyActivity();
  }
}

document.addEventListener('DOMContentLoaded',async()=>{
  const now=new Date();
  document.getElementById('reportStart').value=dateInputValue(new Date(now.getFullYear(),now.getMonth(),1));
  document.getElementById('reportEnd').value=dateInputValue(now);
  document.getElementById('reportYear').addEventListener('change',renderYearlyActivity);
  document.getElementById('reportType').addEventListener('change',renderYearlyActivity);
  document.getElementById('applyReport').addEventListener('click',applyReportFilters);
  document.getElementById('resetReport').addEventListener('click',()=>{
    document.getElementById('reportStart').value='';
    document.getElementById('reportEnd').value='';
    document.getElementById('reportType').value='';
    applyReportFilters();
    renderYearlyActivity();
  });
  try{
    await window.appSettingsReady;
    cachedReportRecords=getRecords().slice().reverse();
    document.getElementById('applyReport').disabled=false;
    renderYearlyActivity();
    applyReportFilters();
  }catch(error){
    notify(error.message||'Unable to load report data.','error');
    console.error('Unable to load report records',error);
  }
});
