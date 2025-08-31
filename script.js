// Import Firebase SDKs
import { initializeApp } from "https://www.gstatic.com/firebasejs/9.19.1/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/9.19.1/firebase-auth.js";
import { getFirestore, collection, query, where, getDocs } from "https://www.gstatic.com/firebasejs/9.19.1/firebase-firestore.js";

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

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Get DOM elements
const featuredProductsGrid = document.getElementById('featured-products-grid');
const productsLoading = document.getElementById('products-loading');
const productsError = document.getElementById('products-error');

// New DOM elements for auth buttons
const signInButton = document.getElementById('signInButton');
const profileLink = document.getElementById('profileLink');


// Function to create a product card element
function createProductCard(product) {
    const productCard = document.createElement('div');
    productCard.className = 'product-card bg-white p-4 rounded-lg shadow-md transform transition-transform duration-300 hover:scale-105';
    
    // Construct the product card HTML
    productCard.innerHTML = `
        <img src="${product.imageUrl || './assets/products/placeholder.png'}" alt="${product.name}" class="mb-4">
        <h3 class="text-lg font-semibold mb-2">${product.name}</h3>
        <p class="text-gray-600 mb-4">$${(product.price || 0).toFixed(2)}</p>
        <button class="bg-blue-600 text-white font-bold py-2 px-4 rounded-full w-full hover:bg-blue-700 transition duration-300 ease-in-out">Add to Cart</button>
    `;

    return productCard;
}

// Function to fetch and display featured products
async function fetchFeaturedProducts() {
    // Show loading spinner
    productsLoading.classList.remove('hidden');
    featuredProductsGrid.innerHTML = '';
    productsError.classList.add('hidden');

    try {
        const productsRef = collection(db, "products");
        const q = query(productsRef, where("isFeatured", "==", true));
        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
            // Updated: Ensure the "No products" message is centered within its container
            featuredProductsGrid.innerHTML = `
                <div class="col-span-full flex justify-center items-center py-10">
                    <p class="text-center text-gray-600">No featured products available at the moment.</p>
                </div>
            `;
        } else {
            querySnapshot.forEach((doc) => {
                const product = doc.data();
                const card = createProductCard(product);
                featuredProductsGrid.appendChild(card);
            });
        }
    } catch (error) {
        console.error("Error fetching featured products: ", error);
        productsError.classList.remove('hidden');
    } finally {
        // Hide loading spinner
        productsLoading.classList.add('hidden');
    }
}

// Function to fetch a user's data from Firestore (kept for potential future use if other parts of the app need it)
async function fetchUserData(userEmail) {
    try {
        const usersRef = collection(db, "users");
        const q = query(usersRef, where("email", "==", userEmail));
        const querySnapshot = await getDocs(q);
        if (!querySnapshot.empty) {
            return querySnapshot.docs[0].data();
        }
        return null;
    } catch (error) {
        console.error("Error fetching user data:", error);
        return null;
    }
}

// Listen for authentication state changes
onAuthStateChanged(auth, async (user) => {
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

// Load featured products when the page loads
document.addEventListener('DOMContentLoaded', fetchFeaturedProducts);