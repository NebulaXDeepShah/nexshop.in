import { initializeApp } from "https://www.gstatic.com/firebasejs/9.19.1/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut, updatePassword, EmailAuthProvider, reauthenticateWithCredential } from "https://www.gstatic.com/firebasejs/9.19.1/firebase-auth.js";
import { getFirestore, doc, getDoc, updateDoc, query, collection, where, getDocs, setDoc, deleteDoc } from "https://www.gstatic.com/firebasejs/9.19.1/firebase-firestore.js";

// IMPORTANT: Replace with your actual Firebase project configuration
const firebaseConfig = {
    apiKey: "AIzaSyDUc-l4omgQhOwvOApmT__kdJV4ayr7Spk",
    authDomain: "admin-app-bhs-ix.firebaseapp.com",
    projectId: "admin-app-bhs-ix",
    storageBucket: "admin-app-bhs-ix.appspot.com",
    messagingSenderId: "649253202177",
    appId: "1:649253202177:web:ea29c8223572dba26bd300",
    measurementId: "G-SHW5W22KF7"
};

let app, auth, db;

// Initialize Firebase only if API key is present
if (!firebaseConfig.apiKey || firebaseConfig.apiKey.includes('YOUR_API_KEY')) {
    console.error("Firebase CONFIGURATION_NOT_FOUND: Please update firebaseConfig with your actual project details.");
    const errorMessage = "Firebase is not configured. Please update 'firebaseConfig' in the script.";
    const modal = document.createElement('div');
    modal.style.cssText = `
        position: fixed; top: 0; left: 0; width: 100%; height: 100%;
        background-color: rgba(0,0,0,0.7); display: flex; justify-content: center; align-items: center;
        z-index: 9999;
    `;
    modal.innerHTML = `
        <div style="background-color: white; padding: 20px; border-radius: 8px; box-shadow: 0 4px 8px rgba(0,0,0,0.2); text-align: center;">
            <p>${errorMessage}</p>
            <button onclick="this.closest('div.modal-overlay').remove()" style="margin-top: 15px; padding: 8px 15px; background-color: #007bff; color: white; border: none; border-radius: 5px; cursor: pointer;">OK</button>
        </div>
    `;
    modal.classList.add('modal-overlay');
    document.body.appendChild(modal);
} else {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
}

// Define the admin email for role checking
const ADMIN_EMAIL = "deepdshah22@gmail.com";

// --- DOM Elements (Original sections, untouched) ---
const profileUsernameSpan = document.getElementById('profileUsername');
const profileEmailSpan = document.getElementById('profileEmail');
const signOutButton = document.getElementById('signOutButton');

const changePasswordForm = document.getElementById('changePasswordForm');
const currentPasswordInput = document.getElementById('currentPassword');
const newPasswordInput = document.getElementById('newPassword');
const confirmNewPasswordInput = document.getElementById('confirmNewPassword');
const passwordChangeMessage = document.getElementById('passwordChangeMessage');

const updateContactInfoForm = document.getElementById('updateContactInfoForm');
const displayPhoneNumber = document.getElementById('displayPhoneNumber');
const displayAddress = document.getElementById('displayAddress');
const phoneNumberInput = document.getElementById('phoneNumber');
const addressInput = document.getElementById('address');
const contactInfoMessage = document.getElementById('contactInfoMessage');
const contactPhoneError = document.getElementById('contactPhoneError');
const contactAddressError = document.getElementById('contactAddressError');


// Dealer specific elements (Original sections, untouched)
const dealerStatusMessage = document.getElementById('dealerStatusMessage');
const becomeDealerButton = document.getElementById('becomeDealerButton');
const leaveDealerButton = document.getElementById('leaveDealerButton');
const cancelApplicationButton = document.getElementById('cancelApplicationButton');
const adminMessageDiv = document.getElementById('adminMessage');

// Dealer Application Modal elements (Original sections, untouched)
const dealerApplicationModal = document.getElementById('dealerApplicationModal');
const closeDealerModal = document.getElementById('closeDealerModal');
const dealerApplicationForm = document.getElementById('dealerApplicationForm');
const businessNameInput = document.getElementById('businessName');
const productTypeInput = document.getElementById('productType');
const businessDescriptionInput = document.getElementById('businessDescription');
const dealerApplicationMessage = document.getElementById('dealerApplicationMessage');

// Header cart item count (Original sections, untouched)
const headerCartItemCount = document.getElementById('cartItemCount');


// --- NEW/MODIFIED: Order History Section Elements ---
const ordersContainer = document.getElementById('ordersContainer'); // Main container for orders
const noOrdersMessage = document.getElementById('noOrdersMessage'); // Message when no orders

// --- NEW/MODIFIED: Generic Message Modal Elements ---
const messageModal = document.getElementById('messageModal');
const modalTitle = messageModal.querySelector('#modalTitle');
const modalText = messageModal.querySelector('#modalText');
const closeModalButton = messageModal.querySelector('#closeModalButton');

// --- NEW/MODIFIED: Order Product Detail Modal Elements ---
const orderProductDetailModal = document.getElementById('orderProductDetailModal');
const closeOrderProductDetailModal = document.getElementById('closeOrderProductDetailModal');
const orderDetailMainImage = document.getElementById('orderDetailMainImage');
const orderDetailThumbnailsContainer = document.getElementById('orderDetailThumbnailsContainer');
const orderDetailProductName = document.getElementById('orderDetailProductName');
const orderDetailProductPrice = document.getElementById('orderDetailProductPrice');
const orderDetailProductDescription = document.getElementById('orderDetailProductDescription');
const orderDetailProductCategory = document.getElementById('orderDetailProductCategory');
const orderDetailProductSubCategory = document.getElementById('orderDetailProductSubCategory'); // For clothes category
const orderDetailProductQuantity = document.getElementById('orderDetailProductQuantity');
const orderDetailProductGST = document.getElementById('orderDetailProductGST');
const orderDetailOrderId = document.getElementById('orderDetailOrderId');
const orderDetailOrderDate = document.getElementById('orderDetailOrderDate');
const orderDetailTotalAmount = document.getElementById('orderDetailTotalAmount'); // Total amount for the entire order
const orderDetailOrderStatus = document.getElementById('orderDetailOrderStatus'); // Status for the entire order


// --- NEW/MODIFIED: All Purchased Products Modal Elements ---
const allPurchasedProductsModal = document.getElementById('allPurchasedProductsModal');
const closeAllPurchasedProductsModal = document.getElementById('closeAllPurchasedProductsModal');
const allPurchasedProductsOrderId = document.getElementById('allPurchasedProductsOrderId');
const allPurchasedProductsList = document.getElementById('allPurchasedProductsList');


let currentUser = null;
let currentFirestoreUserDocId = null; // Stores the Firestore document ID for the user from 'users' collection


// --- Helper Functions for Modals ---
const openModal = (modalElement) => {
    if (!modalElement) return;
    modalElement.classList.remove('hidden');
    setTimeout(() => {
        modalElement.classList.add('show'); // Use 'show' as per your original modal CSS
    }, 10);
};

const closeModal = (modalElement) => {
    if (!modalElement) return;
    modalElement.classList.remove('show');
    setTimeout(() => {
        modalElement.classList.add('hidden');
        // Specific cleanup for modals
        if (modalElement === dealerApplicationModal) {
            if (dealerApplicationForm) dealerApplicationForm.reset();
            if (dealerApplicationMessage) dealerApplicationMessage.style.display = 'none'; // Use style.display for this
        } else if (modalElement === orderProductDetailModal) {
            if (orderDetailMainImage) orderDetailMainImage.src = 'https://placehold.co/400x400/cccccc/333333?text=Product+Image'; // Reset image
            if (orderDetailThumbnailsContainer) orderDetailThumbnailsContainer.innerHTML = ''; // Clear thumbnails
            // Clear all detail fields
            orderDetailProductName.textContent = '';
            orderDetailProductPrice.textContent = '';
            orderDetailProductDescription.textContent = '';
            orderDetailProductCategory.textContent = '';
            // Ensure subcategory parent is hidden on close
            if (orderDetailProductSubCategory && orderDetailProductSubCategory.parentElement) {
                 orderDetailProductSubCategory.parentElement.classList.add('hidden');
            }
            orderDetailProductQuantity.textContent = '';
            orderDetailProductGST.textContent = '';
            orderDetailOrderId.textContent = '';
            orderDetailOrderDate.textContent = '';
            orderDetailTotalAmount.textContent = '';
            orderDetailOrderStatus.textContent = '';
        } else if (modalElement === allPurchasedProductsModal) {
            if (allPurchasedProductsList) allPurchasedProductsList.innerHTML = ''; // Clear products
        }
    }, 300);
};

// Generic Message Modal Close Button
if (closeModalButton) {
    closeModalButton.addEventListener('click', () => {
        closeModal(messageModal);
    });
}

// Dealer Modal Close Button
if (closeDealerModal) {
    closeDealerModal.addEventListener('click', (e) => {
        if (e.target === dealerApplicationModal || e.target === closeDealerModal) {
            closeModal(dealerApplicationModal);
        }
    });
}

// Order Product Detail Modal Close Button
if (closeOrderProductDetailModal) {
    closeOrderProductDetailModal.addEventListener('click', (e) => {
        if (e.target === orderProductDetailModal || e.target === closeOrderProductDetailModal) {
            closeModal(orderProductDetailModal);
        }
    });
}

// All Purchased Products Modal Close Button
if (closeAllPurchasedProductsModal) {
    closeAllPurchasedProductsModal.addEventListener('click', (e) => {
        if (e.target === allPurchasedProductsModal || e.target === closeAllPurchasedProductsModal) {
            closeModal(allPurchasedProductsModal);
        }
    });
}

/**
 * Displays a message in the generic modal.
 * @param {string} title
 * @param {string} message
 */
const showGenericMessageModal = (title, message) => {
    if (modalTitle && modalText && messageModal) {
        modalTitle.textContent = title;
        modalText.textContent = message;
        openModal(messageModal);
    } else {
        console.error("Generic message modal elements not found.");
    }
};

// Helper function to display messages within sections (retained from your original code)
const showSectionMessage = (element, message, type) => {
    if (element) {
        element.textContent = message;
        element.className = `message-box ${type}`;
        element.style.display = 'block';
        setTimeout(() => {
            element.style.display = 'none';
            element.textContent = '';
        }, 5000);
    } else {
        console.error("Attempted to show message on a null element:", message);
    }
};

// --- Profile Data Management ---

/**
 * Fetches user profile data from Firestore and populates the UI.
 * This also sets currentFirestoreUserDocId for order fetching.
 * @param {Object} user The Firebase Auth User object.
 */
async function fetchUserProfileAndPopulateUI(user) {
    try {
        const usersCollectionRef = collection(db, "users");
        // Query for a document where 'uid' field matches the user's UID
        const qUsers = query(usersCollectionRef, where("uid", "==", user.uid));
        const querySnapshotUsers = await getDocs(qUsers);

        if (!querySnapshotUsers.empty) {
            const userDoc = querySnapshotUsers.docs[0];
            const userData = userDoc.data();
            currentFirestoreUserDocId = userData.username || user.uid; // Use username as doc ID for orders if available, else UID

            // Populate Account Information
            if (profileUsernameSpan) profileUsernameSpan.textContent = userData.username || 'N/A';
            if (profileEmailSpan) profileEmailSpan.textContent = user.email || 'N/A';

            // Populate Contact Information display spans
            if (displayPhoneNumber) displayPhoneNumber.textContent = userData.phoneNumber || 'N/A';
            if (displayAddress) displayAddress.textContent = userData.address || 'N/A';

            // Populate Contact Information input fields for editing
            if (phoneNumberInput) phoneNumberInput.value = (userData.phoneNumber && userData.phoneNumber.startsWith('+91')) ? userData.phoneNumber.substring(3) : '';
            if (addressInput) addressInput.value = userData.address || '';

        } else {
            console.warn(`User document not found in 'users' collection for UID: ${user.uid}. Displaying defaults.`);
            // Defaulting for display spans and input fields if no user doc
            if (profileUsernameSpan) profileUsernameSpan.textContent = 'N/A'; // Or a placeholder based on email
            if (profileEmailSpan) profileEmailSpan.textContent = user.email || 'N/A';
            if (displayPhoneNumber) displayPhoneNumber.textContent = 'N/A';
            if (displayAddress) displayAddress.textContent = 'N/A';
            if (phoneNumberInput) phoneNumberInput.value = '';
            if (addressInput) addressInput.value = '';
            // If no user doc, default currentFirestoreUserDocId to UID
            currentFirestoreUserDocId = user.uid; 
        }
    } catch (error) {
        console.error("Error fetching user profile:", error);
        showGenericMessageModal("Error", "Failed to load user profile. Please try again.");
    }
}


/**
 * Handles password update for the current user. (Original, untouched)
 */
if (changePasswordForm) {
    changePasswordForm.addEventListener('submit', async (e) => {
        e.preventDefault(); // Prevent default form submission

        if (!currentUser) {
            showGenericMessageModal("Error", "You must be signed in to change your password.");
            return;
        }

        if (passwordChangeMessage) passwordChangeMessage.style.display = 'none'; // Clear previous messages

        const currentPassword = currentPasswordInput.value;
        const newPassword = newPasswordInput.value;
        const confirmNewPassword = confirmNewPasswordInput.value;

        if (newPassword !== confirmNewPassword) {
            showSectionMessage(passwordChangeMessage, "New passwords do not match.", "error");
            return;
        }
        if (newPassword.length < 6) {
            showSectionMessage(passwordChangeMessage, "New password must be at least 6 characters long.", "error");
            return;
        }

        try {
            // Re-authenticate user
            const credential = EmailAuthProvider.credential(currentUser.email, currentPassword);
            await reauthenticateWithCredential(currentUser, credential);

            // Update password
            await updatePassword(currentUser, newPassword);

            showSectionMessage(passwordChangeMessage, "Password updated successfully!", "success");

            // Clear password fields
            currentPasswordInput.value = '';
            newPasswordInput.value = '';
            confirmNewPasswordInput.value = '';

        } catch (error) {
            console.error("Error updating password:", error);
            let errorMessage = "Failed to update password. Please check your current password.";
            if (error.code === 'auth/wrong-password') {
                errorMessage = "Incorrect current password.";
            } else if (error.code === 'auth/weak-password') {
                errorMessage = "New password is too weak. Please choose a stronger one.";
            } else if (error.code === 'auth/requires-recent-login') {
                errorMessage = "Please sign in again to update your password.";
            }
            showSectionMessage(passwordChangeMessage, errorMessage, "error");
        }
    });
}


/**
 * Handles updating the user's phone number and address in Firestore. (Original, untouched)
 */
if (updateContactInfoForm) {
    updateContactInfoForm.addEventListener('submit', async (e) => {
        e.preventDefault(); // Prevent default form submission

        if (!currentUser) {
            showGenericMessageModal("Error", "You must be signed in to update contact info.");
            return;
        }

        // Clear previous errors
        if (contactPhoneError) contactPhoneError.classList.add('hidden');
        if (contactAddressError) contactAddressError.classList.add('hidden');
        if (contactInfoMessage) contactInfoMessage.style.display = 'none';

        const phoneValue = phoneNumberInput.value.trim();
        const addressValue = addressInput.value.trim();

        let isValid = true;

        if (phoneValue === '' || !/^\d{10}$/.test(phoneValue)) {
            if (contactPhoneError) {
                contactPhoneError.textContent = "Please enter a valid 10-digit phone number.";
                contactPhoneError.classList.remove('hidden');
            }
            isValid = false;
        }

        if (addressValue === '') {
            if (contactAddressError) {
                contactAddressError.textContent = "Address is required.";
                contactAddressError.classList.remove('hidden');
            }
            isValid = false;
        }

        if (!isValid) {
            return;
        }

        try {
            // Always use UID for the users collection document ID
            const userDocRef = doc(db, "users", currentUser.uid); 

            // Prepend +91 before saving to Firestore
            const phoneNumberToSave = `+91${phoneValue}`;

            await setDoc(userDocRef, {
                phoneNumber: phoneNumberToSave,
                address: addressValue,
                uid: currentUser.uid, // Ensure UID is always present in the user document
                username: profileUsernameSpan ? profileUsernameSpan.textContent : 'N/A' // Save username too
            }, { merge: true }); // Use merge: true to update existing fields or create new ones

            showSectionMessage(contactInfoMessage, "Contact information updated successfully!", "success");

            // Update displayed contact info immediately
            if (displayPhoneNumber) displayPhoneNumber.textContent = phoneNumberToSave;
            if (displayAddress) displayAddress.textContent = addressValue;

            // Clear input fields after successful save
            if (phoneNumberInput) phoneNumberInput.value = '';
            if (addressInput) addressInput.value = '';
            
        } catch (error) {
            console.error("Error saving contact info:", error);
            showSectionMessage(contactInfoMessage, `Failed to update contact information: ${error.message}`, "error");
        }
    });
}


// --- Dealer Application Functionality (Original, untouched) ---
if (dealerApplicationForm) {
    dealerApplicationForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        showSectionMessage(dealerApplicationMessage, "Dealer applications are currently closed. Thank you for your interest!", "error");
    });
}

if (cancelApplicationButton) {
    cancelApplicationButton.addEventListener('click', async () => {
        showSectionMessage(dealerStatusMessage, "Cancellation of applications is not currently supported.", "error");
    });
}

if (leaveDealerButton) {
    leaveDealerButton.addEventListener('click', async () => {
        const user = auth.currentUser;
        if (!user) {
            showGenericMessageModal("Error", "No user logged in to leave dealer program.");
            return;
        }

        // Using generic modal for confirmation
        showGenericMessageModal("Confirm Action", "Are you sure you want to leave the dealer program? Your dealer information will be removed. This action cannot be undone.");

        // For this scenario, we assume the user confirms if they proceed after seeing the modal.
        // A more robust solution would integrate 'yes'/'no' buttons into the generic modal itself.

        try {
            const dealersRef = collection(db, "dealers");
            const qDealer = query(dealersRef, where("uid", "==", user.uid));
            const dealerSnapshot = await getDocs(qDealer);

            if (dealerSnapshot.empty) {
                showSectionMessage(dealerStatusMessage, "You are not currently registered as a dealer.", "error");
                return;
            }

            const dealerDoc = dealerSnapshot.docs[0];
            const dealerData = dealerDoc.data();

            await deleteDoc(doc(db, "dealers", dealerDoc.id));
            console.log(`User ${user.email} removed from 'dealers' collection.`);

            const userDocRef = doc(db, "users", user.uid); // Always use UID for the users collection
            await setDoc(userDocRef, {
                uid: user.uid,
                username: dealerData.username || (profileUsernameSpan ? profileUsernameSpan.textContent : 'N/A'),
                email: user.email,
                phoneNumber: dealerData.phoneNumber || null,
                address: dealerData.address || null,
                createdAt: dealerData.createdAt || new Date().toISOString(),
                isDealer: false // Explicitly set to false
            }, { merge: true });

            showGenericMessageModal("Success", "You have successfully left the dealer program.");
            
            if (dealerStatusMessage) dealerStatusMessage.textContent = "Want to sell your products on NexShop.in? Apply here!";
            if (becomeDealerButton) {
                becomeDealerButton.textContent = "Apply to be a Dealer";
                becomeDealerButton.disabled = true;
                becomeDealerButton.classList.add('disabled-button');
                becomeDealerButton.classList.remove('primary-button', 'secondary-button');
                becomeDealerButton.style.display = 'block';
                becomeDealerButton.onclick = null;
            }
            if (leaveDealerButton) leaveDealerButton.style.display = 'none';
            if (cancelApplicationButton) cancelApplicationButton.style.display = 'none';
            if (adminMessageDiv) adminMessageDiv.style.display = 'none';

            await fetchUserProfileAndPopulateUI(user);

        } catch (error) {
            console.error("Error leaving dealer program:", error);
            showGenericMessageModal("Error", `Failed to leave dealer program: ${error.message}. Please try again.`);
        }
    });
}


// --- NEW/MODIFIED: Order History Functionality ---

/**
 * Helper function to format date/time to IST.
 * @param {string} isoString ISO date string.
 * @returns {string} Formatted date/time string.
 */
function formatDateTimeToIST(isoString) {
    if (!isoString) return 'N/A';
    try {
        const date = new Date(isoString);
        const options = {
            year: 'numeric', month: 'short', day: 'numeric',
            hour: '2-digit', minute: '2-digit', second: '2-digit',
            hour12: true,
            timeZone: 'Asia/Kolkata'
        };
        return date.toLocaleString('en-IN', options);
    } catch (e) {
        console.error("Error formatting date:", e);
        return isoString;
    }
}

/**
 * Fetches and displays order history for the current user.
 * @param {string} userUid The Firebase Auth UID of the current user.
 */
async function loadOrderHistory(userUid) {
    if (!userUid) {
        if (ordersContainer) ordersContainer.innerHTML = '';
        if (noOrdersMessage) {
            noOrdersMessage.classList.remove('hidden');
            noOrdersMessage.textContent = 'Please sign in to view your order history.';
        }
        adjustFooterPosition();
        return;
    }

    if (ordersContainer) ordersContainer.innerHTML = ''; // Clear previous orders
    if (noOrdersMessage) noOrdersMessage.classList.add('hidden'); // Hide initially

    try {
        // currentFirestoreUserDocId should now hold the username, which is the document ID in 'orders'
        if (!currentFirestoreUserDocId) {
            console.warn("currentFirestoreUserDocId is not set. Cannot fetch orders.");
            if (noOrdersMessage) {
                noOrdersMessage.classList.remove('hidden');
                noOrdersMessage.textContent = "Cannot load orders: User profile data not fully loaded.";
            }
            return;
        }

        const ordersDocRef = doc(db, "orders", currentFirestoreUserDocId); // Use the fetched Firestore Document ID for the user
        const ordersDocSnap = await getDoc(ordersDocRef);

        if (ordersDocSnap.exists()) {
            const orderData = ordersDocSnap.data();
            const purchaseHistory = orderData.purchaseHistory || [];

            if (purchaseHistory.length > 0) {
                // Sort orders by timestamp (most recent first)
                purchaseHistory.sort((a, b) => b.orderTimestampId - a.orderTimestampId);

                purchaseHistory.forEach((order, orderIndex) => {
                    const orderCard = createOrderCard(order, orderIndex);
                    if (ordersContainer) ordersContainer.appendChild(orderCard);
                });
            } else {
                if (noOrdersMessage) {
                    noOrdersMessage.classList.remove('hidden');
                    noOrdersMessage.textContent = "You haven't placed any orders yet.";
                }
            }
        } else {
            if (noOrdersMessage) {
                noOrdersMessage.classList.remove('hidden');
                noOrdersMessage.textContent = "You haven't placed any orders yet.";
            }
        }
    } catch (error) {
        console.error("Error fetching order history:", error);
        showGenericMessageModal("Error", "Failed to load order history. Please try again.");
        if (ordersContainer) ordersContainer.innerHTML = ''; // Clear any partial content
        if (noOrdersMessage) {
            noOrdersMessage.classList.remove('hidden');
            noOrdersMessage.textContent = "Failed to load order history. Please try again.";
        }
    } finally {
        adjustFooterPosition();
    }
}

/**
 * Creates an HTML card for a single order in the Order History section.
 * Displays only the first product's main image and name.
 * Includes "View All Products" button if more than 1 product.
 * @param {Object} order The order object from purchaseHistory.
 * @param {number} orderIndex The index of the order for unique ID generation.
 * @returns {HTMLElement} The created order card element.
 */
const createOrderCard = (order, orderIndex) => {
    const orderCardDiv = document.createElement('div');
    orderCardDiv.className = 'order-card';

    // Ensure there's at least one product to display
    if (order.items && order.items.length > 0) {
        const firstProduct = order.items[0];
        // Create the simplified product card for the first item
        const productCard = createSimplifiedOrderProductCard(firstProduct, order);
        orderCardDiv.appendChild(productCard);

        // Add "View All Products" button if there's more than one product
        if (order.items.length > 1) { // Changed condition to > 1
            const viewAllBtn = document.createElement('button');
            viewAllBtn.className = 'view-all-products-btn';
            viewAllBtn.textContent = `View All ${order.items.length} Products`;
            viewAllBtn.addEventListener('click', () => openAllPurchasedProductsModal(order));
            orderCardDiv.appendChild(viewAllBtn);
        }
    } else {
        // Fallback if an order has no items (shouldn't happen, but for robustness)
        const noProductMessage = document.createElement('p');
        noProductMessage.textContent = `Order #${order.orderTimestampId} has no items.`;
        noProductMessage.className = 'text-gray-500 text-center py-2';
        orderCardDiv.appendChild(noProductMessage);
    }

    return orderCardDiv;
};


/**
 * Creates an HTML card for a single product within an order display (simplified: image and name only).
 * This card is clickable to open the full Purchase Details pop-up.
 * @param {Object} item The product item object from an order's items array.
 * @param {Object} fullOrder The full order object containing order-level details.
 * @returns {HTMLElement} The created simplified product card element.
 */
const createSimplifiedOrderProductCard = (item, fullOrder) => {
    const productCardDiv = document.createElement('div');
    productCardDiv.className = 'order-product-card';
    
    // Store product data AND full order details directly on the element for easy access in click handler
    productCardDiv.dataset.productAndOrderData = JSON.stringify({ product: item, order: fullOrder });

    productCardDiv.innerHTML = `
        <img src="${item.mainImage || 'https://placehold.co/50x50/cccccc/333333?text=No+Image'}" alt="${item.productName || 'Product'}">
        <div class="order-product-card-details">
            <h4>${item.productName || 'Unnamed Product'}</h4>
        </div>
    `;

    productCardDiv.addEventListener('click', () => {
        const data = JSON.parse(productCardDiv.dataset.productAndOrderData);
        openOrderProductDetailModal(data.product, data.order);
    });
    return productCardDiv;
};


/**
 * Opens the "Purchase Details" modal with full information about a specific product and its order.
 * @param {Object} product The product item object from an order's items array.
 * @param {Object} order The full order object.
 */
const openOrderProductDetailModal = (product, order) => {
    if (!orderProductDetailModal) {
        console.error("Order Product Detail modal elements not found.");
        return;
    }
    
    // Populate product details
    if (orderDetailProductName) orderDetailProductName.textContent = product.productName || 'N/A';
    if (orderDetailProductPrice) orderDetailProductPrice.textContent = (typeof product.price === 'number' ? product.price : 0).toLocaleString('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
    });
    if (orderDetailProductDescription) orderDetailProductDescription.textContent = product.description || 'No description available.';
    if (orderDetailProductCategory) orderDetailProductCategory.textContent = product.category || 'N/A';
    
    // Sub Category only for "Clothes"
    if (orderDetailProductSubCategory && orderDetailProductSubCategory.parentElement) {
        if (product.category === 'Clothes') {
            orderDetailProductSubCategory.parentElement.classList.remove('hidden'); // Show parent P tag
            orderDetailProductSubCategory.textContent = product.subCategory || 'N/A';
        } else {
            orderDetailProductSubCategory.parentElement.classList.add('hidden'); // Hide parent P tag
        }
    }

    if (orderDetailProductQuantity) orderDetailProductQuantity.textContent = product.quantity || 1;
    if (orderDetailProductGST) orderDetailProductGST.textContent = (typeof product.totalGst === 'number' ? product.totalGst : 0).toLocaleString('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
    });

    // Populate order details
    if (orderDetailOrderId) orderDetailOrderId.textContent = order.orderTimestampId || 'N/A';
    if (orderDetailOrderDate) orderDetailOrderDate.textContent = order.orderDate ? formatDateTimeToIST(order.orderDate) : 'N/A';
    if (orderDetailTotalAmount) orderDetailTotalAmount.textContent = (typeof order.totalAmount === 'number' ? order.totalAmount : 0).toLocaleString('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
    });
    if (orderDetailOrderStatus) orderDetailOrderStatus.textContent = order.status || 'N/A';


    // Populate Main Image and Thumbnails
    if (orderDetailMainImage) orderDetailMainImage.src = product.mainImage || 'https://placehold.co/400x400/cccccc/333333?text=No+Image';
    
    if (orderDetailThumbnailsContainer) orderDetailThumbnailsContainer.innerHTML = ''; // Clear existing thumbnails

    // Combine mainImage and thumbnailURLs for display
    const images = [product.mainImage, ...(product.thumbnailURLs || [])].filter(url => url);

    if (images.length > 0) {
        images.forEach(imgUrl => {
            const imgElement = document.createElement('img');
            imgElement.src = imgUrl;
            imgElement.alt = product.productName + ' thumbnail';
            imgElement.className = 'w-20 h-20 object-cover rounded-md cursor-pointer border border-gray-200';
            imgElement.addEventListener('click', () => {
                if (orderDetailMainImage) orderDetailMainImage.src = imgUrl;
                // Update active state for thumbnails
                orderDetailThumbnailsContainer.querySelectorAll('img').forEach(img => img.classList.remove('active', 'border-blue-600'));
                imgElement.classList.add('active', 'border-blue-600');
            });
            orderDetailThumbnailsContainer.appendChild(imgElement);
        });
        // Set the first thumbnail as active initially if images exist
        if (orderDetailThumbnailsContainer.firstElementChild) {
            orderDetailThumbnailsContainer.firstElementChild.classList.add('active', 'border-blue-600');
        }
    }

    openModal(orderProductDetailModal);
};

/**
 * Opens the "All Purchased Products" modal, displaying all products in a given order
 * with simplified view (image and name only). These are clickable to open Purchase Details.
 * @param {Object} order The complete order object.
 */
const openAllPurchasedProductsModal = (order) => {
    if (!allPurchasedProductsModal) {
        console.error("All Purchased Products modal elements not found.");
        return;
    }

    if (allPurchasedProductsOrderId) allPurchasedProductsOrderId.textContent = `#${order.orderTimestampId}`;
    if (allPurchasedProductsList) allPurchasedProductsList.innerHTML = ''; // Clear previous items

    order.items.forEach(item => {
        // Reuse createSimplifiedOrderProductCard for consistency in pop-up
        const productCard = createSimplifiedOrderProductCard(item, order); 
        if (allPurchasedProductsList) allPurchasedProductsList.appendChild(productCard);
    });

    openModal(allPurchasedProductsModal);
};


// --- Dynamic Footer Adjustment ---
function adjustFooterPosition() {
    const mainContentDiv = document.querySelector('.main-content'); // Your original main-content div
    const footer = document.querySelector('footer');
    if (!mainContentDiv || !footer) {
        console.warn("Required elements for footer adjustment not found.");
        return;
    }

    footer.style.marginTop = '0px'; // Reset margin
    const desiredMinGap = 60; // Minimum desired space above the footer

    const contentHeight = mainContentDiv.offsetHeight;
    const viewportHeight = window.innerHeight;
    const headerHeight = document.querySelector('header').offsetHeight;

    // Calculate space available for main content (excluding header and footer)
    const minContentHeightForFullViewport = viewportHeight - headerHeight - footer.offsetHeight;

    if (contentHeight < minContentHeightForFullViewport) {
        // Content is shorter than viewport, push footer to bottom
        const extraSpace = minContentHeightForFullViewport - contentHeight;
        footer.style.marginTop = `${extraSpace + desiredMinGap}px`;
    } else {
        // Content is longer than or equal to viewport height, just ensure min gap
        footer.style.marginTop = `${desiredMinGap}px`;
    }
}


// --- Cart Item Count in Header (reused from products/script.js) ---
const loadCartItems = () => {
    try {
        return JSON.parse(localStorage.getItem('cartItems')) || [];
    } catch (e) {
        console.error("Error loading cart from localStorage for header count:", e);
        return [];
    }
};

const updateHeaderCartCount = () => {
    if (!headerCartItemCount) {
        console.warn("Header cart item count element not found.");
        return;
    }

    const cartItems = loadCartItems();
    const totalItems = cartItems.reduce((sum, item) => sum + (typeof item.quantity === 'number' ? item.quantity : 0), 0);
    if (totalItems > 0) {
        headerCartItemCount.textContent = totalItems;
        headerCartItemCount.classList.remove('hidden');
    } else {
        headerCartItemCount.classList.add('hidden');
    }
};


// --- Initial Load and Authentication State Listener ---
document.addEventListener('DOMContentLoaded', () => {
    onAuthStateChanged(auth, async (user) => {
        if (user) {
            currentUser = user;
            
            // Fetch user profile and populate Username, Email, Phone, Address fields
            await fetchUserProfileAndPopulateUI(user); 
            // Load order history after user profile is fetched to ensure currentFirestoreUserDocId is available
            await loadOrderHistory(user.uid); 

            // --- Handle Admin/Dealer/Regular User UI state (Original, untouched) ---
            const userDocRefForStatus = doc(db, "users", user.uid); // Always use UID for the users collection
            const userDocSnapForStatus = await getDoc(userDocRefForStatus);
            
            if (userDocSnapForStatus.exists()) {
                const userDataForStatus = userDocSnapForStatus.data();
                if (user.email === ADMIN_EMAIL) {
                    if (dealerStatusMessage) dealerStatusMessage.textContent = "You are an Administrator.";
                    if (becomeDealerButton) becomeDealerButton.style.display = 'none';
                    if (leaveDealerButton) leaveDealerButton.style.display = 'none';
                    if (cancelApplicationButton) cancelApplicationButton.style.display = 'none';
                    if (adminMessageDiv) adminMessageDiv.style.display = 'block';
                } else if (userDataForStatus.isDealer) {
                    if (dealerStatusMessage) dealerStatusMessage.textContent = "You are currently a verified dealer!";
                    if (becomeDealerButton) {
                        becomeDealerButton.textContent = "Go to Dealer Panel";
                        becomeDealerButton.classList.remove('primary-button', 'disabled-button');
                        becomeDealerButton.classList.add('secondary-button');
                        becomeDealerButton.disabled = false;
                        becomeDealerButton.style.display = 'block';
                        becomeDealerButton.onclick = () => {
                            window.location.href = "../dealer-panel/index.html";
                        };
                    }
                    if (leaveDealerButton) leaveDealerButton.style.display = 'block';
                    if (cancelApplicationButton) cancelApplicationButton.style.display = 'none';
                    if (adminMessageDiv) adminMessageDiv.style.display = 'none';
                } else {
                    // Regular user, not admin, not dealer - keep disabled as per your previous instruction
                    if (dealerStatusMessage) dealerStatusMessage.textContent = "Want to sell your products on NexShop.in? Apply here!";
                    if (becomeDealerButton) {
                        becomeDealerButton.textContent = "Apply to be a Dealer";
                        becomeDealerButton.disabled = true; // Disabled for regular users
                        becomeDealerButton.classList.add('disabled-button');
                        becomeDealerButton.classList.remove('primary-button');
                        becomeDealerButton.style.display = 'block';
                        becomeDealerButton.onclick = null;
                    }
                    if (leaveDealerButton) leaveDealerButton.style.display = 'none';
                    if (cancelApplicationButton) cancelApplicationButton.style.display = 'none';
                    if (adminMessageDiv) adminMessageDiv.style.display = 'none';
                }
            } else {
                // No user document found in 'users' collection, treat as regular user (disabled dealer functions)
                if (dealerStatusMessage) dealerStatusMessage.textContent = "Want to sell your products on NexShop.in? Apply here!";
                if (becomeDealerButton) {
                    becomeDealerButton.textContent = "Apply to be a Dealer";
                    becomeDealerButton.disabled = true; // Disabled for regular users
                    becomeDealerButton.classList.add('disabled-button');
                    becomeDealerButton.classList.remove('primary-button');
                    becomeDealerButton.style.display = 'block';
                    becomeDealerButton.onclick = null;
                }
                if (leaveDealerButton) leaveDealerButton.style.display = 'none';
                if (cancelApplicationButton) cancelApplicationButton.style.display = 'none';
                if (adminMessageDiv) adminMessageDiv.style.display = 'none';
            }
            
        } else {
            currentUser = null;
            // User is signed out, redirect to home page (or sign-in if separate)
            window.location.href = "../"; 
        }
        updateHeaderCartCount(); // Always update cart count
        adjustFooterPosition(); // Adjust footer on load
    });

    window.addEventListener('resize', adjustFooterPosition); // Adjust footer on resize

    // Sign out button event listener
    if (signOutButton) {
        signOutButton.addEventListener('click', async () => {
            try {
                await auth.signOut();
                window.location.href = '../'; // Redirect to home after sign out
            } catch (error) {
                console.error("Error signing out:", error);
                showGenericMessageModal("Error", "Failed to sign out. Please try again.");
            }
        });
    }

    // Initial cart count update
    updateHeaderCartCount();
});