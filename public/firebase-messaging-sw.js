importScripts('https://www.gstatic.com/firebasejs/8.7.1/firebase-app.js');
importScripts('https://www.gstatic.com/firebasejs/8.7.1/firebase-messaging.js');

// Service workers cannot read process.env — config must be hardcoded here.
// These match the REACT_APP_FIREBASE_* values in the web .env file.
firebase.initializeApp({
  apiKey: "AIzaSyBxs8v3Y-Y12Oh8M2Gu2Va5Np-cImtOvF8",
  authDomain: "lexone-dev.firebaseapp.com",
  projectId: "lexone-dev",
  storageBucket: "lexone-dev.firebasestorage.app",
  messagingSenderId: "510623015471",
  appId: "1:510623015471:web:dfcbc6b502c183252bdcda",
  measurementId: "G-P5Z8RXMP5Y"
});

firebase.messaging();
