import { getCategories, getProducts } from "./api.js?v=2";
import { element, emptyState, errorState, loadingState, pageIntro, productGrid, sectionHeading } from "./components.js?v=2";
import { renderCategoriesPage, renderCategoryNotFound } from "./categories.js?v=2";
import { renderProductDetails, renderProductsPage } from "./products.js?v=2";
import { getRoute, navigateTo } from "./router.js?v=2";

const app = document.querySelector("#app");
const menuToggle = document.querySelector(".menu-toggle");
const navigation = document.querySelector("#primary-navigation");
let renderSequence = 0;

function homeHero() {
  const hero = element("section", "hero");
  const copy = element("div", "hero-copy");
  const heading = element("h1");
  heading.append(document.createTextNode("Choose well."));
  heading.append(document.createElement("br"));
  heading.append(document.createTextNode("Live "));
  const emphasis = element("em", "", "beautifully.");
  heading.append(emphasis);
  copy.append(
    element("span", "eyebrow", "A more considered everyday"),
    heading,
    element("p", "", "A thoughtful collection of everyday essentials, selected for the rituals that make a life."),
  );
  const cta = element("a", "button", "Explore the collection");
  cta.href = "#/products";
  cta.append(element("span", "arrow", "→"));
  copy.append(cta);

  const art = element("div", "hero-art");
  art.setAttribute("role", "img");
  art.setAttribute("aria-label", "Abstract still-life artwork in warm stone and muted olive tones");
  art.append(element("span", "hero-orb"), element("span", "hero-vessel"), element("span", "hero-stamp", "Made for\nthe everyday"));
  hero.append(copy, art);
  return hero;
}

async function renderHome(container) {
  const page = element("div");
  page.append(homeHero());
  const featured = element("section", "section page-width");
  const productContent = element("div");
  featured.append(sectionHeading("The edit", "Everyday, elevated", "Useful essentials with a little more thought behind them."));
  productContent.replaceChildren(loadingState("Loading featured products"));
  featured.append(productContent);
  page.append(featured);

  const categoriesSection = element("section", "section-tight page-width");
  categoriesSection.append(sectionHeading("A good place to start", "Shop by category", "Explore the categories in the Noor Foods product catalogue."));
  const categoriesContent = element("div");
  categoriesContent.replaceChildren(loadingState("Loading categories"));
  categoriesSection.append(categoriesContent);
  page.append(categoriesSection);

  const promo = element("section", "editorial-banner page-width");
  const promoCopy = element("div", "editorial-copy");
  promoCopy.append(element("span", "eyebrow", "A quieter kind of commerce"), element("h2", "", "Keep what matters. Let go of the rest."), element("p", "", "Discover practical pieces selected to bring a little more ease to your everyday."));
  const discover = element("a", "button", "Discover KMS Store");
  discover.href = "#/products";
  discover.append(element("span", "arrow", "→"));
  promoCopy.append(discover);
  promo.append(promoCopy, element("div", "editorial-object"));
  page.append(promo);
  container.replaceChildren(page);

  try {
    const products = await getProducts();
    productContent.replaceChildren();
    if (products.length) productContent.append(productGrid(products.slice(0, 4)));
    else productContent.append(emptyState("A moment of calm", "There are no products in the catalogue yet."));
  } catch (error) {
    productContent.replaceChildren(errorState(error, () => renderHome(container)));
  }

  try {
    const categories = await getCategories();
    categoriesContent.replaceChildren();
    if (categories.length) {
      const grid = element("div", "category-grid");
      categories.forEach((category, index) => {
        const card = element("a", "category-card");
        card.href = `#/category/${encodeURIComponent(category.name)}`;
        card.append(element("span", "eyebrow", `Explore ${String(index + 1).padStart(2, "0")}`), element("h3", "", category.name), element("span", "arrow", "↗"));
        grid.append(card);
      });
      categoriesContent.append(grid);
    } else {
      categoriesContent.append(emptyState("No categories yet", "Categories will appear here when the product catalogue has items."));
    }
  } catch (error) {
    categoriesContent.replaceChildren(errorState(error, () => renderHome(container)));
  }
}

function renderContact(container) {
  const wrapper = element("div", "page-width");
  wrapper.append(pageIntro("We'd love to hear from you", "Let's talk.", "Have a question, thought, or suggestion? Send us a note and we'll be glad to hear from you."));
  const layout = element("section", "contact-layout");
  const aside = element("div", "contact-aside");
  aside.append(element("h2", "", "A real person is on the other side."));
  aside.append(element("p", "", "We believe good things start with a conversation. Tell us what is on your mind."));
  const detail = element("div", "contact-detail");
  detail.append(element("span", "", "Contact"), element("strong", "", "Use this form to leave a message"));
  aside.append(detail);

  const form = element("form", "contact-form");
  form.noValidate = false;
  const fields = [
    { name: "name", label: "Full name", type: "text", autocomplete: "name" },
    { name: "email", label: "Email address", type: "email", autocomplete: "email" },
    { name: "subject", label: "Subject", type: "text" },
  ];
  fields.forEach(({ name, label, type, autocomplete }) => {
    const field = element("div", `form-field${name === "subject" ? " form-field-full" : ""}`);
    const id = `contact-${name}`;
    const labelNode = element("label", "", label);
    labelNode.htmlFor = id;
    const input = element("input");
    input.id = id;
    input.name = name;
    input.type = type;
    input.required = true;
    if (autocomplete) input.autocomplete = autocomplete;
    field.append(labelNode, input);
    form.append(field);
  });
  const messageField = element("div", "form-field form-field-full");
  const messageLabel = element("label", "", "Message");
  messageLabel.htmlFor = "contact-message";
  const message = element("textarea");
  message.id = "contact-message";
  message.name = "message";
  message.required = true;
  message.minLength = 10;
  messageField.append(messageLabel, message);
  form.append(messageField);

  const submit = element("button", "button form-submit", "Send your message");
  submit.type = "submit";
  form.append(submit);
  const status = element("p", "form-status");
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  form.append(status);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    status.textContent = "Your form is valid, but this API has no contact endpoint. Nothing has been sent or saved.";
  });

  layout.append(aside, form);
  wrapper.append(layout);
  container.replaceChildren(wrapper);
}

function renderNotFound(container) {
  const panel = element("section", "state-panel page-width");
  panel.append(element("h2", "", "This page has wandered off."));
  panel.append(element("p", "", "The address does not match a page in the KMS Store collection."));
  const link = element("a", "button button-secondary", "Return home");
  link.href = "#/";
  panel.append(link);
  container.replaceChildren(panel);
}

async function renderRoute() {
  const sequence = ++renderSequence;
  const route = getRoute();
  const routeContent = element("div");
  app.replaceChildren(routeContent);
  document.title = route.name === "home" ? "KMS Store — Considered goods" : `KMS Store — ${route.name.replace("-", " ")}`;
  document.querySelectorAll("[data-nav]").forEach((link) => {
    const target = link.dataset.nav;
    const active = target === "/" ? route.name === "home" :
      target === "/products" ? route.name === "products" || route.name === "product" :
        target === "/categories" ? route.name === "categories" || route.name === "category" :
          target === `/${route.name}`;
    if (active) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  navigation.classList.remove("is-open");
  menuToggle.setAttribute("aria-expanded", "false");
  menuToggle.setAttribute("aria-label", "Open navigation");

  if (route.name === "home") await renderHome(routeContent);
  else if (route.name === "products") await renderProductsPage(routeContent, { query: route.query });
  else if (route.name === "product") await renderProductDetails(routeContent, route.id);
  else if (route.name === "categories") await renderCategoriesPage(routeContent);
  else if (route.name === "category") {
    const categories = await getCategories().catch((error) => {
      routeContent.replaceChildren(errorState(error, renderRoute));
      return null;
    });
    if (sequence !== renderSequence || !categories) return;
    if (categories.some((category) => category.name.toLocaleLowerCase() === route.category.toLocaleLowerCase())) {
      const matchedCategory = categories.find((category) => category.name.toLocaleLowerCase() === route.category.toLocaleLowerCase());
      await renderProductsPage(routeContent, { category: matchedCategory.name });
    }
    else renderCategoryNotFound(routeContent, route.category);
  } else if (route.name === "contact") renderContact(routeContent);
  else renderNotFound(routeContent);
}

document.querySelector(".search-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const query = new FormData(event.currentTarget).get("q").toString().trim();
  navigateTo(query ? `/products?q=${encodeURIComponent(query)}` : "/products");
  document.querySelector("#site-search").value = "";
});

menuToggle.addEventListener("click", () => {
  const open = menuToggle.getAttribute("aria-expanded") !== "true";
  menuToggle.setAttribute("aria-expanded", String(open));
  menuToggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
  navigation.classList.toggle("is-open", open);
});

document.addEventListener("click", (event) => {
  const link = event.target.closest('a[href^="#/"]');
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const destination = link.getAttribute("href").slice(1);
  if (window.location.hash.slice(1) !== destination) navigateTo(destination);
  else renderRoute();
});

window.addEventListener("popstate", renderRoute);
document.querySelector("#current-year").textContent = new Date().getFullYear();
renderRoute();
