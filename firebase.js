
import { initializeApp } from "firebase/app";
import {getAuth, GoogleAuthProvider} from "firebase/auth"
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_APIKEY,
  authDomain: "interviewiq-2fa28.firebaseapp.com",
  projectId: "interviewiq-2fa28",
  storageBucket: "interviewiq-2fa28.firebasestorage.app",
  messagingSenderId: "800851668143",
  appId: "1:800851668143:web:fa7c4fb0b1b5c5a71db85a"
};

const app = initializeApp(firebaseConfig);

const auth = getAuth(app);

// const provider = new GoogleAuthProvider()


const provider = new GoogleAuthProvider();

provider.setCustomParameters({
  prompt: "select_account"
});  
// for showing multiple accounts in google sign in

export {auth , provider}