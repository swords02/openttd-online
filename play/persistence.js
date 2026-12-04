/* One owner for player storage. Loaded before the Emscripten game. */
(function () {
  'use strict';
  let ready;
  let tail = Promise.resolve();
  let ownsStorage = false;
  const NEVER = new Promise(() => {});
  const root = '/home/web_user/.openttd';
  const legacy = '/idb' + root;
  function report(error) {
    console.error('OpenTTD player storage:', error);
    const status = window.openttdMultiplayer && window.openttdMultiplayer.status;
    if (status) status('Player storage failed. Keep this tab open and allow site storage before leaving.');
  }
  function message(text) {
    if (window.Module && window.Module.setStatus) window.Module.setStatus(text);
    if (window.openttdMultiplayer) window.openttdMultiplayer.status(text);
  }
  // IDBFS holds an in-memory snapshot. Serializing calls within one tab is
  // insufficient: another tab can delete files which its snapshot never had.
  function ownStorage() {
    if (!navigator.locks) return Promise.reject(new Error('This browser cannot safely coordinate player storage. Use a current browser over HTTPS.'));
    return new Promise((resolve, reject) => {
      const warning = setTimeout(() => message('Another OpenTTD tab is using your player data. Close that game tab to continue here.'), 700);
      navigator.locks.request('openttd-player-files-v2', { mode: 'exclusive' }, () => {
        clearTimeout(warning);
        ownsStorage = true;
        resolve();
        return NEVER; // Released automatically when this document is destroyed.
      }).catch(error => { clearTimeout(warning); reject(error); });
    });
  }
  function openVault() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('openttd-player-identities-v2', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('identities');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
      request.onblocked = () => message('Close other OpenTTD tabs so player identity storage can open.');
    });
  }
  function vaultAccess(db, value) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction('identities', value === undefined ? 'readonly' : 'readwrite');
      const store = tx.objectStore('identities');
      const request = value === undefined ? store.get('state') : store.put(value, 'state');
      tx.oncomplete = () => resolve(value === undefined ? request.result : value);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error('Identity storage transaction aborted'));
    });
  }
  window.openttdInitStorage = function (FS, IDBFS) {
    if (ready) return ready;
    const sync = populate => new Promise((resolve, reject) => {
      FS.syncfs(populate, error => error ? reject(error) : resolve());
    });
    const exists = p => { try { FS.stat(p); return true; } catch (_) { return false; } };
    function migrate(src, dst) {
      if (!exists(src)) return;
      FS.mkdirTree(dst);
      for (const name of FS.readdir(src)) {
        if (name === '.' || name === '..') continue;
        const from = src + '/' + name, to = dst + '/' + name;
        if (FS.isDir(FS.stat(from).mode)) migrate(from, to);
        else if (!exists(to)) FS.writeFile(to, FS.readFile(from));
      }
    }
    ready = (async function () {
      await ownStorage();
      FS.mkdirTree(root);
      FS.mkdirTree('/idb');
      FS.mount(IDBFS, {}, root);
      FS.mount(IDBFS, {}, '/idb');
      await sync(true);
      // The live mount wins if both old stores have a copy. Never overwrite a
      // saved identity with an older mirror, or wipe saves during an update.
      migrate(legacy, root);
      const db = await openVault();
      const vault = await vaultAccess(db) || { active: null, entries: [] };
      function readIdentity(file) {
        if (!exists(file)) return null;
        const text = FS.readFile(file, { encoding: 'utf8' });
        const secret = text.match(/^\s*client_secret_key\s*=\s*"?([a-f0-9]{64})"?\s*$/im);
        const pub = text.match(/^\s*client_public_key\s*=\s*"?([a-f0-9]{64})"?\s*$/im);
        return secret && pub ? { secret: secret[1].toLowerCase(), publicKey: pub[1].toLowerCase() } : null;
      }
      function remember(identity, label) {
        if (!identity || vault.entries.some(entry => entry.publicKey === identity.publicKey)) return;
        vault.entries.push({ ...identity, label });
      }
      const liveIdentity = readIdentity(root + '/secrets.cfg');
      remember(liveIdentity, 'Saved player');
      remember(readIdentity(legacy + '/secrets.cfg'), 'Previous browser player');
      if (!vault.active && liveIdentity) vault.active = liveIdentity.publicKey;
      const active = vault.entries.find(entry => entry.publicKey === vault.active);
      if (active && (!liveIdentity || liveIdentity.publicKey !== active.publicKey)) {
        let config = exists(root + '/secrets.cfg') ? FS.readFile(root + '/secrets.cfg', { encoding: 'utf8' }) : '';
        config = config.replace(/^\s*client_(?:secret|public)_key\s*=.*(?:\r?\n|$)/gm, '');
        const keys = '\nclient_secret_key = ' + active.secret + '\nclient_public_key = ' + active.publicKey + '\n';
        if (/^\s*\[network\]\s*$/m.test(config)) config = config.replace(/^\s*\[network\][^\S\r\n]*$/m, '[network]' + keys);
        else config += '\n[network]' + keys;
        FS.writeFile(root + '/secrets.cfg', config);
      }
      await vaultAccess(db, vault);
      await sync(false);
      function recoverUI() {
        if (!window.openttdMultiplayer) return;
        const panel = document.getElementById('multiplayer-status');
        if (!panel) return;
        const signature = vault.active + ':' + vault.entries.map(entry => entry.publicKey).join(',');
        const previous = panel.querySelector('.identity-recovery');
        if (previous && previous.dataset.identities === signature) return;
        if (previous) previous.remove();
        const box = document.createElement('details');
        box.className = 'identity-recovery';
        box.dataset.identities = signature;
        const title = document.createElement('summary');
        title.textContent = 'Recover company access';
        box.appendChild(title);
        const explanation = document.createElement('p');
        explanation.textContent = 'Company access belongs to a saved player identity. A matching name does not restore access.';
        box.appendChild(explanation);
        if (vault.active) {
          const copy = document.createElement('button');
          copy.textContent = 'Copy public player ID for server admin';
          copy.onclick = async () => {
            try { await navigator.clipboard.writeText(vault.active); copy.textContent = 'Public player ID copied'; }
            catch (error) { report(error); }
          };
          box.appendChild(copy);
        }
        if (vault.entries.length > 1) {
          const select = document.createElement('select');
          select.setAttribute('aria-label', 'Saved player identity');
          for (const entry of vault.entries) {
            const option = document.createElement('option');
            option.value = entry.publicKey;
            option.textContent = entry.label + ' (' + entry.publicKey.slice(0, 10) + ')' + (entry.publicKey === vault.active ? ' — current' : '');
            select.appendChild(option);
          }
          select.value = vault.active;
          box.appendChild(select);
          const restore = document.createElement('button');
          restore.textContent = 'Use selected player and reload';
          restore.onclick = async () => {
            restore.disabled = true;
            try {
              await window.openttdPersist();
              vault.active = select.value;
              await vaultAccess(db, vault);
              location.reload();
            } catch (error) { report(error); restore.disabled = false; }
          };
          box.appendChild(restore);
        } else {
          const text = document.createElement('p');
          text.textContent = 'No other saved player was found on this browser. Ask a company member or server administrator to authorize your current player. Do not clear site data.';
          box.appendChild(text);
        }
        panel.appendChild(box);
      }
      window.openttdPersist = function () {
        const next = tail.catch(() => {}).then(async () => {
          if (!ownsStorage) throw new Error('Player storage is not owned by this tab');
          const identity = readIdentity(root + '/secrets.cfg');
          remember(identity, 'Saved player');
          if (!vault.active && identity) vault.active = identity.publicKey;
          await vaultAccess(db, vault);
          await sync(false);
          recoverUI();
        });
        tail = next;
        next.catch(report);
        return next;
      };
      function flush() { window.openttdPersist().catch(() => {}); }
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') flush();
      });
      window.addEventListener('pagehide', flush);
      setInterval(flush, 10000);
      recoverUI();
    })();
    ready.catch(report);
    return ready;
  };
})();
