
// Import the functions you need from the SDKs you need
import { initializeApp, getApp, type FirebaseApp } from "firebase/app";
import { getDatabase } from "firebase/database";

// Wallet web app's Firebase configuration
const walletFirebaseConfig = {
  apiKey: "AIzaSyBiXvq7vl2hwvQkoEcZbmVq5mD_c59skZg",
  authDomain: "wallet-driver-5ff37.firebaseapp.com",
  projectId: "wallet-driver-5ff37",
  storageBucket: "wallet-driver-5ff37.appspot.com",
  databaseURL: "https://wallet-driver-5ff37-default-rtdb.firebaseio.com",
};

// Initialize a new Firebase app instance for wallets
let walletApp: FirebaseApp;
try {
    walletApp = getApp("walletApp");
} catch (e) {
    walletApp = initializeApp(walletFirebaseConfig, "walletApp");
}

const walletDb = getDatabase(walletApp);

export { walletDb };
