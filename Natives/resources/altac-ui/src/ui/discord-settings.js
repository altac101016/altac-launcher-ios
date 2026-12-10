(() => {
 const registeredId='1570928069823439059';
 const panel=document.createElement('section');panel.className='panel';panel.id='discord-settings';
 const activity=document.createElement('section');activity.className='panel';activity.id='discord-activity';
 let activityLoaded=false;
 async function publicActivity(){
  activity.hidden=allowed;
  if(allowed||activityLoaded)return;
  activityLoaded=true;
  try{
   const value=await api('discordActivity');
   const label=document.createElement('label');label.className='discord-enable';
   const toggle=document.createElement('input');toggle.type='checkbox';toggle.checked=value.enabled;toggle.id='discord-public-enabled';
   const text=document.createElement('span');text.textContent=w('enable');label.append(toggle,text);activity.replaceChildren(label);
   toggle.onchange=()=>{toggle.disabled=true;api('discordActivity',toggle.checked).catch(error=>{toggle.checked=!toggle.checked;toast(error.message);}).finally(()=>toggle.disabled=false);};
  }catch(error){activityLoaded=false;activity.textContent=error.message;}
 }
 let allowed=false,generation=0;
 const words={title:['Discord activity','Actividad en Discord'],note:['Show Altac Launcher on your profile, then switch to the instance you are playing. Discord desktop must be open.','Muestra Altac Launcher en tu perfil y la instancia que estés jugando. Discord de escritorio debe estar abierto.'],enable:['Show my activity on Discord','Mostrar mi actividad en Discord'],id:['Application ID','ID de la aplicación'],launcher:['Launcher image key','Clave de imagen del launcher'],smp:['SMP image key','Clave de imagen del SMP'],save:['Save Discord settings','Guardar ajustes de Discord'],setup:['Open Discord setup','Abrir configuración de Discord'],logos:['Open logo files','Abrir carpeta de logos'],hint:['One-time setup','Configuración inicial'],steps:['Create a Discord application named Altac Launcher. Copy its Application ID here. In Rich Presence → Art Assets, upload the two included logos as altac_launcher and altac_smp. Turn on activity sharing in Discord, then enable the switch above. No bot token or Discord password is needed.','Crea una aplicación de Discord llamada Altac Launcher y copia aquí su ID. En Rich Presence → Art Assets, sube los dos logos incluidos con los nombres altac_launcher y altac_smp. Activa compartir actividad en Discord y después activa el interruptor de arriba. No se necesita un token de bot ni tu contraseña de Discord.'],disabled:['Activity is off.','La actividad está desactivada.'],setupState:['Needs one-time Discord application setup.','Falta configurar la aplicación de Discord.'],connecting:['Connecting to Discord…','Conectando a Discord…'],connected:['Connected. Your activity updates automatically.','Conectado. Tu actividad se actualiza automáticamente.'],offline:['Discord is not connected. Open its desktop app; the launcher will retry.','Discord no está conectado. Abre la aplicación de escritorio; el launcher volverá a intentarlo.'],error:['Discord could not show this activity. Check the Application ID and image keys.','Discord no pudo mostrar la actividad. Comprueba el ID y las claves de imagen.']};
 let lang=document.documentElement.lang==='es'?'es':'en',settings={enabled:false,applicationId:'',launcherImage:'altac_launcher',smpImage:'altac_smp'},presence={state:'setup'};const w=k=>words[k][lang==='es'?1:0];
 function showStatus(){panel.querySelector('#discord-status').textContent=w(presence.state==='setup'?'setupState':words[presence.state]?presence.state:'disabled');}
 function paint(){
  if(!allowed)return;
  panel.replaceChildren();const h=document.createElement('h3');h.textContent=w('title');const note=document.createElement('p');note.className='discord-status';note.textContent=w('note');const form=document.createElement('form');
  const toggle=document.createElement('label');toggle.className='discord-enable';const enabled=document.createElement('input');enabled.type='checkbox';enabled.id='discord-enabled';enabled.checked=settings.enabled;toggle.append(enabled,document.createTextNode(w('enable')));
  const grid=document.createElement('div');grid.className='discord-grid';
  for(const [key,title]of [['applicationId','id'],['launcherImage','launcher'],['smpImage','smp']]){const label=document.createElement('label');label.textContent=w(title);const input=document.createElement('input');input.id='discord-'+key;input.value=settings[key];input.maxLength=key==='applicationId'?22:128;input.autocomplete='off';if(key==='applicationId'){input.inputMode='numeric';input.placeholder='123456789012345678';}label.append(input);grid.append(label);}
  const status=document.createElement('p');status.id='discord-status';status.className='discord-status';status.setAttribute('role','status');const actions=document.createElement('div');actions.className='discord-actions';const save=document.createElement('button');save.type='submit';save.className='button primary';save.textContent=w('save');actions.append(save);
  for(const [text,target]of [['setup','portal'],['logos','logos']]){const b=document.createElement('button');b.type='button';b.className='button outline';b.textContent=w(text);b.onclick=()=>api('discordSetup',target).catch(e=>toast(e.message));actions.append(b);}
  const help=document.createElement('details');help.className='discord-help';const summary=document.createElement('summary');summary.textContent=w('hint');const p=document.createElement('p');p.textContent=settings.applicationId===registeredId?(lang==='es'?'La aplicaci?n Altac Launcher ya est? lista. Usa app_icon en ambos campos de imagen para mostrar el logo. Activa la actividad arriba y mant?n Discord de escritorio abierto. Tambi?n puedes usar claves de im?genes que hayas subido.':'The Altac Launcher application is ready. Use app_icon in both image fields to show its logo. Enable activity above and keep Discord desktop open. You can also use your own uploaded image keys.'):w('steps');help.append(summary,p);help.open=!settings.applicationId;
  form.append(toggle,grid,status,actions,help);panel.append(h,note,form);showStatus();
  form.onsubmit=event=>{event.preventDefault();action(async()=>{const result=await api('discordSettings',{enabled:enabled.checked,applicationId:panel.querySelector('#discord-applicationId').value,launcherImage:panel.querySelector('#discord-launcherImage').value,smpImage:panel.querySelector('#discord-smpImage').value});settings=result.settings;presence=result.status;showStatus();});};
 }
 window.alt?.onDiscord(value=>{if(!allowed)return;presence=value;showStatus();});
 new MutationObserver(()=>{const next=document.documentElement.lang==='es'?'es':'en';if(next!==lang){lang=next;paint();}}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 window.altDiscordUI={render(owner){
  if(!activity.isConnected)document.getElementById('appearance-settings').after(activity);
  activity.hidden=owner;
  if(owner===allowed)return;
  allowed=owner;const request=++generation;
  if(!allowed){panel.remove();panel.replaceChildren();settings={enabled:false,applicationId:'',launcherImage:'',smpImage:''};presence={state:'disabled'};activityLoaded=false;publicActivity();return;}
  document.getElementById('appearance-settings').after(panel);paint();
  api('discordSettings').then(value=>{if(!allowed||generation!==request)return;settings=value.settings;presence=value.status;paint();}).catch(error=>{if(allowed&&generation===request)panel.querySelector('#discord-status').textContent=error.message;});
 }};
 window.altDiscordUI.render(state.canManageEvents===true);
 publicActivity();
})();
