import { auth } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

// 🔐 Guard global para apps privadas
onAuthStateChanged(auth, (user) => {
  if (!user) {
    location.replace("/apps/opticos/login.html");
  }
});
