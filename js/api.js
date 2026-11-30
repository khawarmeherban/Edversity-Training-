const API_BASE_URL = "http://127.0.0.1:8000";
let categoriesPromise;

async function request(path) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      headers: { Accept: "application/json" },
    });
  } catch (error) {
    throw new Error("Could not reach the product API. Check that FastAPI is running at " + API_BASE_URL + ".");
  }

  if (!response.ok) {
    let detail = `Request failed (${response.status}).`;
    try {
      const body = await response.json();
      if (typeof body.detail === "string") detail = body.detail;
    } catch (error) {
      // Some HTTP errors have no JSON response body.
    }
    throw new Error(detail);
  }

  return response.status === 204 ? null : response.json();
}

export function getProducts() {
  return request("/products?limit=100").then(normalizeProducts);
}

export async function getProductById(id) {
  const product = await request(`/products/${encodeURIComponent(id)}`);
  return normalizeProduct(product, await getCategories());
}

export async function getProductsByCategory(categoryName) {
  const categories = await getCategories();
  const category = categories.find((item) => item.name.toLocaleLowerCase() === categoryName.toLocaleLowerCase());
  if (!category) return [];
  const products = await request(`/products?category_id=${encodeURIComponent(category.id)}&limit=100`);
  return products.map((product) => normalizeProduct(product, categories));
}

export async function getCategories() {
  if (!categoriesPromise) {
    categoriesPromise = request("/categories").then((categories) =>
      categories.map((category) => ({
        id: category.category_id,
        name: category.name,
      })),
    ).catch((error) => {
      categoriesPromise = undefined;
      throw error;
    });
  }
  return categoriesPromise;
}

async function normalizeProducts(products) {
  const categories = await getCategories();
  return products.map((product) => normalizeProduct(product, categories));
}

function normalizeProduct(product, categories) {
  const category = categories.find((item) => item.id === product.category_id);
  const attributes = product.attributes && typeof product.attributes === "object" ? product.attributes : {};
  const summary = [attributes.brand, attributes.size].filter((value) => typeof value === "string").join(" · ");

  return {
    id: String(product.product_id),
    sku: product.sku,
    name: product.name,
    price: product.unit_price,
    category: category?.name || "Uncategorized",
    categoryId: product.category_id,
    in_stock: product.stock_quantity,
    is_discontinued: product.is_discontinued,
    image_url: product.image_url,
    attributes,
    description: product.description || summary || "Product details are available on the product page.",
  };
}
