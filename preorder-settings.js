const preorderSettingsUrl = "https://ityewjmogpucavwguopc.supabase.co/rest/v1/preorder_settings?season=eq.winter&select=season,enabled";
const preorderPublishableKey = "sb_publishable_v7OhSsFIx1CHryANKEZdCw_uBItm49r";

async function readWinterPreorderSetting() {
  const response = await fetch(preorderSettingsUrl, {
    headers: { apikey: preorderPublishableKey },
    cache: "no-store"
  });
  if (!response.ok) throw new Error(`Could not load preorder setting (${response.status}).`);
  const rows = await response.json();
  if (!Array.isArray(rows) || rows.length !== 1 || typeof rows[0].enabled !== "boolean") {
    throw new Error("The winter preorder setting is missing or invalid.");
  }
  return rows[0].enabled;
}

if (document.querySelector("[data-winter-visibility]")) {
  readWinterPreorderSetting().then((enabled) => {
    document.querySelectorAll("[data-winter-visibility]").forEach((element) => {
      element.hidden = !enabled;
    });
  }).catch((error) => {
    console.error("Preorder availability could not be loaded:", error);
    document.querySelectorAll("[data-winter-error]").forEach((element) => {
      element.hidden = false;
    });
  });
}
