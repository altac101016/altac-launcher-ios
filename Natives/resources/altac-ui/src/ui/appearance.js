(() => {
  const key='altac-appearance-v1';
  const defaults={mode:'regular',artwork:'original',accent:'#c4ef57',background:'#101018',panel:'#1d1d25',text:'#eeeeee',dim:45,blur:0,image:'',opacity:92,density:'comfortable',roundness:14};
  const presets={cabin:{accent:'#e6cd94',background:'#101b1d',panel:'#19282c',text:'#fff8e8'},ocean:{accent:'#6ad9e8',background:'#101922',panel:'#182a38',text:'#eefaff'},amethyst:{accent:'#c4a0fa',background:'#171321',panel:'#292139',text:'#faf5ff'},slate:{accent:'#e0e6ec',background:'#13171b',panel:'#232a32',text:'#f6f8fa'}};
  function validate(raw){
    const p={...defaults};if(!raw||typeof raw!=='object'||Array.isArray(raw))return p;
    p.mode=raw.mode==='custom'?'custom':'regular';p.artwork=raw.artwork==='muted'?'muted':'original';
    for(const name of ['accent','background','panel','text'])if(/^#[\da-f]{6}$/i.test(raw[name]))p[name]=raw[name];
    for(const [name,min,max]of [['dim',0,90],['blur',0,20],['opacity',35,100],['roundness',0,24]])if(Number.isFinite(raw[name]))p[name]=Math.max(min,Math.min(max,raw[name]));
    if(raw.density==='compact')p.density='compact';
    if(typeof raw.image==='string'&&raw.image.length<3000000&&/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(raw.image))p.image=raw.image;
    return p;
  }
  let preferences={...defaults};try{preferences=validate(JSON.parse(localStorage.getItem(key)));}catch{}
  const words={title:['Appearance','Apariencia'],note:['Pick a preset or create your own look. Changes save on this computer.','Elige un diseño o crea el tuyo. Los cambios se guardan en este equipo.'],mode:['Color mode','Modo de color'],regular:['Default colors','Colores predeterminados'],custom:['Custom theme','Tema personalizado'],artwork:['Instance artwork','Imágenes de las instancias'],original:['Full color','A color'],muted:['Grayscale','Escala de grises'],cabin:['Cabin','Cabaña'],ocean:['Ocean','Océano'],amethyst:['Amethyst','Amatista'],slate:['Slate','Pizarra'],accent:['Accent','Acento'],background:['Background','Fondo'],panel:['Panels','Paneles'],text:['Text','Texto'],dim:['Background dimming','Oscurecer el fondo'],blur:['Background blur','Desenfoque del fondo'],opacity:['Panel opacity','Opacidad de paneles'],roundness:['Rounded corners','Esquinas redondeadas'],density:['Library layout','Diseño de biblioteca'],comfortable:['Comfortable','Espacioso'],compact:['Compact','Compacto'],picture:['Background image or GIF','Imagen o GIF de fondo'],pictureHint:['PNG, JPG or WebP up to 20 MB; animated GIF up to 2 MB.','PNG, JPG o WebP de hasta 20 MB; GIF animado de hasta 2 MB.'],remove:['Remove background','Quitar fondo'],reset:['Reset appearance','Restablecer apariencia'],export:['Export theme','Exportar tema'],import:['Import theme','Importar tema'],saved:['Appearance saved.','Apariencia guardada.'],failed:['Could not save this theme. Try a smaller background.','No se pudo guardar este tema. Prueba un fondo más pequeño.'],invalid:['Choose a valid Altac theme file.','Elige un archivo de tema de Altac válido.']};
  let lang=document.documentElement.lang==='es'?'es':'en';const w=k=>words[k][lang==='es'?1:0];
  const panel=document.createElement('section');panel.id='appearance-settings';panel.className='panel';document.getElementById('settings-form').after(panel);
  function status(text){panel.querySelector('#appearance-status').textContent=text;}
  function apply(){
    const root=document.documentElement;root.classList.toggle('custom-appearance',preferences.mode==='custom');root.dataset.artworkColors=preferences.artwork;root.dataset.density=preferences.density;
    for(const name of ['accent','background','panel','text'])root.style.setProperty('--custom-'+name,preferences[name]);
    root.style.setProperty('--custom-muted',preferences.text+'b8');root.style.setProperty('--custom-border',preferences.text+'30');
    const rgb=preferences.accent.slice(1).match(/../g).map(n=>parseInt(n,16));root.style.setProperty('--custom-on-accent',rgb[0]*.299+rgb[1]*.587+rgb[2]*.114>150?'#111111':'#ffffff');
    root.style.setProperty('--custom-image',preferences.image?'url("'+preferences.image+'")':'none');
    root.style.setProperty('--custom-dim',preferences.dim/100);root.style.setProperty('--custom-blur',preferences.blur+'px');root.style.setProperty('--custom-opacity',preferences.opacity+'%');root.style.setProperty('--custom-radius',preferences.roundness+'px');
  }
  function save(){try{localStorage.setItem(key,JSON.stringify(preferences));status(w('saved'));}catch{status(w('failed'));}}
  function change(name,value){preferences[name]=value;apply();save();}
  function select(name,values){const label=document.createElement('label');label.textContent=w(name);const input=document.createElement('select');input.id='appearance-'+name;for(const [value,title]of values){const option=document.createElement('option');option.value=value;option.textContent=w(title);input.append(option);}input.value=preferences[name];input.onchange=()=>{change(name,input.value);if(name==='mode')paint();};label.append(input);return label;}
  function button(text,id,fn){const b=document.createElement('button');b.type='button';b.className='button outline';b.id=id;b.textContent=text;b.onclick=fn;return b;}
  function paint(){
    panel.replaceChildren();const title=document.createElement('h3');title.textContent=w('title');const note=document.createElement('p');note.className='appearance-note';note.textContent=w('note');panel.append(title,note);
    const choices=document.createElement('div');choices.className='theme-presets';
    for(const [name,preset]of Object.entries(presets)){const b=button(w(name),'theme-'+name,()=>{preferences={...preferences,...preset,mode:'custom'};apply();paint();save();});b.style.setProperty('--swatch',preset.accent);choices.append(b);}panel.append(choices);
    const grid=document.createElement('div');grid.className='appearance-grid';grid.append(select('mode',[['regular','regular'],['custom','custom']]),select('artwork',[['original','original'],['muted','muted']]),select('density',[['comfortable','comfortable'],['compact','compact']]));
    for(const [name,type,min,max]of [['accent','color'],['background','color'],['panel','color'],['text','color'],['dim','range',0,90],['blur','range',0,20],['opacity','range',35,100],['roundness','range',0,24]]){
      const label=document.createElement('label'),caption=document.createElement('span'),input=document.createElement('input');caption.textContent=w(name);input.type=type;input.id='appearance-'+name;input.value=preferences[name];if(type==='range'){input.min=min;input.max=max;}input.disabled=preferences.mode!=='custom';label.hidden=preferences.mode!=='custom';input.oninput=()=>change(name,type==='range'?Number(input.value):input.value);label.append(caption,input);grid.append(label);
    }panel.append(grid);
    const imageLabel=document.createElement('label');imageLabel.textContent=w('picture');const image=document.createElement('input');image.type='file';image.id='appearance-image';image.accept='image/png,image/jpeg,image/webp,image/gif';imageLabel.append(image);panel.append(imageLabel);
    const hint=document.createElement('p');hint.className='appearance-note';hint.textContent=w('pictureHint');panel.append(hint);
    image.onchange=async()=>{
      const file=image.files[0];if(!file)return;
      if(!['image/png','image/jpeg','image/webp','image/gif'].includes(file.type)||file.size>(file.type==='image/gif'?2000000:20000000)){status(w('pictureHint'));return;}
      try{if(file.type==='image/gif'){preferences.image=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file);});}
        else{const bitmap=await createImageBitmap(file),scale=Math.min(1,1920/bitmap.width,1080/bitmap.height),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();preferences.image=canvas.toDataURL('image/jpeg',.85);}
        preferences.mode='custom';apply();paint();save();
      }catch{status(w('failed'));}
    };
    const actions=document.createElement('div');actions.className='appearance-actions';
    const themeFile=document.createElement('input');themeFile.type='file';themeFile.accept='.json,application/json';themeFile.hidden=true;
    actions.append(button(w('remove'),'appearance-remove',()=>{preferences.image='';apply();save();}),button(w('reset'),'appearance-reset',()=>{preferences={...defaults};apply();paint();save();}),button(w('export'),'appearance-export',()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({schema:1,appearance:preferences},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='altac-theme.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}),button(w('import'),'appearance-import',()=>themeFile.click()));
    themeFile.onchange=async()=>{try{const file=themeFile.files[0];if(!file||file.size>3000000)throw Error();const data=JSON.parse(await file.text());if(data.schema!==1||!data.appearance||typeof data.appearance!=='object')throw Error();preferences=validate(data.appearance);apply();paint();save();}catch{status(w('invalid'));}};
    panel.append(actions,themeFile);const output=document.createElement('p');output.id='appearance-status';output.className='appearance-note';output.setAttribute('role','status');panel.append(output);
  }
  new MutationObserver(()=>{const next=document.documentElement.lang==='es'?'es':'en';if(next!==lang){lang=next;paint();}}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  apply();paint();
})();
