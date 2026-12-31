// Altac Launcher for Android: gives the desktop launcher page (copied from alt-launcher/src/ui) the same
// window.alt API that the PC app's preload.cjs provides. Events come from events-data.js (built from the
// desktop .altpack files). Starting the game is done by the app through window.AltacAndroid.
// The iPhone app defines the same window.AltacAndroid, but its answers are promises, so results are awaited.
(() => {
  'use strict';
  const native = window.AltacAndroid || null;
  const events = Array.isArray(window.ALTAC_EVENTS) ? window.ALTAC_EVENTS : [];
  const KEY = 'altac-mobile-launcher';
  const VERSION = native ? String(native.version()) : '1.0.0-beta';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { return {}; } };
  const save = value => localStorage.setItem(KEY, JSON.stringify(value));
  const ok = data => ({ ok: true, data });
  const fail = error => ({ ok: false, error: String(error?.message || error || 'The operation could not be completed.').slice(0, 1000) });
  const progress = new Set();
  const report = value => progress.forEach(callback => { try { callback(value); } catch {} });
  window.altacAndroidProgress = report; // called by the app while preparing a game
  let running = false;
  // Slow calls (network) answer later through altacAndroidReply(id, json).
  const pending = new Map(); let sequence = 0;
  window.altacAndroidReply = (id, json) => { const resolve = pending.get(id); pending.delete(id); resolve?.(json); };
  const later = (method, ...args) => new Promise(resolve => { const id = ++sequence; pending.set(id, resolve); native[method](id, ...args); });

  function state() {
    const stored = load();
    return {
      events: events.map(event => ({ ...event })),
      upcoming: [],
      settings: { language: stored.language || ((navigator.language || '').toLowerCase().startsWith('es') ? 'es' : 'en'), memory: stored.memory || 0, catalog: '' },
      account: stored.guest || null,
      busy: false,
      gameRunning: running,
      canManageEvents: false
    };
  }

  function randomName() {
    const words = ['Swift', 'Lucky', 'Pixel', 'Brave', 'Sneaky', 'Cosmic', 'Frosty', 'Turbo'];
    const animals = ['Fox', 'Wolf', 'Pig', 'Panda', 'Otter', 'Hawk', 'Bear', 'Cat'];
    const pick = list => list[Math.floor(Math.random() * list.length)];
    return pick(words) + pick(animals) + Math.floor(100 + Math.random() * 900);
  }

  // Skins: kept in the page as a data URL, handed to the app right before the game starts.
  const PNG = 'data:image/png;base64,';
  function checkSkin(texture) {
    if (typeof texture !== 'string' || !texture.startsWith(PNG) || texture.length > 1400000) throw new Error('Choose a PNG skin under 1 MB. / Elige una skin PNG de menos de 1 MB.');
    let head; try { head = atob(texture.slice(PNG.length, PNG.length + 32)); } catch { head = ''; }
    const number = at => [0, 1, 2, 3].reduce((sum, i) => sum * 256 + head.charCodeAt(at + i), 0);
    if (!head.startsWith('\x89PNG\r\n\x1a\n')) throw new Error('That is not a PNG. / Eso no es un PNG.');
    if (number(16) !== 64 || ![32, 64].includes(number(20))) throw new Error('A skin is 64 × 64 or 64 × 32. / Una skin mide 64 × 64 o 64 × 32.');
    return texture;
  }
  const readable = texture => new Promise((resolve, reject) => {
    const image = new Image(); image.onload = () => resolve(texture); image.onerror = () => reject(new Error('Broken picture. / Imagen dañada.')); image.src = texture;
  });
  function keepSkin(name, skin) {
    const stored = load();
    if (stored.guest?.name !== name) return;
    stored.guest.skin = skin;
    try { save(stored); } catch { throw new Error('No space to save the skin. / No hay espacio para guardar la skin.'); }
  }
  // The skin of the Minecraft account with this name; null when there is no such account. Throws without internet.
  async function usernameSkin(name) {
    if (!native?.usernameSkin) return null;
    const answer = JSON.parse(await later('usernameSkin', name));
    if (answer.error) throw new Error(answer.error);
    return answer.found ? { texture: checkSkin(PNG + answer.png), model: answer.model === 'slim' ? 'slim' : 'default', custom: false, updated: Date.now(), stale: false } : null;
  }
  // Opens the phone's file picker. Null when the player goes back without choosing.
  const pickSkin = () => new Promise((resolve, reject) => {
    const input = document.createElement('input'); input.type = 'file'; input.accept = 'image/png'; input.hidden = true;
    let done = false, timer;
    const end = (call, value) => { if (done) return; done = true; clearTimeout(timer); removeEventListener('focus', back); document.removeEventListener('visibilitychange', back); input.remove(); call(value); };
    // Older phones never say that the picker was closed: being back here for a while without a file means that.
    const back = () => { if (document.hidden) return; clearTimeout(timer); timer = setTimeout(() => { if (!input.files.length) end(resolve, null); }, 2500); };
    input.addEventListener('cancel', () => end(resolve, null));
    input.addEventListener('change', () => {
      const file = input.files[0];
      if (!file) return end(resolve, null);
      if (file.size > 1024 * 1024) return end(reject, new Error('Skin must be under 1 MB. / La skin debe pesar menos de 1 MB.'));
      const reader = new FileReader();
      reader.onload = () => end(resolve, PNG + String(reader.result).split(',')[1]);
      reader.onerror = () => end(reject, new Error('Could not read that file. / No se pudo leer ese archivo.'));
      reader.readAsDataURL(file);
    });
    addEventListener('focus', back); document.addEventListener('visibilitychange', back);
    document.body.append(input); input.click();
  });

  const api = {
    // Same steps as "skin" in the PC launcher (alt-launcher/src/main.cjs).
    async skin(mode, model, texture) {
      try {
        const guest = load().guest;
        if (!guest) throw new Error('Choose a username first. / Elige primero un nombre.');
        if (!['default', 'slim'].includes(model)) throw new Error('Invalid skin option.');
        if (mode === 'preview') {
          const picked = await pickSkin();
          return ok(picked ? { ...state(), draftSkin: { texture: await readable(checkSkin(picked)), model } } : state());
        }
        if (mode === 'previewReset') return ok({ ...state(), draftSkin: await usernameSkin(guest.name) });
        if (mode === 'refresh') {
          if (!guest.skin?.custom) {
            const skin = await usernameSkin(guest.name);
            if (!skin) throw new Error('No Minecraft account has this name. Choose a PNG. / Ninguna cuenta tiene este nombre. Elige un PNG.');
            keepSkin(guest.name, { ...skin, ...(guest.skin?.modelOverride && { model: guest.skin.modelOverride, modelOverride: guest.skin.modelOverride }) });
          }
        } else if (mode === 'reset') {
          keepSkin(guest.name, texture ? { ...(await usernameSkin(guest.name)), model, modelOverride: model } : null);
        } else if (mode === 'apply') {
          await readable(checkSkin(texture));
          const own = guest.skin?.texture === texture && !guest.skin.custom;
          keepSkin(guest.name, { texture, model, custom: !own, modelOverride: own ? model : undefined, updated: Date.now(), stale: false });
        } else throw new Error('Invalid skin option.');
        return ok(state());
      } catch (error) { return fail(error); }
    },
    async state() { return ok(state()); },
    async refresh() { return ok(state()); },
    async guest(name) {
      try {
        let value = String(name ?? '').trim();
        if (!value) value = randomName();
        if (!/^[A-Za-z0-9_]{3,16}$/.test(value)) throw new Error('Use 3–16 letters, numbers, or underscores. / Usa 3–16 letras, números o guiones bajos.');
        if (value.toLowerCase() === 'altac101016') throw new Error('That username is reserved. / Ese nombre está reservado.');
        const stored = load();
        // The same name keeps its skin; a new name starts with the skin of that Minecraft account, if there is one.
        if (stored.guest?.name === value && stored.guest.skin) return ok(state());
        stored.guest = { name: value, type: 'guest', skin: null }; save(stored);
        try { keepSkin(value, await usernameSkin(value)); } catch { /* no internet: the server still looks the name up */ }
        return ok(state());
      } catch (error) { return fail(error); }
    },
    async settings(settings) {
      try {
        if (!['en', 'es'].includes(settings?.language)) throw new Error('Unsupported language.');
        const memory = Number(settings.memory);
        if (!Number.isInteger(memory) || memory < 0 || memory > 32 || memory === 1) throw new Error('Invalid memory setting.');
        const stored = load(); stored.language = settings.language; stored.memory = memory; save(stored);
        return ok(state());
      } catch (error) { return fail(error); }
    },
    async play(key, mode = 'event') {
      try {
        const event = events.find(item => item.key === key);
        if (!event) throw new Error('Event not found.');
        if (event.comingSoon) throw new Error('Coming soon. This event cannot be played yet. / Próximamente. Este evento todavía no se puede jugar.');
        if (mode !== 'event') throw new Error('Only available on the PC launcher.');
        const stored = load();
        if (!stored.guest) throw new Error('Choose your guest username, then press Play.');
        if (!native) throw new Error('Open the Altac Launcher app to play.');
        if (native.setSkin) {
          let skin = stored.guest.skin;
          if (!skin?.custom) try {
            const fresh = await usernameSkin(stored.guest.name);
            skin = fresh && { ...fresh, ...(skin?.modelOverride && { model: skin.modelOverride, modelOverride: skin.modelOverride }) };
            keepSkin(stored.guest.name, skin);
          } catch { /* no internet: the skin from last time */ }
          const problem = await native.setSkin(key, stored.guest.name, skin?.model || 'default', skin?.texture ? skin.texture.slice(PNG.length) : '');
          if (problem) throw new Error(problem);
        }
        const error = await native.play(key, stored.guest.name, Number(stored.memory || 0));
        if (error) throw new Error(error);
        running = true;
        return ok(state());
      } catch (error) { return fail(error); }
    },
    async prepare(key) {
      try {
        const event = events.find(item => item.key === key);
        if (!event || event.comingSoon) throw new Error('Coming soon. This event cannot be played yet.');
        if (native) { const error = await native.prepare(key); if (error) throw new Error(error); }
        return ok(state());
      } catch (error) { return fail(error); }
    },
    async openEvent(key) {
      try { if (!native) throw new Error('Open the Altac Launcher app.'); const error = await native.openFolder(key); if (error) throw new Error(error); return ok(null); }
      catch (error) { return fail(error); }
    },
    async checkUpdates() {
      if (!native) return ok({ available: false, currentVersion: VERSION });
      try {
        const info = JSON.parse(await later('checkUpdate'));
        if (info.error) throw new Error(info.error);
        return ok({ available: !!info.available, version: info.version, currentVersion: info.currentVersion || VERSION });
      } catch (error) { return fail(error); }
    },
    async installUpdate() {
      if (!native) return fail('Open the Altac Launcher app.');
      native.openDownloadPage();
      return ok(null);
    },
    async discordActivity() { return fail('Discord is only on the PC launcher.'); },
    async discordSettings() { return fail('Discord is only on the PC launcher.'); },
    onProgress(callback) { progress.add(callback); return () => progress.delete(callback); },
    onDiscord() { return () => {}; },
    onLauncherShown(callback) { setTimeout(callback, 0); return () => {}; }
  };
  window.alt = new Proxy(api, {
    get(target, name) {
      if (name in target) return target[name];
      return async () => fail('This option is only on the PC launcher. / Esta opción solo está en el launcher de PC.');
    }
  });
  window.altacAndroidGameClosed = () => { running = false; report({ phase: 'idle', message: '' }); };
  document.documentElement.classList.add('altac-android');

  // Phone-only settings (touch controls, graphics), in the same panel style as the other settings.
  function addPhonePanel() {
    const view = document.getElementById('settings-view');
    if (!view || document.getElementById('altac-phone-settings')) return;
    const es = () => (load().language || state().settings.language) === 'es';
    const panel = document.createElement('div'); panel.className = 'panel'; panel.id = 'altac-phone-settings';
    const title = document.createElement('h3');
    const text = document.createElement('p');
    const actions = document.createElement('div'); actions.className = 'card-actions';
    const controls = document.createElement('button'); controls.type = 'button'; controls.className = 'button outline';
    const game = document.createElement('button'); game.type = 'button'; game.className = 'button outline';
    const paint = () => {
      title.textContent = es() ? 'Ajustes del móvil' : 'Phone settings';
      text.textContent = es() ? 'Controles táctiles, gráficos y rendimiento de Minecraft en este móvil.' : 'Touch controls, graphics, and Minecraft performance on this phone.';
      controls.textContent = es() ? 'Editar controles' : 'Edit touch controls';
      game.textContent = es() ? 'Gráficos y rendimiento' : 'Graphics and performance';
    };
    controls.onclick = () => native?.openControls();
    game.onclick = () => native?.openGameSettings();
    actions.append(controls, game); panel.append(title, text, actions);
    const tip = view.querySelector('.tip');
    view.insertBefore(panel, tip || null);
    paint();
    document.getElementById('language')?.addEventListener('change', () => setTimeout(paint, 0));
  }
  // The profile card opens the skin screen, as on the PC. Without a username yet, or in an app too old for skins, it asks for the name.
  const noSkins = () => !load().guest || (native && !native.setSkin);
  document.addEventListener('click', event => {
    if (!noSkins() || !event.target.closest?.('.account[role="button"]')) return;
    event.preventDefault(); event.stopImmediatePropagation();
    document.getElementById('login')?.click();
  }, true);
  document.addEventListener('keydown', event => {
    if (noSkins() && (event.key === 'Enter' || event.key === ' ') && event.target.closest?.('.account[role="button"]')) {
      event.preventDefault(); event.stopImmediatePropagation(); document.getElementById('login')?.click();
    }
  }, true);

  // "Export theme" downloads a file; on the phone the app asks where to save it.
  const blobs = new Map();
  const createObjectURL = URL.createObjectURL.bind(URL);
  URL.createObjectURL = object => { const url = createObjectURL(object); if (object instanceof Blob) blobs.set(url, object); return url; };
  const anchorClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    const blob = blobs.get(this.href);
    if (native && this.download && blob) { blob.text().then(text => native.saveText(this.download, text)); return; }
    return anchorClick.call(this);
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addPhonePanel, { once: true });
  else addPhonePanel();
})();
