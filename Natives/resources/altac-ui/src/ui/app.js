const phrases = {
  your_space:['YOUR SPACE','TU ESPACIO'], events:['Events','Eventos'], settings:['Settings','Ajustes'], ready:['Your event. Ready to play.','Tu evento. Listo para jugar.'], automatic:['Mods, packs, and updates.\nWe handle the setup.','Mods, packs y actualizaciones.\nNos encargamos de todo.'], not_signed_in:['Not signed in','Sin iniciar sesión'], sign_in:['Choose your username','Elige tu nombre'], sign_out:['Sign out','Cerrar sesión'], event_hub:['EVENT HUB','CENTRO DE EVENTOS'], refresh:['↻ Refresh','↻ Actualizar'], welcome:['WELCOME TO ALT','BIENVENIDO A ALT'], next_event:["Play Altac101016's\nevents.","Juega los eventos\nde Altac101016."], one_click:['One launcher. Your entire event, ready in a click.','Un launcher. Todo tu evento, listo con un clic.'], add_event:["Join event","Unirse al evento"], all_set:['YOUR NEXT ADVENTURE','TU PRÓXIMA AVENTURA'], bring_event:["Choose an event\nto play.","Elige un evento\npara jugar."], import_explain:["Use the event link shared by Altac101016.","Usa el enlace del evento compartido por Altac101016."], library:["Event library","Biblioteca de eventos"], no_events:['No events yet','Todavía no hay eventos'], no_events_description:['Your host’s pack takes care of every mod and setting.','El pack del organizador incluye todos los mods y ajustes.'], step_add:["Choose event","Elige evento"], step_sign:['Sign in once','Inicia sesión una vez'], step_play:['Press play. You’re in.','Pulsa jugar. Ya estás dentro.'], make_yours:['Make it yours.','A tu manera.'], settings_explain:['A few preferences. Everything else is automatic.','Unas pocas preferencias. Todo lo demás es automático.'], memory:['Minecraft memory','Memoria de Minecraft'], automatic_ram:['Automatic (event recommendation)','Automática (recomendación del evento)'], isolated:['Event packs have their own game folders. Your regular Minecraft installation and worlds stay separate.','Cada evento tiene su propia carpeta de juego. Tu instalación habitual de Minecraft y tus mundos se guardan por separado.'], save:['Save preferences','Guardar preferencias'], account_note:['Your Minecraft account','Tu cuenta de Minecraft'], account_explain:['Microsoft handles sign-in. ALT never asks for your password and stores remembered sign-ins using your operating system’s encryption.','Microsoft gestiona el inicio de sesión. ALT nunca pide tu contraseña y cifra los datos de sesión con tu sistema operativo.'], footer:['BUILT FOR THE EVENT. MADE FOR THE PLAYERS.','CREADO PARA EL EVENTO. PENSADO PARA LOS JUGADORES.'], add_link_explain:['Paste the event or catalog link your host shared.','Pega el enlace del evento o catálogo que compartió el organizador.'], event_link:['Event link','Enlace del evento'], add_from_link:['Add from link ↗','Añadir desde enlace ↗'], or:['OR','O'], import_pack:['Import .altpack file','Importar archivo .altpack'], featured:['FEATURED EVENT','EVENTO DESTACADO'], online:['AUTO UPDATES','ACTUALIZACIONES'], local:['EVENT PACK','PACK DE EVENTO'], play:['Play event ↗','Jugar evento ↗'], prepare:['Download / repair','Descargar / reparar'], open_folder:['Open folder','Abrir carpeta'], saved:['Preferences saved.','Preferencias guardadas.'], added:['Your event is ready in the library.','Tu evento está listo en la biblioteca.'], sign_first:['Choose your username','Elige tu nombre'], loading:['Getting your event ready','Preparando tu evento'], downloading:['Downloading event pack','Descargando pack de evento'], installing:['Installing Minecraft & Java','Instalando Minecraft y Java'], launching:['Starting your event','Iniciando tu evento'], exporting:['Building your event pack','Creando tu pack de evento'], running:['Minecraft is running','Minecraft está en marcha'], signed_in:['You’re signed in. Choose an event and press Play.','Has iniciado sesión. Elige un evento y pulsa Jugar.'], app_only:['Open Altac Launcher to use this feature.','Abre Altac Launcher para usar esta función.'], select_event:['Select event','Seleccionar evento']
};
const $ = id => document.getElementById(id);
let language = 'en', state = { events: [], account: null, settings: { language:'en', memory:0 } }, selected;
let working = false, toastTimer;
let pendingGuestEvent = null;
Object.assign(phrases,{instance_actions:['More options','Más opciones'],instance_details:['Details','Detalles'],archived:['Archived','Archivados']});
Object.assign(phrases, {
  events:['Play','Jugar'], your_space:['ALTAC LAUNCHER','ALTAC LAUNCHER'], event_hub:['MINECRAFT LIBRARY','BIBLIOTECA DE MINECRAFT'],
  welcome:['YOUR HOME FOR ALTAC EVENTS','TU ESPACIO PARA LOS EVENTOS ALTAC'], next_event:['Hide and Seek.\nThe beta test is open.','Hide and Seek.\nLa prueba beta está abierta.'],
  one_click:['Join the beta test, or choose another event below.','Entra a la prueba beta o elige otro evento abajo.'],
  library:['Your Minecraft instances','Tus instancias de Minecraft'], featured:['SELECTED INSTANCE','INSTANCIA SELECCIONADA'],
  main_instance:['MAIN INSTANCE','INSTANCIA PRINCIPAL'], secondary:['SECONDARY INSTANCE','INSTANCIA SECUNDARIA'],
  play:['Play','Jugar'], prepare:['Install / repair','Instalar / reparar'], open_folder:['Game folder','Carpeta del juego'],
  ready:['Choose an instance. Start playing.','Elige una instancia y empieza a jugar.'], automatic:['Your mods and settings stay together.','Tus mods y ajustes, siempre juntos.'],
  step_add:['Choose an instance','Elige una instancia'],step_sign:['Choose your username','Elige tu nombre'],step_play:['Start Minecraft','Inicia Minecraft'],
  account_note:['Your launcher profile','Tu perfil del launcher'],account_explain:['Your username is used for local play and servers that accept guest profiles. This launcher does not sign you into Microsoft.','Tu nombre se usa en partidas locales y servidores que aceptan perfiles de invitado. Este launcher no inicia sesión en Microsoft.'],
  footer:['ALTAC LAUNCHER · YOUR GAMES, YOUR STYLE','ALTAC LAUNCHER · TUS JUEGOS, TU ESTILO'],
  shared_settings:['Same settings in every event','Mismos ajustes en todos los eventos'], shared_settings_note:['Your keys, sound, mouse and video settings follow you into every event.','Tus teclas, sonido, ratón y video te siguen a todos los eventos.'],
  settings_explain:['Choose your look, layout and Minecraft memory.','Elige el diseño y la memoria de Minecraft.']
});
Object.assign(phrases,{event_mods:['Event mods','Mods del evento'],add_mods:['Add mods (.jar)','A\u00f1adir mods (.jar)'],add_mods_hint:['Choose your Fabric 1.21.1 .jar files, including their dependencies.','Elige los archivos .jar para Fabric 1.21.1, incluidas sus dependencias.'],mods_added:['Mods added:','Mods a\u00f1adidos:']});
Object.assign(phrases, {
  guest:['Guest','Invitado'], guest_account:['Guest profile','Perfil de invitado'],
  choose_username:['Choose username ↗','Elegir nombre ↗'], change_username:['Change username','Cambiar nombre'],
  guest_title:['Pick your name.','Elige tu nombre.'], username:['Username','Nombre de usuario'],
  guest_explain:['Choose your username and play. Your matching skin loads automatically.','Elige tu nombre y juega. Tu skin correspondiente se carga automáticamente.'],
  username_hint:['3–16 letters, numbers or underscores. Leave blank for a random nickname.','De 3 a 16 letras, números o guiones bajos. Deja vacío para un nombre aleatorio.'],
  continue_guest:['Continue as guest ↗','Continuar como invitado ↗'],
  guest_servers:['Play singleplayer or join an event server that allows guest players.','Juega en un jugador o entra en un servidor de eventos que acepte invitados.'],
  guest_saved:['Your guest username is ready.','Tu nombre de invitado está listo.'],
  step_sign:['Choose your username','Elige tu nombre'],
  account_note:['Your guest profile','Tu perfil de invitado'],
  account_explain:['Choose a Minecraft username. Altac Launcher remembers it and loads the matching public skin for guest play.','Elige un nombre de Minecraft. Altac Launcher lo recuerda y carga la skin pública correspondiente para jugar como invitado.'],
  footer:['ALTAC LAUNCHER','ALTAC LAUNCHER'],loading_skin:['Loading your skin','Cargando tu skin'],starting_server:['Starting your event server','Iniciando tu servidor de eventos']
});
Object.assign(phrases,{"host":["Host studio","Estudio del organizador"],"for_hosts":["FOR EVENT HOSTS","PARA ORGANIZADORES"],"build_event":["Build it once.\nBring everyone.","Prepáralo una vez.\nInvita a todos."],"host_explain":["Put your mods and settings in a folder. ALT turns it into a ready-to-play event pack.","Pon tus mods y ajustes en una carpeta. ALT crea un pack de evento listo para jugar."],"event_details":["Event details","Detalles del evento"],"event_name":["Event name","Nombre del evento"],"event_id":["Event ID","ID del evento"],"pack_version":["Pack version","Versión del pack"],"minecraft_version":["Minecraft version","Versión de Minecraft"],"loader":["Mod loader","Cargador de mods"],"loader_version":["Loader version","Versión del cargador"],"server_address":["Event server (optional)","Servidor del evento (opcional)"],"recommended_ram":["Recommended RAM","RAM recomendada"],"description":["Description","Descripción"],"content_folder":["Content folder","Carpeta de contenido"],"content_hint":["Contains mods/, config/, resourcepacks/, shaderpacks/…","Contiene mods/, config/, resourcepacks/, shaderpacks/…"],"export_folder":["Export folder","Carpeta de exportación"],"export_hint":["Where your shareable event pack will be saved.","Donde se guardará el pack de evento para compartir."],"choose_folder":["Choose folder","Elegir carpeta"],"export_note":["Includes a shareable .altpack and files for automatic online updates.","Incluye un .altpack para compartir y archivos para actualizaciones en línea."],"export":["Export event pack ↗","Exportar pack de evento ↗"],"share_title":["Two ways to share","Dos formas de compartir"],"share_explain":["Send the .altpack directly, or upload the exported folder to HTTPS hosting and share its catalog.json link. Update that folder and players receive your changes before their next launch.","Envía el .altpack directamente o sube la carpeta exportada a un alojamiento HTTPS y comparte su enlace catalog.json. Actualiza esa carpeta y los jugadores recibirán los cambios antes de volver a jugar."],"compatibility":["Use client-compatible mods for the selected loader and Minecraft version. Include required dependencies.","Usa mods compatibles con el cliente, el cargador y la versión de Minecraft elegidos. Incluye las dependencias necesarias."],"export_done":["Event pack exported. Share the .altpack or host the exported folder.","Pack exportado. Comparte el .altpack o aloja la carpeta exportada."],"save_draft":["Save draft for later","Guardar borrador para después"],"draft_saved":["Draft saved. You can finish it later.","Borrador guardado. Puedes terminarlo después."]});
Object.assign(phrases,{"launcher_updates":["Launcher updates","Actualizaciones del launcher"],"update_check_hint":["Check for the latest Altac Launcher release.","Busca la última versión de Altac Launcher."],"check_updates":["Check for updates","Buscar actualizaciones"],"install_update":["Install update and restart","Instalar actualización y reiniciar"],"update_available":["Update available","Actualización disponible"],"up_to_date":["Your launcher is up to date.","Tu launcher está actualizado."],"update_installing":["Downloading a verified update. The launcher will restart after installation.","Descargando una actualización verificada. El launcher se reiniciará tras instalarla."],"updating":["Downloading launcher update","Descargando actualización del launcher"]});
let updateInfo=null;
Object.assign(phrases,{"start_private":["Open Minecraft for me","Abrir Minecraft para mí"],"menu_only":["Open Minecraft menu","Abrir menú de Minecraft"],"owner_controls":["Your private event","Tu evento privado"],"owner_private":["Only you can join until you open the event.","Solo tú puedes entrar hasta que abras el evento."],"owner_open":["Your event is open to players.","Tu evento está abierto a los jugadores."],"open_players":["Open to players","Abrir a jugadores"],"close_players":["Close to players","Cerrar a jugadores"],"build_lobby":["Build waiting lobby","Crear vestíbulo de espera"],"local_host_note":["Players outside this PC need an internet-reachable server address.","Los jugadores fuera de este PC necesitan una dirección de servidor accesible por internet."],"host_sent":["Your server confirmed the change.","Tu servidor confirmó el cambio."]});
Object.assign(phrases,{clean_play:['Play','Jugar'],library:['Your events','Tus eventos'],main_instance:['Main','Principal'],settings_explain:['Appearance and game settings.','Apariencia y ajustes del juego.']});
const t = key => phrases[key]?.[language === 'es' ? 1 : 0] || key;
function translate() {
  document.documentElement.lang = language;
  for (const node of document.querySelectorAll('[data-i18n]')) node.textContent = t(node.dataset.i18n);
  $('language').value = language;
}
function toast(message, success = false) {
  clearTimeout(toastTimer);
  $('toast').textContent = message;
  $('toast').className = `toast${success ? ' success' : ''}`;
  toastTimer = setTimeout(() => $('toast').classList.add('hidden'), success ? 7000 : 15000);
}
async function api(name, ...args) {
  if (!window.alt) throw new Error(t('app_only'));
  const reply = await window.alt[name](...args);
  if (!reply.ok) throw new Error(reply.error);
  return reply.data;
}
function setDisabled(value) {
  working = value;
  for (const button of document.querySelectorAll('button')) button.disabled = value||button.dataset.unavailable==='true';
  $('language').disabled = value;
}
async function action(fn) {
  if (working) return;
  setDisabled(true);
  try { await fn(); } catch (error) { toast(error.message); }
  finally { setDisabled(false); await refreshState(); }
}
async function refreshState() {
  try { state = await api('state'); language = state.settings.language || language; render(); } catch (e) { if (window.alt) toast(e.message); }
}
function details(event) { return `Minecraft ${event.minecraft}  ·  ${event.loader.type === 'vanilla' ? 'Vanilla' : event.loader.type[0].toUpperCase() + event.loader.type.slice(1)}`; }
function play(key,mode="event") {
  if (isDiscontinued(state.events.find(event => event.key === key))) { toast("This event is discontinued and cannot be played."); return; }
  if (!state.account) { showGuest(key); return; }
  action(async () => { await api('play', key,mode); });
}
function showGuest(eventKey = null) {
  pendingGuestEvent = eventKey;
  $('guest-name').value = state.account?.name || '';
  $('guest-dialog').showModal();
  $('guest-name').focus();
}
Object.assign(phrases, {
  beta_title:['Extremo 3 BETATEST','Extremo 3 BETATEST'],
  beta_description:['Try the latest version of Extremo 3: creatures, missions, and a playable dragon.','Prueba la versi\u00f3n m\u00e1s reciente de Extremo 3: criaturas, misiones y un drag\u00f3n jugable.']
});
const eventTitle = event => event.id === 'extremo3-betatest' && !event.edited ? t('beta_title') : event.name;
const eventDescription = event => event.id === 'hide-and-seek-betatest' && !event.edited ? (language==='es'?'Prueba beta. Escóndete por todo el mapa mientras el monstruo cuenta. Después se apagan las luces y solo ves dos bloques. No hagas ruido, usa los casilleros y sobrevive tres rondas.':'Beta test. Hide anywhere on the map while the monster counts. Then the lights go out and you only see two blocks. Stay quiet, use the lockers and survive three rounds.') : event.id === 'slime-out' && !event.edited ? (language==='es'?'Agarra un bate, lanza el objetivo lo más lejos que puedas, gana monedas y compra bates más locos. Pelea en El último bate en pie y gana 1.000.000 de monedas. Todos juegan juntos en un servidor.':'Grab a bat, launch the target as far as you can, earn coins and buy crazier bats. Fight in Last Bat Standing and win 1,000,000 coins. Everybody plays together on one server.') : event.id === 'altac-smp' && !event.edited ? (language==='es'?'Tu instancia principal de supervivencia, con el estilo de la cabaña, shaders y mods de rendimiento.':'Your main survival instance, with the cabin theme, shaders and performance mods.') : event.id === 'extremo3-betatest' && !event.edited ? t('beta_description') : event.description || t('ready');
const soonText = event => t(event?.soonLabel ? 'soon' : 'coming_soon');
const isDiscontinued = event => !event?.comingSoon && (event?.id === "squid-craft" || event?.discontinued === true);
function showInstanceDetails(event){
  let dialog=$('instance-details');
  if(!dialog){dialog=document.createElement('dialog');dialog.id='instance-details';dialog.className='instance-details';dialog.innerHTML='<h2></h2><p></p><dl></dl><button type="button" class="button outline"></button>';document.body.append(dialog);dialog.querySelector('button').onclick=()=>dialog.close();}
  dialog.querySelector('h2').textContent=eventTitle(event);dialog.querySelector('p').textContent=eventDescription(event);
  const list=dialog.querySelector('dl');list.replaceChildren();
  for(const [label,value]of [['Minecraft',event.minecraft],['Pack',event.version],[t('loader'),event.loader.type]]){const term=document.createElement('dt'),description=document.createElement('dd');term.textContent=label;description.textContent=value;list.append(term,description);}
  dialog.querySelector('button').textContent=language==='es'?'Cerrar':'Close';dialog.showModal();
}
function instanceTools(actions,event){
  const menu=document.createElement('details');menu.className='instance-tools';const summary=document.createElement('summary');summary.textContent='•••';summary.setAttribute('aria-label',t('instance_actions')+' — '+eventTitle(event));summary.title=t('instance_actions');
  const info=document.createElement('button');info.type='button';info.textContent=t('instance_details');info.onclick=()=>showInstanceDetails(event);actions.prepend(info);
  menu.append(summary,actions);menu.addEventListener('click',e=>{if(e.target.closest('button'))menu.open=false;});menu.addEventListener('toggle',()=>{if(menu.open)for(const other of document.querySelectorAll('.instance-tools[open]'))if(other!==menu)other.open=false;});return menu;
}
document.addEventListener('click',event=>{for(const menu of document.querySelectorAll('.instance-tools[open]'))if(!menu.contains(event.target))menu.open=false;});
function lockDiscontinued(node, event) {
  if(event?.comingSoon){node.querySelector('.pill').textContent=soonText(event);for(const button of node.querySelectorAll('.primary, .download, .hero-actions .outline')){button.disabled=true;button.dataset.unavailable='true';button.textContent=soonText(event);button.onclick=null;}return;}
  if (!isDiscontinued(event)) return;
  node.querySelector(".pill").textContent = "DISCONTINUED";
  for (const button of node.querySelectorAll(".primary, .download, .hero-actions .outline")) {
    button.disabled = true; button.dataset.unavailable = "true";
    button.textContent = "Discontinued"; button.title = "This event has been canceled and cannot be played."; button.onclick = null;
  }
}
function card(event) {
  if(event.comingSoon)return upcomingCard({...event,preview:event.thumbnailPreview||event.preview,description:event.soonLabel?event.description:'Coming soon. A new event by Altac101016.'});
  const node = document.createElement('article');
  node.className = 'event-card';
  node.dataset.eventId = event.id;
  node.innerHTML = '<div class="card-art"><img class="card-logo" src="../../assets/altac-logo.png" alt="Altac"><span class="pill"></span></div><div class="card-body"><h3></h3><p></p><div class="card-details"></div><div class="card-bottom"><span></span><button class="button primary"></button></div><div class="card-actions"><button class="download"></button><button class="folder"></button></div></div>';
  node.querySelector('.pill').textContent = event.id === 'altac-smp' ? t('main_instance') : event.id === 'extremo-betatest' ? t('secondary') : t(event.online ? 'online' : 'local');
  if (['extremo3-betatest','extremo-betatest'].includes(event.id)) {
    node.classList.add('beta-card');
    const image = node.querySelector('.card-logo');
    image.src = '../../assets/extremo3-preview.gif'; image.alt = 'Extremo 3'; image.className = 'upcoming-preview';
  }
  node.querySelector('h3').textContent = isDiscontinued(event)?eventTitle(event).replace(/\s*[—-]\s*DISCONTINUED$/i,''):eventTitle(event);
  node.querySelector('h3').addEventListener('click', () => { selected = event.key; renderFeatured(event); });
  node.querySelector('p').textContent = eventDescription(event);
  node.querySelector('p').hidden=true;
  node.querySelector('.card-details').textContent = `Minecraft ${event.minecraft}`;
  node.querySelector('.card-bottom>span').hidden=true;
  const playButton = node.querySelector('.primary');
  playButton.textContent = t('play'); playButton.onclick = () => play(event.key);
  node.querySelector('.download').textContent = t('prepare');
  node.querySelector('.download').onclick = () => action(async () => { await api('prepare', event.key); toast(t('added'), true); });
  node.querySelector('.folder').textContent = t('open_folder');
  node.querySelector('.folder').onclick = () => action(() => api('openEvent', event.key));
  window.altEventsUI?.decorateCard(node, event);
  if(event.id==='altac-smp'&&!event.edited){node.classList.add('smp-card');const area=node.querySelector('.card-art');area.querySelector('img').src='../../assets/altac-smp-logo.png';area.querySelector('img').className='smp-card-logo';}
  lockDiscontinued(node, event);
  node.querySelector('.card-bottom').append(instanceTools(node.querySelector('.card-actions'),event));
  return node;
}
Object.assign(phrases,{
  coming_soon:['Coming soon…','Próximamente…'],
  soon:['Soon','Pronto'],
  coming_soon_description:['A new event by Altac101016. Get ready for Extremo 3.','Un nuevo evento de Altac101016. Prepárate para Extremo 3.'],
  coming_soon_locked:['This event is not available to play yet.','Este evento todavía no está disponible para jugar.']
});
const upcomingDescription = event => event.description||t('coming_soon_description');
function upcomingCard(event){
  const node=document.createElement('article');node.className='event-card upcoming-card';node.dataset.upcoming=event.key;if(event.id)node.dataset.eventId=event.id;
  node.innerHTML='<div class="card-art"><img class="upcoming-preview"><span class="pill"></span></div><div class="card-body"><h3></h3><p></p><div class="card-bottom"><span></span><button class="button primary" data-unavailable="true" disabled></button></div></div>';
  const image=node.querySelector('img');image.src=event.preview;image.alt=eventTitle(event);image.loading='lazy';
  node.querySelector('.pill').textContent=soonText(event);node.querySelector('h3').textContent=eventTitle(event);
  node.querySelector('p').textContent=upcomingDescription(event);node.querySelector('.card-bottom>span').textContent='Altac101016';
  node.querySelector('h3').onclick=()=>{selected=event.key;renderFeatured(event);};
  const button=node.querySelector('button');button.textContent=soonText(event);button.title=t('coming_soon_locked');window.altEventsUI?.decorateUpcoming(node,event);return node;
}
function renderFeatured(event) {
  if (!event) return;
  const hero = $('featured');
  hero.dataset.eventId = event.id;
  hero.classList.toggle('upcoming-hero',Boolean(event.comingSoon));
  if(event.comingSoon){
    hero.classList.remove('has-event-thumbnail');
    hero.innerHTML='<div class="hero-content"><span class="pill"></span><h2></h2><p></p><div class="hero-meta">ALTAC101016</div><div class="hero-actions"><button class="button primary" data-unavailable="true" disabled></button></div></div><div class="arena-art upcoming-hero-art"><img class="upcoming-preview"><div class="orbit orbit-one"></div><div class="orbit orbit-two"></div><img class="hero-logo" src="../../assets/altac-logo.png" alt="Altac"><span class="creator-caption">EXTREMO 3</span></div>';
    hero.querySelector('.pill').textContent=soonText(event);
    hero.querySelector('h2').textContent=eventTitle(event);
    hero.querySelector('p').textContent=upcomingDescription(event);
    hero.querySelector('button').textContent=soonText(event);
    hero.querySelector('button').title=t('coming_soon_locked');
    hero.querySelector('.creator-caption').textContent=eventTitle(event);
    const image=hero.querySelector('.upcoming-preview');image.src=event.preview;image.alt=eventTitle(event);
    return;
  }
  hero.innerHTML = '<div class="hero-content"><span class="pill"></span><h2></h2><p></p><div class="hero-meta"></div><div class="hero-actions"><button class="button primary"></button><button class="button outline"></button></div></div><div class="arena-art creator-art"><div class="orbit orbit-one"></div><div class="orbit orbit-two"></div><img class="hero-logo" src="../../assets/altac-logo.png" alt="Altac"><canvas class="creator-skin" width="300" height="290" aria-label="Altac101016 Minecraft skin"></canvas><span class="creator-caption">ALTAC101016</span></div>';
  hero.querySelector('.pill').textContent = t(event.id==='altac-smp'?'main_instance':'featured');
  hero.querySelector('h2').textContent = eventTitle(event);
  hero.querySelector('p').textContent = eventDescription(event);
  hero.querySelector('.hero-meta').textContent = details(event);
  hero.querySelector('.creator-caption').textContent=state.account?.name||'ALTAC101016';
  hero.querySelector('.primary').textContent = t('play');
  hero.querySelector('.primary').onclick = () => play(event.key);
  hero.querySelector('.outline').textContent = t('prepare');
  hero.querySelector('.outline').onclick = () => action(async () => { await api('prepare', event.key); toast(t('added'), true); });
  if(state.canManageEvents && !isDiscontinued(event) && event.id!=='altac-smp'){const button=document.createElement('button');button.className='button outline';button.textContent=t('menu_only');button.onclick=()=>play(event.key,'menu');hero.querySelector('.hero-actions').append(button);}
  window.altEventsUI?.decorateFeatured(hero, event);
  if(event.id==='altac-smp'&&!event.edited){hero.classList.remove('has-event-thumbnail');const area=hero.querySelector('.arena-art');area.replaceChildren();const logo=document.createElement('img');logo.src='../../assets/altac-smp-logo.png';logo.alt='Altac SMP';logo.className='smp-hero-logo';area.append(logo);}
  lockDiscontinued(hero, event);
  hero.querySelector('p').hidden=true;
  const extra=document.createElement('div');extra.className='card-actions';
  for(const button of hero.querySelectorAll('.hero-actions .outline'))extra.append(button);
  const folder=document.createElement('button');folder.type='button';folder.textContent=t('open_folder');folder.onclick=()=>action(()=>api('openEvent',event.key));extra.append(folder);
  hero.querySelector('.hero-actions').append(instanceTools(extra,event));
  window.altBranding?.attach();
}
function render() {
  renderOwnerStudio();
  renderOwnerControls();
  window.altDiscordUI?.render(state.canManageEvents===true);
  window.altEventsUI?.render();
  translate();
  renderUpdates();
  window.altBranding?.setProfile(state.account);
  const activeEvents=state.events.filter(event=>!isDiscontinued(event)),archivedEvents=state.events.filter(isDiscontinued);
  const eventCount=activeEvents.length+(state.upcoming||[]).length;
  $('event-count').textContent = eventCount;
  const mainInstance=state.events.find(event=>event.id==='hide-and-seek-betatest');
  $('smp-shortcut').hidden=!mainInstance;
  $('smp-shortcut').onclick=()=>{if(mainInstance){selected=mainInstance.key;renderFeatured(mainInstance);document.querySelector('[data-view="events"]').click();}};
  $('library-count').textContent = `${eventCount} ${language === 'es' ? 'eventos' : 'events'}`;
  $('empty-state').classList.toggle('hidden', eventCount > 0);
  $('account-name').textContent = state.account?.name || t('guest');
  $('avatar').replaceChildren();
  if(state.account?.skin?.texture){const image=document.createElement('img');image.src=state.account.skin.texture;image.className='guest-avatar-texture';image.alt=state.account.name;const face=document.createElement('canvas');face.width=32;face.height=32;image.onload=()=>{const ctx=face.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.drawImage(image,8,8,8,8,0,0,32,32);ctx.drawImage(image,40,8,8,8,0,0,32,32);};$('avatar').append(face);}
  else $('avatar').textContent = state.account?.name.slice(0, 2).toUpperCase() || 'G';
  $('login').textContent = t(state.account ? 'change_username' : 'choose_username');
  $('memory').value = String(state.settings.memory || 0);
  $('shared-settings').checked = state.settings.sharedSettings !== false;
  $('event-grid').replaceChildren(...(state.upcoming||[]).map(upcomingCard),...activeEvents.map(card));
  $('archived-instances').hidden=archivedEvents.length===0;$('archived-summary').textContent=t('archived')+' · '+archivedEvents.length;
  $('archived-grid').replaceChildren(...archivedEvents.map(card));
  const event = [...(state.upcoming||[]),...state.events].find(e => e.key === selected) || activeEvents.find(e=>e.id==='hide-and-seek-betatest') || state.upcoming?.[0] || activeEvents[0];
  if (event) { selected = event.key; renderFeatured(event); }
  else { selected = null; window.altEventsUI?.emptyFeatured(); }
  if (working) setDisabled(true);
}
for (const button of document.querySelectorAll('[data-view]')) button.onclick = () => {
  for (const view of document.querySelectorAll('.view')) view.classList.toggle('hidden', view.id !== button.dataset.view + '-view');
  for (const item of document.querySelectorAll('[data-view]')) item.classList.toggle('active', item === button);
};
$('add-event').onclick = () => $('add-dialog').showModal();
$('hero-add').onclick = () => $('add-dialog').showModal();
$('close-dialog').onclick = () => $('add-dialog').close();
$('import-pack').onclick = () => action(async () => { state = await api('import'); $('add-dialog').close(); });
$('link-form').onsubmit = event => { event.preventDefault(); action(async () => { state = await api('addLink', $('event-url').value.trim()); $('add-dialog').close(); toast(t('added'), true); }); };
$('login').onclick = () => showGuest();
$('close-guest').onclick = () => { pendingGuestEvent = null; $('guest-dialog').close(); };
$('guest-form').onsubmit = event => {
  event.preventDefault();
  const requestedEvent = pendingGuestEvent;
  action(async () => {
    state = await api('guest', $('guest-name').value.trim());
    $('guest-dialog').close(); pendingGuestEvent = null;
    toast(t('guest_saved'), true);
  }).then(() => { if (requestedEvent && state.account && !$('guest-dialog').open) play(requestedEvent); });
};
$('refresh').onclick = () => action(async () => { state = await api('refresh'); });
$('language').onchange = () => { language = $('language').value; render(); action(async () => { state = await api('settings', { language, memory: Number(state.settings.memory || 0), sharedSettings: state.settings.sharedSettings !== false }); }); };
$('settings-form').onsubmit = event => { event.preventDefault(); action(async () => { state = await api('settings', { language, memory: Number($('memory').value), sharedSettings: $('shared-settings').checked }); toast(t('saved'), true); }); };

function hostDetails() {
  return {id:$('host-id').value.trim(),name:$('host-name').value.trim(),version:$('host-version').value.trim(),minecraft:$('host-minecraft').value.trim(),loader:{type:$('host-loader').value,version:$('host-loader-version').value.trim()},memory:Number($('host-memory').value),server:$('host-server').value.trim(),description:$('host-description').value.trim(),...window.altEventsUI?.studioArtwork()};
}
function renderOwnerStudio() {
  if (!state.canManageEvents) {
    const active = $('host-view') && !$('host-view').classList.contains('hidden');
    $('host-view')?.remove(); document.querySelector('[data-view="host"]')?.remove();
    if (active) document.querySelector('[data-view="events"]').click();
    return;
  }
  if ($('host-view')) return;
  $('settings-view').before($('owner-studio-template').content.cloneNode(true));
  const button=document.createElement('button');button.className='nav-item';button.dataset.view='host';
  const icon=document.createElement('span');icon.textContent='◇';icon.setAttribute('aria-hidden','true');
  const label=document.createElement('span');label.dataset.i18n='host';button.append(icon,label);
  document.querySelector('.sidebar nav').append(button);
  button.onclick=()=>{
    if (!state.canManageEvents) return;
    for(const view of document.querySelectorAll('.view'))view.classList.toggle('hidden',view.id!=='host-view');
    for(const item of document.querySelectorAll('[data-view]'))item.classList.toggle('active',item===button);
  };
  $('add-mods').onclick=()=>action(async()=>{const result=await api('addMods');if(result){$('content-path').removeAttribute('data-i18n');$('content-path').textContent=result.content;toast(t('mods_added')+' '+result.files.join(', '),true);}});
  const draft=state.ownerDraft;
  if(draft){
    for(const key of ['id','name','version','minecraft','memory','server','description'])if(draft[key]!=null)$('host-'+key).value=draft[key];
    if(draft.loader){$('host-loader').value=draft.loader.type;$('host-loader-version').value=draft.loader.version||'';}
  }
  for(const kind of ['content','destination'])if(state.ownerFolders?.[kind])$(kind+'-path').textContent=state.ownerFolders[kind];
  for (const kind of ['content', 'destination']) $('choose-' + kind).onclick = () => action(async () => { const folder = await api('folder', kind); if (folder) { $(kind + '-path').removeAttribute('data-i18n'); $(kind + '-path').textContent = folder; } });
$('host-loader').onchange = () => { $('host-loader-version').required = $('host-loader').value !== 'vanilla'; $('host-loader-version').disabled = $('host-loader').value === 'vanilla'; };
$('host-form').onsubmit = event => {
  event.preventDefault();
  action(async () => {
    const details = hostDetails();
    const result = await api('export', details);
    state = result.state;
    toast(`${t('export_done')}\n${result.archive}`, true);
  });
};

  $('save-draft').onclick=()=>action(async()=>{state=await api('saveDraft',hostDetails());toast(t('draft_saved'),true);});
}



function renderOwnerControls(){
  if(!state.canManageEvents){$('owner-controls')?.remove();return;}
  if(!$('owner-controls')){
    const panel=document.createElement('details');panel.id='owner-controls';panel.className='panel owner-controls-disclosure';
    panel.innerHTML='<summary>Server controls</summary><div class="owner-control-body"><p id="owner-access-status"></p><div class="card-actions"><button class="button primary" id="owner-enter" data-i18n="start_private"></button><button class="button outline" id="owner-open" data-i18n="open_players"></button><button class="button outline" id="owner-close" data-i18n="close_players"></button><button class="button outline" id="owner-lobby" data-i18n="build_lobby"></button></div><p data-i18n="local_host_note"></p></div>';
    $('events-view').append(panel);
    $('owner-enter').onclick=()=>{const event=state.events.find(e=>e.server===state.ownerServer?.server)||state.events[0];if(event)play(event.key);};
    for(const [id,command]of [['owner-open','event open'],['owner-close','event close'],['owner-lobby','map lobby']])$(id).onclick=()=>action(async()=>{await api('hostCommand',command);toast(t('host_sent'),true);});
  }
  $('owner-access-status').textContent=state.ownerServer?.server!=='127.0.0.1:25565'?(state.settings.language==='es'?'Servidor alojado: consulta el estado en el chat de Minecraft.':'Hosted server: check access status in Minecraft chat.'):t(state.ownerServer?.open?'owner_open':'owner_private');
  $('owner-enter').disabled=state.gameRunning;
  $('owner-controls').querySelector('summary').textContent=state.settings.language==='es'?'Controles del servidor':'Server controls';
  for(const id of ['owner-open','owner-close','owner-lobby'])$(id).disabled=!state.gameRunning;
}
function renderUpdates(){
  $('install-update').classList.toggle('hidden',!updateInfo?.available);
  $('update-status').textContent=updateInfo?(updateInfo.available? t('update_available')+' · v'+updateInfo.version:t('up_to_date')+' · v'+updateInfo.currentVersion):t('update_check_hint');
}
$('check-updates').onclick=()=>action(async()=>{updateInfo=await api('checkUpdates');renderUpdates();});
$('install-update').onclick=()=>action(async()=>{toast(t('update_installing'),true);await api('installUpdate');});
window.alt?.onProgress(data => {
  if (data.phase === 'idle') { $('activity').classList.add('hidden'); refreshState(); return; }
  if (data.phase === 'error') { $('activity').classList.add('hidden'); toast(data.message); refreshState(); return; }
  $('activity').classList.remove('hidden');
  const names = { pack:'downloading', minecraft:'installing', launch:'launching', export:'exporting', running:'running',skin:'loading_skin',server:'starting_server',update:'updating' };
  $('activity-title').textContent = t(names[data.phase] || 'loading');
  $('activity-detail').textContent = data.message || '';
  if (data.total > 0) { $('progress').max = data.total; $('progress').value = data.current || 0; }
  else $('progress').removeAttribute('value');
});
translate(); refreshState();
if(window.alt)api('checkUpdates').then(info=>{updateInfo=info;renderUpdates();if(info.available)toast(t('update_available')+' · v'+info.version+' — '+(language==='es'?'Abre Ajustes para instalar.':'Open Settings to install.'),true);}).catch(()=>{});
