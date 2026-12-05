const winterEnabled = document.querySelector("#winter-enabled");
const saveSetting = document.querySelector("#save-setting");
const settingStatus = document.querySelector("#setting-status");

async function loadSetting() {
  try {
    winterEnabled.checked = await readWinterPreorderSetting();
    winterEnabled.disabled = false;
    saveSetting.disabled = false;
    settingStatus.textContent = winterEnabled.checked ? "Winter preorders are currently visible." : "Winter preorders are currently hidden.";
  } catch (error) {
    console.error("Could not load preorder availability:", error);
    settingStatus.textContent = "Could not load availability. Check your connection and Supabase setup, then reload this page.";
  }
}

saveSetting.addEventListener("click", async () => {
  winterEnabled.disabled = true;
  saveSetting.disabled = true;
  settingStatus.textContent = "Saving...";
  try {
    const response = await fetch(preorderSettingsUrl, {
      method: "PATCH",
      headers: {
        apikey: preorderPublishableKey,
        "Content-Type": "application/json",
        Prefer: "return=representation"
      },
      body: JSON.stringify({ enabled: winterEnabled.checked })
    });
    if (!response.ok) throw new Error(`Save failed (${response.status}).`);
    const rows = await response.json();
    if (!Array.isArray(rows) || rows.length !== 1 || rows[0].enabled !== winterEnabled.checked) {
      throw new Error("The updated setting was not returned.");
    }
    settingStatus.textContent = winterEnabled.checked
      ? "Saved. Winter preorders are visible to visitors."
      : "Saved. Winter preorders are hidden from visitors.";
    winterEnabled.disabled = false;
    saveSetting.disabled = false;
  } catch (error) {
    console.error("Could not save preorder availability:", error);
    settingStatus.textContent = "Could not confirm the change. Reload this page to check the current setting.";
  }
});

loadSetting();

const receiptFields = ["name", "email", "items", "total", "notes"];
function updateReceipt() {
  receiptFields.forEach((field) => {
    const value = document.querySelector(`#receipt-${field}`).value.trim();
    const target = document.querySelector(`[data-receipt-${field}]`);
    target.textContent = value || (field === "items" ? "No items added yet." : "—");
  });
  document.querySelector("[data-receipt-notes-wrap]").hidden = !document.querySelector("#receipt-notes").value.trim();
}

receiptFields.forEach((field) => document.querySelector(`#receipt-${field}`).addEventListener("input", updateReceipt));
document.querySelector("#print-receipt").addEventListener("click", () => window.print());

const screenshots = document.querySelector("#screenshots");
const readScreenshots = document.querySelector("#read-screenshots");
const ocrStatus = document.querySelector("#ocr-status");

function extractReceipt(text) {
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const fieldValue = (label) => {
    const match = text.match(new RegExp(`^\\s*${label}\\s*:\\s*(.+)$`, "im"));
    return match ? match[1].trim() : "";
  };
  const items = lines.filter((line) => /^\d+\s*[x×]\s+.+/i.test(line));
  const total = fieldValue("total");
  const name = fieldValue("(?:customer\\s*)?name");
  const email = fieldValue("(?:customer\\s*)?email");
  const notes = fieldValue("(?:pickup\\s*)?notes");
  document.querySelector("#receipt-name").value = name;
  document.querySelector("#receipt-email").value = email;
  document.querySelector("#receipt-items").value = [...new Set(items)].join("\n");
  document.querySelector("#receipt-total").value = total;
  document.querySelector("#receipt-notes").value = notes;
  updateReceipt();
  return Boolean(items.length && total);
}

readScreenshots.addEventListener("click", async () => {
  const files = Array.from(screenshots.files);
  if (!files.length) {
    ocrStatus.textContent = "Choose one or more screenshots first.";
    return;
  }
  if (files.some((file) => !file.type.startsWith("image/"))) {
    ocrStatus.textContent = "Please choose image files only.";
    return;
  }
  if (!window.Tesseract) {
    ocrStatus.textContent = "The text reader could not load. Check your connection and reload the page.";
    return;
  }
  readScreenshots.disabled = true;
  screenshots.disabled = true;
  let worker;
  try {
    ocrStatus.textContent = "Preparing the text reader...";
    worker = await Tesseract.createWorker("eng");
    const texts = [];
    for (let i = 0; i < files.length; i += 1) {
      ocrStatus.textContent = `Reading screenshot ${i + 1} of ${files.length}...`;
      const result = await worker.recognize(files[i]);
      texts.push(result.data.text);
    }
    const text = texts.join("\n");
    document.querySelector("#ocr-text").value = text;
    const foundOrder = extractReceipt(text);
    ocrStatus.textContent = foundOrder
      ? "Text read. Check and correct every receipt detail before printing."
      : "Some order details could not be recognized. Open the full recognized text and fill in the receipt before printing.";
  } catch (error) {
    console.error("Could not read screenshots:", error);
    ocrStatus.textContent = "Could not read the screenshots. Check your connection and try again, or enter the receipt details manually.";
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
