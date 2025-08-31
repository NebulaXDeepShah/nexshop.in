// This file handles authentication status for the Contact Us page.

import { initializeApp } from "https://www.gstatic.com/firebasejs/9.19.1/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/9.19.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/9.19.1/firebase-firestore.js";


// Your Firebase project configuration (ensure this matches your actual config)
const firebaseConfig = {
    apiKey: "AIzaSyDUc-l4omgQhOwvOApmT__kdJV4ayr7Spk",
    authDomain: "admin-app-bhs-ix.firebaseapp.com",
    projectId: "admin-app-bhs-ix",
    storageBucket: "admin-app-bhs-ix.appspot.com",
    messagingSenderId: "649253202177",
    appId: "1:649253202177:web:ea29c8223572dba26bd300",
    measurementId: "G-SHW5W22KF7"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app); // Initialized Firestore, though not directly used for auth


document.addEventListener('DOMContentLoaded', () => {

    // Get DOM elements for auth buttons
    const signInButton = document.getElementById('signInButton');
    const profileLink = document.getElementById('profileLink');

    // Listen for authentication state changes
    onAuthStateChanged(auth, (user) => {
        if (user) {
            // User is signed in
            signInButton.classList.add('hidden'); // Hide Sign In button
            profileLink.classList.remove('hidden'); // Show Profile link
        } else {
            // User is signed out
            signInButton.classList.remove('hidden'); // Show Sign In button
            profileLink.classList.add('hidden'); // Hide Profile link
        }
    });

    // You can add any specific JavaScript functionality for the Contact Us page here.
    // For example, form submission handling.

});