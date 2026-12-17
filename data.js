// Data layer: Firebase when configured, otherwise demo mode in localStorage.
(function () {
  const cfg = window.STORE_CONFIG;
  const live = !!(cfg.firebase && cfg.firebase.apiKey && window.firebase);
  let db, auth, storage;
  if (live) {
    firebase.initializeApp(cfg.firebase);
    db = firebase.firestore();
    auth = firebase.auth ? firebase.auth() : null;
    storage = firebase.storage ? firebase.storage() : null;
  }
  const KEY = "te_demo_products";

  const demoRead = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
  const demoWrite = (rows) => localStorage.setItem(KEY, JSON.stringify(rows));
  const fileToDataUrl = (f) => new Promise((ok, no) => {
    const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(f);
  });
  const authReady = () => new Promise(ok => { const off = auth.onAuthStateChanged(u => { off(); ok(u); }); });

  window.Store = {
    live,

    async listProducts() {
      if (!live) return demoRead().sort((a, b) => a.name.localeCompare(b.name));
      const snap = await db.collection("products").orderBy("name").get();
      return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    },

    async saveProduct(p) {
      if (!live) {
        const rows = demoRead();
        if (p.id) { const i = rows.findIndex(r => r.id === p.id); rows[i] = { ...rows[i], ...p }; }
        else rows.push({ ...p, id: crypto.randomUUID() });
        demoWrite(rows); return;
      }
      const { id, ...fields } = p;
      fields.updatedAt = firebase.firestore.FieldValue.serverTimestamp();
      if (id) await db.collection("products").doc(id).set(fields, { merge: true });
      else await db.collection("products").add(fields);
    },

    async deleteProduct(id) {
      if (!live) { demoWrite(demoRead().filter(r => r.id !== id)); return; }
      await db.collection("products").doc(id).delete();
    },

    async uploadPhoto(file) {
      if (!live) return fileToDataUrl(file);
      const path = "product-photos/" + crypto.randomUUID() + "-" + file.name.replace(/[^\w.]/g, "_");
      const ref = storage.ref(path);
      await ref.put(file, { contentType: file.type });
      return ref.getDownloadURL();
    },

    // Best effort: a photo that can't be deleted is left in Storage rather than blocking the owner.
    async deletePhoto(url) {
      if (!live || !storage || !/^https:\/\/firebasestorage\.googleapis\.com\//.test(url || "")) return;
      try { await storage.refFromURL(url).delete(); } catch (e) { console.warn("Could not delete old photo", e); }
    },

    async signIn(email, password) {
      if (!live) { sessionStorage.setItem("te_demo_owner", "1"); return true; }
      await auth.signInWithEmailAndPassword(email, password);
      return true;
    },

    async isSignedIn() {
      if (!live) return sessionStorage.getItem("te_demo_owner") === "1";
      return !!(await authReady());
    },

    async signOut() {
      if (!live) { sessionStorage.removeItem("te_demo_owner"); return; }
      await auth.signOut();
    }
  };

  window.esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  window.safeUrl = (u) => /^(https:\/\/|data:image\/)/.test(u || "") ? u : "";
})();
