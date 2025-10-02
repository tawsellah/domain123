
// Import the functions you need from the SDKs you need
import { initializeApp, getApp, type FirebaseApp } from "firebase/app";
import { getDatabase } from "firebase/database";

// Customer web app's Firebase configuration
const customerFirebaseConfig = {
  apiKey: "AIzaSyB576D6z-7HTJMTIxcuuMfhj3F6kWwepBs",
  authDomain: "customerprofile-680d7.firebaseapp.com",
  projectId: "customerprofile-680d7",
  storageBucket: "customerprofile-680d7.appspot.com",
  databaseURL: "https://customerprofile-680d7-default-rtdb.firebaseio.com",
};

// Initialize a new Firebase app instance for customers
let customerApp: FirebaseApp;
try {
    customerApp = getApp("customerApp");
} catch (e) {
    customerApp = initializeApp(customerFirebaseConfig, "customerApp");
}

const customerDb = getDatabase(customerApp);

export { customerDb };
