const API_BASE_URL =
  document.querySelector('meta[name="api-base-url"]')?.content ||
  "http://127.0.0.1:8000";
const PAGE_SIZE = 100;
let accessToken = null;
let activeFilters = new URLSearchParams();

const searchForm = document.querySelector("#search-form");
const categoryFilter = document.querySelector("#category-filter");
const categoryMessage = document.querySelector("#category-message");
const productList = document.querySelector("#product-list");
const resultsStatus = document.querySelector("#results-status");
const errorPanel = document.querySelector("#error-panel");
const loginForm = document.querySelector("#staff-login-form");
const staffSession = document.querySelector("#staff-session");
const staffSessionStatus = document.querySelector("#staff-session-status");
const logoutButton = document.querySelector("#staff-logout");
const orderForm = document.querySelector("#order-form");
const orderProduct = document.querySelector("#order-product");
const orderMessage = document.querySelector("#order-message");

class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function apiErrorMessage(body, status) {
  if (typeof body?.detail === "string") return body.detail;
  if (Array.isArray(body?.detail)) {
    return body.detail.map((item) => item.msg).join(". ");
  }
  return `The API request failed (${status}).`;
}

async function request(
  path,
  { method = "GET", body, headers = {}, requiresAuth = false } = {},
) {
  const requestHeaders = new Headers({ Accept: "application/json", ...headers });
  let requestBody;

  if (body instanceof URLSearchParams) {
    requestBody = body.toString();
  } else if (body !== undefined) {
    requestHeaders.set("Content-Type", "application/json");
    requestBody = JSON.stringify(body);
  }
  if (requiresAuth) {
    if (!accessToken) throw new Error("Sign in before placing an order.");
    requestHeaders.set("Authorization", `Bearer ${accessToken}`);
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: requestHeaders,
      body: requestBody,
    });
  } catch {
    throw new Error(`Could not reach the Noor Foods API at ${API_BASE_URL}.`);
  }

  const responseText = await response.text();
  let responseBody = null;
  if (responseText) {
    try {
      responseBody = JSON.parse(responseText);
    } catch {
      if (response.ok) {
        throw new Error("The API returned an invalid response.");
      }
    }
  }
  if (!response.ok) {
    throw new ApiError(
      response.status,
      apiErrorMessage(responseBody, response.status),
    );
  }
  return responseBody;
}

function showError(message, retry) {
  errorPanel.replaceChildren();
  const text = document.createElement("p");
  text.textContent = message;
  const button = document.createElement("button");
  button.className = "button button-secondary";
  button.type = "button";
  button.textContent = "Try again";
  button.addEventListener("click", retry, { once: true });
  errorPanel.append(text, button);
  errorPanel.hidden = false;
}

function formatPrice(value) {
  return new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
  }).format(Number(value));
}

async function loadCategories() {
  try {
    const categories = await request("/categories");
    const options = categories.map((category) => {
      const option = document.createElement("option");
      option.value = String(category.category_id);
      option.textContent = category.name;
      return option;
    });
    categoryFilter.append(...options);
    categoryMessage.textContent = "";
  } catch (error) {
    categoryMessage.textContent =
      `Category options are unavailable: ${error.message}`;
  }
}

function productCard(product) {
  const card = document.createElement("article");
  card.className = "product-card";

  if (typeof product.image_url === "string" && product.image_url.trim()) {
    const image = document.createElement("img");
    image.className = "product-image";
    image.src = product.image_url;
    image.alt = product.name;
    image.loading = "lazy";
    image.addEventListener("error", () => {
      const fallback = document.createElement("div");
      fallback.className = "product-art";
      fallback.setAttribute("role", "img");
      fallback.setAttribute("aria-label", `Image unavailable for ${product.name}`);
      fallback.textContent = "Noor Foods";
      image.replaceWith(fallback);
    }, { once: true });
    card.append(image);
  } else {
    const artwork = document.createElement("div");
    artwork.className = "product-art";
    artwork.setAttribute("role", "img");
    artwork.setAttribute("aria-label", `Decorative artwork for ${product.name}`);
    artwork.textContent = "Noor Foods";
    card.append(artwork);
  }

  const copy = document.createElement("div");
  copy.className = "product-copy";

  const name = document.createElement("h3");
  name.textContent = product.name;

  const sku = document.createElement("p");
  sku.className = "product-meta";
  sku.textContent = `SKU ${product.sku}`;

  const price = document.createElement("p");
  price.className = "product-price";
  price.textContent = new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
  }).format(Number(product.unit_price));

  const stock = document.createElement("p");
  stock.className = `stock-label${product.stock_quantity > 0 ? "" : " out-of-stock"}`;
  stock.textContent = product.stock_quantity > 0
    ? `${product.stock_quantity} in stock`
    : "Out of stock";

  copy.append(name, sku, price, stock);
  card.append(copy);

  const actions = document.createElement("div");
  actions.className = "product-actions";
  const detailsButton = document.createElement("button");
  detailsButton.className = "button button-secondary";
  detailsButton.type = "button";
  detailsButton.textContent = "Product details";
  const detailInfo = document.createElement("p");
  detailInfo.className = "product-detail-info";
  detailInfo.hidden = true;
  detailsButton.addEventListener("click", async () => {
    if (!detailInfo.hidden) {
      detailInfo.hidden = true;
      return;
    }
    detailInfo.hidden = false;
    detailInfo.textContent = "Loading product details...";
    try {
      const details = await request(`/products/${product.product_id}`);
      const attributes = Object.entries(details.attributes || {})
        .map(([key, value]) => `${key.replaceAll("_", " ")}: ${String(value)}`)
        .join(" · ");
      detailInfo.textContent = [
        `Category ${details.category_id}`,
        `SKU ${details.sku}`,
        attributes,
      ].filter(Boolean).join(" · ");
    } catch (error) {
      detailInfo.textContent = `Product details unavailable: ${error.message}`;
    }
  });
  actions.append(detailsButton);

  if (!product.is_discontinued && product.stock_quantity > 0) {
    const orderButton = document.createElement("button");
    orderButton.className = "button";
    orderButton.type = "button";
    orderButton.textContent = "Order this product";
    orderButton.addEventListener("click", () => {
      orderProduct.value = String(product.product_id);
      document.querySelector("#order-title").scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
      if (!accessToken) {
        loginForm.querySelector("input[name='username']").focus();
      } else {
        orderForm.querySelector("input[name='customer_id']").focus();
      }
    });
    actions.append(orderButton);
  }

  card.append(actions, detailInfo);
  return card;
}

async function loadProducts(params = new URLSearchParams()) {
  params.set("limit", String(PAGE_SIZE));
  activeFilters = new URLSearchParams(params);
  productList.setAttribute("aria-busy", "true");
  productList.replaceChildren();
  errorPanel.hidden = true;
  resultsStatus.textContent = "Loading products...";

  try {
    const products = await request(`/products?${params.toString()}`);
    productList.replaceChildren(...products.map(productCard));
    const previousProduct = orderProduct.value;
    const orderableProducts = products.filter(
      (product) => !product.is_discontinued,
    );
    orderProduct.replaceChildren(new Option("Choose a product", ""));
    orderableProducts.forEach((product) => {
      const option = new Option(
        `${product.name} · ${product.stock_quantity} in stock`,
        String(product.product_id),
      );
      option.disabled = product.stock_quantity === 0;
      orderProduct.add(option);
    });
    if (orderableProducts.some(
      (product) => String(product.product_id) === previousProduct,
    )) {
      orderProduct.value = previousProduct;
    }
    resultsStatus.textContent = products.length === 0
      ? "No products match these filters."
      : `${products.length} ${products.length === 1 ? "product" : "products"} found.`;
  } catch (error) {
    resultsStatus.textContent = "Products could not be loaded.";
    showError(error.message, () => loadProducts(new URLSearchParams(params)));
  } finally {
    productList.setAttribute("aria-busy", "false");
  }
}

searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(searchForm);
  const params = new URLSearchParams();
  const search = data.get("search").toString().trim();
  const categoryId = data.get("category_id").toString();

  if (search) params.set("search", search);
  if (categoryId) params.set("category_id", categoryId);
  if (data.get("in_stock")) params.set("in_stock", "true");
  loadProducts(params);
});

searchForm.addEventListener("reset", () => {
  window.setTimeout(() => loadProducts(), 0);
});

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = loginForm.querySelector("button[type='submit']");
  const formData = new FormData(loginForm);
  button.disabled = true;
  button.textContent = "Signing in...";
  staffSessionStatus.textContent = "";
  delete staffSessionStatus.dataset.state;
  try {
    const token = await request("/auth/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        username: formData.get("username").toString(),
        password: formData.get("password").toString(),
      }),
    });
    accessToken = token.access_token;
    loginForm.hidden = true;
    staffSession.hidden = false;
    staffSessionStatus.textContent =
      "Signed in. Your access token stays in this tab and is cleared on sign-out or refresh.";
    orderForm.hidden = false;
    orderMessage.textContent = "";
  } catch (error) {
    staffSessionStatus.textContent = `Sign-in failed: ${error.message}`;
    staffSession.hidden = false;
    staffSessionStatus.dataset.state = "error";
  } finally {
    button.disabled = false;
    button.textContent = "Sign in";
  }
});

logoutButton.addEventListener("click", () => {
  accessToken = null;
  loginForm.reset();
  loginForm.hidden = false;
  staffSession.hidden = true;
  staffSessionStatus.textContent = "";
  delete staffSessionStatus.dataset.state;
  orderForm.hidden = true;
  orderForm.reset();
  orderMessage.textContent = "";
  delete orderMessage.dataset.state;
});

orderForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const submitButton = orderForm.querySelector("button[type='submit']");
  const formData = new FormData(orderForm);
  submitButton.disabled = true;
  orderMessage.dataset.state = "";
  orderMessage.textContent = "Placing order...";
  try {
    const order = await request(
      `/customers/${encodeURIComponent(formData.get("customer_id"))}/orders`,
      {
        method: "POST",
        requiresAuth: true,
        body: {
          items: [{
            product_id: Number(formData.get("product_id")),
            quantity: Number(formData.get("quantity")),
          }],
        },
      },
    );
    orderMessage.dataset.state = "success";
    orderMessage.textContent =
      `Order ${order.order_id} placed for ${order.customer_name}. ` +
      `Items ${formatPrice(order.items_total)} plus ` +
      `${formatPrice(order.delivery_fee)} delivery.`;
    orderForm.reset();
    await loadProducts(new URLSearchParams(activeFilters));
  } catch (error) {
    orderMessage.dataset.state = "error";
    orderMessage.textContent = `Order not placed: ${error.message}`;
    if (error instanceof ApiError && error.status === 401) {
      accessToken = null;
      orderForm.hidden = true;
      loginForm.hidden = false;
      staffSessionStatus.textContent = "Your sign-in expired. Sign in again.";
    }
  } finally {
    submitButton.disabled = false;
  }
});

loadCategories();
loadProducts();
