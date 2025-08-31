// This file handles cart item display, quantity adjustments, removal, and checkout process.
// It now includes Firebase authentication to manage header links, GST calculation,
// AND saves completed orders to Firestore, ensuring order history functions correctly.
// NEW: Orders are now stored under a single user document (orders > username > {purchaseHistory array}).
// NEW: Order item snapshot stores 'mainImage' (string).
// NEW: Increments 'totalSales' on product within its category document in 'products' collection via transaction.
// FIX: Robust handling for fetching products within category documents during checkout to prevent "Cannot read properties of undefined (reading 'indexOf')'" error.
// REVERTED: Less strict filtering on loadCartItems, assuming products page saves valid data.
// ADDED: Enhanced logging specifically within the checkout transaction for debugging issues.
// FIXED: Firestore transaction error "all reads to be executed before all writes" by refactoring the transaction logic.
// UPDATED: Order item structure in purchase history to match user's requested fields and order.
// FIXED: Footer overlapping issues by implementing dynamic footer adjustment.
// FIXED: Cart item count in header not updating due to a typo in the reduce function.
// NEW: Implemented unique pop-up box for user details confirmation (Username, Phone No., Address).
// NEW: Implemented payment options modal (Online via QR code, Cash on Delivery).
// NEW: User details and payment method are now saved with the order in Firestore.
// FIXED: User details not loading in modal; implemented editable phone and address fields, and update logic.
// UPDATED: Removed 'Edit Profile' button, allowed direct editing of Phone No. and Address in modal, and updated Firestore field names.
// FIXED: User details not appearing by default. Corrected fetching logic to query by UID field within user documents.
// FIXED: Phone number not showing due to incorrect field casing ('phoneNumber' instead of 'phonenumber').
// FIXED: Removed separate "Missing Details" modal. Implemented inline error messages for Phone No. and Address within "Confirm Delivery Details" modal.
// NEW: Made "+91" permanent for Phone Number input, handling extraction and re-prepending for Firestore.
// FIXED: "OK" button on checkoutMessageModal (for "Order Placed" and "Missing Details") was not closing the modal due to incorrect event listener setup.
// NEW: Added redirect to home page on "OK" button click for "Order Placed!" pop-up.

import { initializeApp } from "https://www.gstatic.com/firebasejs/9.19.1/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/9.19.1/firebase-auth.js";
import { getFirestore, collection, addDoc, doc, updateDoc, deleteDoc, getDoc, query, where, getDocs, runTransaction, setDoc } from "https://www.gstatic.com/firebasejs/9.19.1/firebase-firestore.js"; 

// IMPORTANT: Replace with your actual Firebase project configuration
const firebaseConfig = {
    apiKey: "AIzaSyDUc-l4omgQhOwvOApmT__kdJV4ayr7Spk", // Replace with your actual API Key
    authDomain: "admin-app-bhs-ix.firebaseapp.com", // Replace with your actual Auth Domain
    projectId: "admin-app-bhs-ix", // Replace with your actual Project ID
    storageBucket: "admin-app-bhs-ix.appspot.com",
    messagingSenderId: "649253202177",
    appId: "1:649253202177:web:ea29c8223572dba26bd300",
    measurementId: "G-SHW5W22KF7"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app); // Firestore is now actively used for saving orders

// DOM Elements
const cartItemsList = document.getElementById('cart-items-list');
const noItemsMessage = document.getElementById('no-items-message');
const cartSubtotalSpan = document.getElementById('cart-subtotal');
const cartGstSpan = document.getElementById('cart-gst'); // New span for GST
const cartTotalSpan = document.getElementById('cart-total');
const proceedToCheckoutBtn = document.getElementById('proceed-to-checkout-btn');
const headerCartItemCount = document.getElementById('cartItemCount');

// Header elements for auth state
const signInButton = document.getElementById('signInButton');
const profileLink = document.getElementById('profileLink');

// Modals
const confirmRemoveModal = document.getElementById('confirmRemoveModal');
const confirmRemoveBtn = document.getElementById('confirmRemoveBtn');
const cancelRemoveBtn = document.getElementById('cancelRemoveBtn');
let itemToRemoveId = null; // To store the ID (internal product ID) of the item to be removed

const checkoutMessageModal = document.getElementById('checkoutMessageModal');
const checkoutMessageTitle = document.getElementById('checkoutMessageTitle');
const checkoutMessageText = document.getElementById('checkoutMessageText');
const closeCheckoutMessageModal = document.getElementById('closeCheckoutMessageModal'); // Get the actual button element

// NEW: User Details Modal Elements
const userDetailsModal = document.getElementById('userDetailsModal');
const closeUserDetailsModal = document.getElementById('closeUserDetailsModal');
const displayUsername = document.getElementById('displayUsername'); // Now an input
const displayPhoneNo = document.getElementById('displayPhoneNo');     // Now an input
const phoneErrorMessage = document.getElementById('phoneErrorMessage'); // New error message span
const displayAddress = document.getElementById('displayAddress');     // Now a textarea
const addressErrorMessage = document.getElementById('addressErrorMessage'); // New error message span
const confirmUserDetailsBtn = document.getElementById('confirmUserDetailsBtn');

// NEW: Payment Options Modal Elements
const paymentOptionsModal = document.getElementById('paymentOptionsModal');
const closePaymentOptionsModal = document.getElementById('closePaymentOptionsModal');
const payOnlineBtn = document.getElementById('payOnlineBtn');
const cashOnDeliveryBtn = document.getElementById('cashOnDeliveryBtn');
const qrCodeDisplayArea = document.getElementById('qrCodeDisplayArea');
const qrCodeImage = document.getElementById('qrCodeImage');
const confirmOnlinePaymentBtn = document.getElementById('confirmOnlinePaymentBtn');

const GST_RATE = 0.18; // 18% GST

// Global variables to store user details and payment method for the checkout process
let currentUserDetails = {
    username: '', 
    phoneNo: '', // This will now store only the 10 digits
    address: '',
    uid: null,
    firestoreDocId: null 
};
let selectedPaymentMethod = ''; 

// --- Helper Functions for Modals ---
const openModal = (modalElement) => {
    modalElement.classList.remove('hidden');
    setTimeout(() => {
        modalElement.classList.add('visible');
    }, 10);
};

const closeModal = (modalElement) => {
    modalElement.classList.remove('visible');
    setTimeout(() => {
        modalElement.classList.add('hidden');
        if (modalElement === userDetailsModal) {
            phoneErrorMessage.classList.add('hidden');
            addressErrorMessage.classList.add('hidden');
        } else if (modalElement === paymentOptionsModal) {
            qrCodeDisplayArea.classList.add('hidden'); 
            confirmOnlinePaymentBtn.disabled = false; 
            confirmOnlinePaymentBtn.classList.remove('opacity-50', 'cursor-not-allowed');
            selectedPaymentMethod = ''; 
            payOnlineBtn.disabled = false;
            cashOnDeliveryBtn.disabled = false;
            payOnlineBtn.classList.remove('opacity-50', 'cursor-not-allowed');
            cashOnDeliveryBtn.classList.remove('opacity-50', 'cursor-not-allowed');
        }
    }, 300);
};

// --- Cart Data Management ---

/**
 * Loads cart items from localStorage.
 * @returns {Array} An array of cart items. Each item includes id (internal product ID), productName, price, mainImage, description, category, quantity, totalSalesAtPurchase.
 */
const loadCartItems = () => {
    try {
        const cart = JSON.parse(localStorage.getItem('cartItems')) || [];
        console.log("[loadCartItems] Raw cart from localStorage:", cart); 
        return cart;
    } catch (e) {
        console.error("[loadCartItems] Error loading cart from localStorage:", e);
        return [];
    }
};

/**
 * Saves cart items to localStorage.
 * @param {Array} cartItems The array of cart items to save.
 */
const saveCartItems = (cartItems) => {
    try {
        localStorage.setItem('cartItems', JSON.stringify(cartItems));
        console.log("[saveCartItems] Cart items saved to localStorage:", cartItems); 
    } catch (e) {
        console.error("[saveCartItems] Error saving cart to localStorage:", e);
    }
    updateCartDisplay(); 
};

// --- Cart Display Functions ---

/**
 * Renders a single cart item card.
 * @param {Object} item The cart item object.
 * @returns {HTMLElement} The HTML element for the cart item.
 */
const createCartItemElement = (item) => {
    const itemId = item?.id || 'unknown-item'; 
    const itemName = item?.productName || 'Unknown Product';
    const itemPrice = typeof item?.price === 'number' ? item.price : 0;
    const itemMainImage = item?.mainImage || 'https://placehold.co/100x100/cccccc/333333?text=No+Image';
    const itemQuantity = typeof item?.quantity === 'number' && item.quantity >= 1 ? item.quantity : 1;

    if (!item || !itemId || !itemName || isNaN(itemPrice) || isNaN(itemQuantity) || itemQuantity < 1) {
        console.error("[createCartItemElement] Skipping creation due to missing/invalid item data:", item);
        return document.createComment("Invalid Cart Item"); 
    }

    console.log(`[createCartItemElement] Creating element for: ${itemName}, ID: ${itemId}, Quantity: ${itemQuantity}, Image: ${itemMainImage}`); 

    const itemDiv = document.createElement('div');
    itemDiv.className = 'cart-item flex items-center justify-between py-4';
    itemDiv.dataset.itemId = itemId; 

    const formattedPrice = itemPrice.toLocaleString('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
    });

    itemDiv.innerHTML = `
        <img src="${itemMainImage}" alt="${itemName}" class="cart-item-image">
        <div class="cart-item-details flex-grow">
            <h3 class="cart-item-name">${itemName}</h3>
            <p class="cart-item-price">${formattedPrice}</p>
        </div>
        <div class="cart-item-quantity-controls flex items-center">
            <button class="cart-item-quantity-btn decrease-quantity" aria-label="Decrease quantity">-</button>
            <input type="number" value="${itemQuantity}" min="1" class="cart-item-quantity-input" data-item-id="${itemId}">
            <button class="cart-item-quantity-btn increase-quantity" aria-label="Increase quantity">+</button>
        </div>
        <button class="cart-item-remove-btn" aria-label="Remove item">
            <i class='bx bx-trash'></i>
        </button>
    `;

    itemDiv.querySelector('.decrease-quantity').addEventListener('click', () => {
        updateQuantity(itemId, -1);
    });
    itemDiv.querySelector('.increase-quantity').addEventListener('click', () => {
        updateQuantity(itemId, 1);
    });
    itemDiv.querySelector('.cart-item-quantity-input').addEventListener('change', (e) => {
        updateQuantityDirectly(itemId, parseInt(e.target.value));
    });
    itemDiv.querySelector('.cart-item-remove-btn').addEventListener('click', (e) => {
        e.stopPropagation(); 
        confirmRemoveItem(itemId);
    });

    return itemDiv;
};

/**
 * Updates the quantity of an item in the cart.
 * @param {string} itemId The ID (internal product ID) of the item to update.
 * @param {number} change The amount to change the quantity by (e.g., -1 or 1).
 */
const updateQuantity = (itemId, change) => {
    let cartItems = loadCartItems();
    const itemIndex = cartItems.findIndex(item => item.id === itemId);

    if (itemIndex > -1) {
        cartItems[itemIndex].quantity += change;
        if (cartItems[itemIndex].quantity < 1) {
            removeItem(itemId);
            return; 
        }
        saveCartItems(cartItems);
    } else {
        console.warn(`[updateQuantity] Item with ID ${itemId} not found in cart for quantity update.`);
    }
};

/**
 * Updates the quantity of an item directly from input field.
 * @param {string} itemId The ID (internal product ID) of the item to update.
 * @param {number} newQuantity The new quantity.
 */
const updateQuantityDirectly = (itemId, newQuantity) => {
    let cartItems = loadCartItems();
    const itemIndex = cartItems.findIndex(item => item.id === itemId);

    if (itemIndex > -1) {
        if (newQuantity < 1 || isNaN(newQuantity)) { 
            removeItem(itemId);
            return;
        }
        cartItems[itemIndex].quantity = newQuantity;
        saveCartItems(cartItems);
    } else {
        console.warn(`[updateQuantityDirectly] Item with ID ${itemId} not found in cart for direct quantity update.`);
    }
};

/**
 * Initiates the item removal confirmation.
 * @param {string} itemId The ID (internal product ID) of the item to confirm removal.
 */
const confirmRemoveItem = (itemId) => {
    itemToRemoveId = itemId;
    openModal(confirmRemoveModal);
    console.log(`[confirmRemoveItem] Confirming removal for item ID: ${itemId}`);
};

/**
 * Removes an item from the cart.
 * This is called after user confirms in the modal.
 */
const removeItem = (itemId) => {
    let cartItems = loadCartItems();
    const initialLength = cartItems.length;
    cartItems = cartItems.filter(item => item.id !== itemId);
    if (cartItems.length < initialLength) {
        console.log(`[removeItem] Item removed: ${itemId}. New cart size: ${cartItems.length}`); 
    } else {
        console.warn(`[removeItem] Item with ID ${itemId} not found to remove.`);
    }
    saveCartItems(cartItems); 
    closeModal(confirmRemoveModal); 
};

// Event listeners for remove confirmation modal
confirmRemoveBtn.addEventListener('click', () => {
    if (itemToRemoveId) {
        removeItem(itemToRemoveId);
        itemToRemoveId = null; 
    }
});

cancelRemoveBtn.addEventListener('click', () => {
    closeModal(confirmRemoveModal);
    itemToRemoveId = null; 
});

/**
 * Recalculates and displays cart totals including GST.
 */
const updateCartTotals = () => {
    const cartItems = loadCartItems();
    let subtotal = 0;
    cartItems.forEach(item => {
        subtotal += (typeof item.price === 'number' ? item.price : 0) * (typeof item.quantity === 'number' ? item.quantity : 0);
    });

    const gstAmount = subtotal * GST_RATE;
    const total = subtotal + gstAmount;

    cartSubtotalSpan.textContent = subtotal.toLocaleString('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
    });
    cartGstSpan.textContent = gstAmount.toLocaleString('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
    });
    cartTotalSpan.textContent = total.toLocaleString('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
    });
    console.log('[updateCartTotals] Cart totals updated. Subtotal:', subtotal, 'GST:', gstAmount, 'Total:', total); 
    return { subtotal, gstAmount, total }; 
};

/**
 * Updates the overall cart display: items list, totals, and empty message.
 */
const updateCartDisplay = () => {
    const cartItems = loadCartItems();
    cartItemsList.querySelectorAll('.cart-item').forEach(itemElement => itemElement.remove());

    if (cartItems.length === 0) {
        noItemsMessage.classList.remove('hidden'); 
        proceedToCheckoutBtn.disabled = true; 
        proceedToCheckoutBtn.classList.add('opacity-50', 'cursor-not-allowed');
    } else {
        noItemsMessage.classList.add('hidden'); 
        cartItems.forEach(item => {
            const itemElement = createCartItemElement(item);
            if (itemElement) { 
                 cartItemsList.appendChild(itemElement);
            }
        });
        proceedToCheckoutBtn.disabled = false; 
        proceedToCheckoutBtn.classList.remove('opacity-50', 'cursor-not-allowed');
    }
    updateCartTotals();
    updateHeaderCartCount();
    adjustFooterPosition(); 
};

/**
 * Updates the cart item count in the header navigation.
 */
const updateHeaderCartCount = () => {
    const cartItems = loadCartItems();
    const totalItems = cartItems.reduce((sum, item) => sum + (typeof item.quantity === 'number' ? item.quantity : 0), 0);
    if (totalItems > 0) {
        headerCartItemCount.textContent = totalItems;
        headerCartItemCount.classList.remove('hidden');
    } else {
        headerCartItemCount.classList.add('hidden');
    }
    console.log(`[updateHeaderCartCount] Header cart count updated to: ${totalItems}`);
};

/**
 * Dynamically adjusts the footer's top margin to ensure a consistent gap
 * between the last cart item (or cart summary if it's the dominant height)
 * and the footer, and also pushes the footer to the bottom of the viewport
 * if content is short.
 */
function adjustFooterPosition() {
    const mainElement = document.querySelector('main');
    const cartContainerElement = document.getElementById('cart-container'); 
    const footer = document.querySelector('footer');

    if (!mainElement || !cartContainerElement || !footer) {
        console.warn("Required elements for footer adjustment not found on cart page.");
        return;
    }

    footer.style.marginTop = '0px'; 
    const desiredMinGap = 60; 

    const cartContainerBottom = cartContainerElement.getBoundingClientRect().bottom;
    const footerTop = footer.getBoundingClientRect().top;

    const currentGap = footerTop - cartContainerBottom;

    if (currentGap < desiredMinGap) {
        const neededMargin = desiredMinGap - currentGap;
        footer.style.marginTop = `${neededMargin}px`;
    } else {
        const headerHeight = document.querySelector('header').offsetHeight;
        const mainContentHeightExcludingFooter = window.innerHeight - headerHeight - footer.offsetHeight - desiredMinGap;

        if (mainElement.offsetHeight < mainContentHeightExcludingFooter) {
            const extraSpaceNeeded = mainContentHeightExcludingFooter - mainElement.offsetHeight;
            footer.style.marginTop = `${extraSpaceNeeded + desiredMinGap}px`;
        } else {
            footer.style.marginTop = `${desiredMinGap}px`;
        }
    }
    console.log("[adjustFooterPosition] Footer adjusted. Current gap:", currentGap);
}


// --- Checkout Process Flow ---

// Step 1: Proceed to Checkout -> Open User Details Modal
proceedToCheckoutBtn.addEventListener('click', async () => {
    const user = auth.currentUser;
    if (!user) {
        console.warn("[checkout] User not signed in. Prompting sign-in.");
        checkoutMessageTitle.textContent = "Sign In Required";
        checkoutMessageText.textContent = "Please sign in to complete your purchase.";
        openModal(checkoutMessageModal);
        return;
    }

    const cartItems = loadCartItems();
    if (cartItems.length === 0) {
        console.warn("[checkout] Cart is empty. Cannot proceed to checkout.");
        checkoutMessageTitle.textContent = "Cart Empty";
        checkoutMessageText.textContent = "Please add items to your cart before proceeding to checkout.";
        openModal(checkoutMessageModal);
        return;
    }

    currentUserDetails.uid = user.uid; // Store Firebase Auth UID
    await fetchUserDetails(user.uid); // Fetch and display user details
    openModal(userDetailsModal);
});

closeUserDetailsModal.addEventListener('click', () => {
    closeModal(userDetailsModal);
});


async function fetchUserDetails(firebaseAuthUid) {
    try {
        const usersCollectionRef = collection(db, "users");
        const q = query(usersCollectionRef, where("uid", "==", firebaseAuthUid));
        const querySnapshot = await getDocs(q);

        let usernameVal = '';
        let phoneNoVal = '';
        let addressVal = '';
        let firestoreDocIdVal = null;

        if (!querySnapshot.empty) {
            const userDoc = querySnapshot.docs[0];
            const userData = userDoc.data();
            firestoreDocIdVal = userDoc.id; 

            usernameVal = userData.username || '';
            phoneNoVal = userData.phoneNumber || ''; 
            addressVal = userData.address || '';     

            console.log(`[fetchUserDetails] Found user document with ID: ${firestoreDocIdVal}`);
            console.log(`[fetchUserDetails] Fetched data: Username: ${usernameVal}, Phone: ${phoneNoVal}, Address: ${addressVal}`);

        } else {
            console.warn(`[fetchUserDetails] User document with UID ${firebaseAuthUid} not found in 'users' collection. Displaying empty fields.`);
            firestoreDocIdVal = firebaseAuthUid; 
        }

        currentUserDetails.username = usernameVal;
        // Extract only the 10 digits if +91 is present
        currentUserDetails.phoneNo = phoneNoVal.startsWith('+91') ? phoneNoVal.substring(3) : phoneNoVal;
        currentUserDetails.address = addressVal;
        currentUserDetails.firestoreDocId = firestoreDocIdVal; 

        displayUsername.value = currentUserDetails.username;
        displayPhoneNo.value = currentUserDetails.phoneNo; // Display only 10 digits
        displayAddress.value = currentUserDetails.address;

        // Clear any previous inline error messages
        phoneErrorMessage.classList.add('hidden');
        addressErrorMessage.classList.add('hidden');
        
        confirmUserDetailsBtn.disabled = false;
        confirmUserDetailsBtn.classList.remove('opacity-50', 'cursor-not-allowed');

    } catch (error) {
        console.error("[fetchUserDetails] Error fetching user details:", error);
        displayUsername.value = 'Error fetching username';
        displayPhoneNo.value = 'Error fetching phone';
        displayAddress.value = 'Error fetching address';
        checkoutMessageTitle.textContent = "Error Loading Details";
        checkoutMessageText.textContent = `There was an error loading your profile details. Please try again. Error: ${error.message || error}.`;
        openModal(checkoutMessageModal);
        confirmUserDetailsBtn.disabled = true;
        confirmUserDetailsBtn.classList.add('opacity-50', 'cursor-not-allowed');
    }
}

// Step 2: Confirm User Details -> Open Payment Options Modal (and save changes)
confirmUserDetailsBtn.addEventListener('click', async () => {
    phoneErrorMessage.classList.add('hidden');
    addressErrorMessage.classList.add('hidden');

    const updatedUsername = displayUsername.value.trim();
    const updatedPhoneNo = displayPhoneNo.value.trim();
    const updatedAddress = displayAddress.value.trim();

    let isValid = true;

    // Validate Phone No. for 10 digits
    if (updatedPhoneNo === '' || !/^\d{10}$/.test(updatedPhoneNo)) {
        phoneErrorMessage.textContent = "Please enter a valid 10-digit phone number.";
        phoneErrorMessage.classList.remove('hidden');
        isValid = false;
    }
    // Validate Address
    if (updatedAddress === '') {
        addressErrorMessage.textContent = "Delivery address is required.";
        addressErrorMessage.classList.remove('hidden');
        isValid = false;
    }
    // Username is non-editable, but ensure it's not empty for the order
    if (updatedUsername === '') {
        checkoutMessageTitle.textContent = "Missing Username";
        checkoutMessageText.textContent = "Your username is missing. Please ensure your profile has a username.";
        openModal(checkoutMessageModal);
        isValid = false;
    }

    if (!isValid) {
        return; 
    }

    currentUserDetails.username = updatedUsername;
    currentUserDetails.phoneNo = updatedPhoneNo; // Store only 10 digits here internally for now
    currentUserDetails.address = updatedAddress;

    try {
        const docToUpdateId = currentUserDetails.firestoreDocId || currentUserDetails.uid;

        const userDocRef = doc(db, "users", docToUpdateId);
        
        // Prepend +91 before saving to Firestore
        const phoneNumberToSave = `+91${currentUserDetails.phoneNo}`;

        await setDoc(userDocRef, {
            username: currentUserDetails.username, 
            phoneNumber: phoneNumberToSave, // Save with +91 prefix
            address: currentUserDetails.address,
            uid: currentUserDetails.uid 
        }, { merge: true });
        
        console.log(`[confirmUserDetailsBtn] User details updated/saved in Firestore for doc ID: ${docToUpdateId}.`);
        closeModal(userDetailsModal);
        openModal(paymentOptionsModal);
    } catch (error) {
        console.error("[confirmUserDetailsBtn] Error updating user details:", error);
        checkoutMessageTitle.textContent = "Update Failed";
        checkoutMessageText.textContent = `Failed to update delivery details: ${error.message}. Please try again.`;
        openModal(checkoutMessageModal);
    }
});

closePaymentOptionsModal.addEventListener('click', () => {
    closeModal(paymentOptionsModal);
});

// Step 3a: Choose Online Payment
payOnlineBtn.addEventListener('click', () => {
    selectedPaymentMethod = 'Online';
    qrCodeDisplayArea.classList.remove('hidden');
    
    const cartTotal = updateCartTotals().total;
    // Construct UPI QR code data
    // IMPORTANT: Replace 'yourupiid@bank' with your actual UPI ID for a functional QR code
    const qrData = `upi://pay?pa=yourupiid@bank&pn=NexShop&mc=0000&tid=${Date.now()}&am=${cartTotal.toFixed(2)}&cu=INR`;
    qrCodeImage.src = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(qrData)}`;
    
    payOnlineBtn.disabled = true;
    cashOnDeliveryBtn.disabled = true;
    payOnlineBtn.classList.add('opacity-50', 'cursor-not-allowed');
    cashOnDeliveryBtn.classList.add('opacity-50', 'cursor-not-allowed');
});

confirmOnlinePaymentBtn.addEventListener('click', async () => {
    confirmOnlinePaymentBtn.textContent = 'Processing...';
    confirmOnlinePaymentBtn.disabled = true;
    confirmOnlinePaymentBtn.classList.add('opacity-50', 'cursor-not-allowed');
    
    await finalizeCheckout(selectedPaymentMethod);
    closeModal(paymentOptionsModal); 
});


// Step 3b: Choose Cash on Delivery
cashOnDeliveryBtn.addEventListener('click', async () => {
    selectedPaymentMethod = 'Cash on Delivery';
    await finalizeCheckout(selectedPaymentMethod);
    closeModal(paymentOptionsModal); 
});

// Finalize Checkout (Firestore Transaction)
async function finalizeCheckout(paymentMethod) {
    const user = auth.currentUser; 
    const cartItems = loadCartItems(); 

    const { subtotal, gstAmount, total } = updateCartTotals();

    try {
        const simplifiedOrderItems = [];
        const categoryDataCache = new Map();
        const categoryUpdates = new Map();

        await runTransaction(db, async (transaction) => {
            console.log("[finalizeCheckout] Starting Firestore transaction...");

            const userOrderDocRef = doc(db, "orders", currentUserDetails.firestoreDocId || currentUserDetails.uid); 
            const userOrderDocSnap = await transaction.get(userOrderDocRef);
            let currentPurchaseHistory = userOrderDocSnap.exists() ? (userOrderDocSnap.data().purchaseHistory || []) : [];
            console.log(`[finalizeCheckout/transaction/reads] Fetched user order history for UID: ${currentUserDetails.uid}, Doc ID: ${currentUserDetails.firestoreDocId}.`);

            const uniqueCategories = new Set(cartItems.map(item => item.category));
            for (const category of uniqueCategories) {
                if (!category || typeof category !== 'string' || category.length === 0) {
                    console.warn(`[finalizeCheckout/transaction/reads] Skipping invalid category: "${category}"`);
                    continue;
                }
                const catDocRef = doc(db, "products", category);
                const catDocSnap = await transaction.get(catDocRef);
                categoryDataCache.set(category, catDocSnap);
            }

            for (const cartItem of cartItems) {
                if (!cartItem || typeof cartItem.id !== 'string' || cartItem.id.length === 0 || 
                    typeof cartItem.category !== 'string' || cartItem.category.length === 0) {
                    console.error(`[finalizeCheckout/transaction/prepare] Skipping malformed cart item:`, cartItem);
                    continue; 
                }

                const categoryDocSnap = categoryDataCache.get(cartItem.category);
                let productDetailsFromDB = {}; 
                let itemsInThatCategory = categoryUpdates.has(cartItem.category) 
                                        ? [...categoryUpdates.get(cartItem.category)] 
                                        : (categoryDocSnap && categoryDocSnap.exists() && Array.isArray(categoryDocSnap.data().items)) 
                                            ? [...categoryDocSnap.data().items] 
                                            : []; 

                const productIndexInArray = itemsInThatCategory.findIndex(p => p && typeof p.id === 'string' && p.id === cartItem.id);

                if (productIndexInArray !== -1) {
                    const fetchedProductData = itemsInThatCategory[productIndexInArray];
                    productDetailsFromDB = { ...fetchedProductData };

                    fetchedProductData.totalSales = (fetchedProductData.totalSales || 0) + cartItem.quantity;
                    categoryUpdates.set(cartItem.category, itemsInThatCategory);

                } else {
                    console.warn(`[finalizeCheckout/transaction/prepare] Product with ID "${cartItem.id}" not found in category "${cartItem.category}" document's items array. Using data from cartItem for order snapshot.`);
                    productDetailsFromDB = {
                        name: cartItem.productName || 'Unknown Product',
                        price: cartItem.price,
                        description: cartItem.description || 'Product details unavailable.',
                        mainImageUrl: cartItem.mainImage || 'https://placehold.co/100x100/cccccc/333333?text=N/A',
                        thumbnailUrls: [], 
                        subCategory: cartItem.subCategory || '', 
                        totalSales: cartItem.totalSalesAtPurchase || 0,
                    };
                }

                const itemGstAmount = (productDetailsFromDB.price * cartItem.quantity) * GST_RATE;

                simplifiedOrderItems.push({
                    Name: productDetailsFromDB.name,
                    Price: productDetailsFromDB.price,
                    Description: productDetailsFromDB.description,
                    Category: cartItem.category, 
                    'Sub Category': productDetailsFromDB.subCategory || '', 
                    Quantity: cartItem.quantity,
                    'Main Image URL': productDetailsFromDB.mainImageUrl,
                    thumbnailURLs: productDetailsFromDB.thumbnailUrls || [], 
                    'Total GST': itemGstAmount, 
                    
                    productIdInArray: cartItem.id, 
                    totalSalesAtPurchase: productDetailsFromDB.totalSales, 
                });
            }

            for (const [categoryName, updatedItems] of categoryUpdates.entries()) {
                const catDocRef = doc(db, "products", categoryName);
                transaction.update(catDocRef, { items: updatedItems });
            }

            const newOrderEntry = {
                orderTimestampId: Date.now(), 
                orderDate: new Date().toISOString(), 
                items: simplifiedOrderItems, 
                subtotalAmount: subtotal,
                gstAmount: gstAmount, 
                totalAmount: total,
                status: 'Completed',
                deliveryAddress: currentUserDetails.address, 
                contactPhone: `+91${currentUserDetails.phoneNo}`, // Save with +91 prefix in order history
                paymentMethod: paymentMethod                  
            };
            currentPurchaseHistory.push(newOrderEntry);
            transaction.set(userOrderDocRef, { 
                userId: user.uid,
                username: currentUserDetails.username, 
                purchaseHistory: currentPurchaseHistory 
            }, { merge: false });
            console.log(`[finalizeCheckout/transaction/writes] Updated user purchase history for: ${currentUserDetails.username}`);
        }); 

        console.log("Transaction successfully committed. Order placed and saved to Firestore.");

        checkoutMessageTitle.textContent = "Order Placed!";
        checkoutMessageText.textContent = "Your order has been successfully placed. Thank you for shopping with NexShop.in!";
        openModal(checkoutMessageModal);

        localStorage.removeItem('cartItems');
        updateCartDisplay(); 

    } catch (error) {
        console.error("[finalizeCheckout] Error during checkout process (transaction failed):", error);
        checkoutMessageTitle.textContent = "Checkout Failed";
        checkoutMessageText.textContent = `There was an error processing your order. Please try again. Error: ${error.message || error}.`;
        openModal(checkoutMessageModal);
    }
}


// --- Initial Load and Authentication State Listener ---
document.addEventListener('DOMContentLoaded', () => {
    updateCartDisplay(); 

    onAuthStateChanged(auth, (user) => {
        if (user) {
            signInButton.classList.add('hidden'); 
            profileLink.classList.remove('hidden'); 
            console.log("[DOMContentLoaded] User is signed in:", user.email);
        } else {
            signInButton.classList.remove('hidden'); 
            profileLink.classList.add('hidden'); 
            console.log("[DOMContentLoaded] User is signed out.");
        }
        updateHeaderCartCount(); 
    });

    window.addEventListener('resize', adjustFooterPosition); 

    // Correctly attach event listener for the closeCheckoutMessageModal button
    // This will now handle redirection if the title is "Order Placed!"
    closeCheckoutMessageModal.addEventListener('click', () => {
        const title = checkoutMessageTitle.textContent;
        closeModal(checkoutMessageModal); // Close the modal first
        if (title === "Order Placed!") {
            window.location.href = '../../'; // Redirect to home page
        }
    });
});