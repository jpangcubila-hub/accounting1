// Supabase configuration
const SUPABASE_URL = 'https://uofmuhxrwqxbnccxdvzd.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_ZXqRkMS6O7qp3PBxVXn03Q_BuJ0yK2-';

let appSupabaseClient = null;
try {
  if (window.supabase) {
    appSupabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }
} catch(e){ console.warn('Supabase not loaded', e); }

// DR, PR, and PO records remain browser-backed.
const STORAGE_KEY = 'forms_mgmt_records';
const APP_SETTINGS_KEY = 'forms_mgmt_settings';
const USER_PREFERENCES_KEY = 'forms_mgmt_user_preferences_';
const DEFAULT_USER_PREFERENCES = {
  theme: 'light',
  locale: 'en-PH',
  timezone: 'Asia/Manila',
  dateFormat: 'locale',
  numberFormat: 'locale',
  notifications: { emailAlerts: false, browser: false, inApp: true }
};
const DEFAULT_APP_SETTINGS = {
  systemName: 'Document Request System',
  adminName: 'Admin User',
  organization: { name: '', address: '', phone: '', email: '', logoUrl: '' },
  refFormats: {
    DR: 'DV-{YYYY}{MM}{DD}-{SEQ}',
    PR: 'PR-{YYYY}{MM}{DD}-{SEQ}',
    PO: 'PO-{YYYY}{MM}{DD}-{SEQ}'
  },
  signatories: {
    drPreparedBy: '',
    drCheckedBy: '',
    drApprovedBy: '',
    drReceivedBy: '',
    prRequestedBy: '',
    prApprovedBy: '',
    poPreparedBy: '',
    poApprovedBy: '',
    poConformity: ''
  },
  pdf: { paperSize: 'a4', orientation: 'portrait' }
};

function getRecords(){
  const raw=localStorage.getItem(STORAGE_KEY);
  if(!raw) return [];
  const records=JSON.parse(raw);
  if(!Array.isArray(records)) throw new Error('Saved browser records are not a valid records list.');
  return records;
}

function saveRecords(records){
  localStorage.setItem(STORAGE_KEY,JSON.stringify(records));
}

function getAppSettings(){
  try {
    const saved=JSON.parse(localStorage.getItem(APP_SETTINGS_KEY)||'{}');
    return {
      ...DEFAULT_APP_SETTINGS,
      ...saved,
      systemName:typeof saved.systemName==='string'&&saved.systemName.trim()?saved.systemName.trim():DEFAULT_APP_SETTINGS.systemName,
      adminName:typeof saved.adminName==='string'&&saved.adminName.trim()?saved.adminName.trim():DEFAULT_APP_SETTINGS.adminName,
      organization:{...DEFAULT_APP_SETTINGS.organization,...(saved.organization||{})},
      refFormats:{...DEFAULT_APP_SETTINGS.refFormats,...(saved.refFormats||{})},
      signatories:{...DEFAULT_APP_SETTINGS.signatories,...(saved.signatories||{})},
      pdf:{...DEFAULT_APP_SETTINGS.pdf,...(saved.pdf||{})}
    };
  } catch(e){
    console.warn('Unable to read saved app settings',e);
    return {...DEFAULT_APP_SETTINGS};
  }
}
function saveAppSettings(settings){
  const current=getAppSettings();
  const next={...current,...settings};
  const systemName=String(next.systemName||'').trim();
  const adminName=String(next.adminName||'').trim();
  if(!systemName||!adminName) throw new Error('System name and administrator name are required.');
  const saved={
    ...next,
    systemName,
    adminName,
    organization:{...current.organization,...(next.organization||{})},
    refFormats:{...current.refFormats,...(next.refFormats||{})},
    signatories:{...current.signatories,...(next.signatories||{})},
    pdf:{...current.pdf,...(next.pdf||{})}
  };
  localStorage.setItem(APP_SETTINGS_KEY,JSON.stringify(saved));
  return saved;
}

function getUserPreferences(){
  try{
    const userId=window.currentAppUser?.id||window.currentAppProfile?.id||'default';
    const saved=JSON.parse(localStorage.getItem(USER_PREFERENCES_KEY+userId)||'{}');
    return {
      ...DEFAULT_USER_PREFERENCES,
      ...saved,
      notifications:{...DEFAULT_USER_PREFERENCES.notifications,...(saved.notifications||{})}
    };
  }catch(error){
    console.warn('Unable to read account preferences',error);
    return DEFAULT_USER_PREFERENCES;
  }
}

function applyUserPreferences(preferences,userId){
  if(userId){
    localStorage.setItem(USER_PREFERENCES_KEY+userId,JSON.stringify(preferences));
  }
  document.documentElement.dataset.theme=preferences.theme==='dark'?'dark':'light';
}

function notify(msg,type='success'){
  const preferences=getUserPreferences();
  if(!preferences.notifications.inApp&&type!=='error') return;
  const c = document.querySelector('.toast-container') || (()=>{const d=document.createElement('div');d.className='toast-container';document.body.appendChild(d);return d;})();
  const t = document.createElement('div');
  t.className = `alert alert-${type==='error'?'danger':type} shadow`;
  t.style.minWidth='220px';
  t.textContent = msg;
  c.appendChild(t);
  setTimeout(()=>t.remove(),3000);
  if(preferences.notifications.browser&&'Notification' in window&&Notification.permission==='granted'){
    new Notification('Forms Management System',{body:String(msg),tag:'forms-management-activity'});
  }
}

function genRef(prefix){
  const d = new Date();
  const settings=getAppSettings();
  const type=prefix==='DV'?'DR':prefix;
  const template=settings.refFormats[type]||`${prefix}-{YYYY}{MM}{DD}-{SEQ}`;
  return template
    .replaceAll('{PREFIX}',type)
    .replaceAll('{YYYY}',String(d.getFullYear()))
    .replaceAll('{MM}',String(d.getMonth()+1).padStart(2,'0'))
    .replaceAll('{DD}',String(d.getDate()).padStart(2,'0'))
    .replaceAll('{SEQ}',String(Math.floor(1000+Math.random()*9000)));
}

function fmtMoney(n){
  const preferences=getUserPreferences();
  const locale=preferences.numberFormat==='locale'?preferences.locale:preferences.numberFormat;
  return '₱ ' + Number(n||0).toLocaleString(locale,{minimumFractionDigits:2,maximumFractionDigits:2});
}
function fmtDate(d){
  if(!d) return '';
  const preferences=getUserPreferences();
  const dateOnly=typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d);
  const dt=dateOnly?new Date(`${d}T12:00:00Z`):new Date(d);
  if(Number.isNaN(dt.getTime())) return '';
  const timeZone=dateOnly?'UTC':preferences.timezone;
  const options={year:'numeric',month:'2-digit',day:'2-digit',timeZone};
  if(preferences.dateFormat==='ymd'){
    return new Intl.DateTimeFormat('en-CA',options).format(dt);
  }
  if(preferences.dateFormat==='mdy'||preferences.dateFormat==='dmy'){
    const parts=new Intl.DateTimeFormat('en-CA',options).formatToParts(dt);
    const values=Object.fromEntries(parts.map(part=>[part.type,part.value]));
    return preferences.dateFormat==='mdy'
      ?`${values.month}/${values.day}/${values.year}`
      :`${values.day}/${values.month}/${values.year}`;
  }
  return dt.toLocaleDateString(preferences.locale,{year:'numeric',month:'2-digit',day:'2-digit',timeZone});
}
function currentUser(){ return getAppSettings().adminName; }
function moneyInWords(n){ const ones=['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine']; const teens=['Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen']; const tens=['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety']; function convert(num){ if(num===0) return ''; if(num<10) return ones[num]+' '; if(num<20) return teens[num-10]+' '; if(num<100) return tens[Math.floor(num/10)]+' '+convert(num%10); if(num<1000) return ones[Math.floor(num/100)]+' Hundred '+convert(num%100); if(num<1000000) return convert(Math.floor(num/1000))+'Thousand '+convert(num%1000); return convert(Math.floor(num/1000000))+'Million '+convert(num%1000000);} const whole=Math.floor(n); const cents=Math.round((n-whole)*100); let w=convert(whole).trim(); if(!w) w='Zero'; if(cents>0) w+=' and '+cents+'/100'; return w+' Pesos Only'; }
window.moneyInWords=moneyInWords;
window.fmtMoney=fmtMoney;
window.fmtDate=fmtDate;
window.genRef=genRef;
window.notify=notify;
window.getRecords=getRecords;
window.saveRecords=saveRecords;
window.getAppSettings=getAppSettings;
window.saveAppSettings=saveAppSettings;
window.getUserPreferences=getUserPreferences;
window.applyUserPreferences=applyUserPreferences;
window.currentUser=currentUser;
window.supabaseClient=appSupabaseClient;

async function getCurrentProfile(){
  if(!appSupabaseClient) throw new Error('Supabase is unavailable. Check the connection and reload.');
  const {data:{user},error:userError}=await appSupabaseClient.auth.getUser();
  if(userError) throw userError;
  if(!user) return null;
  const {data,error}=await appSupabaseClient.from('profiles').select('id,email,full_name,role,active').eq('id',user.id).maybeSingle();
  if(error) throw error;
  return data;
}
window.getCurrentProfile=getCurrentProfile;

window.appSettingsReady=Promise.resolve();
if(document.body.classList.contains('app-page')&&appSupabaseClient){
  window.appSettingsReady=appSupabaseClient.auth.getSession().then(async({data:{session},error})=>{
    if(error||!session){
      location.replace('index.html');
      return;
    }
    try{
      const {data:assurance,error:assuranceError}=await appSupabaseClient.auth.mfa.getAuthenticatorAssuranceLevel();
      if(assuranceError) throw assuranceError;
      if(assurance.nextLevel==='aal2'&&assurance.currentLevel!=='aal2'){
        location.replace('index?reason=mfa');
        return;
      }
      const profile=await getCurrentProfile();
      if(!profile||!profile.active){
        await appSupabaseClient.auth.signOut();
        location.replace('index?reason=inactive');
        return;
      }
      window.currentAppUser=session.user;
      applyUserPreferences(getUserPreferences(),session.user.id);
      window.currentAppProfile=profile;
      saveAppSettings({...getAppSettings(),adminName:profile.full_name||session.user.email||'User'});
      if(window.renderSidebar) window.renderSidebar();
    }catch(error){
      console.error('Unable to verify the signed-in profile',error);
      location.replace('index?reason=profile');
    }
  });
}
