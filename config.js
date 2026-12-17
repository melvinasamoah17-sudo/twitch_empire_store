// Twitchempire Store settings. Edit these values only.
window.STORE_CONFIG = {
  storeName: "Twitchempire Store",

  // WhatsApp numbers in international format, digits only.
  whatsapp: {
    GH: "233505108071",  // orders from Ghana
    UK: "447448468070"   // orders from the UK and everywhere else
  },

  // Web app config from Firebase console:
  // Project settings > General > Your apps > Web app > SDK setup and configuration > Config.
  // Copy only the values inside firebaseConfig; leave out the import lines and initializeApp.
  // Leave apiKey empty to run in demo mode (products saved only in this browser).
  firebase: {
    apiKey: "AIzaSyC5V9Xd1Lxz5b7tS-UrZFCQYMZkWjgj2d0",
    authDomain: "twitch-empire-store.firebaseapp.com",
    projectId: "twitch-empire-store",
    storageBucket: "twitch-empire-store.firebasestorage.app",
    messagingSenderId: "547234140279",
    appId: "1:547234140279:web:113ea243c10426e0337672"
  }
};
