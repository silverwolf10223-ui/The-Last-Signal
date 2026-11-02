/* NightFall portable save transfer: game saves, character identity and story memory. */
(function () {
  'use strict';
  const TYPE = 'nightfall-complete-save-transfer';
  const VERSION = 1;
  const MAX_BACKUP = 7_300_000; // Android's export bridge caps content at 8 million UTF-16 units.
  const DB = 'nightfall-story-memory';
  const STORE = 'events';
  const INDEX_KEY = 'tls_save_slots_v3';
  const SLOT_PREFIX = 'tls_save_slot_v3:';
  const EXACT = new Set([
    INDEX_KEY, 'lastSignalCustomWorldsV1', 'tls_player_profile_v1',
    'nightfall_player_character_v1', 'nightfall_cast_bible_v1',
    'tls_v26_data', 'tls_age', 'tls_legacy_migrated_v3'
  ]);
  const allowedKey = k => EXACT.has(k) || k.startsWith(SLOT_PREFIX) ||
    k.startsWith('lastSignalSaveV2:') ||
    (/^(?:nightfall_|nf_|tls_)/.test(k) &&
      !/(?:api.?key|secret|auth|token|password|credential|access.?code|session|bearer)/i.test(k));

  function status(message, bad) {
    const n = document.getElementById('saveMessage');
    if (n) { n.textContent = message; n.style.color = bad ? '#ff9d99' : ''; }
    console[bad ? 'error' : 'info']('NightFall backup:', message);
  }
  async function saveActiveRun() {
    try {
      if (typeof window.saveProgress === 'function') window.saveProgress();
      if (window.NightFallMemory?.capture && typeof selected !== 'undefined' &&
          typeof state !== 'undefined' && typeof activeSlotId !== 'undefined' && activeSlotId) {
        await window.NightFallMemory.capture(selected, state, activeSlotId);
      }
    }
    catch (e) { console.warn('NightFall backup could not force a save', e); }
  }
  function storeSnapshot() {
    const entries = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && allowedKey(k)) entries[k] = localStorage.getItem(k);
    }
    return entries;
  }
  function openMemory() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) return reject(Error('Story memory storage is unavailable'));
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE)) {
          const store = db.createObjectStore(STORE, {keyPath: 'id'});
          store.createIndex('run', 'run', {unique: false});
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || Error('Cannot open story memory'));
      req.onblocked = () => reject(Error('Story memory is busy; close other NightFall windows'));
    });
  }
  async function readMemory() {
    const db = await openMemory();
    try {
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, 'readonly');
        const request = tx.objectStore(STORE).getAll();
        request.onsuccess = () => resolve(request.result || []);
        request.onerror = () => reject(request.error || Error('Cannot read story memory'));
        tx.onabort = () => reject(tx.error || Error('Story memory read was interrupted'));
      });
    } finally { db.close(); }
  }
  async function restoreMemory(rows, runMap) {
    if (!rows.length) return;
    const db = await openMemory();
    try {
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, 'readwrite');
        const store = tx.objectStore(STORE);
        for (const original of rows) {
          const row = {...original};
          if (runMap[row.run]) {
            const oldRun = row.run;
            row.run = runMap[oldRun];
            if (row.id.startsWith(oldRun + ':')) row.id = row.run + row.id.slice(oldRun.length);
          }
          store.put(row);
        }
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error || Error('Cannot restore story memory'));
        tx.onabort = () => reject(tx.error || Error('Story memory restoration was interrupted'));
      });
    } finally { db.close(); }
  }
  async function hash(str) {
    if (!crypto || !crypto.subtle) throw Error('Secure backup verification is not available on this device');
    const bytes = new TextEncoder().encode(str);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
  }
  function slotRows(raw) {
    try { const value = JSON.parse(raw || '[]'); return Array.isArray(value) ? value : []; }
    catch (_) { return []; }
  }
  async function makeBackup() {
    await saveActiveRun();
    const entries = storeSnapshot();
    const memory = await readMemory();
    const data = {type: TYPE, version: VERSION, exportedAt: new Date().toISOString(),
      entries, memory, counts: {slots: slotRows(entries[INDEX_KEY]).length, memory: memory.length}};
    const checksum = await hash(JSON.stringify(data));
    return JSON.stringify({...data, sha256: checksum});
  }
  function downloadJson(contents) {
    const name = 'NightFall-Saves-' + new Date().toISOString().slice(0, 10) + '.json';
    if (window.TLSNative && typeof window.TLSNative.exportBackup === 'function') {
      window.TLSNative.exportBackup(name, contents);
      status('Backup requested. Open Android Downloads and confirm ' + name + ' exists BEFORE uninstalling.');
    } else {
      const url = URL.createObjectURL(new Blob([contents], {type: 'application/json'}));
      const a = document.createElement('a');
      a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      status('Backup downloaded. Verify it with Check backup BEFORE uninstalling.');
    }
  }
  async function exportAll() {
    try {
      status('Collecting saved adventures and long-term memories…');
      const contents = await makeBackup();
      if (contents.length > MAX_BACKUP) throw Error('Backup exceeds the Android export limit (' +
        Math.round(contents.length / 1e6) + ' MB). Keep NightFall installed; do not uninstall.');
      downloadJson(contents);
    } catch (e) { status('Export failed: ' + e.message + '. Do not uninstall NightFall.', true); }
  }
  async function verifyFile(file) {
    if (!file) throw Error('Choose your NightFall backup JSON file');
    if (file.size > 12_000_000) throw Error('Backup is unexpectedly large');
    const obj = JSON.parse(await file.text());
    // The original APK exported a v3 JSON backup without IndexedDB memories.
    // Keep its saved adventures importable instead of treating them as invalid.
    if (obj && obj.type === 'the-last-signal-backup' && obj.version === 3 &&
        Array.isArray(obj.saves) && Array.isArray(obj.worlds)) {
      if (obj.saves.length > 300 || obj.worlds.length > 100)
        throw Error('Legacy backup contains too many saves or worlds');
      return {...obj, legacy: true, counts: {slots: obj.saves.length, memory: 0}};
    }
    if (!obj || obj.type !== TYPE || obj.version !== VERSION ||
        !obj.entries || typeof obj.entries !== 'object' || Array.isArray(obj.entries) ||
        !Array.isArray(obj.memory) || !obj.counts || !/^[a-f0-9]{64}$/.test(obj.sha256 || '')) {
      throw Error('Not a complete NightFall save-transfer backup. Choose the new exported file.');
    }
    const {sha256, ...unsigned} = obj;
    if (await hash(JSON.stringify(unsigned)) !== sha256) throw Error('Backup checksum mismatch; file may be damaged');
    if (obj.memory.length !== obj.counts.memory ||
        slotRows(obj.entries[INDEX_KEY]).length !== obj.counts.slots)
      throw Error('Backup counts do not match');
    if (Object.keys(obj.entries).length > 1000 || obj.memory.length > 50000) throw Error('Backup has too many records');
    for (const [k, v] of Object.entries(obj.entries)) {
      if (!allowedKey(k) || typeof v !== 'string') throw Error('Backup contains an invalid setting');
    }
    for (const row of obj.memory) {
      if (!row || typeof row.id !== 'string' || !row.id ||
          typeof row.run !== 'string' || !row.run) throw Error('Backup contains an invalid memory record');
    }
    return obj;
  }
  function combineCustomWorlds(existing, incoming) {
    try {
      const output = new Map();
      for (const w of [...JSON.parse(existing || '[]'), ...JSON.parse(incoming || '[]')]) {
        if (w && typeof w.id === 'string' && w.id.startsWith('custom-')) output.set(w.id, w);
      }
      return JSON.stringify([...output.values()]);
    } catch (_) { return incoming; }
  }
  function prepareRestore(entries) {
    const merged = {...entries};
    const currentRows = slotRows(localStorage.getItem(INDEX_KEY));
    const restoredRows = slotRows(entries[INDEX_KEY]);
    const ids = new Set(currentRows.map(x => x.id));
    const runMap = {};
    const now = Date.now().toString(36);
    const imported = [];
    for (const original of restoredRows) {
      if (!original || typeof original.id !== 'string' || !original.id ||
          typeof original.worldId !== 'string') continue;
      const oldId = original.id;
      const raw = entries[SLOT_PREFIX + oldId];
      if (!raw) continue;
      let slot;
      try { slot = JSON.parse(raw); } catch (_) { continue; }
      if (!slot || !slot.state || slot.worldId !== original.worldId) continue;
      let id = oldId;
      if (ids.has(id) || localStorage.getItem(SLOT_PREFIX + id) !== null) {
        let n = imported.length;
        do { id = 'restored-' + now + '-' + (n++); }
        while (ids.has(id) || localStorage.getItem(SLOT_PREFIX + id) !== null);
      }
      ids.add(id);
      if (id !== oldId) {
        delete merged[SLOT_PREFIX + oldId];
        runMap[oldId] = id;
      }
      merged[SLOT_PREFIX + id] = JSON.stringify({...slot, id});
      imported.push({...original, id});
    }
    merged[INDEX_KEY] = JSON.stringify([...imported, ...currentRows]);
    if (entries.lastSignalCustomWorldsV1) merged.lastSignalCustomWorldsV1 =
      combineCustomWorlds(localStorage.getItem('lastSignalCustomWorldsV1'), entries.lastSignalCustomWorldsV1);
    // Retain an existing character/profile when the backup didn't contain one.
    return {merged, runMap, imported: imported.length};
  }
  async function transferFile(file, verifyOnly) {
    try {
      status('Checking backup integrity…');
      const obj = await verifyFile(file);
      if (verifyOnly) {
        status('Verified: ' + obj.counts.slots + ' saved adventures and ' +
          obj.counts.memory + ' memory events' +
          (obj.legacy ? ' (older save format; separate story memory is not included)' : '') +
          '. Keep this JSON in Downloads before reinstalling.');
        return;
      }
      if (obj.legacy) {
        if (typeof window.importBackup !== 'function') throw Error('Older save importer is unavailable in this build');
        const existing = slotRows(localStorage.getItem(INDEX_KEY)).length;
        await window.importBackup(file);
        const after = slotRows(localStorage.getItem(INDEX_KEY)).length;
        if (obj.saves.length && after <= existing) throw Error('Older save importer did not add any adventures');
        status('Restored ' + Math.max(0, after - existing) +
          ' adventures from your older backup. Long-term memories were not included in that file.');
        return;
      }
      const plan = prepareRestore(obj.entries);
      if (!confirm('Restore ' + plan.imported + ' saved adventures and ' + obj.counts.memory +
        ' memory events? Existing save slots will be kept. Character/profile settings from the backup will be restored.')) {
        status('Restore cancelled; existing saves were not changed.'); return;
      }
      // Commit after validation; keep previous values for rollback on quota or write errors.
      const before = {};
      const changed = [];
      try {
        for (const [key, value] of Object.entries(plan.merged)) {
          before[key] = localStorage.getItem(key);
          localStorage.setItem(key, value);
          changed.push(key);
        }
      } catch (e) {
        for (const key of changed.reverse()) {
          try { if (before[key] === null) localStorage.removeItem(key); else localStorage.setItem(key, before[key]); }
          catch (_) {}
        }
        throw Error('Device storage is full. Save slots were not intentionally replaced: ' + e.message);
      }
      await restoreMemory(obj.memory, plan.runMap);
      status('Restored ' + plan.imported + ' adventures and ' + obj.counts.memory +
        ' memory events. Reloading NightFall…');
      setTimeout(() => location.reload(), 1000);
    } catch (e) { status('Backup problem: ' + e.message + '. Original installed saves were not deleted.', true); }
  }
  function addFilePicker(parent, description, verifyOnly) {
    const wrap = document.createElement('label');
    wrap.style.cssText = 'display:block;width:100%;font-size:13px;line-height:1.4;margin:8px 0;color:#d8e4ff';
    wrap.textContent = description;
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    // An actual visible file control is needed on older Android WebViews.
    // Some reject programmatic clicks on dynamically-created hidden inputs.
    input.style.cssText = 'display:block;box-sizing:border-box;width:100%;margin-top:5px;padding:8px;' +
      'border:1px solid #7486c3;border-radius:8px;background:#101a32;color:#f3f4ff';
    input.addEventListener('change', async () => {
      if (input.files && input.files[0]) await transferFile(input.files[0], verifyOnly);
      input.value = '';
    });
    wrap.appendChild(input);
    parent.appendChild(wrap);
    return input;
  }
  function addButton(parent, label, fn) {
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'btn'; btn.textContent = label;
    btn.addEventListener('click', fn); parent.appendChild(btn);
    return btn;
  }
  function init() {
    const actions = document.querySelector('#myStoriesPanel .tls-backup-actions');
    if (!actions || actions.dataset.completeTransfer === '1') return;
    actions.dataset.completeTransfer = '1';
    const oldExport = document.getElementById('exportSaves');
    const oldImport = document.getElementById('importSaves');
    if (oldExport) oldExport.style.display = 'none';
    if (oldImport) oldImport.style.display = 'none';
    addButton(actions, '↓ Export ALL saves + memory', exportAll).classList.add('primary');
    addFilePicker(actions, '↑ Restore saves: tap Choose File and select your NightFall-Saves JSON', false);
    addFilePicker(actions, '✓ Check backup: choose the same downloaded JSON to verify it', true);
    const home = document.getElementById('entryOptions');
    if (home) {
      const btn = addButton(home, '▣ Back up / restore saves', () => {
        if (typeof window.showHomePanel === 'function') window.showHomePanel('myStoriesPanel');
        else document.getElementById('myStoriesOption')?.click();
      });
      btn.style.marginTop = '10px';
    }
    status('Complete backup ready. Export, then use Check backup before uninstalling NightFall.');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once: true});
  else init();
  window.NightFallSaveTransfer = {makeBackup, verifyFile, prepareRestore, exportAll, transferFile};
})();
