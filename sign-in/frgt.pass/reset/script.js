import { initializeApp } from "https://www.gstatic.com/firebasejs/9.19.1/firebase-app.js";
import { getAuth, verifyPasswordResetCode, confirmPasswordReset } from "https://www.gstatic.com/firebasejs/9.19.1/firebase-auth.js";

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

// Initialize Firebase
if (!firebaseConfig.apiKey || firebaseConfig.apiKey.includes('YOUR_API_KEY')) {
    console.error("Firebase CONFIGURATION_NOT_FOUND: Please update firebaseConfig with your actual project details.");
    // No alert() as per instructions
} else {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
}

const resetPasswordForm = document.getElementById('resetPasswordForm');
const newPasswordInput = document.getElementById('newPassword');
const confirmNewPasswordInput = document.getElementById('confirmNewPassword');
const messageElement = document.getElementById('message');
const resetTitle = document.getElementById('resetTitle');
const resetDescription = document.getElementById('resetDescription');
const togglePassword = document.getElementById('togglePassword');
const toggleConfirmPassword = document.getElementById('toggleConfirmPassword');

let oobCode = null; // Variable to store the oobCode from the URL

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

// Function to parse URL parameters
function getUrlParameter(name) {
    name = name.replace(/[\[]/, '\\[').replace(/[\]]/, '\\]');
    const regex = new RegExp('[\\?&]' + name + '=([^&#]*)');
    const results = regex.exec(location.search);
    return results === null ? '' : decodeURIComponent(results[1].replace(/\+/g, ' '));
}

// Toggle password visibility
const setupPasswordToggle = (toggleElement, inputElement) => {
    if (toggleElement) {
        toggleElement.addEventListener('click', () => {
            const type = inputElement.getAttribute('type') === 'password' ? 'text' : 'password';
            inputElement.setAttribute('type', type);
            toggleElement.querySelector('i').className = `bx ${type === 'password' ? 'bx-show-alt' : 'bx-hide'}`;
        });
    }
};

setupPasswordToggle(togglePassword, newPasswordInput);
setupPasswordToggle(toggleConfirmPassword, confirmNewPasswordInput);


// Initialize the page based on the oobCode
document.addEventListener('DOMContentLoaded', async () => {
    oobCode = getUrlParameter('oobCode');

    if (!oobCode) {
        showMessage("No password reset code found. Please use the link from your email.", "error");
        resetPasswordForm.style.display = 'none'; // Hide the form if no code
        resetTitle.textContent = "Invalid Link";
        resetDescription.textContent = "The password reset link is missing or invalid.";
        return;
    }

    try {
        // Verify the password reset code
        const email = await verifyPasswordResetCode(auth, oobCode);
        resetDescription.textContent = `Enter your new password for ${email}.`;
        // No need to set display: 'block' here, as it's assumed to be visible by default
    } catch (error) {
        console.error("Error verifying password reset code:", error);
        let errorMessage = "Invalid or expired password reset link. Please try again.";
        if (error.code === 'auth/invalid-action-code') {
            errorMessage = "The password reset link is invalid or has expired.";
        } else if (error.code === 'auth/user-disabled') {
            errorMessage = "This account has been disabled.";
        }
        showMessage(errorMessage, "error");
        resetPasswordForm.style.display = 'none'; // Hide the form on error
        resetTitle.textContent = "Error";
    }
});

// Event listener for form submission (setting new password)
resetPasswordForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    messageElement.style.display = 'none';

    const newPassword = newPasswordInput.value;
    const confirmNewPassword = confirmNewPasswordInput.value;

    if (newPassword.length < 6) {
        showMessage("New password must be at least 6 characters long.", "error");
        return;
    }

    if (newPassword !== confirmNewPassword) {
        showMessage("New passwords do not match.", "error");
        return;
    }

    try {
        await confirmPasswordReset(auth, oobCode, newPassword);
        showMessage("Your password has been reset successfully! Redirecting to sign-in...", "success");
        resetPasswordForm.reset();
        setTimeout(() => {
            window.location.href = "../../"; // Redirect to the main sign-in page
        }, 3000);
    } catch (error) {
        console.error("Error setting new password:", error);
        let errorMessage = "Failed to reset password. Please try again.";
        if (error.code === 'auth/expired-action-code') {
            errorMessage = "The password reset link has expired. Please request a new one.";
        } else if (error.code === 'auth/invalid-action-code') {
            errorMessage = "The password reset link is invalid. Please request a new one.";
        } else if (error.code === 'auth/user-disabled') {
            errorMessage = "This account has been disabled.";
        }
        showMessage(errorMessage, "error");
    }
});