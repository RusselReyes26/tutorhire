import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

// Firebase web config (public — safe in client code)
const firebaseConfig = {
  apiKey: 'AIzaSyCHvp-Akoc1KaraqXCsJZInMKt_pjOTrlM',
  authDomain: 'tutorhire-98057.firebaseapp.com',
  projectId: 'tutorhire-98057',
  storageBucket: 'tutorhire-98057.firebasestorage.app',
  messagingSenderId: '156460070196',
  appId: '1:156460070196:web:0f0a025b7e6820a7b2e161',
}

export const isFirebaseConfigured = Object.values(firebaseConfig).every(
  (value) => typeof value === 'string' && value.length > 0,
)

const app = initializeApp(firebaseConfig)

export const auth = getAuth(app)
export const db = getFirestore(app)
