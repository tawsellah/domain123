
// Import the functions you need from the SDKs you need
import { initializeApp, getApp, type FirebaseApp } from "firebase/app";
import { getDatabase } from "firebase/database";

// Trips web app's Firebase configuration
const tripsFirebaseConfig = {
  apiKey: "AIzaSyCRyk1p36qdQwRDePOEIXOE_ajf86Oz4ak",
  authDomain: "trips-24e28.firebaseapp.com",
  projectId: "trips-24e28",
  storageBucket: "trips-24e28.firebasestorage.app",
  databaseURL: "https://trips-24e28-default-rtdb.firebaseio.com",
};

// Initialize a new Firebase app instance for trips
let tripsApp: FirebaseApp;
try {
    tripsApp = getApp("tripsApp");
} catch (e) {
    tripsApp = initializeApp(tripsFirebaseConfig, "tripsApp");
}

const tripsDb = getDatabase(tripsApp);

export { tripsDb };
