import { getProductById, getProducts, getProductsByCategory } from "./api.js?v=2";
import { element, emptyState, errorState, formatPrice, loadingState, productArtwork, productGrid, pageIntro } from "./components.js?v=2";
import { navigateTo, routeHref } from "./router.js?v=2";

export async function renderProductsPage(container, { query = "", category = "" } = {}) {
  container.replaceChildren(loadingState("Finding your next everyday essential"));
  try {
    const products = category
      ? await getProductsByCategory(category)
      : await getProducts({ limit: 100 });
    const normalizedQuery = query.trim().toLocaleLowerCase();
    const matching = normalizedQuery
      ? products.filter((product) => [product.name, product.category].some((value) => value.toLocaleLowerCase().includes(normalizedQuery)))
      : products;
    container.replaceChildren();

    const wrapper = element("div", "page-width");
    const title = category || "The collection";
    const description = category
      ? `A closer look at the ${category} selection, sourced from our live product catalogue.`
      : "Useful things, thoughtfully selected. Explore the complete KMS Store collection.";
    wrapper.append(pageIntro(category ? "Browse by category" : "Find your everyday", title, description));

    const listing = element("section", "listing-section");
    const toolbar = element("div", "listing-toolbar");
    const countLabel = matching.length === 1 ? "1 product" : `${matching.length} products`;
    toolbar.append(element("span", "", countLabel));
    if (query) {
      const filter = element("span", "filter-chip");
      filter.append(element("span", "", `Results for “${query}”`));
      const clear = element("button", "", "Clear search");
      clear.type = "button";
      clear.addEventListener("click", () => navigateTo(category ? `/category/${encodeURIComponent(category)}` : "/products"));
      filter.append(clear);
      toolbar.append(filter);
    }
    listing.append(toolbar);

    if (matching.length) listing.append(productGrid(matching));
    else listing.append(emptyState("Nothing found", "Try another search or browse the full collection."));
    wrapper.append(listing);
    container.append(wrapper);
  } catch (error) {
    container.replaceChildren(errorState(error, () => renderProductsPage(container, { query, category })));
  }
}

export async function renderProductDetails(container, id) {
  container.replaceChildren(loadingState("Opening product details"));
  try {
    const product = await getProductById(id);
    container.replaceChildren();
    const wrapper = element("div", "page-width");
    const layout = element("article", "product-detail");
    layout.append(productArtwork(product, true));

    const copy = element("div", "detail-copy");
    const back = element("a", "back-link", "← Back to products");
    back.href = routeHref("/products");
    copy.append(back, element("span", "eyebrow", product.category), element("h1", "", product.name));
    copy.append(element("p", "detail-price", formatPrice(product.price)));
    copy.append(element("p", "detail-description", product.description));

    const facts = element("div", "detail-facts");
    const categoryFact = element("div", "detail-fact");
    categoryFact.append(element("span", "", "Category"), element("strong", "", product.category));
    const skuFact = element("div", "detail-fact");
    skuFact.append(element("span", "", "SKU"), element("strong", "", product.sku));
    const stockFact = element("div", "detail-fact");
    stockFact.append(element("span", "", "Availability"), element("strong", "", product.in_stock > 0 ? `${product.in_stock} in stock` : "Currently out of stock"));
    facts.append(categoryFact, skuFact, stockFact);
    copy.append(facts);
    const attributesHeading = element("h2", "", "Product details");
    attributesHeading.className = "detail-attributes-heading";
    copy.append(attributesHeading);
    const attributes = element("dl", "detail-attributes");
    Object.entries(product.attributes).forEach(([key, value]) => {
      const row = element("div", "detail-attribute");
      row.append(
        element("dt", "", key.replaceAll("_", " ")),
        element("dd", "", String(value)),
      );
      attributes.append(row);
    });
    if (attributes.childElementCount) copy.append(attributes);
    if (product.is_discontinued) copy.append(element("p", "product-description", "This product is marked as discontinued."));
    layout.append(copy);
    wrapper.append(layout);
    container.append(wrapper);
  } catch (error) {
    container.replaceChildren(errorState(error, () => renderProductDetails(container, id)));
  }
}
