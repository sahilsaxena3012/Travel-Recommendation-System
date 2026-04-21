// ============================================================
//  Wanderlust — Travel Recommendation Platform
//  script.js — Search, UI interactions, and form handling
// ============================================================

// ------ Navbar scroll effect ------
window.addEventListener("scroll", () => {
  const navbar = document.getElementById("navbar");
  if (navbar) {
    if (window.scrollY > 50) {
      navbar.classList.add("scrolled");
    } else {
      navbar.classList.remove("scrolled");
    }
  }
});

// ------ Mobile hamburger menu ------
function toggleMenu() {
  const menu = document.getElementById("mobileMenu");
  const hamburger = document.getElementById("hamburger");
  if (menu) menu.classList.toggle("open");
  if (hamburger) hamburger.classList.toggle("active");
}

// ------ Allow Enter key to trigger search ------
document.addEventListener("DOMContentLoaded", () => {
  const inputs = ["searchInput", "mobileSearchInput"];
  inputs.forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter") handleSearch(id === "mobileSearchInput");
      });
    }
  });
});

// ------ Core search handler ------
function handleSearch(fromMobile = false) {
  const inputId = fromMobile ? "mobileSearchInput" : "searchInput";
  const query = (document.getElementById(inputId)?.value || "")
    .trim()
    .toLowerCase();

  if (!query) {
    showNotification(
      'Please enter a search term (e.g. "beach", "temple", or "country").',
    );
    return;
  }

  // Sync both inputs
  syncInputs(query);

  // Fetch and search the JSON data
  fetch("travel_recommendation_api.json")
    .then((res) => {
      if (!res.ok) throw new Error("Could not load data");
      return res.json();
    })
    .then((data) => {
      const results = performSearch(query, data);
      displayResults(results, query);
    })
    .catch((err) => {
      console.error("Search error:", err);
      showNotification("Could not load travel data. Please try again.");
    });
}

// ------ Determine category from keyword ------
function performSearch(query, data) {
  // Normalize variants: "beaches" → "beach", "temples" → "temple", "countries" → "country"
  const beachTerms = [
    "beach",
    "beaches",
    "beachy",
    "seaside",
    "coastal",
    "shore",
  ];
  const templeTerms = ["temple", "temples", "shrine", "shrines", "sanctuary"];
  const countryTerms = [
    "country",
    "countries",
    "nation",
    "nations",
    "destination",
    "destinations",
  ];

  const matchedResults = [];

  if (beachTerms.some((t) => query.includes(t))) {
    data.beaches.forEach((item) => {
      matchedResults.push({ ...item, category: "Beach" });
    });
  }

  if (templeTerms.some((t) => query.includes(t))) {
    data.temples.forEach((item) => {
      matchedResults.push({ ...item, category: "Temple" });
    });
  }

  if (countryTerms.some((t) => query.includes(t))) {
    data.countries.forEach((item) => {
      matchedResults.push({ ...item, category: "Country" });
    });
  }

  // If no category keyword matched, do a broad text search across all entries
  if (matchedResults.length === 0) {
    const all = [
      ...data.beaches.map((i) => ({ ...i, category: "Beach" })),
      ...data.temples.map((i) => ({ ...i, category: "Temple" })),
      ...data.countries.map((i) => ({ ...i, category: "Country" })),
    ];
    all.forEach((item) => {
      const searchable =
        `${item.name} ${item.description} ${item.location || item.capital || ""} ${item.category}`.toLowerCase();
      if (searchable.includes(query)) {
        matchedResults.push(item);
      }
    });
  }

  return matchedResults;
}

// ------ Render results to DOM ------
function displayResults(results, query) {
  const resultsSection = document.getElementById("resultsSection");
  const resultsGrid = document.getElementById("resultsGrid");
  const resultsTitle = document.getElementById("resultsTitle");
  const featuredSection = document.getElementById("featuredSection");

  if (!resultsSection || !resultsGrid) {
    // We're on a non-home page — redirect to index with query param
    window.location.href = `index.html?search=${encodeURIComponent(query)}`;
    return;
  }

  if (results.length === 0) {
    resultsGrid.innerHTML = `
      <div class="no-results">
        <span class="no-results-icon">🔍</span>
        <h3>No results found for "<em>${escapeHtml(query)}</em>"</h3>
        <p>Try searching for <strong>beach</strong>, <strong>temple</strong>, or <strong>country</strong>.</p>
      </div>
    `;
  } else {
    resultsGrid.innerHTML = results.map((item) => createCard(item)).join("");
    // Trigger animation
    setTimeout(() => {
      document.querySelectorAll(".result-card").forEach((card, i) => {
        card.style.animationDelay = `${i * 0.08}s`;
        card.classList.add("card-animate");
      });
    }, 10);
  }

  const count = results.length;
  if (resultsTitle) {
    resultsTitle.textContent =
      count > 0
        ? `${count} result${count !== 1 ? "s" : ""} for "${query}"`
        : `No results for "${query}"`;
  }

  resultsSection.style.display = "block";
  if (featuredSection) featuredSection.style.display = "none";

  resultsSection.scrollIntoView({ behavior: "smooth", block: "start" });
}

// ------ Build a result card ------
function createCard(item) {
  const locationLine =
    item.location || (item.capital ? `Capital: ${item.capital}` : "");
  return `
    <div class="result-card">
      <div class="card-img-wrapper">
        <img src="${item.imageUrl}" alt="${escapeHtml(item.name)}" class="card-img" loading="lazy"
          onerror="this.src='https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=800&q=80'" />
        <span class="card-badge">${item.category}</span>
      </div>
      <div class="card-body">
        <h3 class="card-title">${escapeHtml(item.name)}</h3>
        ${locationLine ? `<p class="card-location">📍 ${escapeHtml(locationLine)}</p>` : ""}
        <p class="card-description">${escapeHtml(item.description)}</p>
      </div>
    </div>
  `;
}

// ------ Clear search results ------
function handleClear() {
  // Clear all inputs
  ["searchInput", "mobileSearchInput"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });

  const resultsSection = document.getElementById("resultsSection");
  const featuredSection = document.getElementById("featuredSection");
  if (resultsSection) resultsSection.style.display = "none";
  if (featuredSection) featuredSection.style.display = "block";

  // Scroll to hero / top smoothly
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// ------ Quick search from category cards ------
function quickSearch(term) {
  ["searchInput", "mobileSearchInput"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.value = term;
  });
  handleSearch(false);
}

// ------ Sync both search inputs ------
function syncInputs(value) {
  ["searchInput", "mobileSearchInput"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.value = value;
  });
}

// ------ Show toast notification ------
function showNotification(msg) {
  const existing = document.getElementById("wl-toast");
  if (existing) existing.remove();

  const toast = document.createElement("div");
  toast.id = "wl-toast";
  toast.className = "wl-toast";
  toast.textContent = msg;
  document.body.appendChild(toast);

  setTimeout(() => toast.classList.add("show"), 10);
  setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => toast.remove(), 400);
  }, 3500);
}

// ------ Contact form handler ------
function handleFormSubmit(event) {
  event.preventDefault();
  const form = document.getElementById("contactForm");
  const success = document.getElementById("formSuccess");

  // Simple validation feedback
  const email = document.getElementById("email")?.value;
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    showNotification("Please enter a valid email address.");
    return;
  }

  if (form && success) {
    form.style.display = "none";
    success.style.display = "flex";
  }

  // Reset after 5 seconds for demo purposes
  setTimeout(() => {
    if (form && success) {
      form.reset();
      form.style.display = "block";
      success.style.display = "none";
    }
  }, 5000);
}

// ------ Handle URL search param on load (for cross-page search) ------
document.addEventListener("DOMContentLoaded", () => {
  const params = new URLSearchParams(window.location.search);
  const searchParam = params.get("search");
  if (searchParam) {
    ["searchInput", "mobileSearchInput"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.value = searchParam;
    });
    // Slight delay to ensure page is ready
    setTimeout(() => handleSearch(false), 200);
  }
});

// ------ Escape HTML utility ------
function escapeHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
