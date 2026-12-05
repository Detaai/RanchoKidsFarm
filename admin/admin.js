const SUPABASE_URL = "https://ityewjmogpucavwguopc.supabase.co";
const SUPABASE_KEY = "sb_publishable_v7OhSsFIx1CHryANKEZdCw_uBItm49r";
const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const DEFAULT_CONFIG = {
  announcement: "A little Saturday tradition, right in the neighborhood",
  closure: "",
  hours: { days: "Saturdays", time: "8:00 AM–12:00 PM" },
  contactEmail: "RanchoKidsFarm@gmail.com",
  banner: {
    eyebrow: "A seasonal neighborhood farm stand",
    heading: "A little neighborhood farm stand",
    accent: "with a lot of heart.",
    intro: "A small, family-run stand filled with things we’ve grown, gathered, and made ourselves. Come see what the kids have been up to."
  },
  photos: { hero: "", feature: "", contact: "" },
  sections: { winterPreorders: true, calendar: true, social: true, youngMakers: true },
  ordering: {
    enabled: true,
    minimum: 15,
    deadline: "Order by Tuesday at 5 PM",
    pickup: "Saturday porch pickup at our address · 8 AM to noon"
  },
  products: [
    { id: "bread-butter-loaf", name: "Bread & Butter Loaf", price: 8, unit: "", description: "", variants: [], photo: "", available: true },
    { id: "chocolate-chip-banana-bread", name: "Chocolate Chip Banana Bread", price: 10, unit: "", description: "", variants: [], photo: "", available: true },
    { id: "farmhouse-cinnamon-rolls", name: "Farmhouse Cinnamon Rolls", price: 6, unit: "", description: "", variants: [], photo: "", available: true },
    { id: "muffins", name: "Muffins", price: 4, unit: "each", description: "Choose a flavor", variants: ["Blueberry", "Chocolate Chip"], photo: "", available: true },
    { id: "cookie-stacks", name: "Cookie Stacks", price: 8, unit: "each", description: "Choose a flavor", variants: ["Brownies", "Blondies", "Oatmeal Chocolate Chip", "Chocolate Chip", "Peanut Butter", "Ginger"], photo: "", available: true },
    { id: "pumpkin-patch-caramels", name: "Pumpkin Patch Caramels", price: 5, unit: "each", description: "Choose a flavor", variants: ["Original", "Vanilla"], photo: "", available: true },
    { id: "cozy-cocoa-mix", name: "Cozy Cocoa Mix", price: 6, unit: "", description: "", variants: [], photo: "", available: true },
    { id: "kingman-krack", name: "Kingman Krack", price: 5, unit: "", description: "", variants: [], photo: "", available: true },
    { id: "front-porch-cake-peach", name: "Front Porch Cake (Peach)", price: 6, unit: "", description: "", variants: [], photo: "", available: true }
  ]
};

let config = structuredClone(DEFAULT_CONFIG);

const $ = (selector) => document.querySelector(selector);

function setStatus(element, message) {
  if (element) {
    element.textContent = message;
  }
}

/* ---------- Auth ---------- */
const loginView = $("#login-view");
const adminView = $("#admin-view");
const CREATOR_EMAIL = "cavegamerbro1@gmail.com";
let adminInitialized = false;

function showWelcome(session) {
  const welcome = $("#admin-welcome");
  const email = (session.user && session.user.email ? session.user.email : "").toLowerCase();
  const isCreator = email === CREATOR_EMAIL;
  welcome.textContent = isCreator
    ? "✨ Welcome back, Creator — the farm desk is all yours. ✨"
    : "Welcome back, Cloe! Everything you need is below.";
  welcome.classList.toggle("admin-welcome--creator", isCreator);
  welcome.hidden = false;
}

$("#login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  setStatus($("#login-status"), "Signing in…");
  const { error } = await sb.auth.signInWithPassword({
    email: $("#login-email").value.trim(),
    password: $("#login-password").value
  });
  setStatus($("#login-status"), error ? `Could not sign in: ${error.message}` : "");
});

$("#sign-out").addEventListener("click", async () => {
  await sb.auth.signOut();
});

sb.auth.onAuthStateChange((_event, session) => {
  loginView.hidden = Boolean(session);
  adminView.hidden = !session;
  if (session) {
    showWelcome(session);
  }
  if (session && !adminInitialized) {
    adminInitialized = true;
    initAdmin();
  }
  if (!session) {
    adminInitialized = false;
  }
});

async function initAdmin() {
  await loadConfig();
  bindConfigToForm();
  renderProducts();
  await loadOrders();
}

/* ---------- Config load/save ---------- */
function mergeConfig(base, extra) {
  const merged = structuredClone(base);
  if (!extra || typeof extra !== "object" || Array.isArray(extra)) {
    return merged;
  }
  Object.entries(extra).forEach(([key, value]) => {
    if (value && typeof value === "object" && !Array.isArray(value)
      && merged[key] && typeof merged[key] === "object" && !Array.isArray(merged[key])) {
      merged[key] = { ...merged[key], ...structuredClone(value) };
    } else if (value !== undefined) {
      merged[key] = structuredClone(value);
    }
  });
  return merged;
}

async function loadConfig() {
  const { data, error } = await sb.from("site_config").select("id,data");
  if (error) {
    setStatus($("#admin-status"), `Could not load the saved settings: ${error.message}`);
    return;
  }
  const row = data.find((r) => r.id === "draft") || data.find((r) => r.id === "published");
  config = mergeConfig(DEFAULT_CONFIG, row ? row.data : null);
  setStatus($("#admin-status"), row
    ? "Loaded your latest saved draft."
    : "No saved settings yet - starting from the current website content.");
}

function bindConfigToForm() {
  $("#cfg-announcement").value = config.announcement;
  $("#cfg-closure").value = config.closure;
  $("#cfg-hours-days").value = config.hours.days;
  $("#cfg-hours-time").value = config.hours.time;
  $("#cfg-contact-email").value = config.contactEmail;
  $("#cfg-banner-eyebrow").value = config.banner.eyebrow;
  $("#cfg-banner-heading").value = config.banner.heading;
  $("#cfg-banner-accent").value = config.banner.accent;
  $("#cfg-banner-intro").value = config.banner.intro;
  $("#cfg-section-calendar").checked = config.sections.calendar !== false;
  $("#cfg-section-social").checked = config.sections.social !== false;
  $("#cfg-section-young-makers").checked = config.sections.youngMakers !== false;
  $("#cfg-winter-enabled").checked = config.sections.winterPreorders !== false;
  $("#cfg-ordering-enabled").checked = config.ordering.enabled !== false;
  $("#cfg-minimum").value = String(config.ordering.minimum);
  $("#cfg-deadline").value = config.ordering.deadline;
  $("#cfg-pickup").value = config.ordering.pickup;
  ["hero", "feature", "contact"].forEach((slot) => updatePhotoThumb(slot));
}

function updatePhotoThumb(slot) {
  const thumb = $(`#photo-${slot}`);
  const url = config.photos[slot];
  thumb.hidden = !url;
  if (url) {
    thumb.src = url;
  }
}

function collectConfig() {
  config.announcement = $("#cfg-announcement").value.trim();
  config.closure = $("#cfg-closure").value.trim();
  config.hours = { days: $("#cfg-hours-days").value.trim(), time: $("#cfg-hours-time").value.trim() };
  config.contactEmail = $("#cfg-contact-email").value.trim();
  config.banner = {
    eyebrow: $("#cfg-banner-eyebrow").value.trim(),
    heading: $("#cfg-banner-heading").value.trim(),
    accent: $("#cfg-banner-accent").value.trim(),
    intro: $("#cfg-banner-intro").value.trim()
  };
  config.sections = {
    winterPreorders: $("#cfg-winter-enabled").checked,
    calendar: $("#cfg-section-calendar").checked,
    social: $("#cfg-section-social").checked,
    youngMakers: $("#cfg-section-young-makers").checked
  };
  const minimum = Number($("#cfg-minimum").value);
  config.ordering = {
    enabled: $("#cfg-ordering-enabled").checked,
    minimum: Number.isFinite(minimum) && minimum >= 0 ? minimum : 15,
    deadline: $("#cfg-deadline").value.trim(),
    pickup: $("#cfg-pickup").value.trim()
  };
  config.products = collectProducts();
}

async function saveConfig(id) {
  const { error } = await sb.from("site_config").upsert({
    id,
    data: config,
    updated_at: new Date().toISOString()
  });
  if (error) {
    throw new Error(error.message);
  }
}

async function saveDraft() {
  collectConfig();
  if (!config.products.length) {
    setStatus($("#admin-status"), "Add at least one menu item with a name and a price above $0 before saving.");
    return false;
  }
  setStatus($("#admin-status"), "Saving draft…");
  try {
    await saveConfig("draft");
    setStatus($("#admin-status"), "Draft saved. Use a preview link to see it, or publish to make it live.");
    return true;
  } catch (error) {
    console.error("Could not save the draft:", error);
    setStatus($("#admin-status"), `Could not save the draft: ${error.message}`);
    return false;
  }
}

$("#save-draft").addEventListener("click", saveDraft);

$("#save-preview").addEventListener("click", async () => {
  if (await saveDraft()) {
    window.open("../contact.html?preview=1#winter-preorders", "_blank", "noreferrer");
  }
});

$("#publish").addEventListener("click", async () => {
  if (!(await saveDraft())) {
    return;
  }
  setStatus($("#admin-status"), "Publishing…");
  try {
    await saveConfig("published");
    setStatus($("#admin-status"), "Published! Visitors now see these changes when they load or refresh a page.");
  } catch (error) {
    console.error("Could not publish:", error);
    setStatus($("#admin-status"), `Could not publish: ${error.message}`);
  }
});

$("#discard-draft").addEventListener("click", async () => {
  if (!window.confirm("Discard the saved draft? Unsaved and unpublished changes will be lost, and the editor will reload the live website's settings.")) {
    return;
  }
  setStatus($("#admin-status"), "Discarding draft…");
  const { error } = await sb.from("site_config").delete().eq("id", "draft");
  if (error) {
    console.error("Could not discard the draft:", error);
    setStatus($("#admin-status"), `Could not discard the draft: ${error.message}`);
    return;
  }
  await loadConfig();
  bindConfigToForm();
  renderProducts();
  setStatus($("#admin-status"), "Draft discarded. The editor now matches the live website.");
});

/* ---------- Photos ---------- */
async function uploadPhoto(file, folder) {
  const extension = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const path = `${folder}/${crypto.randomUUID()}.${extension}`;
  const { error } = await sb.storage.from("site-photos").upload(path, file);
  if (error) {
    throw new Error(error.message);
  }
  return sb.storage.from("site-photos").getPublicUrl(path).data.publicUrl;
}

document.querySelectorAll("[data-photo-slot]").forEach((input) => {
  input.addEventListener("change", async () => {
    const file = input.files[0];
    if (!file) {
      return;
    }
    const slot = input.dataset.photoSlot;
    setStatus($("#photo-status"), "Uploading photo…");
    try {
      config.photos[slot] = await uploadPhoto(file, "site");
      updatePhotoThumb(slot);
      setStatus($("#photo-status"), "Photo uploaded. Save a draft and publish to show it to visitors.");
    } catch (error) {
      console.error("Could not upload the photo:", error);
      setStatus($("#photo-status"), `Could not upload the photo: ${error.message}`);
    } finally {
      input.value = "";
    }
  });
});

/* ---------- Products ---------- */
const productList = $("#product-list");

function productField(labelText, input) {
  const label = document.createElement("label");
  label.className = "admin-field";
  label.append(labelText, input);
  return label;
}

function productRow(product = {}) {
  const row = document.createElement("div");
  row.className = "product-row";
  row.dataset.id = product.id || crypto.randomUUID();
  row.dataset.photo = product.photo || "";

  const name = document.createElement("input");
  name.type = "text";
  name.value = product.name || "";
  name.dataset.productField = "name";

  const price = document.createElement("input");
  price.type = "number";
  price.min = "0";
  price.step = "0.5";
  price.value = product.price !== undefined ? String(product.price) : "";
  price.dataset.productField = "price";

  const unit = document.createElement("input");
  unit.type = "text";
  unit.placeholder = "each (optional)";
  unit.value = product.unit || "";
  unit.dataset.productField = "unit";

  const description = document.createElement("input");
  description.type = "text";
  description.placeholder = "Small line under the name (optional)";
  description.value = product.description || "";
  description.dataset.productField = "description";

  const variants = document.createElement("input");
  variants.type = "text";
  variants.placeholder = "Comma-separated flavors (optional)";
  variants.value = Array.isArray(product.variants) ? product.variants.join(", ") : "";
  variants.dataset.productField = "variants";

  const available = document.createElement("input");
  available.type = "checkbox";
  available.checked = product.available !== false;
  available.dataset.productField = "available";
  const availableLabel = document.createElement("label");
  availableLabel.className = "admin-switch";
  const availableText = document.createElement("span");
  availableText.textContent = "Available";
  availableLabel.append(available, availableText);

  const thumb = document.createElement("img");
  thumb.className = "product-row__thumb";
  thumb.alt = "";
  thumb.hidden = !product.photo;
  if (product.photo) {
    thumb.src = product.photo;
  }

  const photoInput = document.createElement("input");
  photoInput.type = "file";
  photoInput.accept = "image/*";
  photoInput.addEventListener("change", async () => {
    const file = photoInput.files[0];
    if (!file) {
      return;
    }
    setStatus($("#photo-status"), "Uploading product photo…");
    try {
      row.dataset.photo = await uploadPhoto(file, "products");
      thumb.src = row.dataset.photo;
      thumb.hidden = false;
      setStatus($("#photo-status"), "Photo uploaded. Save a draft and publish to show it to visitors.");
    } catch (error) {
      console.error("Could not upload the product photo:", error);
      setStatus($("#photo-status"), `Could not upload the photo: ${error.message}`);
    } finally {
      photoInput.value = "";
    }
  });

  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "product-row__remove";
  remove.textContent = "Remove";
  remove.addEventListener("click", () => row.remove());

  const fields = document.createElement("div");
  fields.className = "product-row__fields";
  fields.append(
    productField("Product name", name),
    productField("Price ($)", price),
    productField("Price unit", unit),
    productField("Description", description),
    productField("Flavors", variants)
  );

  const side = document.createElement("div");
  side.className = "product-row__side";
  side.append(availableLabel, thumb, productField("Photo", photoInput), remove);

  row.append(fields, side);
  return row;
}

function renderProducts() {
  productList.replaceChildren(...config.products.map((product) => productRow(product)));
}

function collectProducts() {
  return Array.from(productList.querySelectorAll(".product-row")).map((row) => {
    const value = (field) => row.querySelector(`[data-product-field="${field}"]`).value.trim();
    return {
      id: row.dataset.id,
      name: value("name"),
      price: Number(value("price")),
      unit: value("unit"),
      description: value("description"),
      variants: value("variants").split(",").map((variant) => variant.trim()).filter(Boolean),
      photo: row.dataset.photo || "",
      available: row.querySelector('[data-product-field="available"]').checked
    };
  }).filter((product) => product.name && Number.isFinite(product.price) && product.price > 0);
}

$("#add-product").addEventListener("click", () => {
  productList.append(productRow({}));
});

/* ---------- Orders ---------- */
async function loadOrders() {
  setStatus($("#orders-status"), "Loading orders…");
  const { data, error } = await sb.from("orders").select("*").order("created_at", { ascending: false }).limit(100);
  if (error) {
    console.error("Could not load orders:", error);
    setStatus($("#orders-status"), `Could not load orders: ${error.message}`);
    return;
  }
  setStatus($("#orders-status"), data.length ? `${data.length} order${data.length === 1 ? "" : "s"}.` : "No orders yet.");
  $("#orders-list").replaceChildren(...data.map(orderCard));
}

function orderCard(order) {
  const card = document.createElement("article");
  card.className = "admin-order";

  const header = document.createElement("header");
  const customer = document.createElement("strong");
  customer.textContent = order.name;
  const date = document.createElement("span");
  date.textContent = new Date(order.created_at).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
  header.append(customer, date);

  const email = document.createElement("p");
  email.className = "admin-order__email";
  email.textContent = order.email;

  const items = document.createElement("pre");
  items.textContent = order.items;

  const total = document.createElement("p");
  total.className = "admin-order__total";
  total.textContent = `Total: $${Number(order.total).toFixed(2)}`;

  card.append(header, email, items, total);

  if (order.notes) {
    const notes = document.createElement("p");
    notes.className = "admin-order__notes";
    notes.textContent = `Notes: ${order.notes}`;
    card.append(notes);
  }

  const actions = document.createElement("div");
  actions.className = "admin-order__actions";

  const useForReceipt = document.createElement("button");
  useForReceipt.type = "button";
  useForReceipt.className = "button button--outline";
  useForReceipt.textContent = "Use for receipt";
  useForReceipt.addEventListener("click", () => {
    $("#receipt-name").value = order.name;
    $("#receipt-email").value = order.email;
    $("#receipt-items").value = order.items;
    $("#receipt-total").value = `$${Number(order.total).toFixed(2)}`;
    $("#receipt-notes").value = order.notes || "";
    updateReceipt();
    $("#receipt-preview").scrollIntoView({ behavior: "smooth", block: "center" });
  });

  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "product-row__remove";
  remove.textContent = "Delete";
  remove.addEventListener("click", async () => {
    const { error } = await sb.from("orders").delete().eq("id", order.id);
    if (error) {
      console.error("Could not delete the order:", error);
      setStatus($("#orders-status"), `Could not delete the order: ${error.message}`);
      return;
    }
    card.remove();
    setStatus($("#orders-status"), "Order deleted.");
  });

  actions.append(useForReceipt, remove);
  card.append(actions);
  return card;
}

$("#refresh-orders").addEventListener("click", loadOrders);

/* ---------- Receipt ---------- */
const receiptFields = ["name", "email", "items", "total", "notes"];

function updateReceipt() {
  receiptFields.forEach((field) => {
    const value = $(`#receipt-${field}`).value.trim();
    const target = document.querySelector(`[data-receipt-${field}]`);
    target.textContent = value || (field === "items" ? "No items added yet." : "—");
  });
  document.querySelector("[data-receipt-notes-wrap]").hidden = !$("#receipt-notes").value.trim();
}

receiptFields.forEach((field) => $(`#receipt-${field}`).addEventListener("input", updateReceipt));
$("#print-receipt").addEventListener("click", () => window.print());

/* ---------- Screenshot reading ---------- */
const screenshots = $("#screenshots");
const readScreenshots = $("#read-screenshots");
const ocrStatus = $("#ocr-status");

function extractReceipt(text) {
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const fieldValue = (label) => {
    const match = text.match(new RegExp(`^\\s*${label}\\s*:\\s*(.+)$`, "im"));
    return match ? match[1].trim() : "";
  };
  const items = lines.filter((line) => /^\d+\s*[x×]\s+.+/i.test(line));
  const total = fieldValue("total");
  $("#receipt-name").value = fieldValue("(?:customer\\s*)?name");
  $("#receipt-email").value = fieldValue("(?:customer\\s*)?email");
  $("#receipt-items").value = [...new Set(items)].join("\n");
  $("#receipt-total").value = total;
  $("#receipt-notes").value = fieldValue("(?:pickup\\s*)?notes");
  updateReceipt();
  return Boolean(items.length && total);
}

readScreenshots.addEventListener("click", async () => {
  const files = Array.from(screenshots.files);
  if (!files.length) {
    setStatus(ocrStatus, "Choose one or more screenshots first.");
    return;
  }
  if (files.some((file) => !file.type.startsWith("image/"))) {
    setStatus(ocrStatus, "Please choose image files only.");
    return;
  }
  if (!window.Tesseract) {
    setStatus(ocrStatus, "The text reader could not load. Check your connection and reload the page.");
    return;
  }
  readScreenshots.disabled = true;
  screenshots.disabled = true;
  let worker;
  try {
    setStatus(ocrStatus, "Preparing the text reader…");
    worker = await Tesseract.createWorker("eng");
    const texts = [];
    for (let index = 0; index < files.length; index += 1) {
      setStatus(ocrStatus, `Reading screenshot ${index + 1} of ${files.length}…`);
      const result = await worker.recognize(files[index]);
      texts.push(result.data.text);
    }
    const text = texts.join("\n");
    $("#ocr-text").value = text;
    setStatus(ocrStatus, extractReceipt(text)
      ? "Text read. Check and correct every receipt detail before printing."
      : "Some order details could not be recognized. Open the full recognized text and fill in the receipt before printing.");
  } catch (error) {
    console.error("Could not read screenshots:", error);
    setStatus(ocrStatus, "Could not read the screenshots. Check your connection and try again, or enter the receipt details manually.");
  } finally {
    if (worker) {
      try {
        await worker.terminate();
      } catch (error) {
        console.error("Could not close the text reader:", error);
      }
    }
    readScreenshots.disabled = false;
    screenshots.disabled = false;
  }
});
