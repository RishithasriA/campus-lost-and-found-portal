const itemsGrid = document.querySelector("#itemsGrid");
const emptyState = document.querySelector("#emptyState");
const resultCount = document.querySelector("#resultCount");
const searchInput = document.querySelector("#searchInput");
const categoryFilter = document.querySelector("#categoryFilter");
const itemDialog = document.querySelector("#itemDialog");
const howDialog = document.querySelector("#howDialog");
const itemForm = document.querySelector("#itemForm");
const itemType = document.querySelector("#itemType");
const authDialog = document.querySelector("#authDialog");
const authForm = document.querySelector("#authForm");
const authTitle = document.querySelector("#authTitle");
const authSubmit = document.querySelector("#authSubmit");
const authSwitch = document.querySelector("#authSwitch");
const authButton = document.querySelector("#authButton");
const registerButton = document.querySelector("#registerButton");
const logoutButton = document.querySelector("#logoutButton");
let activeFilter = "all";
let allItems = [];
let currentUser = null;
let authMode = "login";

async function loadItems() {
  const params = new URLSearchParams();
  if (activeFilter !== "all") params.set("type", activeFilter);
  if (categoryFilter.value) params.set("category", categoryFilter.value);
  if (searchInput.value.trim()) params.set("search", searchInput.value.trim());

  try {
    const response = await fetch(`/api/items?${params}`);
    allItems = await response.json();
    renderItems(allItems);
  } catch (_) {
    showToast("Could not load reports");
  }
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[character]);
}

function formatDate(value) {
  if (!value) return "Date unavailable";
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaNaN(date.getTime()) ? value : date.toLocaleDateString("en-US", {
    month: "short", day: "numeric", year: "numeric"
  });
}

function renderItems(items) {
  itemsGrid.innerHTML = items.map(item => `
    <article class="item-card" data-type="${escapeHtml(item.type)}">
      <div class="card-accent"></div>
      <div class="card-body">
        <div class="card-meta">
          <span class="type-badge ${escapeHtml(item.type)}">${escapeHtml(item.type)}</span>
          <span class="card-date">${formatDate(item.date)}</span>
        </div>
        <h3>${escapeHtml(item.title)}</h3>
        <p class="card-location">⌖ ${escapeHtml(item.location)}</p>
        <p class="card-description">${escapeHtml(item.description)}</p>
        <div class="card-footer">
          <span class="category-label">${escapeHtml(item.category)} · ${escapeHtml(item.status)}</span>
          <button class="contact-button" type="button" data-contact="${escapeHtml(item.contact)}">View contact →</button>
        </div>
      </div>
    </article>
  `).join("");
  emptyState.hidden = items.length !== 0;
  resultCount.textContent = `${items.length} ${items.length === 1 ? "report" : "reports"}`;
  document.querySelectorAll(".contact-button").forEach(button => {
    button.addEventListener("click", () => showToast(`Contact: ${button.dataset.contact}`));
  });
}

function openReport(type) {
  if (!currentUser) {
    openAuth("login");
    showToast("Please log in to submit a report");
    return;
  }
  itemType.value = type;
  document.querySelector("#dialogTitle").textContent = type === "lost" ? "Report a lost item" : "Report a found item";
  itemForm.reset();
  itemType.value = type;
  itemForm.elements.date.value = new Date().toISOString().slice(0, 10);
  document.querySelector("#formError").textContent = "";
  itemDialog.showModal();
}

document.querySelector("#reportLost").addEventListener("click", () => openReport("lost"));
document.querySelector("#reportFound").addEventListener("click", () => openReport("found"));
document.querySelector("#submitNav").addEventListener("click", () => openReport("lost"));
document.querySelector("#closeDialog").addEventListener("click", () => itemDialog.close());
document.querySelector("#howItWorks").addEventListener("click", () => howDialog.showModal());
document.querySelector("#closeHow").addEventListener("click", () => howDialog.close());
document.querySelector("#closeAuth").addEventListener("click", () => authDialog.close());
authButton.addEventListener("click", () => openAuth("login"));
registerButton.addEventListener("click", () => openAuth("register"));

document.querySelectorAll(".filter").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".filter").forEach(filter => filter.classList.remove("active"));
    button.classList.add("active");
    activeFilter = button.dataset.filter;
    loadSession();
    loadItems();
  });
});

let searchTimer;
searchInput.addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(loadItems, 250);
});
categoryFilter.addEventListener("change", loadItems);

function openAuth(mode) {
  authMode = mode;
  authForm.reset();
  document.querySelector("#authError").textContent = "";
  const registering = mode === "register";
  document.querySelector("#nameField").hidden = !registering;
  authForm.elements.name.required = registering;
  authForm.elements.password.autocomplete = registering ? "new-password" : "current-password";
  authTitle.textContent = registering ? "Create your account" : "Welcome back";
  authSubmit.textContent = registering ? "Create account" : "Login";
  authSwitch.textContent = registering ? "Already have an account? Login" : "New here? Create an account";
  authDialog.showModal();
}

authSwitch.addEventListener("click", () => openAuth(authMode === "login" ? "register" : "login"));

authForm.addEventListener("submit", async event => {
  event.preventDefault();
  document.querySelector("#authError").textContent = "";
  authSubmit.disabled = true;
  const data = Object.fromEntries(new FormData(authForm).entries());
  try {
    const endpoint = authMode === "register" ? "/api/auth/register" : "/api/auth/login";
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    const result = await response.json();
    if (!response.ok) {
      if (response.status === 401) {
        throw new Error("Invalid email or password. Use the demo credentials or create an account.");
      }
      throw new Error(result.error || "Could not complete authentication");
    }
    currentUser = result.user;
    updateAuthUI();
    authDialog.close();
    showToast(authMode === "register" ? "Account created successfully" : `Welcome back, ${currentUser.name}`);
  } catch (error) {
    document.querySelector("#authError").textContent = error.message;
  } finally {
    authSubmit.disabled = false;
  }
});

logoutButton.addEventListener("click", async () => {
  await fetch("/api/auth/logout", { method: "POST" });
  currentUser = null;
  updateAuthUI();
  showToast("You have been logged out");
});

function updateAuthUI() {
  authButton.hidden = Boolean(currentUser);
  registerButton.hidden = Boolean(currentUser);
  logoutButton.hidden = !currentUser;
  authButton.textContent = "Login";
  logoutButton.textContent = currentUser ? `Logout · ${currentUser.name.split(" ")[0]}` : "Logout";
}

async function loadSession() {
  try {
    const response = await fetch("/api/auth/me");
    const result = await response.json();
    currentUser = result.user;
  } catch (_) {
    currentUser = null;
  }
  updateAuthUI();
}

itemForm.addEventListener("submit", async event => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(itemForm).entries());
  const submitButton = itemForm.querySelector(".submit-button");
  submitButton.disabled = true;
  document.querySelector("#formError").textContent = "";
  try {
    const response = await fetch("/api/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Could not submit report");
    itemDialog.close();
    await loadItems();
    showToast("Your report was submitted successfully");
  } catch (error) {
    document.querySelector("#formError").textContent = error.message;
  } finally {
    submitButton.disabled = false;
  }
});

function showToast(message) {
  const toast = document.querySelector("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 3000);
}

loadSession();
loadItems();
