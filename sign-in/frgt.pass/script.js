import { initializeApp } from "https://www.gstatic.com/firebasejs/9.19.1/firebase-app.js";
import { getAuth, sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/9.19.1/firebase-auth.js";

// Your Firebase project configuration
const firebaseConfig = {
    apiKey: "AIzaSyDUc-l4omgQhOwvOApmT__kdJV4ayr7Spk",
    authDomain: "admin-app-bhs-ix.firebaseapp.com",
    projectId: "admin-app-bhs-ix",
    storageBucket: "admin-app-bhs-ix.appspot.com",
    messagingSenderId: "649253202177",
    appId: "1:649253202177:web:ea29c8223572dba26bd300",
    measurementId: "G-SHW5W22KF7"
};

let app, auth;

// Initialize Firebase only if API key is present
if (!firebaseConfig.apiKey || firebaseConfig.apiKey.includes('YOUR_API_KEY')) {
    console.error("Firebase CONFIGURATION_NOT_FOUND: Please update firebaseConfig with your actual project details.");
    // No alert() as per instructions
} else {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
}

const forgotPasswordForm = document.getElementById('forgotPasswordForm');
const emailInput = document.getElementById('email');
const messageElement = document.getElementById('message');

// Helper function to display messages
const showMessage = (message, type) => {
    messageElement.textContent = message;
    messageElement.className = `message-box ${type}`;
    messageElement.style.display = 'block';
    // Automatically hide message after 5 seconds
    setTimeout(() => {
        messageElement.style.display = 'none';
        messageElement.textContent = '';
    }, 5000); 
};

// Event listener for form submission
forgotPasswordForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    messageElement.style.display = 'none'; // Clear previous messages

    const email = emailInput.value;

    if (!email) {
        showMessage("Please enter your email address.", "error");
        return;
    }

    try {
        await sendPasswordResetEmail(auth, email);
        showMessage("Password reset email sent successfully! Please check your inbox.", "success");
        forgotPasswordForm.reset(); // Clear the form
    } catch (error) {
        console.error("Error sending password reset email:", error);
        let errorMessage = "Failed to send password reset email. Please try again.";
        if (error.code === 'auth/invalid-email') {
            errorMessage = "The email address is not valid.";
        } else if (error.code === 'auth/user-not-found') {
            errorMessage = "No user found with that email address.";
        }
        showMessage(errorMessage, "error");
    }
});