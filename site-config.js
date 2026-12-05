(function () {
  const SUPABASE_URL = "https://ityewjmogpucavwguopc.supabase.co";
  const SUPABASE_KEY = "sb_publishable_v7OhSsFIx1CHryANKEZdCw_uBItm49r";
  window.RKF_SUPABASE = { url: SUPABASE_URL, key: SUPABASE_KEY };

  const isPreview = new URLSearchParams(window.location.search).has("preview");

  function setHidden(selector, hidden) {
    document.querySelectorAll(selector).forEach((element) => {
      element.hidden = hidden;
    });
  }

  function setText(selector, text) {
    document.querySelectorAll(selector).forEach((element) => {
      element.textContent = text;
    });
  }

  function applyContactEmail(email) {
    if (typeof email !== "string" || !email.includes("@")) {
      return;
    }
    document.querySelectorAll("[data-contact-email]").forEach((link) => {
      const subject = link.dataset.contactEmailSubject;
      link.href = `mailto:${email}${subject ? `?subject=${encodeURIComponent(subject)}` : ""}`;
      if (link.textContent.includes("@")) {
        link.textContent = email;
      }
    });
  }

  function buildMenuCard(product) {
    const variants = Array.isArray(product.variants)
      ? product.variants.filter((variant) => typeof variant === "string" && variant.trim()).map((variant) => variant.trim())
      : [];
    const soldOut = product.available === false;
    const card = document.createElement("li");
    card.className = "winter-menu__item";
    if (variants.length) {
      card.classList.add("winter-menu__item--variants");
    } else {
      card.dataset.productName = product.name;
      card.dataset.price = String(product.price);
    }
    if (soldOut) {
      card.classList.add("winter-menu__item--soldout");
    }

    if (typeof product.photo === "string" && product.photo.trim()) {
      const photo = document.createElement("img");
      photo.className = "winter-menu__photo";
      photo.src = product.photo.trim();
      photo.alt = product.name;
      photo.loading = "lazy";
      card.append(photo);
    }

    const top = document.createElement("div");
    top.className = "winter-menu__item-top";
    const titleWrap = document.createElement("span");
    const title = document.createElement("strong");
    title.textContent = product.name;
    titleWrap.append(title);
    if (typeof product.description === "string" && product.description.trim()) {
      const description = document.createElement("small");
      description.textContent = product.description.trim();
      titleWrap.append(description);
    }
    const price = document.createElement("span");
    price.className = "winter-menu__price";
    price.textContent = `$${product.price}${product.unit ? ` ${product.unit}` : ""}`;
    top.append(titleWrap, price);
    card.append(top);

    if (variants.length) {
      const label = document.createElement("label");
      label.className = "winter-menu__variant-label";
      label.append("Flavor");
      const select = document.createElement("select");
      select.className = "winter-menu__variant-select";
      select.dataset.productVariant = "";
      select.setAttribute("aria-label", `${product.name} flavor`);
      variants.forEach((variant) => {
        const option = document.createElement("option");
        option.value = `${product.name} – ${variant}`;
        option.textContent = variant;
        option.dataset.price = String(product.price);
        select.append(option);
      });
      label.append(select);
      card.append(label);
    }

    if (soldOut) {
      const badge = document.createElement("p");
      badge.className = "winter-menu__soldout";
      badge.textContent = "Sold out";
      card.append(badge);
    } else {
      const quantity = document.createElement("div");
      quantity.className = "winter-menu__quantity";
      quantity.setAttribute("role", "group");
      quantity.setAttribute("aria-label", `${product.name} quantity`);
      const decrease = document.createElement("button");
      decrease.type = "button";
      decrease.dataset.cartAction = "decrease";
      decrease.setAttribute("aria-label", "Decrease quantity");
      decrease.disabled = true;
      decrease.textContent = "−";
      const output = document.createElement("output");
      output.textContent = "0";
      const increase = document.createElement("button");
      increase.type = "button";
      increase.dataset.cartAction = "increase";
      increase.setAttribute("aria-label", "Increase quantity");
      increase.textContent = "+";
      quantity.append(decrease, output, increase);
      card.append(quantity);
    }

    return card;
  }

  function renderWinterMenu(products) {
    const menu = document.querySelector(".winter-menu");
    if (!menu || !Array.isArray(products)) {
      return;
    }
    const valid = products.filter((product) => product
      && typeof product.name === "string" && product.name.trim()
      && Number.isFinite(Number(product.price)) && Number(product.price) > 0);
    if (!valid.length) {
      return;
    }
    menu.replaceChildren(...valid.map(buildMenuCard));
    document.dispatchEvent(new CustomEvent("winter-menu-rendered"));
  }

  function applyConfig(config) {
    if (typeof config.announcement === "string") {
      document.querySelectorAll("[data-announcement]").forEach((bar) => {
        bar.textContent = config.announcement.trim();
        bar.hidden = !config.announcement.trim();
      });
    }

    const closure = typeof config.closure === "string" ? config.closure.trim() : "";
    document.querySelectorAll("[data-closure]").forEach((banner) => {
      banner.textContent = closure;
      banner.hidden = !closure;
    });

    const hours = config.hours || {};
    if (typeof hours.days === "string" && hours.days.trim()) {
      setText("[data-hours-days]", hours.days.trim());
    }
    if (typeof hours.time === "string" && hours.time.trim()) {
      setText("[data-hours-time]", hours.time.trim());
    }

    applyContactEmail(config.contactEmail);

    const banner = config.banner || {};
    [["eyebrow", "data-banner-eyebrow"], ["heading", "data-banner-heading"], ["accent", "data-banner-accent"], ["intro", "data-banner-intro"]]
      .forEach(([key, attribute]) => {
        if (typeof banner[key] === "string" && banner[key].trim()) {
          setText(`[${attribute}]`, banner[key].trim());
        }
      });

    const photos = config.photos || {};
    Object.entries(photos).forEach(([slot, url]) => {
      if (typeof url === "string" && url.trim()) {
        document.querySelectorAll(`[data-site-photo="${slot}"]`).forEach((image) => {
          image.src = url.trim();
        });
      }
    });

    const sections = config.sections || {};
    setHidden("[data-winter-visibility]", sections.winterPreorders === false);
    [["calendar", "calendar"], ["social", "social"], ["youngMakers", "young-makers"]].forEach(([key, name]) => {
      if (key in sections) {
        setHidden(`[data-section="${name}"]`, sections[key] === false);
      }
    });

    const ordering = config.ordering || {};
    const menu = document.querySelector(".winter-menu");
    const minimum = Number(ordering.minimum);
    if (menu && Number.isFinite(minimum) && minimum >= 0) {
      menu.dataset.minimum = String(minimum);
      setText("[data-preorder-minimum-text]", minimum > 0 ? `$${minimum} minimum order` : "No minimum order");
    }
    if (typeof ordering.deadline === "string" && ordering.deadline.trim()) {
      setText("[data-preorder-deadline]", ordering.deadline.trim());
    }
    if (typeof ordering.pickup === "string" && ordering.pickup.trim()) {
      setText("[data-preorder-pickup]", ordering.pickup.trim());
    }
    const orderingPaused = ordering.enabled === false;
    setHidden("[data-ordering-section]", orderingPaused);
    setHidden("[data-ordering-paused]", !orderingPaused);

    renderWinterMenu(config.products);
  }

  function markPreview() {
    const badge = document.createElement("div");
    badge.className = "preview-badge";
    badge.textContent = "Draft preview — publish from the admin page to make these changes live";
    document.body.append(badge);
    document.querySelectorAll("a[href]").forEach((link) => {
      const href = link.getAttribute("href");
      if (!href || /^([a-z][a-z0-9+.-]*:|\/\/|#)/i.test(href)) {
        return;
      }
      const [path, hash] = href.split("#");
      if (!path.endsWith(".html")) {
        return;
      }
      link.setAttribute("href", `${path}?preview=1${hash ? `#${hash}` : ""}`);
    });
  }

  async function loadSiteConfig() {
    const fetchConfig = async (id) => {
      const response = await fetch(`${SUPABASE_URL}/rest/v1/site_config?id=eq.${id}&select=data`, {
        headers: { apikey: SUPABASE_KEY },
        cache: "no-store"
      });
      if (!response.ok) {
        throw new Error(`Could not load site settings (${response.status}).`);
      }
      const rows = await response.json();
      return rows.length === 1 && rows[0].data && typeof rows[0].data === "object" ? rows[0].data : null;
    };
    if (isPreview) {
      // With no saved draft, preview falls back to the live (published) settings.
      return (await fetchConfig("draft")) || fetchConfig("published");
    }
    return fetchConfig("published");
  }

  if (isPreview) {
    markPreview();
  }

  loadSiteConfig().then((config) => {
    if (config) {
      applyConfig(config);
    } else if (isPreview) {
      console.warn("No draft has been saved yet - showing the built-in page content.");
    }
  }).catch((error) => {
    console.error("Site settings could not be loaded - showing the built-in page content.", error);
  });
})();
