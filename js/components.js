import { routeHref } from "./router.js?v=2";

export function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function formatPrice(price) {
  return new Intl.NumberFormat("en-PK", { style: "currency", currency: "PKR" }).format(Number(price));
}

export function loadingState(label = "Loading the collection") {
  const panel = element("div", "state-panel");
  const status = element("div", "loading-indicator");
  status.setAttribute("role", "status");
  const spinner = element("span", "spinner");
  spinner.setAttribute("aria-hidden", "true");
  status.append(spinner, element("span", "", label));
  panel.append(status);
  return panel;
}

export function errorState(error, retry) {
  const panel = element("section", "state-panel");
  panel.setAttribute("role", "alert");
  panel.append(element("h2", "", "We couldn't load this just now."));
  panel.append(element("p", "", error.message));
  const button = element("button", "button button-secondary", "Try again");
  button.type = "button";
  button.addEventListener("click", retry);
  panel.append(button);
  return panel;
}

export function emptyState(title, message) {
  const panel = element("section", "state-panel");
  panel.append(element("h2", "", title), element("p", "", message));
  return panel;
}

function categoryTone(category) {
  const value = Number(category);
  return Number.isInteger(value) ? Math.abs(value) % 4 : 0;
}

export function productArtwork(product, detail = false) {
  const art = element("div", `product-art product-art-tone-${categoryTone(product.categoryId)}${detail ? " detail-art" : ""}`);
  art.setAttribute("role", "img");
  art.setAttribute("aria-label", product.image_url ? "" : `Decorative artwork for ${product.name}; no product image is provided by the API`);
  art.append(element("span", "product-art-artifact", "KMS Store"));

  if (typeof product.image_url === "string" && product.image_url.trim()) {
    const image = element("img", "product-image");
    image.src = product.image_url;
    image.alt = product.name;
    image.loading = "lazy";
    image.addEventListener("error", () => {
      image.remove();
      art.setAttribute("role", "img");
      art.setAttribute("aria-label", `Decorative artwork for ${product.name}; the product image could not be loaded`);
    }, { once: true });
    art.removeAttribute("role");
    art.removeAttribute("aria-label");
    art.append(image);
  }
  return art;
}

export function productCard(product) {
  const article = element("article", "product-card");
  const link = element("a", "product-card-link");
  link.href = routeHref(`/product/${encodeURIComponent(product.id)}`);
  link.setAttribute("aria-label", `View details for ${product.name}`);
  link.append(productArtwork(product));

  const meta = element("div", "product-meta");
  const name = element("div");
  name.append(element("h3", "", product.name), element("span", "product-category", product.category));
  meta.append(name, element("span", "product-price", formatPrice(product.price)));
  link.append(meta);

  article.append(link, element("p", "product-description", product.description));

  const detailLink = element("a", "product-card-action", "View details");
  detailLink.href = link.href;
  article.append(detailLink);
  return article;
}

export function productGrid(products, className = "product-grid") {
  const grid = element("div", className);
  products.forEach((product) => grid.append(productCard(product)));
  return grid;
}

export function sectionHeading(eyebrow, title, description) {
  const heading = element("div", "section-heading");
  const titleGroup = element("div");
  titleGroup.append(element("span", "eyebrow", eyebrow), element("h2", "", title));
  heading.append(titleGroup);
  if (description) heading.append(element("p", "", description));
  return heading;
}

export function pageIntro(eyebrow, title, description) {
  const intro = element("header", "page-intro");
  intro.append(element("span", "eyebrow", eyebrow), element("h1", "", title), element("p", "", description));
  return intro;
}
