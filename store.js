// Archivio condiviso di My&Vi.
// Con Firebase collegato: login, database in tempo reale (le modifiche di uno compaiono subito all'altra)
// e spazio per le foto. Senza configurazione: modalità dimostrativa con dati inventati, solo in memoria.
import { firebaseConfig } from './firebase-config.js';

const SDK = 'https://www.gstatic.com/firebasejs/13.5.1/';
export const COLLEZIONI = ['viaggi', 'blocchi', 'rullino', 'storia', 'voci', 'liste'];

export const state = {
  mode: firebaseConfig ? 'firebase' : 'demo',
  authChecked: false,
  user: null,
  ready: false,
  denied: false,
  viaggi: [], blocchi: [], rullino: [], storia: [], voci: [], liste: [],
  coppia: {},
  membri: {},
};

const listeners = new Set();
export const onChange = (fn) => listeners.add(fn);
const emit = () => listeners.forEach((fn) => fn());

let errorHandler = (e) => console.error(e);
export const onError = (fn) => { errorHandler = fn; };
// Le scritture partono subito (l'interfaccia si aggiorna da sola): gli errori arrivano qui.
const guard = (p) => Promise.resolve(p).catch((e) => errorHandler(e));

let api;
export async function init() {
  api = state.mode === 'firebase' ? await firebaseAdapter() : await demoAdapter();
}

export const uid = () => api.uid();
export const newId = () => api.newId();
export function add(col, data, id = api.newId()) {
  guard(api.set(col, id, { ...data, autore: api.uid(), creato: api.stamp() }, false));
  return id;
}
export const set = (col, id, data, merge = true) => guard(api.set(col, id, data, merge));
export const update = (col, id, patch) => guard(api.update(col, id, patch));
export const remove = (col, id) => guard(api.remove(col, id));
export const batch = (ops) => guard(api.batch(ops));
export const stamp = () => api.stamp();
export const uploadBlob = (blob, path, onProgress) => api.upload(blob, path, onProgress);
export const deleteFile = (path) => (path ? api.deleteFile(path).catch(() => {}) : Promise.resolve());
export const signIn = (email, password) => api.signIn(email, password);
export const signOut = () => api.signOut();
export const resetPassword = (email) => api.resetPassword(email);

/* ───────── Firebase ───────── */
async function firebaseAdapter() {
  const [{ initializeApp }, A, F, S] = await Promise.all(
    ['app', 'auth', 'firestore', 'storage'].map((m) => import(`${SDK}firebase-${m}.js`)),
  );
  const app = initializeApp(firebaseConfig);
  // L'accesso resta salvato sul telefono: prima nel database del browser, se no nella memoria locale.
  // (Senza il sistema dei popup di Google, che qui non serve e su iPhone può creare problemi.)
  let auth;
  try {
    auth = A.initializeAuth(app, { persistence: [A.indexedDBLocalPersistence, A.browserLocalPersistence] });
  } catch {
    auth = A.getAuth(app);
  }
  auth.languageCode = 'it';
  let db;
  try {
    // copia locale sul telefono: l'app si apre subito anche con rete lenta
    db = F.initializeFirestore(app, { localCache: F.persistentLocalCache() });
  } catch {
    db = F.getFirestore(app);
  }
  const storage = S.getStorage(app);
  let unsubs = [];

  A.onAuthStateChanged(auth, (u) => {
    unsubs.forEach((f) => f());
    unsubs = [];
    Object.assign(state, { authChecked: true, denied: false, ready: false, coppia: {}, membri: {} });
    state.user = u ? { uid: u.uid, email: u.email } : null;
    COLLEZIONI.forEach((c) => { state[c] = []; });
    if (!u) { emit(); return; }

    const attesa = new Set([...COLLEZIONI, 'config']);
    const arrivato = (k) => { attesa.delete(k); if (!attesa.size) state.ready = true; emit(); };
    const errore = (e) => {
      if (e.code === 'permission-denied') { state.denied = true; state.ready = true; emit(); }
      else errorHandler(e);
    };
    COLLEZIONI.forEach((c) => unsubs.push(F.onSnapshot(F.collection(db, c), (snap) => {
      state[c] = snap.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }) }));
      arrivato(c);
    }, errore)));
    unsubs.push(F.onSnapshot(F.collection(db, 'config'), (snap) => {
      const m = Object.fromEntries(snap.docs.map((d) => [d.id, d.data()]));
      state.coppia = m.coppia || {};
      state.membri = m.membri || {};
      arrivato('config');
    }, errore));
    emit();
  });

  return {
    uid: () => auth.currentUser?.uid ?? null,
    stamp: () => F.serverTimestamp(),
    newId: () => F.doc(F.collection(db, 'viaggi')).id,
    set: (col, id, data, merge) => F.setDoc(F.doc(db, col, id), data, { merge }),
    update: (col, id, patch) => F.updateDoc(F.doc(db, col, id), patch),
    remove: (col, id) => F.deleteDoc(F.doc(db, col, id)),
    batch: (ops) => {
      const b = F.writeBatch(db);
      ops.forEach((o) => {
        const r = F.doc(db, o.col, o.id);
        if (o.op === 'delete') b.delete(r);
        else if (o.op === 'update') b.update(r, o.data);
        else b.set(r, o.data, { merge: !!o.merge });
      });
      return b.commit();
    },
    upload: (blob, path, onProgress) => new Promise((resolve, reject) => {
      const r = S.ref(storage, path);
      const task = S.uploadBytesResumable(r, blob, {
        contentType: blob.type || 'image/jpeg',
        cacheControl: 'public, max-age=31536000, immutable',
      });
      task.on('state_changed',
        (s) => onProgress?.(s.totalBytes ? s.bytesTransferred / s.totalBytes : 0),
        reject,
        () => S.getDownloadURL(r).then(resolve, reject));
    }),
    deleteFile: (path) => S.deleteObject(S.ref(storage, path)),
    signIn: (email, password) => A.signInWithEmailAndPassword(auth, email, password),
    signOut: () => A.signOut(auth),
    resetPassword: (email) => A.sendPasswordResetEmail(auth, email),
  };
}

/* ───────── Modalità dimostrativa ───────── */
async function demoAdapter() {
  const d = await import('./data.js');
  COLLEZIONI.forEach((c) => { state[c] = structuredClone(d[c] || []); });
  Object.assign(state, {
    coppia: { ...d.coppia }, membri: {},
    authChecked: true, user: { uid: 'demo', email: '' }, ready: true,
  });

  const upsert = (col, id, data, merge) => {
    if (col === 'config') {
      const k = id === 'coppia' ? 'coppia' : 'membri';
      if (!merge) state[k] = { ...data };
      else if (k === 'membri') {
        // come Firestore: unisce anche dentro la scheda di ciascuno (nome, ultima copia…)
        const m = { ...state.membri };
        Object.entries(data).forEach(([u, v]) => { m[u] = { ...(m[u] || {}), ...v }; });
        state.membri = m;
      } else state[k] = { ...state[k], ...data };
      return;
    }
    const i = state[col].findIndex((x) => x.id === id);
    const val = { ...(merge && i >= 0 ? state[col][i] : {}), ...data, id };
    state[col] = i >= 0 ? state[col].map((x, j) => (j === i ? val : x)) : [...state[col], val];
  };
  const drop = (col, id) => { state[col] = state[col].filter((x) => x.id !== id); };
  let seq = 1000;

  return {
    uid: () => 'demo',
    stamp: () => Date.now() + seq++,
    newId: () => Math.random().toString(36).slice(2, 12),
    set: async (col, id, data, merge) => { upsert(col, id, data, merge); emit(); },
    update: async (col, id, patch) => { upsert(col, id, patch, true); emit(); },
    remove: async (col, id) => { drop(col, id); emit(); },
    batch: async (ops) => {
      ops.forEach((o) => (o.op === 'delete' ? drop(o.col, o.id) : upsert(o.col, o.id, o.data, o.op === 'update' || o.merge)));
      emit();
    },
    upload: async (blob, path, onProgress) => {
      await new Promise((r) => setTimeout(r, 250));
      onProgress?.(1);
      return URL.createObjectURL(blob);
    },
    deleteFile: async () => {},
    signIn: async () => {},
    signOut: async () => {},
    resetPassword: async () => {},
  };
}
