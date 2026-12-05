const menuToggle = document.querySelector(".menu-toggle");
const navigation = document.querySelector("#primary-navigation");

if (menuToggle && navigation) {
  menuToggle.addEventListener("click", () => {
    const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!isExpanded));
    navigation.classList.toggle("is-open", !isExpanded);
  });

  navigation.addEventListener("click", (event) => {
    if (event.target instanceof HTMLAnchorElement) {
      menuToggle.setAttribute("aria-expanded", "false");
      navigation.classList.remove("is-open");
    }
  });
}

const farmStandStatusElements = document.querySelectorAll("[data-farm-stand-status]");

if (farmStandStatusElements.length > 0) {
  const calendarTimeZone = "America/Phoenix";
  const finalFallStand = "2026-12-12";
  const thanksgivingClosure = "2026-11-28";
  const springOpening = "2027-04-10";
  const dateFormatter = new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric"
  });

  function getPhoenixDateAndTime(date) {
    const parts = new Map(
      new Intl.DateTimeFormat("en-US", {
        timeZone: calendarTimeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23"
      }).formatToParts(date).map((part) => [part.type, part.value])
    );
    const year = Number(parts.get("year"));
    const month = Number(parts.get("month"));
    const day = Number(parts.get("day"));

    return {
      dateKey: `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
      minutes: Number(parts.get("hour")) * 60 + Number(parts.get("minute"))
    };
  }

  function formatFarmStandDate(dateKey) {
    const [year, month, day] = dateKey.split("-").map(Number);
    return dateFormatter.format(new Date(Date.UTC(year, month - 1, day)));
  }

  function getEventStatus(dateKey, todayKey, minutes, eventName = "Farm stand") {
    const date = formatFarmStandDate(dateKey);
    const eventLabel = eventName === "Farm stand" ? date : `${eventName} · ${date}`;

    if (minutes >= 8 * 60 && minutes < 12 * 60 && todayKey === dateKey) {
      return `Open now · ${eventLabel} · 8:00 AM–12:00 PM.`;
    }
    if (todayKey === dateKey) {
      return `Today: ${eventLabel} · 8:00 AM–12:00 PM.`;
    }
    return `Next farm stand: ${eventLabel} · 8:00 AM–12:00 PM.`;
  }

  function getNextFarmStandStatus(now) {
    const { dateKey, minutes } = getPhoenixDateAndTime(now);

    if (dateKey === thanksgivingClosure) {
      return `Closed for Thanksgiving weekend. Next farm stand: Saturday, December 5, 2026 · 8:00 AM–12:00 PM.`;
    }

    if (dateKey >= springOpening) {
      const today = new Date(Date.UTC(
        Number(dateKey.slice(0, 4)),
        Number(dateKey.slice(5, 7)) - 1,
        Number(dateKey.slice(8, 10))
      ));
      const todayIsSaturday = today.getUTCDay() === 6;
      const todayHasPassed = minutes >= 12 * 60;
      const eventDate = new Date(today);

      if (!todayIsSaturday || todayHasPassed) {
        eventDate.setUTCDate(eventDate.getUTCDate() + ((6 - eventDate.getUTCDay() + 7) % 7 || 7));
      }

      const eventDateKey = eventDate.toISOString().slice(0, 10);
      const eventName = eventDateKey === springOpening ? "Spring Opening Day!" : "Farm stand";
      return getEventStatus(eventDateKey, dateKey, minutes, eventName);
    }

    if (dateKey > finalFallStand || (dateKey === finalFallStand && minutes >= 12 * 60)) {
      return `Closed for winter · Reopening in April. Next farm stand: Saturday, April 10, 2027 · 8:00 AM–12:00 PM.`;
    }

    const today = new Date(Date.UTC(
      Number(dateKey.slice(0, 4)),
      Number(dateKey.slice(5, 7)) - 1,
      Number(dateKey.slice(8, 10))
    ));
    const lastFallStandDate = new Date(Date.UTC(2026, 11, 12));

    for (const eventDate = new Date(today); eventDate <= lastFallStandDate; eventDate.setUTCDate(eventDate.getUTCDate() + 1)) {
      const eventDateKey = eventDate.toISOString().slice(0, 10);
      const isSaturday = eventDate.getUTCDay() === 6;
      const hasPassedToday = eventDateKey === dateKey && minutes >= 12 * 60;

      if (isSaturday && eventDateKey !== thanksgivingClosure && !hasPassedToday) {
        const eventName = eventDateKey === finalFallStand ? "Christmas Farm Stand - Last Day of the Season" : "Farm stand";
        return getEventStatus(eventDateKey, dateKey, minutes, eventName);
      }
    }

    return `Closed for winter · Reopening in April. Next farm stand: Saturday, April 10, 2027 · 8:00 AM–12:00 PM.`;
  }

  const status = getNextFarmStandStatus(new Date());
  farmStandStatusElements.forEach((element) => {
    element.textContent = status;
  });
}

const winterMenu = document.querySelector(".winter-menu");
const winterOrderForm = document.querySelector("#winter-order-form");

if (winterMenu && winterOrderForm instanceof HTMLFormElement) {
  const cart = new Map();
  const cartItems = document.querySelector("[data-cart-items]");

  function getMinimumOrder() {
    const minimum = Number(winterMenu.dataset.minimum);
    return Number.isFinite(minimum) && minimum >= 0 ? minimum : 15;
  }
  const cartTotalElement = document.querySelector("[data-cart-total]");
  const cartProgress = document.querySelector(".winter-cart__progress");
  const cartProgressFill = document.querySelector("[data-cart-progress]");
  const cartStatus = document.querySelector("[data-cart-status]");
  const orderSummaryField = winterOrderForm.querySelector("[data-order-summary]");
  const orderMessageField = winterOrderForm.querySelector("[data-order-message]");
  const orderSubmitButton = winterOrderForm.querySelector("[data-order-submit]");
  const orderStatus = winterOrderForm.querySelector("[data-order-status]");
  let total = 0;

  function getProductChoice(card) {
    const variantSelect = card.querySelector("[data-product-variant]");
    if (variantSelect instanceof HTMLSelectElement) {
      const option = variantSelect.selectedOptions[0];
      return { name: option.value, price: Number(option.dataset.price) };
    }

    return { name: card.dataset.productName || "", price: Number(card.dataset.price) };
  }

  function updateProductControls() {
    winterMenu.querySelectorAll(".winter-menu__item").forEach((card) => {
      const { name } = getProductChoice(card);
      const cartLine = cart.get(name);
      const quantity = cartLine ? cartLine.quantity : 0;
      const decrementButton = card.querySelector('[data-cart-action="decrease"]');
      const quantityOutput = card.querySelector("output");

      if (quantityOutput) {
        quantityOutput.textContent = String(quantity);
      }
      if (decrementButton instanceof HTMLButtonElement) {
        decrementButton.disabled = quantity === 0;
      }
    });
  }

  function updateWinterCart() {
    const minimumOrder = getMinimumOrder();
    const lines = Array.from(cart.values()).map((line) => ({
      ...line,
      lineTotal: line.quantity * line.price
    }));
    total = lines.reduce((sum, line) => sum + line.lineTotal, 0);
    updateProductControls();

    if (cartItems) {
      cartItems.replaceChildren();
      if (lines.length === 0) {
        const emptyLine = document.createElement("li");
        emptyLine.textContent = "Your cart is empty.";
        cartItems.append(emptyLine);
      } else {
        lines.forEach((line) => {
          const item = document.createElement("li");
          const description = document.createElement("span");
          const lineTotal = document.createElement("strong");
          description.textContent = `${line.quantity} x ${line.name}`;
          lineTotal.textContent = `$${line.lineTotal.toFixed(2)}`;
          item.append(description, lineTotal);
          cartItems.append(item);
        });
      }
    }

    if (cartTotalElement) {
      cartTotalElement.textContent = `$${total.toFixed(2)}`;
    }
    if (cartProgress instanceof HTMLElement && cartProgressFill instanceof HTMLElement) {
      const progressValue = Math.min(total, minimumOrder);
      cartProgress.classList.toggle("is-ready", total >= minimumOrder);
      cartProgress.setAttribute("aria-label", `$${minimumOrder} minimum order progress`);
      cartProgress.setAttribute("aria-valuemax", String(minimumOrder));
      cartProgress.setAttribute("aria-valuenow", String(progressValue));
      cartProgress.setAttribute("aria-valuetext", total >= minimumOrder
        ? `The $${minimumOrder} minimum has been reached.`
        : `$${progressValue.toFixed(2)} of $${minimumOrder} minimum.`);
      cartProgressFill.style.width = minimumOrder > 0 ? `${(progressValue / minimumOrder) * 100}%` : "100%";
    }
    if (cartStatus) {
      cartStatus.classList.toggle("is-ready", total >= minimumOrder);
      cartStatus.textContent = total >= minimumOrder
        ? `Minimum reached - your preorder is ready to place. Total: $${total.toFixed(2)}.`
        : total > 0
          ? `Add $${(minimumOrder - total).toFixed(2)} more to reach the $${minimumOrder} minimum.`
          : `Add items to get started. Orders have a $${minimumOrder} minimum.`;
    }
    if (orderSubmitButton instanceof HTMLButtonElement) {
      orderSubmitButton.disabled = total < minimumOrder;
    }

    const summary = lines.map((line) => `${line.quantity} x ${line.name}: $${line.lineTotal.toFixed(2)}`).join("\n");
    if (orderSummaryField instanceof HTMLInputElement) {
      orderSummaryField.value = `${summary}\nTotal: $${total.toFixed(2)}`;
    }
    if (orderMessageField instanceof HTMLInputElement) {
      orderMessageField.value = `Winter preorder\n${summary}\nTotal: $${total.toFixed(2)}`;
    }
  }

  winterMenu.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) {
      return;
    }

    const button = event.target.closest("[data-cart-action]");
    if (!(button instanceof HTMLButtonElement)) {
      return;
    }

    const card = button.closest(".winter-menu__item");
    if (!(card instanceof HTMLLIElement)) {
      return;
    }

    const { name, price } = getProductChoice(card);
    const cartLine = cart.get(name);
    const quantity = cartLine ? cartLine.quantity : 0;
    const change = button.dataset.cartAction === "increase" ? 1 : -1;
    const nextQuantity = Math.max(0, quantity + change);
    if (nextQuantity === 0) {
      cart.delete(name);
    } else {
      cart.set(name, { name, price, quantity: nextQuantity });
    }
    if (orderStatus) {
      orderStatus.textContent = "";
    }
    updateWinterCart();
  });

  winterMenu.addEventListener("change", (event) => {
    if (event.target instanceof HTMLSelectElement && event.target.matches("[data-product-variant]")) {
      updateProductControls();
      if (orderStatus) {
        orderStatus.textContent = "";
      }
    }
  });

  document.addEventListener("winter-menu-rendered", () => {
    cart.clear();
    if (orderStatus) {
      orderStatus.textContent = "";
    }
    updateWinterCart();
  });

  winterOrderForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const minimumOrder = getMinimumOrder();
    if (total < minimumOrder) {
      if (orderStatus) {
        orderStatus.textContent = `Add items until the cart reaches the $${minimumOrder} minimum before placing your preorder.`;
      }
      return;
    }

    const orderLines = Array.from(cart.values())
      .map((line) => `${line.quantity} x ${line.name}: $${(line.quantity * line.price).toFixed(2)}`)
      .join("\n");
    const orderTotal = total;
    const payload = Object.fromEntries(new FormData(winterOrderForm).entries());

    if (orderSubmitButton instanceof HTMLButtonElement) {
      orderSubmitButton.disabled = true;
    }
    if (orderStatus) {
      orderStatus.textContent = "Sending your preorder…";
    }

    try {
      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload)
      });
      const result = await response.json();
      if (!result.success) {
        throw new Error(result.message || "The order service rejected the request.");
      }

      if (window.RKF_SUPABASE) {
        try {
          const copyResponse = await fetch(`${window.RKF_SUPABASE.url}/rest/v1/orders`, {
            method: "POST",
            headers: { apikey: window.RKF_SUPABASE.key, "Content-Type": "application/json" },
            body: JSON.stringify({
              name: payload.name || "",
              email: payload.email || "",
              items: orderLines,
              total: Number(orderTotal.toFixed(2)),
              notes: payload.notes || ""
            })
          });
          if (!copyResponse.ok) {
            throw new Error(`Order copy failed (${copyResponse.status}).`);
          }
        } catch (copyError) {
          console.error("The order was emailed but could not be saved to the admin order list:", copyError);
        }
      }

      cart.clear();
      winterOrderForm.reset();
      updateWinterCart();
      if (orderStatus) {
        orderStatus.textContent = "Thank you! Your preorder was sent. We'll confirm by email and share the pickup address.";
      }
    } catch (error) {
      console.error("The preorder could not be sent:", error);
      if (orderSubmitButton instanceof HTMLButtonElement) {
        orderSubmitButton.disabled = total < getMinimumOrder();
      }
      if (orderStatus) {
        orderStatus.textContent = "Your preorder could not be sent. Please try again, or email RanchoKidsFarm@gmail.com.";
      }
    }
  });

  updateWinterCart();
}
