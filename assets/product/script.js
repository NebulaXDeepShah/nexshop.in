// This file handles product display, authentication status, and admin product addition/editing/deletion for the Products page.
// It now also includes product filtering capabilities, category-based display, and Add to Cart functionality.
// FIX: "View in Cart" button now ONLY redirects to cart, no longer re-adds product.
// NEW: Products are now stored within category documents (e.g., products/Electronics/items array).
// NEW: Product objects in the 'items' array include 'id', 'name', 'price', 'description', 'mainImageUrl', 'thumbnailUrls', 'totalSales', 'createdAt'.
// NEW: Product display and detail modal now support multiple images (main + thumbnails).

import { initializeApp } from "https://www.gstatic.com/firebasejs/9.19.1/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/9.19.1/firebase-auth.js";
// Using setDoc for category documents, updateDoc for modifying them, getDoc for fetching
import { getFirestore, collection, getDocs, setDoc, doc, updateDoc, deleteDoc, getDoc, query, where, runTransaction } from "https://www.gstatic.com/firebasejs/9.19.1/firebase-firestore.js";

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
const db = getFirestore(app);

// Admin Email for feature visibility
const ADMIN_EMAIL = "deepdshah22@gmail.com"; // Ensure this is the correct admin email

// Get DOM elements
const productGrid = document.getElementById('product-grid');
const productsLoading = document.getElementById('products-loading');
const productsError = document.getElementById('products-error');
const noProductsMessage = document.getElementById('no-products-message');

const signInButton = document.getElementById('signInButton');
const profileLink = document.getElementById('profileLink');
const headerCartItemCount = document.getElementById('cartItemCount'); // Get header cart count element

// Admin Product Add elements
const addProductBtn = document.getElementById('addProductBtn');
const addProductModal = document.getElementById('addProductModal');
const closeAddProductModal = document.getElementById('closeAddProductModal');
const addProductForm = document.getElementById('addProductForm');
const mainImageUrlInput = document.getElementById('mainImageUrlInput');
const mainImagePreview = document.getElementById('mainImagePreview');
const mainImagePlaceholder = document.getElementById('mainImagePlaceholder');
const addProductMessage = document.getElementById('addProductMessage');

// Admin Product Edit elements
const editProductModal = document.getElementById('editProductModal');
const closeEditProductModal = document.getElementById('closeEditProductModal'); 
const editProductForm = document.getElementById('editProductForm');
const editProductIdInput = document.getElementById('editProductId'); 
const editProductCategoryHidden = document.getElementById('editProductCategoryHidden'); 
const editMainImageUrlInput = document.getElementById('editMainImageUrlInput');
const editMainImagePreview = document.getElementById('editMainImagePreview');
const editMainImagePlaceholder = document.getElementById('editMainImagePlaceholder');
const editProductMessage = document.getElementById('editProductMessage');

// Confirmation Modal elements
const confirmModal = document.getElementById('confirmModal');
const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');
const cancelDeleteBtn = document.getElementById('cancelDeleteBtn');
let productToDelete = { id: null, category: null }; // Stores product's internal ID and its category for deletion

// Product Detail Modal elements
const productDetailModal = document.getElementById('productDetailModal');
const closeProductDetailModal = document.getElementById('closeProductDetailModal');
const detailMainImageWrapper = document.getElementById('detailMainImageWrapper');
const detailThumbnailsContainer = document.getElementById('detailThumbnailsContainer');
const detailProductName = document.getElementById('detailProductName');
const detailProductPrice = document.getElementById('detailProductPrice');
const detailProductDescription = document.getElementById('detailProductDescription');
const detailProductSubCategoryRow = document.getElementById('detailProductSubCategoryRow'); // For conditional display
const detailSubcategoryLabel = document.getElementById('detailSubcategoryLabel'); // For dynamic label
const detailProductSubCategory = document.getElementById('detailProductSubCategory'); 
const prevImageBtn = document.getElementById('prevImageBtn');
const nextImageBtn = document.getElementById('nextImageBtn');
const detailAddToCartBtn = document.querySelector('#productDetailModal .bg-blue-600'); 

let currentDetailImages = []; 
let currentImageIndex = 0;
const ZOOM_MAGNIFICATION = 2; 

// Filter elements
const filterBtn = document.getElementById('filterBtn');
const filterModal = document.getElementById('filterModal');
const closeFilterModal = document.getElementById('closeFilterModal');
const filterForm = document.getElementById('filterForm');
const priceRangeRadios = document.querySelectorAll('input[name="priceRange"]');
const filterProductNameInput = document.getElementById('filterCompany'); 
const filterCategorySelect = document.getElementById('filterCategory');
const filterSubCategoryDiv = document.getElementById('filterSubCategoryDiv'); 
const filterSubCategory = document.getElementById('filterSubCategory'); 
const resetFiltersBtn = document.getElementById('resetFiltersBtn');

// Close Products button element
const closeProductsBtn = document.getElementById('closeProductsBtn');

let allProductsData = []; 
let currentFilters = {
    priceRange: 'all', 
    productNameKeyword: '',
    category: '', 
    subCategory: '' 
};

let currentProductInDetailModal = null;

// DOM elements for category display
const categorySelection = document.getElementById('category-selection');
const categoryBoxesGrid = document.getElementById('category-boxes-grid');
const productDisplayArea = document.getElementById('product-display-area');
const currentCategoryTitle = document.getElementById('current-category-title');
const footerElement = document.querySelector('footer');

// Predefined categories with corresponding icons (using Boxicons) and subcategories
const CATEGORIES_WITH_ICONS = [
    { name: 'Electronics', icon: 'bx bx-laptop', color: '#8b5cf6', subcategories: [] },
    { name: 'Clothes', icon: 'bx bx-closet', color: '#a855f7', 
        subcategories: ['Men (+18)', 'Women (+18)', 'Kids (0-12)', 'Teen (13-17)'] },     
    { name: 'Home Goods', icon: 'bx bx-home-alt', color: '#22c55e', subcategories: [] },
    { name: 'Books', icon: 'bx bx-book', color: '#f59e0b', subcategories: [] },         
    { name: 'Gaming', icon: 'bx bx-game', color: '#ec4899', subcategories: [] },        
    { name: 'Kids & Toys', icon: 'bx bx-child', color: '#06b6d4', subcategories: [] },  
    { name: 'Vehicles', icon: 'bx bx-car', color: '#f97316', subcategories: [] }        
];

// Helper function to display messages within modals
const showMessage = (element, message, type) => {
    element.textContent = message;
    element.className = `message-box ${type}`;
    element.style.display = 'block';
    setTimeout(() => {
        element.style.display = 'none';
        element.textContent = '';
    }, 5000);
};

// Function to open any modal
const openModal = (modalElement) => {
    modalElement.classList.remove('hidden');
    setTimeout(() => {
        modalElement.classList.add('visible');
    }, 10);
};

// Function to close any modal
const closeModal = (modalElement) => {
    modalElement.classList.remove('visible');
    setTimeout(() => {
        modalElement.classList.add('hidden');
        if (modalElement === addProductModal) {
            addProductForm.reset();
            mainImageUrlInput.value = '';
            mainImagePreview.src = '';
            mainImagePreview.classList.add('hidden');
            mainImagePlaceholder.classList.remove('hidden');
            const thumbnailInputsContainer = document.getElementById('thumbnailInputsContainer');
            if (thumbnailInputsContainer) thumbnailInputsContainer.innerHTML = ''; 
            const productCategorySelect = document.getElementById('productCategory');
            if (productCategorySelect) productCategorySelect.innerHTML = '';
            addProductMessage.style.display = 'none';

            const addProductSubCategoryDiv = document.getElementById('addProductSubCategoryDiv');
            if (addProductSubCategoryDiv) addProductSubCategoryDiv.classList.add('hidden');

        } else if (modalElement === editProductModal) {
            editProductForm.reset();
            editMainImageUrlInput.value = '';
            editMainImagePreview.src = '';
            editMainImagePreview.classList.add('hidden');
            editMainImagePlaceholder.classList.remove('hidden');
            const editThumbnailInputsContainer = document.getElementById('editThumbnailInputsContainer');
            if (editThumbnailInputsContainer) editThumbnailInputsContainer.innerHTML = ''; 
            editProductMessage.style.display = 'none';

            const editProductSubCategoryDiv = document.getElementById('editProductSubCategoryDiv');
            if (editProductSubCategoryDiv) editProductSubCategoryDiv.classList.add('hidden');

        } else if (modalElement === confirmModal) {
            productToDelete = { id: null, category: null }; 
        } else if (modalElement === productDetailModal) {
            detailMainImageWrapper.style.backgroundImage = 'none';
            detailMainImageWrapper.classList.remove('zoomed');
            detailThumbnailsContainer.innerHTML = '';
            detailProductName.textContent = '';
            detailProductPrice.textContent = '';
            detailProductDescription.textContent = '';
            detailProductSubCategoryRow.classList.add('hidden'); // Ensure hidden on close
            detailProductSubCategory.textContent = '';
            currentDetailImages = [];
            currentImageIndex = 0;
            currentProductInDetailModal = null; 
            detailMainImageWrapper.removeEventListener('mousemove', handleZoom);
            detailMainImageWrapper.removeEventListener('mouseleave', resetZoom);
        } else if (modalElement === filterModal) {
            // No specific reset needed for filter modal on close, as values are read on apply
            // The reset button handles resetting the form
        }
    }, 300);
};


// Function to create a product card element
function createProductCard(product, user) {
    const productCard = document.createElement('div');
    productCard.className = 'product-card bg-white p-4 rounded-lg shadow-md transform transition-transform duration-300 hover:scale-105';
    
    const mainDisplayImageUrl = product.mainImageUrl
                      ? product.mainImageUrl
                      : 'https://placehold.co/200x200/cccccc/333333?text=No+Image';

    const formattedPrice = (product.price || 0).toLocaleString('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
    });

    const isAdmin = user && user.email === ADMIN_EMAIL;
    
    const adminActionsHtml = isAdmin ? `
        <div class="admin-actions" data-product-id="${product.id}" data-category-name="${product.category}">
            <button class="admin-action-btn edit-btn" title="Edit Product">
                <i class="bx bx-edit"></i>
            </button>
            <button class="admin-action-btn delete-btn" title="Delete Product">
                <i class="bx bx-trash"></i>
            </button>
        </div>
    ` : ''; 


    productCard.innerHTML = `
        <div class="main-product-image-wrapper">
            <img src="${mainDisplayImageUrl}" alt="${product.name}" class="main-product-image">
        </div>
        <h3 class="text-lg font-semibold mb-2">${product.name}</h3>
        <p class="text-gray-600 mb-4">${formattedPrice}</p>
        <button class="add-to-cart-btn bg-blue-600 text-white font-bold py-2 px-4 rounded-full w-full hover:bg-blue-700 transition duration-300 ease-in-out">Add to Cart</button>
        
        ${adminActionsHtml}
    `;

    if (isAdmin) {
        const adminActionsDiv = productCard.querySelector('.admin-actions');
        if (adminActionsDiv) { 
            const editBtn = adminActionsDiv.querySelector('.edit-btn');
            const deleteBtn = adminActionsDiv.querySelector('.delete-btn');

            if (editBtn) {
                editBtn.addEventListener('click', (e) => {
                    e.stopPropagation(); 
                    openEditModal(product); 
                });
            }
            if (deleteBtn) {
                deleteBtn.addEventListener('click', (e) => {
                    e.stopPropagation(); 
                    confirmDelete(product.id, product.category); 
                });
            }
        }
    }

    const addToCartBtn = productCard.querySelector('.add-to-cart-btn'); 

    const cartItems = loadCartItems();
    const isInCart = cartItems.some(item => item.id === product.id);
    if (isInCart) {
        addToCartBtn.textContent = 'View in Cart';
        addToCartBtn.classList.remove('bg-blue-600', 'hover:bg-blue-700');
        addToCartBtn.classList.add('bg-gray-500', 'hover:bg-gray-600');
    }

    if (addToCartBtn) {
        addToCartBtn.addEventListener('click', (e) => {
            e.stopPropagation(); 
            const currentCartItems = loadCartItems(); 
            const isProductAlreadyInCart = currentCartItems.some(item => item.id === product.id);

            if (isProductAlreadyInCart) {
                window.location.href = '../../assets/cart/';
            } else {
                addToCart(product); 
                addToCartBtn.textContent = 'View in Cart';
                addToCartBtn.classList.remove('bg-blue-600', 'hover:bg-blue-700');
                addToCartBtn.classList.add('bg-gray-500', 'hover:bg-gray-600');
            }
        });
    }

    productCard.addEventListener('click', (e) => {
        const isButton = e.target.closest('.admin-action-btn') || e.target.closest('.add-to-cart-btn');
        if (!isButton) {
            openProductDetailModal(product); 
        }
    });

    return productCard;
}

// Function to populate filter options (categories) - used for the filter modal
function populateFilterOptions() {
    filterCategorySelect.innerHTML = '<option value="">All Categories</option>'; 
    CATEGORIES_WITH_ICONS.forEach(category => {
        const option = document.createElement('option');
        option.value = category.name;
        option.textContent = category.name;
        filterCategorySelect.appendChild(option);
    });

    filterCategorySelect.value = currentFilters.category;
    filterProductNameInput.value = currentFilters.productNameKeyword; 
    document.querySelector(`input[name="priceRange"][value="${currentFilters.priceRange}"]`).checked = true;

    populateSubCategoryDropdown(filterCategorySelect.value, filterSubCategory, 'filter');
    filterSubCategory.value = currentFilters.subCategory; 
}

// Function to render category boxes on the main products page
function renderCategoryBoxes() {
    categoryBoxesGrid.innerHTML = ''; 
    CATEGORIES_WITH_ICONS.forEach(cat => {
        const categoryBox = document.createElement('div');
        categoryBox.className = 'category-box';
        categoryBox.innerHTML = `
            <i class="${cat.icon}" style="color: ${cat.color};"></i>
            <span>${cat.name}</span>
        `;
        categoryBox.dataset.category = cat.name; 

        categoryBox.addEventListener('click', () => {
            currentFilters.category = cat.name; 
            currentFilters.priceRange = 'all'; 
            currentFilters.productNameKeyword = ''; 
            currentFilters.subCategory = ''; 

            categorySelection.classList.add('hidden'); 
            productDisplayArea.classList.remove('hidden'); 

            currentCategoryTitle.textContent = `${cat.name} Products`; 
            fetchProducts(currentFilters); 
        });
        categoryBoxesGrid.appendChild(categoryBox);
    });
}

/**
 * Dynamically adjusts the footer's top margin to ensure a consistent gap
 * between the last product card and the footer, and also pushes the footer
 * to the bottom of the viewport if content is short.
 */
function adjustFooterPosition() {
    const mainElement = document.querySelector('main');
    const productGrid = document.getElementById('product-grid');
    const footer = document.querySelector('footer');
    
    if (!mainElement || !productGrid || !footer) {
        console.warn("Required elements for footer adjustment not found.");
        return;
    }

    footer.style.marginTop = '0px';

    const desiredMinGap = 60; 

    if (productGrid.children.length > 0 && productDisplayArea.classList.contains('hidden') === false) {
        const lastProductCard = productGrid.lastElementChild;
        if (lastProductCard && lastProductCard.offsetParent !== null) { 
            const lastProductBottom = lastProductCard.getBoundingClientRect().bottom; 
            const footerTop = footer.getBoundingClientRect().top; 

            const currentGap = footerTop - lastProductBottom;

            if (currentGap < desiredMinGap) {
                const neededMargin = desiredMinGap - currentGap;
                footer.style.marginTop = `${neededMargin}px`;
            }
        }
    } 
    else if (categorySelection.classList.contains('hidden') === false || productGrid.children.length === 0) {
        const headerHeight = document.querySelector('header').offsetHeight;
        const footerHeight = document.querySelector('footer').offsetHeight;
        const mainContentMinHeight = window.innerHeight - headerHeight - footerHeight;

        const currentMainHeight = mainElement.offsetHeight;
        if (currentMainHeight < mainContentMinHeight) {
            const extraSpaceNeeded = mainContentMinHeight - currentMainHeight;
            footer.style.marginTop = `${extraSpaceNeeded + desiredMinGap}px`; 
        } else {
            footer.style.marginTop = `${desiredMinGap}px`; 
        }
    }
}


// Function to fetch and display products based on currentFilters
async function fetchProducts(filters = currentFilters) {
    productsLoading.classList.remove('hidden');
    productGrid.innerHTML = ''; 
    productsError.classList.add('hidden');
    noProductsMessage.classList.add('hidden');

    try {
        console.log("Attempting to fetch products from Firestore...");
        const productsRef = collection(db, "products");
        
        allProductsData = []; 

        if (filters.category) {
            const categoryDocRef = doc(productsRef, filters.category); 
            const docSnap = await getDoc(categoryDocRef);

            if (docSnap.exists() && docSnap.data().items && Array.isArray(docSnap.data().items)) {
                allProductsData = docSnap.data().items.sort((a, b) => {
                    const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
                    const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
                    return dateA - dateB;
                });
                console.log(`Fetched ${allProductsData.length} products for category "${filters.category}".`);
            } else {
                console.warn(`Category document "${filters.category}" not found or has no items.`);
            }
        } else {
            const querySnapshot = await getDocs(productsRef);
            querySnapshot.forEach((categoryDoc) => {
                if (categoryDoc.data().items && Array.isArray(categoryDoc.data().items)) {
                    allProductsData.push(...categoryDoc.data().items.map(item => ({ ...item, category: categoryDoc.id }))); 
                }
            });
            allProductsData.sort((a, b) => {
                const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
                const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
                return dateA - dateB;
            });
            console.log(`Fetched and combined ${allProductsData.length} products from all categories.`);
        }

        populateFilterOptions(); 

        let productsToDisplay = [...allProductsData]; 

        if (filters.priceRange !== 'all') {
            productsToDisplay = productsToDisplay.filter(product => {
                const price = product.price || 0;
                switch (filters.priceRange) {
                    case '0-10000':
                        return price >= 0 && price < 10000;
                    case '10000-50000':
                        return price >= 10000 && price < 50000;
                    case '50000-above':
                        return price >= 50000;
                    default:
                        return true;
                }
            });
        }

        if (filters.productNameKeyword) {
            const nameKeyword = filters.productNameKeyword.toLowerCase();
            productsToDisplay = productsToDisplay.filter(product => 
                product.name.toLowerCase().includes(nameKeyword)
            );
        }

        if (filters.category === 'Clothes' && filters.subCategory) {
            const subCategoryFilter = filters.subCategory;
            productsToDisplay = productsToDisplay.filter(product =>
                product.subCategory === subCategoryFilter
            );
        }
        
        console.log(`Displaying ${productsToDisplay.length} filtered products for category "${filters.category || 'All'}"`);
        if (productsToDisplay.length === 0) {
            noProductsMessage.textContent = filters.category 
                ? `No products found in "${filters.category}" category with current filters.`
                : `No products available at the moment.`;
            noProductsMessage.classList.remove('hidden');
            productGrid.innerHTML = ''; 
        } else {
            productsToDisplay.forEach((product) => {
                const card = createProductCard(product, auth.currentUser); 
                productGrid.appendChild(card);
            });
            noProductsMessage.classList.add('hidden'); 
        }
    } catch (error) {
        console.error("Error fetching or filtering products: ", error);
        productsError.textContent = "Error loading products. Please check console for details.";
        productsError.classList.remove('hidden');
        noProductsMessage.classList.add('hidden'); 
    } finally {
        productsLoading.classList.add('hidden');
        
        adjustFooterPosition(); 
    }
}

/**
 * Updates the 'Add to Cart' button on a specific product card to 'View in Cart'
 * and changes its styling and click behavior.
 * @param {string} productId The internal ID of the product.
 */
function updateProductCardButton(productId) {
    const productCard = document.querySelector(`.product-card [data-product-id="${productId}"]`)?.closest('.product-card');
    if (productCard) {
        const addToCartBtn = productCard.querySelector('.add-to-cart-btn');
        if (addToCartBtn) {
            addToCartBtn.textContent = 'View in Cart';
            addToCartBtn.classList.remove('bg-blue-600', 'hover:bg-blue-700');
            addToCartBtn.classList.add('bg-gray-500', 'hover:bg-gray-600');
            
            addToCartBtn.removeEventListener('click', handleProductCardAddToCartClick); 
            addToCartBtn.addEventListener('click', handleProductCardAddToCartClick);
        }
    }
}

/**
 * Handles the click event for the product card's "Add to Cart" button.
 * This is a named function so it can be removed/re-added.
 * @param {Event} e The click event.
 */
function handleProductCardAddToCartClick(e) {
    e.stopPropagation(); 
    const productCard = e.currentTarget.closest('.product-card');
    const productId = productCard.querySelector('.admin-actions')?.dataset.productId; 
    const product = allProductsData.find(p => p.id === productId); 

    if (product) {
        const currentCartItems = loadCartItems();
        const isProductAlreadyInCart = currentCartItems.some(item => item.id === product.id);

        if (isProductAlreadyInCart) {
            window.location.href = '../../assets/cart/'; 
        } else {
            addToCart(product); 
        }
    }
}

onAuthStateChanged(auth, (user) => {
    if (user && user.email === ADMIN_EMAIL) {
        addProductBtn.classList.remove('hidden');
    } else {
        addProductBtn.classList.add('hidden');
    }
    
    fetchProducts(currentFilters); 
    
    if (user) {
        signInButton.classList.add('hidden');
        profileLink.classList.remove('hidden');
    } else {
        signInButton.classList.remove('hidden');
        profileLink.classList.add('hidden');
    }

    updateHeaderCartCount(); 
    adjustFooterPosition(); 
});

function addThumbnailInputField(containerElement, initialValue = '', modalType = 'add') {
    const inputWrapper = document.createElement('div');
    inputWrapper.className = 'flex items-center gap-2 w-full';
    inputWrapper.innerHTML = `
        <input type="text" placeholder="Thumbnail Image URL" value="${initialValue}"
               class="${modalType}-thumbnail-url-input flex-grow p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500">
        <button type="button" class="remove-thumbnail-btn text-red-500 hover:text-red-700 transition-colors duration-200">
            <i class="bx bx-minus-circle text-2xl"></i>
        </button>
    `;
    containerElement.appendChild(inputWrapper);

    inputWrapper.querySelector('.remove-thumbnail-btn').addEventListener('click', () => {
        inputWrapper.remove();
    });
}

function populateSubCategoryDropdown(selectedCategory, subCategorySelectElement, type = 'add') {
    subCategorySelectElement.innerHTML = `<option value="">${type === 'add' ? 'Select a Subcategory' : 'All Subcategories'}</option>`;
    const categoryData = CATEGORIES_WITH_ICONS.find(cat => cat.name === selectedCategory);

    const subCategoryDiv = type === 'add' ? document.getElementById('addProductSubCategoryDiv') : document.getElementById('editProductSubCategoryDiv');
    const filterSubCategoryDiv = document.getElementById('filterSubCategoryDiv');

    if (categoryData && categoryData.subcategories.length > 0) {
        categoryData.subcategories.forEach(subCat => {
            const option = document.createElement('option');
            option.value = subCat;
            option.textContent = subCat;
            subCategorySelectElement.appendChild(option);
        });
        if (subCategoryDiv) subCategoryDiv.classList.remove('hidden');
        if (filterSubCategoryDiv && type === 'filter') filterSubCategoryDiv.classList.remove('hidden');

    } else {
        if (subCategoryDiv) subCategoryDiv.classList.add('hidden');
        if (filterSubCategoryDiv && type === 'filter') filterSubCategoryDiv.classList.add('hidden');
    }
}

addProductBtn.addEventListener('click', () => {
    console.log("Add Product Button clicked!");

    addProductForm.reset(); 
    mainImageUrlInput.value = ''; 
    mainImagePreview.src = ''; 
    mainImagePreview.classList.add('hidden');
    mainImagePlaceholder.classList.remove('hidden');
    addProductMessage.style.display = 'none';

    const thumbnailInputsContainer = document.getElementById('thumbnailInputsContainer');
    const addThumbnailUrlBtn = document.getElementById('addThumbnailUrlBtn');
    const productCategorySelect = document.getElementById('productCategory');
    const addProductSubCategoryDiv = document.getElementById('addProductSubCategoryDiv');
    const addProductSubCategory = document.getElementById('addProductSubCategory');

    if (thumbnailInputsContainer) thumbnailInputsContainer.innerHTML = ''; 
    if (addThumbnailUrlBtn) addThumbnailUrlBtn.style.display = 'block'; 

    if (productCategorySelect) {
        productCategorySelect.innerHTML = '<option value="" disabled selected>Select a Category</option>';
        CATEGORIES_WITH_ICONS.forEach(cat => {
            const option = document.createElement('option');
            option.value = cat.name;
            option.textContent = cat.name;
            productCategorySelect.appendChild(option);
        });

        productCategorySelect.onchange = () => {
            populateSubCategoryDropdown(productCategorySelect.value, addProductSubCategory, 'add');
        };
        populateSubCategoryDropdown(productCategorySelect.value, addProductSubCategory, 'add');
    }
    
    openModal(addProductModal);
});


closeAddProductModal.addEventListener('click', () => {
    closeModal(addProductModal);
});

addProductModal.addEventListener('click', (e) => {
    if (e.target === addProductModal) {
        closeModal(addProductModal);
    }
});

mainImageUrlInput.addEventListener('input', () => {
    const imageUrl = mainImageUrlInput.value;
    if (imageUrl) {
        mainImagePreview.src = imageUrl;
        mainImagePreview.classList.remove('hidden');
        mainImagePlaceholder.classList.add('hidden');
        mainImagePreview.onerror = () => {
            mainImagePreview.src = 'https://placehold.co/200x200/cccccc/333333?text=Invalid+URL';
            mainImagePreview.classList.remove('hidden');
            mainImagePlaceholder.classList.add('hidden');
        };
    } else {
        mainImagePreview.src = '';
        mainImagePreview.classList.add('hidden');
        mainImagePlaceholder.classList.remove('hidden');
    }
});

document.addEventListener('click', (e) => {
    if (e.target && e.target.id === 'addThumbnailUrlBtn') {
        const thumbnailInputsContainer = document.getElementById('thumbnailInputsContainer');
        if (thumbnailInputsContainer) {
            addThumbnailInputField(thumbnailInputsContainer, '', 'add'); 
        }
    }
});

addProductForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    addProductMessage.style.display = 'none';

    const productNameInput = document.getElementById('productName');
    const productDescriptionInput = document.getElementById('productDescription');
    const productPriceInput = document.getElementById('productPrice');
    const productCategorySelect = document.getElementById('productCategory');
    const addProductSubCategory = document.getElementById('addProductSubCategory');
    const thumbnailInputsContainer = document.getElementById('thumbnailInputsContainer');

    const name = productNameInput.value.trim();
    const description = productDescriptionInput.value.trim();
    const price = parseFloat(productPriceInput.value);
    const category = productCategorySelect.value;
    const subCategory = (category === 'Clothes' && addProductSubCategory) ? addProductSubCategory.value : '';
    
    const mainImageUrl = mainImageUrlInput.value.trim();
    const thumbnailUrls = Array.from(thumbnailInputsContainer ? thumbnailInputsContainer.querySelectorAll('.add-thumbnail-url-input') : [])
                               .map(input => input.value.trim())
                               .filter(url => url !== ''); 

    if (!name || !description || isNaN(price) || price < 0 || !category || !mainImageUrl || (category === 'Clothes' && !subCategory)) {
        showMessage(addProductMessage, "Please fill in all required fields, including subcategory for Clothes, and provide a main image URL.", "error");
        return;
    }

    const validUrlRegex = /^https?:\/\/.+\.(jpg|jpeg|png|gif|webp|svg)(\?.*)?$/i; 
    if (!validUrlRegex.test(mainImageUrl)) {
        showMessage(addProductMessage, "Please ensure the main image URL is valid (e.g., .jpg, .png).", "error");
        return;
    }
    for (const url of thumbnailUrls) {
        if (!validUrlRegex.test(url)) {
            showMessage(addProductMessage, "Please ensure all thumbnail URLs are valid (e.g., .jpg, .png).", "error");
            return;
        }
    }

    try {
        const categoryDocRef = doc(db, "products", category);
        
        await runTransaction(db, async (transaction) => {
            const categoryDocSnap = await transaction.get(categoryDocRef);
            let items = [];

            if (categoryDocSnap.exists()) {
                items = categoryDocSnap.data().items || [];
                const duplicateProduct = items.find(item => item.name.toLowerCase() === name.toLowerCase());
                if (duplicateProduct) {
                    throw new Error(`A product with the name "${name}" already exists in the "${category}" category.`);
                }
            }
            
            const newProductId = `prod_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

            const newProduct = {
                id: newProductId, 
                name: name,
                price: price,
                description: description,
                mainImageUrl: mainImageUrl,
                thumbnailUrls: thumbnailUrls,
                category: category, 
                subCategory: subCategory, 
                totalSales: 0, 
                createdAt: new Date().toISOString() 
            };

            items.push(newProduct);
            
            transaction.set(categoryDocRef, { items: items }, { merge: false }); 
        });

        showMessage(addProductMessage, "Product added successfully!", "success");
        closeModal(addProductModal);
        fetchProducts(currentFilters); 
    } catch (error) {
        console.error("Error adding product:", error);
        showMessage(addProductMessage, "Failed to add product: " + error.message, "error");
    }
});

async function openEditModal(productData) { 
    const editProductSubCategoryDiv = document.getElementById('editProductSubCategoryDiv');
    const editProductSubCategory = document.getElementById('editProductSubCategory');
    const editThumbnailInputsContainer = document.getElementById('editThumbnailInputsContainer');
    const addEditThumbnailUrlBtn = document.getElementById('addEditThumbnailUrlBtn');
    const editProductCategorySelect = document.getElementById('editProductCategory');

    editProductIdInput.value = productData.id; 
    editProductCategoryHidden.value = productData.category; 
    editProductNameInput.value = productData.name;
    editProductDescriptionInput.value = productData.description;
    editProductPriceInput.value = productData.price;
    
    if (editThumbnailInputsContainer) editThumbnailInputsContainer.innerHTML = ''; 
    if (addEditThumbnailUrlBtn) addEditThumbnailUrlBtn.style.display = 'block'; 

    if (productData.mainImageUrl) {
        editMainImageUrlInput.value = productData.mainImageUrl;
        editMainImagePreview.src = productData.mainImageUrl;
        editMainImagePreview.classList.remove('hidden');
        editMainImagePlaceholder.classList.add('hidden');
        editMainImagePreview.onerror = () => {
            editMainImagePreview.src = 'https://placehold.co/200x200/cccccc/333333?text=Invalid+URL';
            editMainImagePreview.classList.remove('hidden');
            editMainImagePlaceholder.classList.add('hidden');
        };
    } else {
        editMainImageUrlInput.value = '';
        editMainImagePreview.src = '';
        editMainImagePreview.classList.add('hidden');
        editMainImagePlaceholder.classList.remove('hidden');
    }

    if (productData.thumbnailUrls && Array.isArray(productData.thumbnailUrls) && editThumbnailInputsContainer) {
        productData.thumbnailUrls.forEach(url => {
            addThumbnailInputField(editThumbnailInputsContainer, url, 'edit');
        });
    }

    if (editProductCategorySelect) {
        editProductCategorySelect.innerHTML = '<option value="" disabled selected>Select a Category</option>';
        CATEGORIES_WITH_ICONS.forEach(cat => {
            const option = document.createElement('option');
            option.value = cat.name;
            option.textContent = cat.name;
            editProductCategorySelect.appendChild(option);
        });
        editProductCategorySelect.value = productData.category; 

        editProductCategorySelect.onchange = () => {
            populateSubCategoryDropdown(editProductCategorySelect.value, editProductSubCategory, 'edit');
        };
        populateSubCategoryDropdown(productData.category, editProductSubCategory, 'edit');
        if (editProductSubCategory) editProductSubCategory.value = productData.subCategory || '';
    }

    openModal(editProductModal);
}

document.addEventListener('click', (e) => {
    if (e.target && e.target.id === 'addEditThumbnailUrlBtn') {
        const editThumbnailInputsContainer = document.getElementById('editThumbnailInputsContainer');
        if (editThumbnailInputsContainer) {
            addThumbnailInputField(editThumbnailInputsContainer, '', 'edit');
        }
    }
});

editMainImageUrlInput.addEventListener('input', () => {
    const imageUrl = editMainImageUrlInput.value;
    if (imageUrl) {
        editMainImagePreview.src = imageUrl;
        editMainImagePreview.classList.remove('hidden');
        editMainImagePlaceholder.classList.add('hidden');
        editMainImagePreview.onerror = () => {
            editMainImagePreview.src = 'https://placehold.co/200x200/cccccc/333333?text=Invalid+URL';
            editMainImagePreview.classList.remove('hidden');
            editMainImagePlaceholder.classList.add('hidden');
        };
    } else {
        editMainImageUrlInput.src = '';
        editMainImagePreview.classList.add('hidden');
        editMainImagePlaceholder.classList.remove('hidden');
    }
});

closeEditProductModal.addEventListener('click', () => {
    closeModal(editProductModal);
});

editProductModal.addEventListener('click', (e) => {
    if (e.target === editProductModal) {
        closeModal(editProductModal);
    }
});

editProductForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    editProductMessage.style.display = 'none';

    const editProductNameInput = document.getElementById('editProductName');
    const editProductDescriptionInput = document.getElementById('editProductDescription');
    const editProductPriceInput = document.getElementById('editProductPrice');
    const editProductCategorySelect = document.getElementById('editProductCategory');
    const editProductSubCategory = document.getElementById('editProductSubCategory');
    const editThumbnailInputsContainer = document.getElementById('editThumbnailInputsContainer');

    const productId = editProductIdInput.value; 
    const oldCategory = editProductCategoryHidden.value; 
    const newName = editProductNameInput.value.trim();
    const newDescription = editProductDescriptionInput.value.trim();
    const newPrice = parseFloat(editProductPriceInput.value);
    const newCategory = editProductCategorySelect.value; 
    const newSubCategory = (newCategory === 'Clothes' && editProductSubCategory) ? editProductSubCategory.value : '';
    
    const newMainImageUrl = editMainImageUrlInput.value.trim();
    const newThumbnailUrls = Array.from(editThumbnailInputsContainer ? editThumbnailInputsContainer.querySelectorAll('.edit-thumbnail-url-input') : [])
                               .map(input => input.value.trim())
                               .filter(url => url !== '');

    if (!newName || !newDescription || isNaN(newPrice) || newPrice < 0 || !newCategory || !newMainImageUrl || (newCategory === 'Clothes' && !newSubCategory)) {
        showMessage(editProductMessage, "Please fill in all required fields, including subcategory for Clothes, and provide a main image URL.", "error");
        return;
    }

    const validUrlRegex = /^https?:\/\/.+\.(jpg|jpeg|png|gif|webp|svg)(\?.*)?$/i;
    if (!validUrlRegex.test(newMainImageUrl)) {
        showMessage(editProductMessage, "Please ensure the main image URL is valid (e.g., .jpg, .png).", "error");
        return;
    }
    for (const url of newThumbnailUrls) {
        if (!validUrlRegex.test(url)) {
            showMessage(editProductMessage, "Please ensure all thumbnail URLs are valid (e.g., .jpg, .png).", "error");
            return;
        }
    }

    try {
        await runTransaction(db, async (transaction) => {
            let oldCategoryDocSnap, newCategoryDocSnap;
            let oldItems, newItems;
            let productToMove = null;
            let oldProductIndex = -1;

            const oldCategoryDocRef = doc(db, "products", oldCategory);
            oldCategoryDocSnap = await transaction.get(oldCategoryDocRef);

            if (!oldCategoryDocSnap.exists()) {
                throw new Error("Original category not found during edit.");
            }
            oldItems = oldCategoryDocSnap.data().items || [];
            oldProductIndex = oldItems.findIndex(item => item.id === productId);

            if (oldProductIndex === -1) {
                throw new Error("Product to edit not found in original category.");
            }
            productToMove = { ...oldItems[oldProductIndex] }; 

            if (oldCategory !== newCategory) {
                const newCategoryDocRef = doc(db, "products", newCategory);
                newCategoryDocSnap = await transaction.get(newCategoryDocRef);
                newItems = newCategoryDocSnap.exists() ? (newCategoryDocSnap.data().items || []) : [];

                const duplicateProduct = newItems.find(item => item.name.toLowerCase() === newName.toLowerCase());
                if (duplicateProduct) {
                    throw new Error(`A product with the name "${newName}" already exists in the "${newCategory}" category.`);
                }
            } else {
                const duplicateProduct = oldItems.find(item => item.name.toLowerCase() === newName.toLowerCase() && item.id !== productId);
                if (duplicateProduct) {
                    throw new Error(`A product with the name "${newName}" already exists in this category.`);
                }
            }

            productToMove.name = newName;
            productToMove.description = newDescription;
            productToMove.price = newPrice;
            productToMove.mainImageUrl = newMainImageUrl;
            productToMove.thumbnailUrls = newThumbnailUrls;
            productToMove.category = newCategory; 
            productToMove.subCategory = newSubCategory; 
            
            if (oldCategory === newCategory) {
                oldItems[oldProductIndex] = productToMove;
                transaction.set(oldCategoryDocRef, { items: oldItems }, { merge: false });
            } else {
                oldItems.splice(oldProductIndex, 1); 
                transaction.set(oldCategoryDocRef, { items: oldItems }, { merge: false });

                const newCategoryDocRef = doc(db, "products", newCategory);
                newItems.push(productToMove);
                transaction.set(newCategoryDocRef, { items: newItems }, { merge: false });
            }
        });

        showMessage(editProductMessage, "Product updated successfully!", "success");
        closeModal(editProductModal);
        fetchProducts(currentFilters); 
    } catch (error) {
        console.error("Error updating product:", error);
        showMessage(editProductMessage, "Failed to update product: " + error.message, "error");
    }
});

function confirmDelete(productId, categoryName) { 
    productToDelete = { id: productId, category: categoryName };
    openModal(confirmModal);
}

confirmDeleteBtn.addEventListener('click', async () => {
    if (productToDelete.id && productToDelete.category) {
        try {
            const categoryDocRef = doc(db, "products", productToDelete.category);

            await runTransaction(db, async (transaction) => {
                const categoryDocSnap = await transaction.get(categoryDocRef);
                if (!categoryDocSnap.exists()) {
                    throw new Error("Category document not found for deletion.");
                }
                let items = categoryDocSnap.data().items || [];
                const initialLength = items.length;
                
                items = items.filter(item => item.id !== productToDelete.id);

                if (items.length === initialLength) {
                    throw new Error("Product to delete not found in the category array.");
                }

                if (items.length === 0) {
                    transaction.delete(categoryDocRef);
                } else {
                    transaction.set(categoryDocRef, { items: items }, { merge: false });
                }
            });

            showMessage(productsError, "Product deleted successfully!", "success");
            closeModal(confirmModal);
            fetchProducts(currentFilters); 
        } catch (error) {
            console.error("Error deleting product:", error);
            showMessage(productsError, "Failed to delete product: " + error.message, "error");
            closeModal(confirmModal);
        }
    }
});

cancelDeleteBtn.addEventListener('click', () => {
    closeModal(confirmModal);
});

function updateDetailMainImage() {
    if (currentDetailImages.length > 0) {
        detailMainImageWrapper.style.backgroundImage = `url('${currentDetailImages[currentImageIndex]}')`;
        detailThumbnailsContainer.querySelectorAll('.detail-thumbnail-image').forEach((img, idx) => {
            if (idx === currentImageIndex) {
                img.classList.add('active');
            } else {
                img.classList.remove('active');
            }
        });
    } else {
        detailMainImageWrapper.style.backgroundImage = `url('https://placehold.co/600x400/cccccc/333333?text=No+Image')`;
    }

    prevImageBtn.style.display = currentDetailImages.length > 1 && currentImageIndex > 0 ? 'flex' : 'none';
    nextImageBtn.style.display = currentDetailImages.length > 1 && currentImageIndex < currentDetailImages.length - 1 ? 'flex' : 'none';
}

function openProductDetailModal(product) {
    console.log('Opening Product Detail Modal for:', product);
    currentProductInDetailModal = product; 

    detailProductName.textContent = product.name;
    detailProductPrice.textContent = (product.price || 0).toLocaleString('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
    });
    detailProductDescription.textContent = product.description;
    
    // Always hide the subcategory row and clear its content initially
    // This ensures a clean slate before conditionally showing it
    detailProductSubCategoryRow.classList.add('hidden'); 
    detailProductSubCategory.textContent = ''; 
    console.log(`Product category: ${product.category}, Subcategory: ${product.subCategory}`);

    // Conditionally show and populate subcategory
    if (product.category === 'Clothes' && product.subCategory) {
        detailSubcategoryLabel.textContent = `Subcategory:`; 
        detailProductSubCategory.textContent = product.subCategory;
        detailProductSubCategoryRow.classList.remove('hidden'); // Show only if conditions met
        console.log(`Subcategory displayed: ${product.subCategory}`);
    } else {
        console.log('Subcategory not displayed (not Clothes category or no subCategory).');
    }


    currentDetailImages = [];
    if (product.mainImageUrl) {
        currentDetailImages.push(product.mainImageUrl);
    }
    if (product.thumbnailUrls && Array.isArray(product.thumbnailUrls)) {
        currentDetailImages.push(...product.thumbnailUrls);
    }
    if (currentDetailImages.length === 0) {
        currentDetailImages.push('https://placehold.co/600x400/cccccc/333333?text=No+Image');
    }

    currentImageIndex = 0; 

    detailThumbnailsContainer.innerHTML = '';
    // This part generates the thumbnail images
    currentDetailImages.forEach((url, index) => {
        const thumbnail = document.createElement('img');
        thumbnail.src = url;
        thumbnail.alt = `Thumbnail ${index + 1}`;
        thumbnail.className = `detail-thumbnail-image ${index === 0 ? 'active' : ''}`;
        thumbnail.addEventListener('click', () => {
            currentImageIndex = index;
            updateDetailMainImage();
        });
        detailThumbnailsContainer.appendChild(thumbnail);
    });
    

    updateDetailMainImage(); 
    openModal(productDetailModal);

    detailMainImageWrapper.removeEventListener('mousemove', handleZoom); 
    detailMainImageWrapper.removeEventListener('mouseleave', resetZoom); 
    detailMainImageWrapper.addEventListener('mousemove', handleZoom);
    detailMainImageWrapper.addEventListener('mouseleave', resetZoom);

    const cartItems = loadCartItems();
    const isInCart = cartItems.some(item => item.id === product.id);
    if (isInCart) {
        detailAddToCartBtn.textContent = 'View in Cart';
        detailAddToCartBtn.classList.remove('bg-blue-600', 'hover:bg-blue-700');
        detailAddToCartBtn.classList.add('bg-gray-500', 'hover:bg-gray-600');
    } else {
        detailAddToCartBtn.textContent = 'Add to Cart';
        detailAddToCartBtn.classList.remove('bg-gray-500', 'hover:bg-gray-600');
        detailAddToCartBtn.classList.add('bg-blue-600', 'hover:bg-blue-700');
    }
}

function handleZoom(e) {
    const targetClassList = e.target.classList;
    if (targetClassList.contains('image-nav-btn') || targetClassList.contains('bx') || targetClassList.contains('detail-thumbnail-image')) {
        return; 
    }

    const { left, top, width, height } = detailMainImageWrapper.getBoundingClientRect();
    const x = (e.clientX - left) / width;
    const y = (e.clientY - top) / height;

    detailMainImageWrapper.style.backgroundPosition = `${x * 100}% ${y * 100}%`;
    detailMainImageWrapper.classList.add('zoomed');
}

function resetZoom() {
    detailMainImageWrapper.style.backgroundPosition = 'center';
    detailMainImageWrapper.classList.remove('zoomed');
}

prevImageBtn.addEventListener('click', () => {
    if (currentImageIndex > 0) {
        currentImageIndex--;
        updateDetailMainImage();
    }
});

nextImageBtn.addEventListener('click', () => {
    if (currentImageIndex < currentDetailImages.length - 1) {
        currentImageIndex++;
        updateDetailMainImage();
    }
});

closeProductDetailModal.addEventListener('click', () => {
    closeModal(productDetailModal);
});

productDetailModal.addEventListener('click', (e) => {
    if (e.target === productDetailModal) {
        closeModal(productDetailModal);
    }
});

detailAddToCartBtn.addEventListener('click', () => {
    if (currentProductInDetailModal) {
        const cartItems = loadCartItems();
        const isProductAlreadyInCart = cartItems.some(item => item.id === currentProductInDetailModal.id);

        if (isProductAlreadyInCart) {
            window.location.href = '../../assets/cart/';
        } else {
            addToCart(currentProductInDetailModal); 
            detailAddToCartBtn.textContent = 'View in Cart';
            detailAddToCartBtn.classList.remove('bg-blue-600', 'hover:bg-blue-700');
            detailAddToCartBtn.classList.add('bg-gray-500', 'hover:bg-gray-600');
        }
    } else {
        console.warn("No product data available in detail modal to add to cart.");
    }
});

filterBtn.addEventListener('click', () => {
    populateFilterOptions(); 
    openModal(filterModal);
});

closeFilterModal.addEventListener('click', () => {
    closeModal(filterModal);
});

filterModal.addEventListener('click', (e) => {
    if (e.target === filterModal) {
        closeModal(filterModal);
    }
});

filterForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const selectedPriceRange = document.querySelector('input[name="priceRange"]:checked').value;
    const productNameKeyword = filterProductNameInput.value.trim();
    const filterCategory = filterCategorySelect.value;
    const filterSubcategory = (filterCategory === 'Clothes' && filterSubCategory) ? filterSubCategory.value : '';
    
    currentFilters.priceRange = selectedPriceRange;
    currentFilters.productNameKeyword = productNameKeyword;
    currentFilters.category = filterCategory;
    currentFilters.subCategory = filterSubcategory;

    closeModal(filterModal);
    fetchProducts(currentFilters); 
});

resetFiltersBtn.addEventListener('click', () => {
    // Preserve the current category when resetting filters
    const currentCategoryBeforeReset = currentFilters.category; 

    // Reset only the filter inputs in the modal UI
    document.querySelector('input[name="priceRange"][value="all"]').checked = true;
    filterProductNameInput.value = ''; 
    filterCategorySelect.value = currentCategoryBeforeReset; // Set category back
    filterSubCategory.value = ''; 
    
    // Ensure subcategory dropdown visibility is correct after reset
    populateSubCategoryDropdown(currentCategoryBeforeReset, filterSubCategory, 'filter');
    
    // Reset only the filter states, preserving the category
    currentFilters.priceRange = 'all';
    currentFilters.productNameKeyword = '';
    currentFilters.subCategory = '';
    currentFilters.category = currentCategoryBeforeReset; // Crucially, set it back after other resets

    closeModal(filterModal);
    fetchProducts(currentFilters); // Fetch products again with the preserved category and reset filters
});

filterCategorySelect.addEventListener('change', () => {
    populateSubCategoryDropdown(filterCategorySelect.value, filterSubCategory, 'filter');
});

closeProductsBtn.addEventListener('click', () => {
    productDisplayArea.classList.add('hidden'); 
    categorySelection.classList.remove('hidden'); 
    currentFilters.category = ''; 
    currentFilters.subCategory = ''; 
    productGrid.innerHTML = ''; 
    noProductsMessage.classList.add('hidden'); 
    productsError.classList.add('hidden'); 
    adjustFooterPosition(); 
});

const loadCartItems = () => {
    try {
        return JSON.parse(localStorage.getItem('cartItems')) || [];
    } catch (e) {
        console.error("Error loading cart from localStorage on products page:", e);
        return [];
    }
};

const saveCartItems = (cartItems) => {
    try {
        localStorage.setItem('cartItems', JSON.stringify(cartItems));
    } catch (e) {
        console.error("Error saving cart to localStorage on products page:", e);
    }
    updateHeaderCartCount(); 
};

function addToCart(product) {
    let cartItems = loadCartItems();
    const existingItemIndex = cartItems.findIndex(item => item.id === product.id);

    const mainImageUrl = product.mainImageUrl
                     ? product.mainImageUrl
                     : 'https://placehold.co/100x100/cccccc/333333?text=No+Image';

    if (existingItemIndex > -1) {
        cartItems[existingItemIndex].quantity += 1;
    } else {
        cartItems.push({
            id: product.id, 
            productName: product.name,
            price: product.price,
            mainImage: mainImageUrl, 
            description: product.description || 'N/A',
            category: product.category, 
            subCategory: product.subCategory || '', 
            quantity: 1,
            totalSalesAtPurchase: product.totalSales || 0 
        });
    }
    saveCartItems(cartItems);
    console.log(`Added "${product.name}" to cart. Current cart:`, cartItems);

    updateProductCardButton(product.id);
}

const updateHeaderCartCount = () => {
    const cartItems = loadCartItems();
    const totalItems = cartItems.reduce((sum, item) => sum + (typeof item.quantity === 'number' ? item.quantity : 0), 0);
    if (totalItems > 0) {
        headerCartItemCount.textContent = totalItems;
        headerCartItemCount.classList.remove('hidden');
    } else {
        headerCartItemCount.classList.add('hidden');
    }
};

document.addEventListener('DOMContentLoaded', () => {
    productDisplayArea.classList.add('hidden'); 
    categorySelection.classList.remove('hidden'); 
    
    renderCategoryBoxes(); 

    fetchProducts(currentFilters); 

    window.addEventListener('resize', adjustFooterPosition);

    updateHeaderCartCount();
});