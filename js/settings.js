const settingElement=id=>document.getElementById(id);
const SETTINGS_DEFAULT_USER_PREFERENCES={
  theme:'light',
  locale:'en-PH',
  timezone:'Asia/Manila',
  dateFormat:'locale',
  numberFormat:'locale',
  notifications:{emailAlerts:false,browser:false,inApp:true}
};
const SUPPORTED_TIMEZONES=['Asia/Manila','UTC','America/Los_Angeles','America/New_York','Europe/London','Asia/Singapore','Asia/Tokyo','Australia/Sydney'];
let activeProfile=null;
let activeUser=null;
let userPreferences={...SETTINGS_DEFAULT_USER_PREFERENCES,notifications:{...SETTINGS_DEFAULT_USER_PREFERENCES.notifications}};
let avatarFile=null;
let avatarPreviewUrl=null;
let mfaFactor=null;
let mfaEnrollment=null;

function showSettingsNotice(message,isError=false){
  const notice=settingElement('settingsAuthNotice');
  notice.textContent=message;
  notice.hidden=false;
  notice.classList.toggle('is-error',isError);
}

function setConnectionStatus(message,state){
  const badge=settingElement('settingsConnectionBadge');
  if(!badge) return;
  badge.className=`settings-connection is-${state}`;
  badge.innerHTML=`<i class="bi bi-circle-fill" aria-hidden="true"></i> ${message}`;
}

function normalizePreferences(value={}){
  const preferences={...SETTINGS_DEFAULT_USER_PREFERENCES,...value};
  preferences.notifications={...SETTINGS_DEFAULT_USER_PREFERENCES.notifications,...(value.notifications||{})};
  if(!['light','dark'].includes(preferences.theme)) preferences.theme='light';
  if(!['en-PH','fil-PH','en-US'].includes(preferences.locale)) preferences.locale='en-PH';
  if(!['locale','mdy','dmy','ymd'].includes(preferences.dateFormat)) preferences.dateFormat='locale';
  if(!['locale','en-PH','de-DE'].includes(preferences.numberFormat)) preferences.numberFormat='locale';
  if(!SUPPORTED_TIMEZONES.includes(preferences.timezone)) preferences.timezone='Asia/Manila';
  return preferences;
}

function setPreferenceControls(){
  settingElement('prefTheme').value=userPreferences.theme;
  settingElement('prefLocale').value=userPreferences.locale;
  settingElement('prefTimezone').value=userPreferences.timezone;
  settingElement('prefDateFormat').value=userPreferences.dateFormat;
  settingElement('prefNumberFormat').value=userPreferences.numberFormat;
  settingElement('notifyEmail').checked=userPreferences.notifications.emailAlerts;
  settingElement('notifyBrowser').checked=userPreferences.notifications.browser;
  settingElement('notifyInApp').checked=userPreferences.notifications.inApp;
  updateBrowserNotificationStatus();
}

function applyPreferencesToPage(){
  document.documentElement.dataset.theme=userPreferences.theme;
  if(window.applyUserPreferences) window.applyUserPreferences(userPreferences,activeUser?.id);
  setPreferenceControls();
}

function setProfileControls(){
  settingElement('profileName').value=activeProfile?.full_name||'';
  settingElement('profileEmail').value=activeUser?.email||activeProfile?.email||'';
  const avatarUrl=activeUser?.user_metadata?.avatar_url||'';
  const preview=settingElement('profileAvatarPreview');
  preview.src=avatarPreviewUrl||avatarUrl;
  preview.hidden=!(avatarPreviewUrl||avatarUrl);
  settingElement('profileAvatarFallback').hidden=!!(avatarPreviewUrl||avatarUrl);
}

function clearAvatarPreview(){
  if(avatarPreviewUrl) URL.revokeObjectURL(avatarPreviewUrl);
  avatarPreviewUrl=null;
  avatarFile=null;
  settingElement('profileAvatar').value='';
  setProfileControls();
}

async function loadAccount(){
  if(!window.supabaseClient) throw new Error('Supabase is unavailable. Check your connection and reload.');
  const {data:{user},error:userError}=await window.supabaseClient.auth.getUser();
  if(userError) throw userError;
  if(!user) throw new Error('Sign in with your Supabase account to manage settings.');
  activeUser=user;
  activeProfile=await getCurrentProfile();
  if(!activeProfile||!activeProfile.active) throw new Error('Your account profile is missing or inactive. Contact an administrator.');
  window.currentAppUser=activeUser;
  window.currentAppProfile=activeProfile;
  userPreferences=normalizePreferences(activeUser.user_metadata?.preferences||{});
  applyPreferencesToPage();
  setProfileControls();
  renderSidebar();
}

async function persistUserMetadata(patch){
  const userMetadata={...(activeUser.user_metadata||{}),...patch};
  const {data,error}=await window.supabaseClient.auth.updateUser({data:userMetadata});
  if(error) throw error;
  if(data.user) activeUser=data.user;
  window.currentAppUser=activeUser;
  return activeUser;
}

async function refreshDatabaseStatus(){
  if(!window.supabaseClient){
    setConnectionStatus('Supabase SDK unavailable','offline');
    return;
  }
  const {data:{session},error:sessionError}=await window.supabaseClient.auth.getSession();
  if(sessionError) throw sessionError;
  if(!session){
    setConnectionStatus('Not signed in','offline');
    return;
  }
  const {error}=await window.supabaseClient.from('system_settings').select('id').limit(1);
  if(error){
    setConnectionStatus('Connection failed — check Supabase setup','offline');
    throw error;
  }
}

function bindForm(formId,save,restore){
  const form=settingElement(formId);
  form.addEventListener('reset',event=>{
    event.preventDefault();
    restore();
  });
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    const button=form.querySelector('[type="submit"]');
    button.disabled=true;
    try{
      await save();
      notify('Changes saved to your account.');
      await refreshDatabaseStatus();
    }catch(error){
      notify(error.message||'Unable to save changes.','error');
      console.error(`Unable to save ${formId}`,error);
    }finally{
      button.disabled=false;
    }
  });
}

async function uploadAvatar(){
  if(!avatarFile) return activeUser.user_metadata?.avatar_url||'';
  if(avatarFile.size>2*1024*1024) throw new Error('Profile photo must be 2 MB or smaller.');
  const extension=avatarFile.type==='image/png'?'png':avatarFile.type==='image/webp'?'webp':'jpg';
  const path=`user-avatars/${activeUser.id}/avatar.${extension}`;
  const {error}=await window.supabaseClient.storage.from('organization-assets').upload(path,avatarFile,{
    cacheControl:'3600',
    contentType:avatarFile.type,
    upsert:true
  });
  if(error) throw error;
  const {data}=window.supabaseClient.storage.from('organization-assets').getPublicUrl(path);
  return `${data.publicUrl}?updated=${Date.now()}`;
}

async function saveProfile(){
  const fullName=settingElement('profileName').value.trim();
  const email=settingElement('profileEmail').value.trim();
  if(!fullName||!email) throw new Error('Name and email are required.');
  const avatarUrl=await uploadAvatar();
  const {error:profileError}=await window.supabaseClient.from('profiles').update({full_name:fullName}).eq('id',activeUser.id);
  if(profileError) throw profileError;
  const emailChanged=email!==activeUser.email;
  const userMetadata={...(activeUser.user_metadata||{}),full_name:fullName};
  if(avatarUrl) userMetadata.avatar_url=avatarUrl;
  const {data,error}=await window.supabaseClient.auth.updateUser({
    ...(emailChanged?{email}:{}),
    data:userMetadata
  });
  if(error) throw error;
  if(data.user) activeUser=data.user;
  activeProfile.full_name=fullName;
  activeProfile.email=emailChanged?(data.user?.email||activeProfile.email):activeProfile.email;
  saveAppSettings({...getAppSettings(),adminName:fullName});
  window.currentAppUser=activeUser;
  window.currentAppProfile=activeProfile;
  clearAvatarPreview();
  renderSidebar();
  if(emailChanged) notify('Profile saved. Check your new email address to confirm the email change.','info');
}

function restoreProfile(){
  clearAvatarPreview();
  setProfileControls();
}

function readPreferences(){
  return normalizePreferences({
    theme:settingElement('prefTheme').value,
    locale:settingElement('prefLocale').value,
    timezone:settingElement('prefTimezone').value,
    dateFormat:settingElement('prefDateFormat').value,
    numberFormat:settingElement('prefNumberFormat').value,
    notifications:{
      emailAlerts:settingElement('notifyEmail').checked,
      browser:settingElement('notifyBrowser').checked,
      inApp:settingElement('notifyInApp').checked
    }
  });
}

async function savePreferences(){
  userPreferences=readPreferences();
  await persistUserMetadata({preferences:userPreferences});
  applyPreferencesToPage();
}

function restorePreferences(){
  setPreferenceControls();
}

async function saveNotifications(){
  userPreferences=normalizePreferences({
    ...userPreferences,
    notifications:{
      emailAlerts:settingElement('notifyEmail').checked,
      browser:settingElement('notifyBrowser').checked,
      inApp:settingElement('notifyInApp').checked
    }
  });
  await persistUserMetadata({preferences:userPreferences});
  applyPreferencesToPage();
}

function restoreNotifications(){
  setPreferenceControls();
}

function updateBrowserNotificationStatus(){
  const status=settingElement('browserNotificationStatus');
  if(!('Notification' in window)){
    status.textContent='Browser notifications are not supported here.';
    settingElement('notifyBrowser').disabled=true;
    settingElement('notifyBrowser').checked=false;
    userPreferences.notifications.browser=false;
    return;
  }
  status.textContent=Notification.permission==='denied'
    ?'Permission is blocked in browser settings.'
    :Notification.permission==='granted'
      ?'Browser permission is enabled.'
      :'Your browser will ask for permission when you save this option.';
  settingElement('notifyBrowser').disabled=false;
}

async function refreshMfa(){
  const status=settingElement('mfaStatus');
  const setupPanel=settingElement('mfaSetupPanel');
  const disablePanel=settingElement('mfaDisablePanel');
  const enablePanel=settingElement('mfaEnablePanel');
  setupPanel.hidden=true;
  disablePanel.hidden=true;
  enablePanel.hidden=true;
  try{
    const {data,error}=await window.supabaseClient.auth.mfa.listFactors();
    if(error) throw error;
    mfaFactor=data.totp?.find(factor=>factor.status==='verified')||null;
    status.textContent=mfaFactor?'Enabled':'Not enabled';
    status.classList.toggle('is-enabled',!!mfaFactor);
    if(mfaFactor) disablePanel.hidden=false;
    else enablePanel.hidden=false;
  }catch(error){
    status.textContent='Unavailable';
    status.classList.remove('is-enabled');
    enablePanel.hidden=false;
    console.error('Unable to load two-factor status',error);
  }
}

async function startMfaSetup(){
  const button=settingElement('startMfaSetup');
  button.disabled=true;
  try{
    const {data,error}=await window.supabaseClient.auth.mfa.enroll({
      factorType:'totp',
      friendlyName:`Authenticator for ${activeUser.email}`
    });
    if(error) throw error;
    mfaEnrollment=data;
    settingElement('mfaQrCode').src=data.totp.qr_code;
    settingElement('mfaSecret').textContent=data.totp.secret;
    settingElement('mfaSetupPanel').hidden=false;
    settingElement('mfaEnablePanel').hidden=true;
  }catch(error){
    notify(error.message||'Unable to begin authenticator setup.','error');
    console.error('Unable to start MFA enrollment',error);
  }finally{
    button.disabled=false;
  }
}

async function verifyMfaEnrollment(event){
  event.preventDefault();
  if(!mfaEnrollment) return;
  const button=event.currentTarget.querySelector('[type="submit"]');
  button.disabled=true;
  try{
    const {data:challenge,error:challengeError}=await window.supabaseClient.auth.mfa.challenge({factorId:mfaEnrollment.id});
    if(challengeError) throw challengeError;
    const {error}=await window.supabaseClient.auth.mfa.verify({
      factorId:mfaEnrollment.id,
      challengeId:challenge.id,
      code:settingElement('mfaCode').value.trim()
    });
    if(error) throw error;
    mfaEnrollment=null;
    event.currentTarget.reset();
    notify('Two-factor authentication enabled.');
    await refreshMfa();
  }catch(error){
    notify(error.message||'The authenticator code could not be verified.','error');
    console.error('Unable to verify MFA enrollment',error);
  }finally{
    button.disabled=false;
  }
}

async function disableMfa(event){
  event.preventDefault();
  if(!mfaFactor) return;
  const button=event.currentTarget.querySelector('[type="submit"]');
  button.disabled=true;
  try{
    const {data:challenge,error:challengeError}=await window.supabaseClient.auth.mfa.challenge({factorId:mfaFactor.id});
    if(challengeError) throw challengeError;
    const {error:verifyError}=await window.supabaseClient.auth.mfa.verify({
      factorId:mfaFactor.id,
      challengeId:challenge.id,
      code:settingElement('mfaDisableCode').value.trim()
    });
    if(verifyError) throw verifyError;
    const {error}=await window.supabaseClient.auth.mfa.unenroll({factorId:mfaFactor.id});
    if(error) throw error;
    event.currentTarget.reset();
    notify('Two-factor authentication disabled.');
    await refreshMfa();
  }catch(error){
    notify(error.message||'Unable to disable two-factor authentication.','error');
    console.error('Unable to disable MFA',error);
  }finally{
    button.disabled=false;
  }
}

async function loadSettings(){
  try{
    if(window.appSettingsReady) await window.appSettingsReady;
    await loadAccount();
    await refreshDatabaseStatus();
    await refreshMfa();
  }catch(error){
    setConnectionStatus('Unable to verify account','offline');
    showSettingsNotice(error.message||'Unable to load account settings.',true);
    console.error('Unable to load account settings',error);
    document.querySelectorAll('#account-settings input,#account-settings button,#preferencesForm select,#preferencesForm button,#notificationsForm input,#notificationsForm button').forEach(control=>{control.disabled=true;});
  }
}

document.addEventListener('DOMContentLoaded',()=>{
  document.querySelectorAll('.settings-nav a[href^="#"]').forEach(link=>{
    link.addEventListener('click',()=>{
      document.querySelectorAll('.settings-nav a').forEach(item=>item.classList.remove('active'));
      link.classList.add('active');
    });
  });
  bindForm('profileForm',saveProfile,restoreProfile);
  bindForm('preferencesForm',savePreferences,restorePreferences);
  bindForm('notificationsForm',saveNotifications,restoreNotifications);
  settingElement('profileAvatar').addEventListener('change',()=>{
    const file=settingElement('profileAvatar').files[0]||null;
    if(avatarPreviewUrl) URL.revokeObjectURL(avatarPreviewUrl);
    avatarPreviewUrl=null;
    avatarFile=file;
    if(file&&(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>2*1024*1024)){
      avatarFile=null;
      settingElement('profileAvatar').value='';
      notify('Choose a PNG, JPG, or WebP image up to 2 MB.','error');
      return;
    }
    if(file){
      avatarPreviewUrl=URL.createObjectURL(file);
      setProfileControls();
    }
  });

  settingElement('passwordForm').addEventListener('submit',async event=>{
    event.preventDefault();
    const password=settingElement('newPassword').value;
    if(password!==settingElement('confirmPassword').value){
      notify('The passwords do not match.','error');
      return;
    }
    const button=event.currentTarget.querySelector('[type="submit"]');
    button.disabled=true;
    try{
      const {error}=await window.supabaseClient.auth.updateUser({password});
      if(error) throw error;
      event.currentTarget.reset();
      notify('Password updated.');
    }catch(error){
      notify(error.message||'Unable to update password.','error');
      console.error('Unable to update password',error);
    }finally{
      button.disabled=false;
    }
  });

  settingElement('notifyBrowser').addEventListener('change',async event=>{
    if(!event.currentTarget.checked||!('Notification' in window)||Notification.permission!=='default') return;
    try{
      const permission=await Notification.requestPermission();
      if(permission!=='granted'){
        event.currentTarget.checked=false;
        notify('Browser notification permission was not granted.','warning');
      }
    }catch(error){
      event.currentTarget.checked=false;
      notify(error.message||'Unable to request browser notification permission.','error');
      console.error('Unable to request browser notification permission',error);
    }
    updateBrowserNotificationStatus();
  });

  settingElement('startMfaSetup').addEventListener('click',startMfaSetup);
  settingElement('cancelMfaSetup').addEventListener('click',async()=>{
    try{
      if(mfaEnrollment){
        const {error}=await window.supabaseClient.auth.mfa.unenroll({factorId:mfaEnrollment.id});
        if(error) throw error;
      }
      mfaEnrollment=null;
      settingElement('mfaVerifyForm').reset();
      settingElement('mfaSetupPanel').hidden=true;
      await refreshMfa();
    }catch(error){
      notify(error.message||'Unable to cancel authenticator setup.','error');
      console.error('Unable to cancel MFA enrollment',error);
    }
  });
  settingElement('mfaVerifyForm').addEventListener('submit',verifyMfaEnrollment);
  settingElement('mfaDisableForm').addEventListener('submit',disableMfa);
  loadSettings();
});
