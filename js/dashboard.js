function createActionLink(href, icon, label, className, actionText, openInNewTab = false) {
  const link = document.createElement('a');
  link.href = href;
  link.className = `btn btn-sm ${className}`;
  link.title = label;
  link.setAttribute('aria-label', label);
  if (openInNewTab) {
    link.target = '_blank';
    link.rel = 'noopener';
  }

  const iconElement = document.createElement('i');
  iconElement.className = `bi bi-${icon}`;
  iconElement.setAttribute('aria-hidden', 'true');
  link.appendChild(iconElement);
  const textElement = document.createElement('span');
  textElement.className = 'action-label';
  textElement.textContent = actionText;
  link.appendChild(textElement);
  return link;
}

function renderDashboardRecords(records) {
  const tableBody = document.getElementById('recentTbl');
  const recentRecords = records.slice(-10).reverse();
  tableBody.replaceChildren();

  if (recentRecords.length === 0) {
    const row = document.createElement('tr');
    const cell = document.createElement('td');
    cell.className = 'empty-records';
    cell.colSpan = 7;
    cell.textContent = 'No records yet. Create a form to see it here.';
    row.appendChild(cell);
    tableBody.appendChild(row);
    return;
  }

  recentRecords.forEach(record => {
    const row = document.createElement('tr');
    const type = String(record.type || '').toUpperCase();
    const typeClass = { DR: 'type-dr', PR: 'type-pr', PO: 'type-po' }[type] || 'status-default';
    const editPage = { DR: 'dr-form', PR: 'pr-form', PO: 'po-form' }[type];
    const recordId = encodeURIComponent(String(record.id ?? ''));
    const cells = [
      { text: record.ref || '—', className: 'record-reference' },
      { text: type || '—', className: `type-badge ${typeClass}` },
      { text: record.desc || '—', className: 'record-description' },
      { text: record.requestedBy || record.createdBy || 'Admin' },
      { text: fmtDate(record.created) || '—' }
    ];

    cells.forEach(({ text, className = '' }) => {
      const cell = document.createElement('td');
      cell.textContent = text;
      if (className) cell.className = className;
      row.appendChild(cell);
    });

    const status = String(record.status || 'Saved');
    const statusClass = {
      saved: 'status-saved',
      approved: 'status-approved',
      issued: 'status-issued',
      completed: 'status-completed',
      processed: 'status-processing',
      pending: 'status-pending',
      processing: 'status-processing',
      rejected: 'status-rejected',
      cancelled: 'status-cancelled'
    }[status.toLowerCase()] || 'status-default';
    const statusCell = document.createElement('td');
    const statusBadge = document.createElement('span');
    statusBadge.className = `status-badge ${statusClass}`;
    statusBadge.textContent = status;
    statusCell.appendChild(statusBadge);
    row.appendChild(statusCell);

    const actionsCell = document.createElement('td');
    const actions = document.createElement('div');
    actions.className = 'record-actions';
    actions.appendChild(createActionLink(`preview?id=${recordId}`, 'eye', 'View record', 'btn-outline-primary', 'View'));
    if (editPage) {
      actions.appendChild(createActionLink(`${editPage}?id=${recordId}`, 'pencil', 'Edit record', 'btn-outline-secondary', 'Edit'));
    }
    actions.appendChild(createActionLink(`preview?id=${recordId}`, 'file-pdf', 'Open PDF preview', 'btn-outline-danger', 'PDF', true));
    actionsCell.appendChild(actions);
    row.appendChild(actionsCell);
    tableBody.appendChild(row);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  const records = getRecords();
  const countByType = type => records.filter(record => String(record.type || '').toUpperCase() === type).length;
  document.getElementById('dashboardAdminName').textContent=currentUser();
  document.querySelector('.dashboard-welcome').textContent=`Welcome back, ${currentUser()}. Your administration workspace at a glance.`;
  document.getElementById('cntTotal').textContent = records.length;
  document.getElementById('cntDR').textContent = countByType('DR');
  document.getElementById('cntPR').textContent = countByType('PR');
  document.getElementById('cntPO').textContent = countByType('PO');
  document.getElementById('dashboardNotifications').addEventListener('click',()=>{
    const statusCounts=new Map();
    records.forEach(record=>{
      const status=String(record.status||'Saved');
      const normalized=status.toLowerCase();
      const current=statusCounts.get(normalized)||{label:status,count:0};
      current.count++;
      statusCounts.set(normalized,current);
    });
    const summary=[...statusCounts.values()].sort((a,b)=>a.label.localeCompare(b.label))
      .map(({label,count})=>`${label}: ${count}`).join(' · ');
    notify(summary?`Record status summary — ${summary}`:'No records are available for a status summary.','info');
  });
  renderDashboardRecords(records);
});
