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
      const ms = (t) => t && t.toMillis ? t.toMillis() : (typeof t === "number" ? t : 0);
      return snap.docs.map(d => { const x = d.data(); return { id: d.id, ...x, createdAt: ms(x.createdAt), updatedAt: ms(x.updatedAt) }; });
    },

    async saveProduct(p) {
      if (!live) {
        const rows = demoRead();
        if (p.id) { const i = rows.findIndex(r => r.id === p.id); rows[i] = { ...rows[i], ...p, updatedAt: Date.now() }; }
        else rows.push({ ...p, id: crypto.randomUUID(), createdAt: Date.now(), updatedAt: Date.now() });
        demoWrite(rows); return;
      }
      const { id, ...fields } = p;
      fields.updatedAt = firebase.firestore.FieldValue.serverTimestamp();
      if (id) await db.collection("products").doc(id).set(fields, { merge: true });
      else await db.collection("products").add({ ...fields, createdAt: fields.updatedAt });   // "New arrivals" sorts by this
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
    },

    // ---------- customer accounts (store pages) ----------
    // Demo mode keeps one pretend customer per browser.
    onUser(cb) {
      if (!live) { demoUserCbs.push(cb); cb(demoGet("te_demo_user", null)); return; }
      auth.onAuthStateChanged(u => cb(u ? { uid: u.uid, email: u.email || "", name: u.displayName || "" } : null));
    },

    async customerSignUp(name, email, password) {
      if (!live) return demoSetUser({ uid: "demo-" + Math.random().toString(36).slice(2, 10), email, name });
      const cred = await auth.createUserWithEmailAndPassword(email, password);
      if (name) await cred.user.updateProfile({ displayName: name });
      await db.collection("customers").doc(cred.user.uid).set(
        { name, email, createdAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true });
    },

    async customerSignIn(email, password) {
      if (!live) return demoSetUser(demoGet("te_demo_user", null) || { uid: "demo-" + Math.random().toString(36).slice(2, 10), email, name: "" });
      await auth.signInWithEmailAndPassword(email, password);
    },

    async googleSignIn() {
      if (!live) throw new Error("Google sign-in works once Firebase is set up.");
      await auth.signInWithPopup(new firebase.auth.GoogleAuthProvider());
    },

    async resetPassword(email) {
      if (!live) return;
      await auth.sendPasswordResetEmail(email);
    },

    async customerSignOut() {
      if (!live) return demoSetUser(null);
      await auth.signOut();
    },

    async getProfile(uid) {
      if (!live) return demoGet("te_demo_profile", {});
      const d = await db.collection("customers").doc(uid).get();
      return d.exists ? d.data() : {};
    },

    async saveProfile(uid, data) {
      if (!live) { demoPut("te_demo_profile", { ...demoGet("te_demo_profile", {}), ...data }); return; }
      await db.collection("customers").doc(uid).set(data, { merge: true });
    },

    // ---------- orders ----------
    async createOrder(order) {
      if (!live) {
        const id = Math.random().toString(36).slice(2, 12), code = id.slice(0, 6).toUpperCase();
        demoPut("te_demo_orders", [{ ...order, id, ref: code, createdAt: Date.now() }, ...demoGet("te_demo_orders", [])]);
        return { id, ref: code };
      }
      const doc = db.collection("orders").doc(), code = doc.id.slice(0, 6).toUpperCase();
      await doc.set({ ...order, ref: code, createdAt: firebase.firestore.FieldValue.serverTimestamp() });
      return { id: doc.id, ref: code };
    },

    async myOrders(uid) {
      if (!live) return demoGet("te_demo_orders", []).filter(o => o.uid === uid);
      const snap = await db.collection("orders").where("uid", "==", uid).get();
      return snap.docs.map(orderRow).sort((a, b) => b.createdAt - a.createdAt);
    },

    // Owner page only: the rules allow this for admins.
    async allOrders(limit = 300) {
      if (!live) return demoGet("te_demo_orders", []);
      const snap = await db.collection("orders").orderBy("createdAt", "desc").limit(limit).get();
      return snap.docs.map(orderRow);
    },

    async setOrderStatus(id, status) {
      if (!live) { demoPut("te_demo_orders", demoGet("te_demo_orders", []).map(o => o.id === id ? { ...o, status } : o)); return; }
      await db.collection("orders").doc(id).update({ status });
    },

    // ---------- reviews ----------
    // One review per customer, stored at reviews/{uid}. New and edited reviews wait as "pending"
    // until an admin approves them; only "approved" reviews are public.
    async approvedReviews() {
      if (!live) return demoGet("te_demo_reviews", []).filter(r => r.status === "approved").sort((a, b) => b.createdAt - a.createdAt);
      const snap = await db.collection("reviews").where("status", "==", "approved").get();
      return snap.docs.map(reviewRow).sort((a, b) => b.createdAt - a.createdAt);
    },

    async myReview(uid) {
      if (!live) return demoGet("te_demo_reviews", []).find(r => r.id === uid) || null;
      const d = await db.collection("reviews").doc(uid).get();
      return d.exists ? reviewRow(d) : null;
    },

    async saveReview(uid, { name, place, stars, text }) {
      const fields = { uid, name, place, stars, text, status: "pending" };
      if (!live) {
        demoPut("te_demo_reviews", [{ ...fields, id: uid, createdAt: Date.now() }, ...demoGet("te_demo_reviews", []).filter(r => r.id !== uid)]);
        return;
      }
      await db.collection("reviews").doc(uid).set({ ...fields, createdAt: firebase.firestore.FieldValue.serverTimestamp() });
    },

    async deleteReview(id) {
      if (!live) { demoPut("te_demo_reviews", demoGet("te_demo_reviews", []).filter(r => r.id !== id)); return; }
      await db.collection("reviews").doc(id).delete();
    },

    // Owner page only.
    async allReviews() {
      if (!live) return demoGet("te_demo_reviews", []).sort((a, b) => b.createdAt - a.createdAt);
      const snap = await db.collection("reviews").orderBy("createdAt", "desc").limit(300).get();
      return snap.docs.map(reviewRow);
    },

    async setReviewStatus(id, status) {
      if (!live) { demoPut("te_demo_reviews", demoGet("te_demo_reviews", []).map(r => r.id === id ? { ...r, status } : r)); return; }
      await db.collection("reviews").doc(id).update({ status });
    }
  };
  function reviewRow(d) {
    const r = d.data();
    return { id: d.id, ...r, createdAt: r.createdAt && r.createdAt.toMillis ? r.createdAt.toMillis() : Date.now() };
  }

  const demoUserCbs = [];
  function demoGet(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }
  function demoPut(k, v) { localStorage.setItem(k, JSON.stringify(v)); }
  function demoSetUser(u) {
    if (u) demoPut("te_demo_user", u); else localStorage.removeItem("te_demo_user");
    demoUserCbs.forEach(cb => cb(u));
  }
  function orderRow(d) {
    const o = d.data();
    return { id: d.id, ...o, createdAt: o.createdAt && o.createdAt.toMillis ? o.createdAt.toMillis() : Date.now() };
  }

  window.esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  window.safeUrl = (u) => /^(https:\/\/|data:image\/)/.test(u || "") ? u : "";
})();
