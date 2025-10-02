// Import the functions you need from the SDKs you need
import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app";
import { getDatabase } from "firebase/database";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyAUpmdKntEMOsTm6J2wdSiNTcQqvszVjnE",
  authDomain: "driverprofile-82715.firebaseapp.com",
  projectId: "driverprofile-82715",
  storageBucket: "driverprofile-82715.appspot.com",
  messagingSenderId: "1081056213452",
  appId: "1:1081056213452:web:a628a5a5f2a3a4b4c3d3e2",
  databaseURL: "https://driverprofile-82715-default-rtdb.firebaseio.com"
};

// Initialize Firebase with a unique name
let app: FirebaseApp;
try {
    app = getApp("driverApp");
} catch (e) {
    app = initializeApp(firebaseConfig, "driverApp");
}

const db = getDatabase(app);

export { db };
