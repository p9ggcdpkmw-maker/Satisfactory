// Adlandırılmış plan kayıtları: tarayıcıda IndexedDB (localStorage 5 MB sınırı yok), yoksa bellekte (Node testleri). Hepsi Promise döner.
(function (g) {
  const DB = 'sf_planner_db', ST = 'plans';
  const mem = new Map();
  const hasIDB = () => typeof indexedDB !== 'undefined' && indexedDB;
  const open = () => new Promise((res, rej) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(ST); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const run = (mode, fn) => open().then(db => new Promise((res, rej) => { const t = db.transaction(ST, mode), q = fn(t.objectStore(ST)); t.oncomplete = () => { db.close(); res(q && q.result); }; t.onerror = t.onabort = () => { db.close(); rej(t.error); }; }));
  const clean = x => JSON.parse(JSON.stringify(x)); // yalnız düz veri saklanır
  const api = {
    put: (name, obj) => hasIDB() ? run('readwrite', s => s.put({ savedAt: Date.now(), data: clean(obj) }, name)).then(() => true) : (mem.set(name, { savedAt: Date.now(), data: clean(obj) }), Promise.resolve(true)),
    get: name => hasIDB() ? run('readonly', s => s.get(name)).then(r => (r ? r.data : null)) : Promise.resolve(mem.has(name) ? clean(mem.get(name).data) : null),
    del: name => hasIDB() ? run('readwrite', s => s.delete(name)).then(() => true) : (mem.delete(name), Promise.resolve(true)),
    list: () => hasIDB() ? run('readonly', s => s.getAll()).then(async rows => { const keys = await run('readonly', s => s.getAllKeys()); return keys.map((k, i) => ({ name: k, savedAt: rows[i].savedAt })).sort((a, b) => b.savedAt - a.savedAt); })
      : Promise.resolve([...mem].map(([name, v]) => ({ name, savedAt: v.savedAt })).sort((a, b) => b.savedAt - a.savedAt)),
    backend: () => (hasIDB() ? 'indexedDB' : 'bellek')
  };
  g.SFCore = g.SFCore || {}; g.SFCore.store = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
