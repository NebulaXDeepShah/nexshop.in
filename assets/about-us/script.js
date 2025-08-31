// This file dynamically generates the team member cards and handles authentication status for the About Us page.

import { initializeApp } from "https://www.gstatic.com/firebasejs/9.19.1/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/9.19.1/firebase-auth.js";
import { getFirestore, collection, query, where, getDocs } from "https://www.gstatic.com/firebasejs/9.19.1/firebase-firestore.js";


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

    // Team members data
    const teamMembers = [
        {
            name: "Deep Shah",
            title: "Founder and CEO",
            bio: "FE & BE Developer",
            image: "../../items/img/logo.png", // Replace with your member's image URL
        },
        {
            name: "Mann Patel",
            title: "Manager",
            bio: "Project Manager",
            image: "../../items/img/logo.png", // Replace with your member's image URL
        },
        {
            name: "Het Limbachiyaa",
            title: "Tester & Implementer",
            bio: "Expert in Testing",
            image: "../../items/img/logo.png", // Replace with your member's image URL
        },
        {
            name: "Urvish Makwana",
            title: "Tester & Implementer",
            bio: "Expert in Testing",
            image: "../../items/img/logo.png", // Replace with your member's image URL
        }
    ];

    const teamGrid = document.querySelector('.team-grid');

    function createMemberCard(member) {
        const card = document.createElement('div');
        card.classList.add('team-member-card');

        card.innerHTML = `
            <img src="${member.image}" alt="${member.name}" class="member-image">
            <h3 class="member-name">${member.name}</h3>
            <p class="member-title">${member.title}</p>
            <p class="member-bio">${member.bio}</p>
        `;

        return card;
    }

    teamMembers.forEach(member => {
        const card = createMemberCard(member);
        teamGrid.appendChild(card);
    });

});