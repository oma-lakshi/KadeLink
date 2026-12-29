// Unfinished work, kept in IndexedDB because it can hold the picked photos too
const run = (mode, act) => new Promise((ok, no) => {
  const open = indexedDB.open('kadelink', 1)
  open.onupgradeneeded = () => open.result.createObjectStore('wip')
  open.onerror = () => no(open.error)
  open.onsuccess = () => { const tx = open.result.transaction('wip', mode), r = act(tx.objectStore('wip')); tx.oncomplete = () => { open.result.close(); ok(r.result) }; tx.onerror = () => no(tx.error) }
})
export const load = k => run('readonly', s => s.get(k)).catch(() => null)
export const keep = (k, v) => run('readwrite', s => s.put(v, k)).catch(() => {})
export const drop = k => run('readwrite', s => s.delete(k)).catch(() => {})
