document.addEventListener("DOMContentLoaded", () => {
    // Attempt to fetch product data if it is already in localStorage
    const data = JSON.parse(localStorage.getItem("data"));
    // Retrieve cart data from localStorage if it was already stored there.
    const cart = retrieveCartStorage();
    // Keeps track of applied filters.
    const filters = [];

    // Get product data from localStorage if already in localStorage
    if (data) {
        getCategories(data.products);
        addBrowseProducts(data.products);
        addFeaturedProducts(data.products);
        updateCartView(); // Display cart items from localStorage
    } else {
    // Fetch data from API if not already in localStorage
    fetch("https://dummyjson.com/products?limit=100")
        .then(data => data.json())
        .then(data => {
            // Save product data to localStorage
            localStorage.setItem("data", JSON.stringify(data));
            getCategories(data.products);
            addBrowseProducts(data.products);
            addFeaturedProducts(data.products);
        });
    }
    
    // The different page views.
    const pages = [{button: "home", view: "home"}, {button: "browser", view: "browser"}, {button: "cart", view: "cart"}, {button: "category", view: "category"}, {button: "logo", view: "home"}];
    
    // Set up event handlers
    addHeaderButtonEvents();
    const checkout_btn = document.querySelector("#checkout-btn");
    checkout_btn.addEventListener("click", checkout);
    setUpSummarySelectHandler();
    setUpCheckoutHandler();
    setUpBrowseSortHandler();
    getFilterValues();
    setUpFilterProductsHandler();

    /*
    Adds event listeners to buttons that will open and close a dialog element.\

    @param: dialog_elem  the dialog element that will be shown when a button is clicked
    @param: container   the parent element that is hidden when dialog is not shown
    @param: open_button the button element that will show the dialog when clicked
    @param: close_button    the button rlrmrnt that will hide the dialog when clicked
    */
    function addDialogPopUp(dialog_elem, container, open_button, close_button) {
        // Add open dialog event
        document.querySelector(open_button)
        .addEventListener("click", () => {
            document.querySelector(container).classList.remove("hidden");
            const dialog = document.querySelector(dialog_elem);
            dialog.showModal();
        });
        // Add close dialog event
        document.querySelector(close_button)
        .addEventListener("click", () => {
            const dialog = document.querySelector(dialog_elem);
            dialog.close();
            document.querySelector(container).classList.add("hidden");
        });
    }
    
    /*
    Adds the event handlers to unhide and hide views for each of the header buttons
    */
    function addHeaderButtonEvents(){
        // all other buttons in header
        for (let page of pages) {
            document.querySelector(`#nav-${page.button}-button`)
            .addEventListener("click", (e) => {  
                pages.forEach(item => document.querySelector(`#view-${item.view}`).classList.add("hidden"));                   
        
                const clicked_page = pages.find(item => `#nav-${item.button}-button` === `#${e.currentTarget.id}`);
                document.querySelector(`#view-${clicked_page.view}`).classList.remove("hidden");
                document.querySelector("#view-single-product").classList.add("hidden");
            });
        }
        // Add dialog popup for about us view
        addDialogPopUp("#about-us-dialog","#view-about-us","#nav-about-us-button", "#about-us-close-dialog");
    }

    

    /* 
    Displays a toaster notification for a couple of seconds.
    Function taken from lab09b-ex5
    
    @param: toaster the div that represents the toaster notification
    @param: message the message that will be displayed in the toaster
    */
    function toasterHandler(toaster, message) {
        const t = document.querySelector(toaster);
        t.classList.remove("hidden")
        t.textContent = message;

        // hide toaster after 4 seconds
        setTimeout(() => { 
            t.classList.add("hidden"); 
        },4000); 
    }

    /*
    Constructor for a Cart Item instance. 

    @class
    @param: thumbnail   the thumbnail image of product
    @param: title   the name of product
    @param: price   the price of product
    @param: sku     the stock keeping unit of produxt
    @param: quantity    how many of this product is in the cart
    */
    function CartItem(thumbnail, title, price, sku, quantity) {
        this.thumbnail = thumbnail;
        this.title = title;
        this.price = price;
        this.sku = sku;
        this.quantity = quantity;
        this.subtotal = () => {
            return this.price * this.quantity;
        };
    }

    /*
    Constructor for a Filter instance.

    @class
    @param: type    which department filter is it. [name, category, rating, price]
    @param: value   the criteria being filtered for.
    @param: priceMode   tracks if filtering for products under or over a price. [over, under] EXCLUSIVE to type = price.
    @param: nameInput   the value for name filter. EXCLUSIVE to type = name.
    */
    function Filter(type, value, priceMode, nameInput) {
        this.type = type,
        this.value = value,
        this.priceMode = priceMode
        this.nameInput = nameInput;
    }

    /*
    Event handler that adds a specific product to cart. A Cart Item instance is either created or an existing instance's quantity is increased.
    Add to cart button will update cart and cart-view markup

    @param: e   the element with the specific product data attributes. Either a button or form element.
    */
    function addToCart(e) {
        // Don't try submitting to server
        e.preventDefault();
        // Get product data
        const target = e.target; // Either a button or form element
        let thumbnail = target.dataset.thumbnail;
        let title = target.dataset.title;
        let price = target.dataset.price;
        let sku = target.dataset.sku;
        let num_items = Number(target.dataset.num_items);
      
        // Only add item to cart array if item isn't already cart. Otherwise increase quantity.
        let match = cart.find(c => c.sku === sku);
        if (match) {
            match.quantity += num_items;
        } else {
            // Create cart item instance  
            const item = new CartItem(thumbnail, title, price, sku, num_items);
            cart.push(item);
        }  
        // Update localStorage
        updateCartStorage();
        // Update display for cart view
        updateCartView();
        // Display toaster notification when button is clicked.
        toasterHandler("#toast-add-to-cart", `${title} added to cart`);
    }

    /*
    Event handler for removing a cart item. A Cart Item instance is either removed or an existing instance's quantity is decremented.
    Updates cart array and the updates display.
    */
    function removeCartItemHandler(e) {
        const btn = e.target;
        let sku = btn.dataset.sku;
        
        let match = cart.find(c => c.sku === sku);
        if (match) {
            // If quantity = 1, remove the item from cart array.
            if (match.quantity <= 1) {
                let i = cart.findIndex(c => c.sku === sku);
                // safeguard to make sure splice only happens when item is found.
                if (i != -1) {
                    cart.splice(i, 1);
                }
            } else {
            // Otherwise decrement quantity.
                match.quantity--;
            }
        } else {
            console.log("removeCartItemHandler: could not find item to remove");
        }
        // Update localStorage
        updateCartStorage();
        // Update display for cart view
        updateCartView();
    }

    /*
    Updates cart view display with to show items currently in cart.
    Goes through cart array to get product details and makes markup for each item.
    */
    function updateCartView() {
        // Either show the cart or a message saying there is no items or cart.
        displayCart();
        // Update header cart number
        updateHeaderCartNum();

        // Add markup for cart list
        const tbody = document.querySelector("#cart-products tbody");
        tbody.innerHTML = "";
        for (let item of cart) {
            const tr = document.createElement("tr");

            const td_btn = document.createElement("td");
            const btn = document.createElement("button");
            btn.textContent = "Remove x1";
            btn.classList.add("text-blue-900", "font-bold", "cursor-pointer", "hover:underline");
            btn.dataset.sku = item.sku;
            btn.addEventListener("click", removeCartItemHandler);

            const td_img = document.createElement("td");
            const img = document.createElement("img");
            img.src = item.thumbnail;
            img.alt = item.title;
            img.classList.add("max-h-20");

            const td_title = document.createElement("td")
            td_title.textContent = item.title;;
            const td_price = document.createElement("td");
            td_price.textContent = `$${item.price}`;
            const td_quantity = document.createElement("td");
            td_quantity.textContent = item.quantity;
            const td_subtotal = document.createElement("td");
            td_subtotal.textContent = `$${item.subtotal().toFixed(2)}`;
            td_btn.appendChild(btn);
            tr.appendChild(td_btn);
            td_img.appendChild(img);
            tr.appendChild(td_img);
            tr.appendChild(td_title);
            tr.appendChild(td_price);
            tr.appendChild(td_quantity);
            tr.appendChild(td_subtotal);
            tbody.appendChild(tr);
        }
        // Update checkout summary
        updateSummary();

        // Display cart if there is at least 1 item in cart. Otherwise display no items message.
        function displayCart() {
            const empty_cart_msg = document.querySelector("#empty-cart");
            const shopping_cart = document.querySelector("#cart");
            if (cart.length == 0) {
                empty_cart_msg.classList.remove("hidden");
                shopping_cart.classList.add("hidden");
            } else {
                empty_cart_msg.classList.add("hidden");
                shopping_cart.classList.remove("hidden");
            }
        }
        // Update number that displays number of cart items in header.
        function updateHeaderCartNum() {
            const num_items_span = document.querySelector("#num-cart-items");
            let num_items = 0;
            cart.forEach(c => {
                num_items += c.quantity
            })
            num_items_span.textContent = num_items;
        }
    }

    /*
    Retrieves shopping cart from local storage. Sets cart to empty array if not in localStorage.
    Taken from lab10-ex11
    */
    function retrieveCartStorage() {        
        const newCart = JSON.parse(localStorage.getItem('cart'))
                        || []; // Return an empty array if 'cart' key not already in localStorage
        // Turn JSON data back into an array of CartItems.
        return newCart.map(c => new CartItem(c.thumbnail, c.title, c.price, c.sku, c.quantity));
    }

    /*
    Updates localStorage with current cart.
    Taken from lab10-ex11
    */
    function updateCartStorage() {
        localStorage.setItem('cart',
            JSON.stringify(cart));
    }

    /*
    Removes cart from localStorage
    Taken from lab10-ex11
    */
    function removeCartStorage() {
        localStorage.removeItem('cart');
        // Also empty the cart array for updateCartView
        while (cart.length > 0) {
            cart.pop();
        }
    }
    
    /*
    Helper function for adding event handler: addToCart to a button.
    Puts product thumbnail, title, price, and sku as data attributes for a button.
    Then addToCart event is assigned to button.

    @param: btn The button element that will recieve the event.
    @param: product the details of a specific product.
    @param: num_items   How many of the item is being added to cart.
    */
    function setUpAddToCartHandler(btn, product, num_items) {
        btn.dataset.thumbnail = product.thumbnail;
        btn.dataset.title = product.title;
        btn.dataset.price = product.price;
        btn.dataset.sku = product.sku;
        btn.dataset.num_items = num_items;
        btn.addEventListener("click", addToCart);
    }

    /*
    Attaches event listener to the add to cart button in single product view.
    Handles when adding an item with specified quanitity.
    addToCart event is assigned to form in single product view.

    @param: product the details of a specific product.
    */
    function setUpSingleProductCartHandler(product) {
        const form = document.querySelector("#single-product-form");
        // Remove old event listener if single product view was visited before.
        form.removeEventListener("submit", singleProductFormSubmit);

        form.dataset.thumbnail = product.thumbnail;
        form.dataset.title = product.title;
        form.dataset.price = product.price;
        form.dataset.sku = product.sku;
        // Add new event listener for single product currently being viewed.
        form.addEventListener("submit", singleProductFormSubmit);
    }

    /*
    Retrieves user input on the quantity of items they would like to add to cart.
    Adds specified quantity of product to cart. 

    @param: e   the form element in single product view.
    */
    function singleProductFormSubmit(e) {
            const form = e.currentTarget;
            const quantityInput = document.querySelector("#single-product-quantity");
            form.dataset.num_items = quantityInput.value;
            addToCart(e)
        }

    /*
    Updates the checkout summary. Displays merchandise price, shipping price, tax, and total for cart order.
    */
    function updateSummary() {
        const TAX_RATE = 0.05;
        const FREE_SHIPPING_THRESHOLD = 500;

        const shippingInfo = {
            destinations: [
                {
                    destination: "Canada",
                    shippingPrices: {
                        standard: 10,
                        express: 25,
                        priority: 35
                    }
                },
                {
                    destination: "United States",
                    shippingPrices: {
                        standard: 15,
                        express: 25,
                        priority: 50
                    }
                },
                {
                    destination: "International",
                    shippingPrices: {
                        standard: 20,
                        express: 30,
                        priority: 50
                    }
                }
            ]
        }
        // Select inputs
        const select_shipping = document.querySelector("#cart-shipping-choice");
        const select_destination = document.querySelector("#cart-destination-choice");
        let shipping = select_shipping.value;
        let destination = select_destination.value;

        let merchandisePrice = calculateMerchandise();
        // Shipping is free if merchandise price > $500
        let shippingPrice = 0;
        if (merchandisePrice <= FREE_SHIPPING_THRESHOLD) {
            let match = shippingInfo.destinations.find(d => d.destination == destination);
            shippingPrice += match.shippingPrices[shipping.toLowerCase()];
        } else {
            console.log("Merchandise price > $500, shipping is free!");
        }
        // Apply tax only if destination is Canada
        let taxPrice = 0;
        if (destination === "Canada") {
            taxPrice = merchandisePrice * TAX_RATE;
        }
        let totalPrice = 0;
        totalPrice += merchandisePrice;
        totalPrice += shippingPrice;
        totalPrice += taxPrice;
        
        // Update markup for cart summary
        const td_merchandise = document.querySelector("#cart-merch-price");
        const td_shipping = document.querySelector("#cart-ship-price");
        const td_tax = document.querySelector("#cart-tax-price");
        const td_total = document.querySelector("#cart-total-price");
        td_merchandise.textContent = `$${merchandisePrice.toFixed(2)}`;
        td_shipping.textContent = `$${shippingPrice.toFixed(2)}`;
        td_tax.textContent = `$${taxPrice.toFixed(2)}`;
        td_total.textContent = `$${totalPrice.toFixed(2)}`;

        // Adds the subtotals of all items in cart.
        function calculateMerchandise() {
            let total = 0;
            cart.forEach(c => {
                total += c.subtotal();
            })
            return total;
        }
    }

    /*
    "Places" order for cart. Removes all cart items, displays a toast notification, then returns user to home view.
    */
    function checkout(e) {
        // Don't try submitting to server
        e.preventDefault();
        // clear cart
        removeCartStorage();
        // Update cart display
        updateCartView();
        // Display toast notification
        toasterHandler("#toast-checkout", "Order placed!");
        // Return to home view
        const cart = document.querySelector("#view-cart");
        cart.classList.add("hidden");
        const home = document.querySelector("#view-home");
        home.classList.remove("hidden");
    }

    /*
    Makes it so that checkout summary is updated when select values are changed in checkout form.
    */
    function setUpSummarySelectHandler() {
        const select_shipping = document.querySelector("#cart-shipping-choice");
        const select_destination = document.querySelector("#cart-destination-choice");
        select_shipping.addEventListener("change", updateSummary);
        select_destination.addEventListener("change", updateSummary);
    }

    // Adds the checkout event handler to checkout button.
    function setUpCheckoutHandler() {
        const btn = document.querySelector("#checkout-btn");
        btn.addEventListener("click", checkout);
    }

    /*
    Adds the event handler to the buttons 
    for scrolling through categories.

    @param: div The categories div where the all the category cards are.
    */
    function scrollCategories(div) {
        // scrollBy functionality researched from https://developer.mozilla.org/en-US/docs/Web/API/Window/scrollBy 
        document.querySelector("#categories-left")
        .addEventListener("click", () => {
            div.scrollBy({
                left: -280 * 2,
                behavior: "smooth"
            });
        });

        document.querySelector("#categories-right")
        .addEventListener("click", () => {
            div.scrollBy({
                left: 280 * 2,
                behavior: "smooth"
            });
        });
    }

    /*
    Adds each category card to the categories view. 

    @param: categories The set of every category found in the data.
    @param: thumbnails The array of product thumbnail images used for each category.
    */
    function addCategories(categories, thumbnails) {              
        const div = document.querySelector("#categories");
        let i = 0;

        categories.forEach(category => {
            const card = document.createElement("button");
            card.className = "snap-start w-64 px-8 py-5 flex flex-col justify-center text-center items-center hover:drop-shadow-lg/40";

            const img = document.createElement("img");
            img.src = thumbnails[i];
            img.className = "rounded-2xl w-48 h-48 object-cover max-w-max";
            
            const p = document.createElement("p");
            p.textContent = category.charAt(0).toUpperCase() + category.replace("-", " ").slice(1); // https://www.w3schools.com/jsref/jsref_replace.asp, https://stackoverflow.com/questions/1026069/how-do-i-make-the-first-letter-of-a-string-uppercase-in-javascript 
            p.className = "cursor-pointer hover:underline hover:text-yellow-300";

            // Add event that leads to browse view with category filter applied.
            card.addEventListener("click", () => {
                // Clear any previous filters
                while (filters.length > 0) {
                    filters.pop();
                }
                // Apply specific category filter.
                addFilter("category", category);

                // Update browse display
                addBrowseProducts(data.products);
                displayAppliedFilters();

                // Bring user to browse view
                const category_view = document.querySelector("#view-category");
                category_view.classList.add("hidden");
                const browse_view = document.querySelector("#view-browser");
                browse_view.classList.remove("hidden");
            });
            
            card.appendChild(img);
            card.appendChild(p);
            div.appendChild(card);
            i++;
        });

        scrollCategories(div);
    }

    /*
    Creates the checkbox option for each category for the filter feature in browse.

    @param: categories The set of every category found in the data.
    */
    function addCategoryFilter(categories) {
        const div = document.querySelector("#browse-category-options");
        div.innerHTML = "";

        categories.forEach(category => {
            const input = document.createElement("input");
            input.type = "checkbox";
            input.name = "category";
            input.className = `peer/${category}`;
            input.value = category;

            const span = document.createElement("span");
            span.className = `peer-checked/${category}:font-bold`;
            span.textContent = category.charAt(0).toUpperCase() + category.replace("-", " ").slice(1);;

            div.appendChild(input);
            div.appendChild(span);
        });
    }

    /*
    Finds every single unique category used by the products and stores them in a set. 

    @param: products The array of every product.
    */
    function getCategories(products) {
        const categories = new Set([]);
        const thumbnails = [];

        products.forEach(item => {
            const prevSize = categories.size;
            categories.add(item.category);
            const newSize = categories.size;

            if (prevSize < newSize) {
                thumbnails.push(item.thumbnail);
            };
        });

        addCategories(categories, thumbnails); 
        addCategoryFilter(categories);
    }

    /*
    Creates the markup for the product card that is displayed in browse and
    the featured products section of home.

    @param: products The array of every product.
    */
    function addProductCard(product) {
        const li = document.createElement("li");
        li.className = "bg-white m-2 p-1 rounded-md flex flex-col";
            
        const product_button = document.createElement("button");
        product_button.className = "flex flex-col flex-1 text-left p-2 cursor-pointer";

        const img = document.createElement("img");
        img.src = product.thumbnail;
            
        const title = document.createElement("p");
        title.textContent = product.title;
        title.className = "cursor-pointer hover:underline hover:text-yellow-300";
            
        const price = document.createElement("p");
        price.className = "font-bold mt-auto";
        price.textContent = "$" + product.price;

        const cart_button = document.createElement("button");
        cart_button.className = "mt-auto bg-blue-700 text-white font-bold rounded-full w-full mt-2 mb-2 cursor-pointer hover:bg-blue-800";
        cart_button.textContent = "+ Add";

        // addToCart event is attached to button. Don't have to worry about quantity.
        setUpAddToCartHandler(cart_button, product, 1);

        product_button.addEventListener("click", () => {
            addProductPage(product);
            pages.forEach(product => document.querySelector(`#view-${product.view}`).classList.add("hidden"));
            document.querySelector("#view-single-product").classList.remove("hidden");
        });

        product_button.appendChild(img);
        product_button.appendChild(title);
        product_button.appendChild(price);
        li.appendChild(product_button);
        li.appendChild(cart_button);

        return li;
    }

    /*
    Adds each product card after they have been sorted to the browse list.

    @param: products The array of every product.
    */
    function addBrowseProducts(products) {
        // Apply filters if any.
        const newProducts = filterProducts(products);
        // Sort the products as specified by the sort select form.
        sortProducts(newProducts);

        const ul = document.querySelector("#browse-products-list");
        // Clear products when a new sort is applied.
        ul.innerHTML = "";
        newProducts.forEach(product => {
            ul.appendChild(addProductCard(product));
        });
    }

    /*
    Gets the sort option that is selected and sorts products by the sort option.

    @param: products 
    */
    function sortProducts(products) {
        const select = document.querySelector("#browse-sort select");
        if (select.value == "Product Name") {
            console.log("sorting by name");
            sortProductsByName(products);
        }
        if (select.value == "Price") {
            console.log("sorting by price");
            sortProductsByPrice(products);
        }
        if (select.value == "Category") {
            sortProductsByCategory(products);
        }
    }

    /*
    Attaches event listener for sort options in browse view. Selecting a sort option will update the browse view display to be sorted as specified.
    */
    function setUpBrowseSortHandler() {
        const select = document.querySelector("#browse-sort select");
        select.addEventListener("change", () => addBrowseProducts(data.products));
    }

    // Sorts products in alphabetical order
    function sortProductsByName(products) {
        // Line taken from https://stackoverflow.com/questions/6712034/sort-array-by-firstname-alphabetically-in-javascript
        products.sort( (a,b) => a.title.localeCompare(b.title));
    }

    // Sorts products from lowest to highest price
    function sortProductsByPrice(products) {
        products.sort( (a,b) => a.price - b.price);
    }

    /*
    Sort products by their category. Categories are sorted A-Z.
    Products with the same category are further sorted by their title.
    */
    function sortProductsByCategory(products) {
        products.sort( (a,b) => {
            // Line taken from https://stackoverflow.com/questions/6712034/sort-array-by-firstname-alphabetically-in-javascript
            let categoryCompare = a.category.localeCompare(b.category);
            // If two products have the same category, sort by their name as the 2nd criteria.
            if (categoryCompare !== 0) {
                return categoryCompare
            }
            return a.title.localeCompare(b.title);
        });
    }

    function scrollProductImgs(product, i) {
        document.querySelector("#single-product-left").addEventListener("click", () => {
            i -= 1;
            if (i < 0) {
                i = product.images.length - 1;
            };

            document.querySelector("#single-product-img")
            .src = product.images[i];
        });

        document.querySelector("#single-product-right").addEventListener("click", () => {
            i += 1;
            if (i >= product.images.length) {
                i = 0;
            };

            document.querySelector("#single-product-img")
            .src = product.images[i];
        });
    }

    /*
    Creates the markup for a singular review for the single product view.

    @param: review The current review to be used.
    */
    function addProductReviews(review) {
        const li = document.createElement("li");

        const rating = document.createElement("span");
        rating.className = "inline-block text-yellow-500 pl-3 pt-2 text-2xl";

        const rating_num = Math.round(review.rating);   
        let stars = "★".repeat(rating_num);
        stars += "☆".repeat(5 - rating_num);

        rating.textContent = stars;

        const date = document.createElement("span");
        date.className = "text-gray-500 pl-2";
        date.textContent = new Date(review.date);

        const name = document.createElement("p");
        name.className = "font-bold pl-3 pb-2 text-lg";
        name.textContent = review.reviewerName;

        const email = document.createElement("span");
        email.className = "font-normal italic pl-3 text-base";
        email.textContent = "(" + review.reviewerEmail + ")";

        const comment = document.createElement("p");
        comment.className = "pl-3 pb-5";
        comment.textContent = review.comment;

        li.appendChild(rating);
        li.appendChild(date);
        name.append(email);
        li.appendChild(name);
        li.appendChild(comment);

        return li;
    }

    /*
    Creates the markup for the product specifications for the single product view.

    @param: product The current product for single product view
    @param: dimensions The current product's dimensions
    */
    function addProductSpecifications(product, dimensions) {
        const tr = document.createElement("tr");
        tr.className = "odd:bg-white even:bg-gray-200";

        const td_title = document.createElement("td");
        td_title.className = "pl-3 pr-10 font-bold text-lg";   
        td_title.textContent = product.title;

        const td_data = document.createElement("td");
        td_data.className = "pl-3 text-base";

        if (product.data == dimensions) {
            td_data.textContent = `Width: ${product.data.width}, Height: ${product.data.height}, Depth: ${product.data.depth}`;
        } else {
            td_data.textContent = product.data;
        };

        tr.appendChild(td_title);
        tr.appendChild(td_data);

        return tr;
    }

    /*
    Adds the event handlers for switching between the reviews and specifications
    on the single product view.
    */
    function switchProductTab() {
        const specifications_button = document.querySelector("#product-specification-button");
        const reviews_button = document.querySelector("#product-reviews-button");

        const specifications = document.querySelector("#specifications");
        const reviews = document.querySelector("#single-product-reviews");

        specifications_button.addEventListener("click", () => {
            if (specifications.classList.contains("hidden")) {
                specifications.classList.remove("hidden"); 
                reviews.classList.add("hidden");
            };
        });

        reviews_button.addEventListener("click", () => {
            if (reviews.classList.contains("hidden")) {
                specifications.classList.add("hidden");
                reviews.classList.remove("hidden");             
            };
        });
    }

    /*
    Creates the single product view.

    @param: product The current product for single product view
    */
    function addProductPage(product) {
        //breadcrumb nav
        document.querySelector("#nav-single-product-category")
        .textContent = product.category.charAt(0).toUpperCase() + product.category.replace("-", " ").slice(1);
        
        document.querySelector("#nav-single-product-title")
        .textContent = product.title;

        //images
        document.querySelector("#single-product-img")
        .src = product.images[0];

        scrollProductImgs(product, 0);        

        const img_dots = document.querySelector("#img_num");
        img_dots.textContent = "•".repeat(product.images.length);
        img_dots.className = "text-gray-500 -mt-8 text-5xl"

        //product details
        document.querySelector("#single-product-title")
        .textContent = product.title;

        document.querySelector("#single-product-price")
        .textContent = "$" + product.price;

        document.querySelector("#single-product-sku")
        .textContent = product.sku;

        //rating
        const rating_num = Math.round(product.rating);   
        let stars = "★".repeat(rating_num);
        stars += "☆".repeat(5 - rating_num);

        document.querySelector("#single-product-rating")
        .textContent = stars;

        //tags
        const tags_div = document.querySelector("#single-product-tags");
        tags_div.innerHTML = "";

        product.tags.forEach(tag => {
            const tag_span = document.createElement("span");
            tag_span.className = "border px-2 rounded-lg bg-gray-200";
            tag_span.textContent = tag;
            tags_div.appendChild(tag_span);
        });

        document.querySelector("#single-product-stock")
        .textContent = product.availabilityStatus;

        document.querySelector("#single-product-desc")
        .textContent = product.description;

        // Add to cart button event handler
        setUpSingleProductCartHandler(product);

        // reviews
        const reviews_ul = document.querySelector("#products-reviews");
        reviews_ul.innerHTML = "";

        product.reviews.forEach(review => {
            const hr = document.createElement("hr");
            hr.className = "ml-3 mr-3"

            reviews_ul.appendChild(addProductReviews(review));
            reviews_ul.appendChild(hr);
        });

        // get rid of extra hr
        reviews_ul.lastElementChild.remove();

        document.querySelector("#single-product-quantity").value = 1; //reset quantity num

        //specifications 
        const specifications = [{title: "Weight", data: product.weight}, {title: "Dimensions", data: product.dimensions}, {title: "Warranty Information", data: product.warrantyInformation}, {title: "Shipping Information", data: product.shippingInformation}, {title: "Return Policy", data: product.returnPolicy}];
        const tbody = document.querySelector("#specifications tbody");
        tbody.innerHTML = "";
        
        specifications.forEach(item => {
            tbody.appendChild(addProductSpecifications(item, product.dimensions));
        });

        switchProductTab();    
    };

    /*
    Adds 5 random products to the featured products section on the home view.

    @param: product The array of every product.
    */
    function addFeaturedProducts(products) {    
        const featured_products = new Set();

        // Generating random number code used from https://stackoverflow.com/questions/1527803/generating-random-whole-numbers-in-javascript-in-a-specific-range
        while(featured_products.size < 5) {
            let i = Math.floor(Math.random() * products.length);
            featured_products.add(products[i]); 
        };

        const ul = document.querySelector("#featured-products");
        ul.innerHTML = "";

        featured_products.forEach(product => {
            ul.appendChild(addProductCard(product));
        });
    };

    // home header shop button. look into making helper function for this so dont have to repeat the hidden crap so much
    document.querySelector("#home-shop-button")
    .addEventListener("click", () => {
        pages.forEach(item => document.querySelector(`#view-${item.view}`).classList.add("hidden"));
        document.querySelector("#view-browser").classList.remove("hidden");
    });
    
    function getFilterValues() {
        const filter_types = ["name", "category", "rating", "price"];

        filter_types.forEach(filter => {
            document.querySelectorAll(`input[name="${filter}"]`)
            .forEach(input => { input.addEventListener("change", () => {
                if (input.checked) {
                    document.querySelectorAll(`input[name="${filter}"]`).forEach(other => {
                        if (other !== input) {
                            other.checked = false;
                            // Remove old filter
                            removeFilter(other.value);
                        }
                    });
                    // Save applied filters. Prevent duplicate filters.
                    if (!filters.find(filter => filter.value === input.value)) {
                        addFilter(filter, input.value);
                    }
                    console.log("filters length:" + filters.length);
                }
                // Remove filter if unchecked.
                if (!input.checked) {
                    removeFilter(input.value);
                    console.log("filters length:" + filters.length);
                }
                displayAppliedFilters();
            })});
        });
    };

    // Add a new Filter to filters array.
    function addFilter(type, value) {
        let priceMode = "N/A";
        let nameInput = "N/A";
        // If price filter is being added, add which price filter it is.
        if (value === "over") {
            priceMode = "over";
            value = document.querySelector("#browse-over-input").value;

        }
        if (value === "under") {
            priceMode = "under";
            value = document.querySelector("#browse-under-input").value;
        }
        // If name filter, add the name being searched for
        if (value === "name") {
            nameInput = document.querySelector("#browse-name-input").value;
        }
        console.log("addFilter invoked");
        const filter = new Filter(type, value, priceMode, nameInput);
        console.log(filter.type);
        filters.push(filter);
    }

    // Remove filter from filters array.
    function removeFilter(value) {
        // Check if its a price filter.
        console.log("removeFilter value:" + value)
        if (value == "over") {
            value = document.querySelector("#browse-over-input").value;
        } 
        if (value == "under") {
            value = document.querySelector("#browse-under-input").value;
        } 

        // Other filter types.
        let indexFilter = filters.findIndex(filter => filter.value === value);
        if (indexFilter !== -1) {
            filters.splice(indexFilter, 1);
        }
    }

    /*
    Filter products array with the selected filters.

    @param: products    the array of all products
    @return: filteredProducts   products to be displayed after filtering.
    */
    function filterProducts(products) {
        // Apply each filter
        let filteredProducts = [...products];
        filters.forEach(filter => {
            let type = filter.type;

            if (type == "name") {
                filteredProducts = filteredProducts.filter(
                    p => p.title.toLowerCase().includes(filter.nameInput.toLowerCase())
                );
            }
            if (type == "category") {
                filteredProducts = filteredProducts.filter(
                    p => p.category === filter.value
                );
            }
            if (type == "rating") {
                // Round rating to nearest int.
                filteredProducts = filteredProducts.filter(
                    p => Math.round(p.rating) === Math.round(filter.value)
                );
            }
            if (type == "price") {
                if (filter.priceMode === "over") {
                    console.log("OVER PRICE FILTER APPLIED " + filter.value)
                    filteredProducts = filteredProducts.filter(
                    p => p.price > Number(filter.value)
                    );
                }
                if (filter.priceMode === "under") {
                    console.log("UNDER PRICE FILTER APPLIED ")
                    filteredProducts = filteredProducts.filter(
                    p => p.price < Number(filter.value)
                    );
                }
            }
            
        } )
        return filteredProducts;
    }

    // Make the department select filters update browse products when interacted.
    function setUpFilterProductsHandler() {
        const name_checkbox = document.querySelector("#browse-name-checkbox");
        const name_input = document.querySelector("#browse-name-input");
        name_checkbox.addEventListener("change", () => addBrowseProducts(data.products));
        name_input.addEventListener("input", () => addBrowseProducts(data.products));

        const category_div = document.querySelector("#browse-category-options");
        category_div.addEventListener("change", () => addBrowseProducts(data.products));

        const rating_div = document.querySelector("#browse-rating-options");
        rating_div.addEventListener("change", () => addBrowseProducts(data.products));

        const price_div = document.querySelector("#browse-price-options");
        price_div.addEventListener("change", () => addBrowseProducts(data.products));

    }
    
    /*
    Creates the markup for a singular filter to be displayed in browse view.
    Also creates the event handler to remove the markup.

    @param: filter The current filter to be displayed
    */
    function createFilterMarkup(filter) {
        const li = document.createElement("li");
        li.classList.add("border", "pl-2", "pr-2");

        const btn = document.createElement("button");
        btn.textContent = "X ";
        btn.classList.add("cursor-pointer");

        btn.addEventListener("click", () => {
            document.querySelectorAll(`input[name="${filter.type}"]`).forEach(input => {
                if (input.checked) {
                    input.checked = false;
                }
            });
            removeFilter(filter.value);
            // Update browse display.
            addBrowseProducts(data.products);
            li.remove();
        });

        const span = document.createElement("span");
        span.textContent = " ";
        if (filter.type == "rating") {
            span.textContent += "★".repeat(Number(filter.value));
        } else if (filter.value == "name") {
            span.textContent += document.querySelector("#browse-name-input").value;
        } else if (filter.value == "under") {
            span.textContent += "Under $" + document.querySelector("#browse-under-input").value;
        } else if (filter.value == "over") {
            span.textContent += "Over $" + document.querySelector("#browse-over-input").value;
        } else {
            const category = filter.value
            span.textContent += category.charAt(0).toUpperCase() + category.replace("-", " ").slice(1);;
        };

        li.appendChild(btn);
        li.appendChild(span);
        return li;
    }

    /*
    Displays what product filters are applied at the top of browse view.
    */
    function displayAppliedFilters() {
        const ul = document.querySelector("#browse-applied-filters");
        ul.innerHTML = "";

        filters.forEach(filter => {
            ul.appendChild(createFilterMarkup(filter));
        });

        document.querySelector("#browse-clear-filters")
        .addEventListener("click", () => {
            ul.innerHTML = "";
        
            filters.forEach(filter => {           
                document.querySelectorAll(`input[name="${filter.type}"]`).forEach(input => {
                    if (input.checked) {
                        input.checked = false;
                    }
                });
                removeFilter(filter.value);
                // Update browse display
                addBrowseProducts(data.products);
            });
        });
    }

});