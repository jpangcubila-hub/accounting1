function renderSidebar(){
  const sb=document.getElementById('sidebar'); if(!sb) return;
  const cur=location.pathname.split('/').pop().replace(/\.html$/,'');
  const active=(href)=>cur===href.split('?')[0].replace(/\.html$/,'');
  const settings=getAppSettings();
  const escapeHtml=(value)=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const recordType=new URLSearchParams(location.search).get('type');
  const recordsActive=cur==='records';
  const expanded=recordsActive;
  const activeType=recordType||'';
  const roleLabels={admin:'Administrator',approver:'Approver',staff:'Staff'};
  const roleLabel=roleLabels[window.currentAppProfile?.role]||'Account';
  const avatarUrl=window.currentAppUser?.user_metadata?.avatar_url;
  const userAvatar=avatarUrl
    ?`<img class="sidebar-user-photo" src="${escapeHtml(avatarUrl)}" alt="">`
    :'<i class="bi bi-person-fill" aria-hidden="true"></i>';
  sb.innerHTML=`
    <div class="brand dashboard-brand"><i class="bi bi-file-earmark-text" aria-hidden="true"></i><span>${escapeHtml(settings.systemName)}</span></div>
    <div class="sidebar-navigation">
      <a href="dashboard.html" class="${active('dashboard.html')?'active':''}"><i class="bi bi-house-door" aria-hidden="true"></i><span>Dashboard</span></a>
      <a href="create-form.html" class="${active('create-form.html')?'active':''}"><i class="bi bi-plus-square" aria-hidden="true"></i><span>Create Form</span></a>
      <div class="sidebar-nav-group">
        <div class="sidebar-record-heading">
          <a href="records.html" class="${recordsActive&&!activeType?'active':''}"><i class="bi bi-card-list" aria-hidden="true"></i><span>All Records</span></a>
          <button type="button" class="sidebar-toggle" aria-label="${expanded?'Collapse':'Expand'} record links" aria-expanded="${expanded}"><i class="bi bi-chevron-${expanded?'up':'down'}" aria-hidden="true"></i></button>
        </div>
        <div class="sidebar-subnav"${expanded?'':' hidden'}>
          <a href="records?type=DR" class="${activeType==='DR'?'active':''}"><i class="bi bi-cash-coin" aria-hidden="true"></i><span>Disbursement Vouchers</span></a>
          <a href="records?type=PR" class="${activeType==='PR'?'active':''}"><i class="bi bi-cart-plus" aria-hidden="true"></i><span>Purchase Requests</span></a>
          <a href="records?type=PO" class="${activeType==='PO'?'active':''}"><i class="bi bi-receipt-cutoff" aria-hidden="true"></i><span>Purchase Orders</span></a>
        </div>
      </div>
      <a href="reports.html" class="${active('reports.html')?'active':''}"><i class="bi bi-graph-up-arrow" aria-hidden="true"></i><span>Reports</span></a>
      <a href="settings.html" class="${active('settings.html')?'active':''}"><i class="bi bi-gear" aria-hidden="true"></i><span>Settings</span></a>
    </div>
    <div class="sidebar-bottom">
      <div class="sidebar-user"><span class="sidebar-user-avatar">${userAvatar}</span><span class="sidebar-user-copy"><strong>${escapeHtml(currentUser())}</strong><small>${roleLabel}</small></span><a class="sidebar-logout" href="index.html" aria-label="Logout" title="Logout"><i class="bi bi-box-arrow-right" aria-hidden="true"></i></a></div>
    </div>`;
  const toggle=sb.querySelector('.sidebar-toggle');
  const subnav=sb.querySelector('.sidebar-subnav');
  toggle.addEventListener('click',()=>{
    const isExpanded=toggle.getAttribute('aria-expanded')==='true';
    toggle.setAttribute('aria-expanded',String(!isExpanded));
    toggle.setAttribute('aria-label',isExpanded?'Expand record links':'Collapse record links');
    toggle.innerHTML=`<i class="bi bi-chevron-${isExpanded?'down':'up'}" aria-hidden="true"></i>`;
    subnav.hidden=isExpanded;
  });
  const avatarImage=sb.querySelector('.sidebar-user-photo');
  if(avatarImage) avatarImage.addEventListener('error',()=>{
    const fallback=document.createElement('i');
    fallback.className='bi bi-person-fill';
    fallback.setAttribute('aria-hidden','true');
    avatarImage.replaceWith(fallback);
  },{once:true});
  sb.querySelector('.sidebar-logout').addEventListener('click',async event=>{
    if(!window.supabaseClient) return;
    event.preventDefault();
    const {error}=await window.supabaseClient.auth.signOut();
    if(error){
      notify(error.message||'Unable to sign out.','error');
      return;
    }
    location.href='index.html';
  });
}
document.addEventListener('DOMContentLoaded',renderSidebar);
window.renderSidebar=renderSidebar;
