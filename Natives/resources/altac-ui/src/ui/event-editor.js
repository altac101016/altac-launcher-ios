/* Owner event tools. Text and user artwork are assigned through DOM properties. */
(() => {
  const words = {
    create:['Create event','Crear evento'], edit:['Edit event','Editar evento'], remove:['Delete event','Eliminar evento'],
    save:['Save changes','Guardar cambios'], cancel:['Cancel','Cancelar'], thumbnail:['Event thumbnail','Miniatura del evento'],
    choose:['Choose image or GIF','Elegir imagen o GIF'], clear:['Remove image','Quitar imagen'],
    imageHint:['PNG, JPG, WebP or animated GIF · up to 8 MB. Shown in the library and shared event pack.','PNG, JPG, WebP o GIF animado · hasta 8 MB. Aparece en la biblioteca y el pack compartido.'],
    quick:['Save changes to this launcher. To share them with players, use Edit pack contents and export an updated pack.','Guarda los cambios en este launcher. Para compartirlos con los jugadores, usa Editar contenido del pack y exporta un pack actualizado.'],
    saved:['Event changes saved.','Cambios del evento guardados.'], deleted:['Event deleted from your library.','Evento eliminado de tu biblioteca.'],
    deleteHint:['This removes the event from this launcher. Worlds, downloaded files and shared copies are kept. You can import it again later.','Se elimina el evento de este launcher. Se conservan los mundos, archivos descargados y copias compartidas. Puedes importarlo de nuevo.'],
    newHint:['Name your event, choose its artwork and content folder, then export. The pack is added to your library automatically.','Ponle nombre, elige su imagen y carpeta de contenido y exporta. El pack se añade a tu biblioteca automáticamente.'],
    pack:['Edit pack contents','Editar contenido del pack'],
    packHint:['Choose a content folder before exporting. Use a new pack version when sharing updated game files.','Elige la carpeta de contenido antes de exportar. Usa una nueva versión al compartir archivos actualizados.'],
    manage:['Manage event','Gestionar evento'], noImage:['No custom thumbnail','Sin miniatura personalizada'],
    draft:['Create and export','Crear y exportar'], newDraft:['New event','Nuevo evento']
  };
  const w = key => words[key][language === 'es' ? 1 : 0];
  let editing = null, removing = null, editImage, studioImage;
  const button = (text, fn, className='button outline') => {
    const node=document.createElement('button');node.type='button';node.className=className;node.textContent=text;node.onclick=fn;return node;
  };
  const editor=document.createElement('dialog');editor.id='event-edit-dialog';editor.className='event-edit-dialog';
  editor.innerHTML='<form id="event-edit-form"><h2 id="event-edit-title"></h2><p id="event-edit-hint"></p><div class="form-grid"><label><span id="edit-name-label"></span><input id="edit-event-name" required maxlength="100"></label><label><span id="edit-memory-label"></span><select id="edit-event-memory"></select></label><label class="full"><span id="edit-description-label"></span><textarea id="edit-event-description" rows="3" maxlength="1000"></textarea></label><label class="full"><span id="edit-server-label"></span><input id="edit-event-server" maxlength="200" placeholder="play.your-event.com"></label></div><div id="event-edit-artwork"></div><div class="editor-footer"><button type="button" id="edit-pack-contents" class="button outline"></button><div><button type="button" id="event-edit-cancel" class="button outline"></button><button type="submit" id="event-edit-save" class="button primary"></button></div></div></form>';
  editor.setAttribute('aria-labelledby','event-edit-title');document.body.append(editor);
  const deletion=document.createElement('dialog');deletion.id='event-delete-dialog';
  deletion.innerHTML='<h2 id="event-delete-title"></h2><p id="event-delete-name"></p><p id="event-delete-hint"></p><div class="editor-footer"><button type="button" id="event-delete-cancel" class="button outline"></button><button type="button" id="event-delete-confirm" class="button danger"></button></div>';
  deletion.setAttribute('aria-labelledby','event-delete-title');document.body.append(deletion);
  for(const memory of [2,3,4,5,6,8,10,12,16,24,32])$('edit-event-memory').add(new Option(memory+' GB',String(memory)));
  function artwork(container, current, update) {
    container.replaceChildren();container.className='event-artwork-editor';
    const preview=document.createElement('div');preview.className='event-artwork-preview';
    if(current?.preview){const image=document.createElement('img');image.src=current.preview;image.alt=w('thumbnail');preview.append(image);}
    else {const caption=document.createElement('span');caption.textContent=w('noImage');preview.append(caption);}
    const body=document.createElement('div');const heading=document.createElement('strong');heading.textContent=w('thumbnail');
    const hint=document.createElement('p');hint.textContent=w('imageHint');
    const actions=document.createElement('div');actions.className='editor-image-actions';
    actions.append(button(w('choose'),()=>action(async()=>{const chosen=await api('chooseThumbnail');if(chosen){const check=new Image();check.src=chosen.preview;await check.decode();update(chosen);artwork(container,chosen,update);}})));
    if(current?.preview)actions.append(button(w('clear'),()=>{update({thumbnail:null,preview:null});artwork(container,null,update);},'button quiet'));
    body.append(heading,hint,actions);container.append(preview,body);
  }
  function openEdit(event) {
    if(!state.canManageEvents||working)return;
    editing=event.key;editImage=undefined;
    $('edit-event-name').value=event.name;$('edit-event-description').value=event.description||'';
    $('edit-event-server').value=event.server||'';
    const value=String(event.memory||4);if(![...$('edit-event-memory').options].some(o=>o.value===value))$('edit-event-memory').add(new Option(value+' GB',value));
    $('edit-event-memory').value=value;
    artwork($('event-edit-artwork'),{thumbnail:event.thumbnail,preview:event.thumbnailPreview},chosen=>{editImage=chosen;});
    translateEditor();editor.showModal();$('edit-event-name').focus();
  }
  function openDelete(event) {
    if(!state.canManageEvents||working)return;
    removing=event.key;$('event-delete-name').textContent=event.name;translateEditor();deletion.showModal();$('event-delete-cancel').focus();
  }
  function translateEditor() {
    for(const [id,key]of Object.entries({'event-edit-title':'edit','event-edit-hint':'quick','event-edit-save':'save','event-edit-cancel':'cancel','edit-pack-contents':'pack','event-delete-title':'remove','event-delete-hint':'deleteHint','event-delete-cancel':'cancel','event-delete-confirm':'remove'}))$(id).textContent=w(key);
    for(const [id,key]of Object.entries({'edit-name-label':'event_name','edit-description-label':'description','edit-server-label':'server_address','edit-memory-label':'recommended_ram'}))$(id).textContent=t(key);
  }
  $('event-edit-cancel').onclick=()=>editor.close();$('event-delete-cancel').onclick=()=>deletion.close();
  editor.addEventListener('close',()=>{editing=null;editImage=undefined;});
  deletion.addEventListener('close',()=>{removing=null;});
  $('event-edit-form').onsubmit=event=>{event.preventDefault();const key=editing;
    const changes={name:$('edit-event-name').value.trim(),description:$('edit-event-description').value.trim(),server:$('edit-event-server').value.trim(),memory:Number($('edit-event-memory').value),...(editImage!==undefined?{thumbnail:editImage.thumbnail}: {})};
    action(async()=>{state=await api('updateEvent',key,changes);editor.close();toast(w('saved'),true);});
  };
  $('event-delete-confirm').onclick=()=>{const key=removing;action(async()=>{state=await api('deleteEvent',key);deletion.close();toast(w('deleted'),true);});};
  function showStudio() {for(const view of document.querySelectorAll('.view'))view.classList.toggle('hidden',view.id!=='host-view');for(const item of document.querySelectorAll('[data-view]'))item.classList.toggle('active',item.dataset.view==='host');$('host-name')?.focus();window.scrollTo({top:0,behavior:'smooth'});}
  function newEvent() {
    if(!state.canManageEvents||working)return;
    action(async()=>{
    state=await api('beginNewEvent');
    showStudio();studioImage={thumbnail:null,preview:null};
    const values={name:'',id:'',description:'',version:'1.0.0',minecraft:'1.21.1','loader-version':'0.19.3',server:'',memory:'4',loader:'fabric'};
    for(const [field,value]of Object.entries(values))$('host-'+field).value=value;
    $('host-id').dataset.auto='true';$('host-loader').dispatchEvent(new Event('change'));paintStudioArt();$('host-name').focus();
    });
  }
  $('edit-pack-contents').onclick=()=>{
    const event=state.events.find(e=>e.key===editing);if(!event)return;
    const currentArtwork=editImage||{thumbnail:event.thumbnail||null,preview:event.thumbnailPreview||null};
    const values={name:$('edit-event-name').value,id:event.id,description:$('edit-event-description').value,version:event.version,minecraft:event.minecraft,'loader-version':event.loader.version||'',server:$('edit-event-server').value,memory:$('edit-event-memory').value,loader:event.loader.type};
    action(async()=>{
      state=await api('beginEventEdit',event.key);
      editor.close();showStudio();
      if(![...$('host-memory').options].some(option=>option.value===values.memory))$('host-memory').add(new Option(values.memory+' GB',values.memory));
      for(const [field,value]of Object.entries(values))$('host-'+field).value=value;
      $('host-id').dataset.auto='false';studioImage=currentArtwork;paintStudioArt();$('host-loader').dispatchEvent(new Event('change'));toast(w('packHint'));
    });
  };
  function paintStudioArt(){if($('studio-artwork'))artwork($('studio-artwork'),studioImage,chosen=>{studioImage=chosen;});}
  function mountStudio() {
    if(!$('host-form')||$('studio-artwork'))return;
    studioImage={thumbnail:state.ownerDraft?.thumbnail||null,preview:state.ownerDraft?.thumbnailPreview||null};
    const art=document.createElement('div');art.id='studio-artwork';$('host-form').querySelector('.form-grid').after(art);paintStudioArt();
    const note=document.createElement('p');note.className='studio-start-hint';note.id='studio-start-hint';$('host-form').prepend(note);
    const fresh=button(w('newDraft'),newEvent);fresh.id='studio-new-event';$('host-view').querySelector('.subheading').after(fresh);
    if(!$('host-name').value.trim())$('host-id').dataset.auto='true';
    $('host-name').addEventListener('input',()=>{if($('host-id').dataset.auto==='true')$('host-id').value=$('host-name').value.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,64);});
    $('host-id').addEventListener('input',()=>{$('host-id').dataset.auto='false';});
  }
  function decorateCard(node,event) {
    if(event.thumbnailPreview){node.classList.add('custom-thumbnail-card');const image=node.querySelector('.card-art img');image.src=event.thumbnailPreview;image.alt=event.name;image.className='event-thumbnail';}
    if(state.canManageEvents){const actions=node.querySelector('.card-actions');actions.append(button(w('edit'),()=>openEdit(event),'event-edit'),button(w('remove'),()=>openDelete(event),'event-delete'));}
  }
  function decorateUpcoming(node,event) {if(state.canManageEvents){const actions=document.createElement('div');actions.className='card-actions';actions.append(button(w('remove'),()=>openDelete(event),'event-delete'));node.querySelector('.card-body').append(actions);}}
  function decorateFeatured(hero,event) {
    if(event.thumbnailPreview){hero.classList.add('has-event-thumbnail');const area=hero.querySelector('.arena-art');area.replaceChildren();const image=document.createElement('img');image.className='featured-event-thumbnail';image.src=event.thumbnailPreview;image.alt=event.name;area.append(image);}
    else hero.classList.remove('has-event-thumbnail');
    if(state.canManageEvents)hero.querySelector('.hero-actions').append(button(w('edit'),()=>openEdit(event)));
  }
  function emptyFeatured(){const hero=$('featured');hero.classList.remove('has-event-thumbnail');hero.replaceChildren();const content=document.createElement('div');content.className='hero-content';const heading=document.createElement('h2');heading.textContent=t('no_events');const hint=document.createElement('p');hint.textContent=t('no_events_description');content.append(heading,hint,button(t('add_event'),()=>$('add-dialog').showModal(),'button primary'));hero.append(content);}
  function renderTools(){
    if(!state.canManageEvents){$('create-event')?.remove();studioImage=undefined;if(editor.open)editor.close();if(deletion.open)deletion.close();return;}
    if(!$('create-event')){const create=button(w('create'),newEvent,'button primary');create.id='create-event';$('add-event').before(create);}
    $('create-event').textContent=w('create');mountStudio();
    if($('studio-start-hint'))$('studio-start-hint').textContent=w('newHint');
    if($('studio-new-event'))$('studio-new-event').textContent=w('newDraft');
    for(const kind of ['content','destination'])if($(kind+'-path')){$(kind+'-path').removeAttribute('data-i18n');$(kind+'-path').textContent=state.ownerFolders?.[kind]||t(kind==='content'?'content_hint':'export_hint');}
    paintStudioArt();translateEditor();
  }
  window.altEventsUI={render:renderTools,decorateCard,decorateUpcoming,decorateFeatured,emptyFeatured,studioArtwork:()=>({thumbnail:studioImage?.thumbnail||null,thumbnailPreview:studioImage?.preview||null})};
  render();
})();
