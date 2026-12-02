const API_BASE_URL = "http://127.0.0.1:8000";
const PAGE_SIZE = 100;

const searchForm = document.querySelector("#search-form");
const categoryFilter = document.querySelector("#category-filter");
const categoryMessage = document.querySelector("#category-message");
const productList = document.querySelector("#product-list");
const resultsStatus = document.querySelector("#results-status");
const errorPanel = document.querySelector("#error-panel");

async function request(path) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      headers: { Accept: "application/json" },
    });
  } catch {
    throw new Error(
      `Could not reach the API at ${API_BASE_URL}. Start the Noor Foods API and try again.`,
    );
  }

  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const detail = body?.detail;
    const message = typeof detail === "string"
      ? detail
      : Array.isArray(detail)
        ? detail.map((item) => item.msg).join(". ")
        : `The API request failed (${response.status}).`;
    throw new Error(message);
  }
  return body;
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
    categoryMessage.textContent = `Category options are unavailable: ${error.message}`;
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
  return card;
}

async function loadProducts(params = new URLSearchParams()) {
  params.set("limit", String(PAGE_SIZE));
  productList.setAttribute("aria-busy", "true");
  productList.replaceChildren();
  errorPanel.hidden = true;
  resultsStatus.textContent = "Loading products...";

  try {
    const products = await request(`/products?${params.toString()}`);
    productList.replaceChildren(...products.map(productCard));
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

loadCategories();
loadProducts();
