export function getRoute() {
  const rawRoute = window.location.hash.slice(1) || "/";
  const [path, queryString = ""] = rawRoute.split("?", 2);
  const segments = path.split("/").filter(Boolean).map(decodeURIComponent);
  const query = new URLSearchParams(queryString);

  if (segments.length === 0) return { name: "home" };
  if (segments[0] === "products" && segments.length === 1) {
    return { name: "products", query: query.get("q") || "" };
  }
  if (segments[0] === "product" && segments[1]) {
    return { name: "product", id: segments[1] };
  }
  if (segments[0] === "categories" && segments.length === 1) return { name: "categories" };
  if (segments[0] === "category" && segments[1]) {
    return { name: "category", category: segments[1] };
  }
  if (segments[0] === "contact" && segments.length === 1) return { name: "contact" };
  return { name: "not-found" };
}

export function navigateTo(path) {
  window.history.pushState(null, "", `#${path}`);
  window.dispatchEvent(new PopStateEvent("popstate"));
}

export function routeHref(path) {
  return `#${path}`;
}
