import { getCategories } from "./api.js?v=2";
import { element, errorState, loadingState, pageIntro } from "./components.js?v=2";
import { navigateTo } from "./router.js?v=2";

export async function renderCategoriesPage(container) {
  container.replaceChildren(loadingState("Discovering categories"));
  try {
    const categories = await getCategories();
    container.replaceChildren();
    const wrapper = element("div", "page-width");
    wrapper.append(pageIntro("Browse with intention", "The categories", "Explore the categories available in the Noor Foods product catalogue."));
    const section = element("section", "listing-section");

    if (categories.length) {
      const grid = element("div", "category-grid");
      categories.forEach((category, index) => {
        const card = element("a", "category-card");
        card.href = `#/category/${encodeURIComponent(category.name)}`;
        card.append(element("span", "eyebrow", `Collection ${String(index + 1).padStart(2, "0")}`), element("h3", "", category.name), element("span", "arrow", "↗"));
        card.setAttribute("aria-label", `Browse ${category.name} products`);
        grid.append(card);
      });
      section.append(grid);
    } else {
      section.append(element("p", "product-description", "No categories are available because the product catalogue is empty."));
    }
    wrapper.append(section);
    container.append(wrapper);
  } catch (error) {
    container.replaceChildren(errorState(error, () => renderCategoriesPage(container)));
  }
}

export function renderCategoryNotFound(container, category) {
  const message = element("section", "state-panel");
  message.append(element("h2", "", "That category isn't available."));
  message.append(element("p", "", `“${category}” did not match a category returned by the product API.`));
  const button = element("button", "button button-secondary", "Browse categories");
  button.type = "button";
  button.addEventListener("click", () => navigateTo("/categories"));
  message.append(button);
  container.replaceChildren(message);
}
