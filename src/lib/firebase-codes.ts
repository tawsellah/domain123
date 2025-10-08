
// Import the functions you need from the SDKs you need
import { initializeApp, getApp, type FirebaseApp } from "firebase/app";
import { getDatabase } from "firebase/database";

// Codes web app's Firebase configuration
const codesFirebaseConfig = {
  apiKey: "AIzaSyCndviEfljgIq9AWjmWuygrnDLfwJmBQGw",
  authDomain: "codescharging.firebaseapp.com",
  projectId: "codescharging",
  storageBucket: "codescharging.appspot.com",
  databaseURL: "https://codescharging-default-rtdb.firebaseio.com",
};

// Initialize a new Firebase app instance for codes
let codesApp: FirebaseApp;
try {
    codesApp = getApp("codesApp");
} catch (e) {
    codesApp = initializeApp(codesFirebaseConfig, "codesApp");
}

const codesDb = getDatabase(codesApp);

export { codesDb };
