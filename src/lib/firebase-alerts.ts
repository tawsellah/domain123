// Import the functions you need from the SDKs you need
import { initializeApp, getApp, type FirebaseApp } from "firebase/app";
import { getDatabase } from "firebase/database";

// Alerts web app's Firebase configuration
const alertsFirebaseConfig = {
  apiKey: "AIzaSyC-9a8b7c6d5e4f3g2h1i0j-EXAMPLE", // Placeholder
  authDomain: "alerts-app-12345.firebaseapp.com", // Placeholder
  projectId: "alerts-app-12345", // Placeholder
  databaseURL: "https://alerts-app-12345-default-rtdb.firebaseio.com", // Placeholder
};

// Initialize a new Firebase app instance for alerts
let alertsApp: FirebaseApp;
try {
    alertsApp = getApp("alertsApp");
} catch (e) {
    alertsApp = initializeApp(alertsFirebaseConfig, "alertsApp");
}

const alertsDb = getDatabase(alertsApp);

export { alertsDb };
