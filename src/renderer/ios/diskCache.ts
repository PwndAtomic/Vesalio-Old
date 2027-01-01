// Persistent cache for the phone app (IndexedDB): the atlas pictures made from the 3D model are kept between sessions, so a page opens at once the next time.
// The size and the "clear cache" button of the settings use the same store.
const DB = 'osteo-cache';
const STORE = 'atlas';

let connection:Promise<IDBDatabase|null>|null=null;
function open(): Promise<IDBDatabase | null> {
  if(connection)return connection;
  connection=new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => { if(!req.result.objectStoreNames.contains(STORE))req.result.createObjectStore(STORE); };
      req.onsuccess = () => {const db=req.result;db.onversionchange=()=>{db.close();connection=null;};resolve(db);};
      req.onerror = () => resolve(null);
      req.onblocked=()=>resolve(null);
    } catch { resolve(null); }
  });
  return connection;
}

export async function getCached<T>(key: string): Promise<T | null> {
  const db = await open();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const r = db.transaction(STORE, 'readonly').objectStore(STORE).get(key);
      r.onsuccess = () => resolve((r.result as { v: T } | undefined)?.v ?? null);
      r.onerror = () => resolve(null);
    } catch { resolve(null); }
  });
}

export async function putCached(key: string, value: unknown): Promise<void> {
  const db = await open();
  if (!db) return;
  await new Promise<void>(resolve=>{try{const tx=db.transaction(STORE,'readwrite');tx.oncomplete=()=>resolve();tx.onerror=tx.onabort=()=>resolve();tx.objectStore(STORE).put({v:value,n:JSON.stringify(value).length},key);}catch{resolve();}});
}

export async function cacheBytes(): Promise<number> {
  const db = await open();
  if (!db) return 0;
  return new Promise((resolve) => {
    let total = 0;
    try {
      const req = db.transaction(STORE, 'readonly').objectStore(STORE).openCursor();
      req.onsuccess = () => { const c = req.result; if (c) { total += (c.value as { n?: number }).n ?? 0; c.continue(); } else resolve(total); };
      req.onerror = () => resolve(total);
    } catch { resolve(total); }
  });
}

export async function clearAll(): Promise<void> {
  const db = await open();
  if (!db) return;
  await new Promise<void>(resolve=>{try{const tx=db.transaction(STORE,'readwrite');tx.oncomplete=()=>resolve();tx.onerror=tx.onabort=()=>resolve();tx.objectStore(STORE).clear();}catch{resolve();}});
}
