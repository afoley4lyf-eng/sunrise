/* ==========================================================
   Sunrise Bakery: site scripts
   1. Theme switching (light / dark, remembered in localStorage)
   2. Mobile navigation menu toggle
   3. Menu content filtering (menu.html)
   4. Form validation and submission (contact.html)
   ========================================================== */

/* ---------- 1. Theme switching ----------
   Runs straight away (this file is loaded in <head>) so the
   saved theme is applied before the page is painted. */
const THEME_KEY = "sunrise-theme";

function getPreferredTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === "light" || saved === "dark") return saved;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  document.querySelectorAll(".theme-toggle").forEach((button) => {
    const isDark = theme === "dark";
    button.setAttribute("aria-pressed", String(isDark));
    button.querySelector(".theme-label").textContent = isDark ? "Light mode" : "Dark mode";
  });
}

applyTheme(getPreferredTheme());

document.addEventListener("DOMContentLoaded", () => {
  applyTheme(getPreferredTheme()); // update the button labels now that they exist

  document.querySelectorAll(".theme-toggle").forEach((button) => {
    button.addEventListener("click", () => {
      const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      localStorage.setItem(THEME_KEY, next);
      applyTheme(next);
    });
  });

  setUpMobileNav();
  setUpMenuFilter();
  setUpOrderForm();

  document.querySelectorAll(".year").forEach((el) => {
    el.textContent = new Date().getFullYear();
  });
});

/* ---------- 2. Mobile navigation toggle ---------- */
function setUpMobileNav() {
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.getElementById("site-nav");
  if (!toggle || !nav) return;

  const label = toggle.querySelector(".visually-hidden");

  function setOpen(open) {
    nav.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", String(open));
    label.textContent = open ? "Close menu" : "Open menu";
  }

  toggle.addEventListener("click", () => {
    setOpen(toggle.getAttribute("aria-expanded") !== "true");
  });

  // Close when a link is chosen, when Escape is pressed, or when the screen gets wider
  nav.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => setOpen(false)));

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav.classList.contains("open")) {
      setOpen(false);
      toggle.focus();
    }
  });

  window.matchMedia("(min-width: 861px)").addEventListener("change", (event) => {
    if (event.matches) setOpen(false);
  });
}

/* ---------- 3. Menu filtering ---------- */
function setUpMenuFilter() {
  const buttons = document.querySelectorAll(".filter-btn");
  const items = document.querySelectorAll(".menu-item");
  const status = document.querySelector(".filter-status");
  const empty = document.querySelector(".menu-empty");
  if (!buttons.length || !items.length) return;

  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      const filter = button.dataset.filter;

      buttons.forEach((b) => b.setAttribute("aria-pressed", String(b === button)));

      let shown = 0;
      items.forEach((item) => {
        const match = filter === "all" || item.dataset.category === filter;
        item.hidden = !match;
        if (match) shown++;
      });

      empty.hidden = shown > 0;
      const name = filter === "all" ? "all" : button.textContent.trim().toLowerCase();
      status.textContent = filter === "all"
        ? `Showing all ${shown} items`
        : `Showing ${shown} ${shown === 1 ? "item" : "items"} in ${name}`;
    });
  });
}

/* ---------- 4. Form validation ---------- */
function setUpOrderForm() {
  const form = document.getElementById("order-form");
  if (!form) return;

  // Use our own friendly error messages instead of the browser's pop-ups
  form.noValidate = true;

  const fields = {
    name: document.getElementById("name"),
    email: document.getElementById("email"),
    phone: document.getElementById("phone"),
    enquiry: document.getElementById("enquiry"),
    pickup: document.getElementById("pickup"),
    message: document.getElementById("message"),
  };
  const status = form.querySelector(".form-status");
  const submitButton = form.querySelector(".btn-submit");

  // Earliest pickup date is 3 days from today
  const earliest = new Date();
  earliest.setHours(0, 0, 0, 0);
  earliest.setDate(earliest.getDate() + 3);
  fields.pickup.min = toDateValue(earliest);

  const rules = {
    name(value) {
      if (!value) return "Please tell us your name.";
      if (value.length < 2) return "Your name needs at least 2 characters.";
      return "";
    },
    email(value) {
      if (!value) return "Please enter your email so we can reply.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) return "That email doesn't look right. Check for typos, e.g. name@example.com.";
      return "";
    },
    phone(value) {
      if (value && !/^[0-9 +()\-]{7,20}$/.test(value)) return "Use digits, spaces, + or brackets only (7 to 20 characters).";
      return "";
    },
    enquiry(value) {
      return value ? "" : "Please choose what you need help with.";
    },
    pickup(value) {
      const isOrder = fields.enquiry.value === "custom-cake" || fields.enquiry.value === "catering";
      if (isOrder && !value) return "Please choose a pickup date for your order.";
      if (value && new Date(value + "T00:00:00") < earliest) {
        return `Orders need 3 days' notice. The earliest pickup date is ${earliest.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}.`;
      }
      return "";
    },
    message(value) {
      if (!value) return "Please write a short message.";
      if (value.length < 10) return `Please add a little more detail (${10 - value.length} more characters).`;
      return "";
    },
  };

  function validateField(key) {
    const input = fields[key];
    const message = rules[key](input.value.trim());
    const wrapper = input.closest(".field");
    const errorEl = document.getElementById(`${key}-error`);

    errorEl.textContent = message;
    wrapper.classList.toggle("invalid", Boolean(message));
    input.setAttribute("aria-invalid", String(Boolean(message)));
    return !message;
  }

  // Check a field when the user leaves it, then re-check as they fix it
  Object.keys(fields).forEach((key) => {
    const input = fields[key];
    input.addEventListener("blur", () => validateField(key));
    input.addEventListener("input", () => {
      if (input.getAttribute("aria-invalid") === "true") validateField(key);
    });
  });

  // The pickup date becomes required when an order type is chosen
  fields.enquiry.addEventListener("change", () => {
    if (fields.pickup.getAttribute("aria-invalid") === "true" || fields.pickup.value) validateField("pickup");
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    status.textContent = "";
    status.className = "form-status";

    const results = Object.keys(fields).map((key) => validateField(key));
    if (results.includes(false)) {
      const firstInvalid = form.querySelector('[aria-invalid="true"]');
      firstInvalid.focus();
      status.textContent = "Please fix the highlighted fields and try again.";
      status.classList.add("failure");
      return;
    }

    // Send the form to Netlify Forms in the background
    const data = new FormData(form);
    if (!data.has("form-name")) data.append("form-name", form.getAttribute("name"));

    submitButton.disabled = true;
    submitButton.textContent = "Sending...";

    try {
      const response = await fetch("/", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams(data).toString(),
      });
      if (!response.ok) throw new Error(`Status ${response.status}`);

      const firstName = fields.name.value.trim().split(" ")[0];
      form.reset();
      Object.keys(fields).forEach((key) => fields[key].removeAttribute("aria-invalid"));
      status.textContent = `Thanks, ${firstName}! Your message is with us and we'll reply within one working day.`;
      status.classList.add("success");
    } catch (error) {
      status.textContent = "Sorry, your message couldn't be sent. Please try again, or call us on (555) 014-2233.";
      status.classList.add("failure");
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = "Send message";
    }
  });
}

function toDateValue(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}
