import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyC_JYfTiaJCs9Ea1LXlkPtF0aFkJC8W11s",
  authDomain: "frecwd-e04b0.firebaseapp.com",
  projectId: "frecwd-e04b0",
  storageBucket: "frecwd-e04b0.appspot.com",
  messagingSenderId: "701636815080",
  appId: "1:701636815080:web:845f5c62e12b493827015d"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
