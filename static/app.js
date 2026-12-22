(function () {
  "use strict";

  const institutions = window.INSTITUTIONS || [];
  let currentFilter = "all";
  let currentQuery = "";
  let markers = {};
  let activeId = null;

  // ---------- Map ----------
  const map = L.map("map", {
    center: [56.8528, 53.2070],
    zoom: 12,
    zoomControl: true,
  });

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    maxZoom: 19,
  }).addTo(map);

  // Custom blue circle marker
  function createIcon() {
    return L.divIcon({
      className: "custom-marker",
      iconSize: [14, 14],
      iconAnchor: [7, 7],
    });
  }

  function buildPopup(inst) {
    const specs = (inst.specialties || [])
      .map((s) => `<li>${escapeHtml(s)}</li>`)
      .join("");

    const website = inst.website
      ? `<a class="link" href="${escapeHtml(inst.website)}" target="_blank" rel="noopener">Сайт учреждения →</a>`
      : "";

    return `
      <div class="popup">
        <h3>${escapeHtml(inst.name)}</h3>
        <div class="address">${escapeHtml(inst.address || "")}</div>
        <div class="section-title">Специальности</div>
        <ul>${specs || "<li>—</li>"}</ul>
        ${website}
      </div>
    `;
  }

  function escapeHtml(str) {
    if (!str) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // Add all markers
  institutions.forEach((inst) => {
    if (typeof inst.lat !== "number" || typeof inst.lon !== "number") return;

    const marker = L.marker([inst.lat, inst.lon], { icon: createIcon() })
      .addTo(map)
      .bindPopup(buildPopup(inst), { maxWidth: 340 });

    marker.on("click", () => {
      setActive(inst.id);
    });

    markers[inst.id] = marker;
  });

  // ---------- List rendering ----------
  const listEl = document.getElementById("institution-list");
  const countEl = document.getElementById("count");
  const searchEl = document.getElementById("search");

  function getFiltered() {
    return institutions.filter((inst) => {
      if (currentFilter !== "all" && inst.type !== currentFilter) return false;
      if (!currentQuery) return true;
      const q = currentQuery.toLowerCase();
      const nameMatch = (inst.name || "").toLowerCase().includes(q);
      const specMatch = (inst.specialties || []).some((s) =>
        s.toLowerCase().includes(q)
      );
      return nameMatch || specMatch;
    });
  }

  function renderList() {
    const items = getFiltered();
    listEl.innerHTML = "";

    items.forEach((inst) => {
      const li = document.createElement("li");
      li.className = "list-item" + (inst.id === activeId ? " active" : "");
      li.dataset.id = inst.id;

      const typeLabel = inst.type === "university" ? "Вуз" : "Колледж";

      li.innerHTML = `
        <div class="name">${escapeHtml(inst.name)}</div>
        <div class="meta">${escapeHtml(inst.address || "")}</div>
        <span class="type-badge">${typeLabel}</span>
      `;

      li.addEventListener("click", () => {
        setActive(inst.id);
        const m = markers[inst.id];
        if (m) {
          map.setView(m.getLatLng(), 15, { animate: true });
          m.openPopup();
        }
      });

      listEl.appendChild(li);
    });

    countEl.textContent =
      items.length === 1
        ? "1 учреждение"
        : items.length < 5
        ? `${items.length} учреждения`
        : `${items.length} учреждений`;
  }

  function setActive(id) {
    activeId = id;
    document.querySelectorAll(".list-item").forEach((el) => {
      el.classList.toggle("active", Number(el.dataset.id) === id);
    });
  }

  // ---------- Filters & search ----------
  document.querySelectorAll(".filter-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".filter-btn").forEach((b) =>
        b.classList.remove("active")
      );
      btn.classList.add("active");
      currentFilter = btn.dataset.type;
      renderList();
    });
  });

  let searchTimeout;
  searchEl.addEventListener("input", () => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
      currentQuery = searchEl.value.trim();
      renderList();
    }, 180);
  });

  // Initial render
  renderList();
})();
