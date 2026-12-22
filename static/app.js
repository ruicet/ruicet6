(function () {
  "use strict";

  const institutions = window.INSTITUTIONS || [];
  const listEl = document.getElementById("list");
  const searchEl = document.getElementById("search");
  const filterBtns = document.querySelectorAll(".filter-btn");

  let currentType = "all";
  let currentQuery = "";
  let markers = {};
  let activeId = null;

  // Map center ≈ Izhevsk
  const map = L.map("map", {
    zoomControl: true,
  }).setView([56.852755, 53.207017], 12);

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    maxZoom: 19,
  }).addTo(map);

  function makePopup(inst) {
    const specs = (inst.specialties || []).slice(0, 8).map(s => `• ${s}`).join("<br>");
    const more = (inst.specialties || []).length > 8
      ? `<br><em>и ещё ${(inst.specialties || []).length - 8}…</em>`
      : "";
    const link = inst.website
      ? `<a class="popup-link" href="${inst.website}" target="_blank" rel="noopener">Сайт учреждения →</a>`
      : "";
    return `
      <div class="popup-title">${inst.name}</div>
      <div class="popup-address">${inst.address || ""}</div>
      <div class="popup-specs"><strong>Специальности:</strong>${specs}${more}</div>
      ${link}
    `;
  }

  function addMarkers(data) {
    // clear old
    Object.values(markers).forEach(m => map.removeLayer(m));
    markers = {};

    data.forEach(inst => {
      if (inst.lat == null || inst.lon == null) return;
      const marker = L.marker([inst.lat, inst.lon])
        .addTo(map)
        .bindPopup(makePopup(inst), { maxWidth: 300 });
      markers[inst.id] = marker;
    });
  }

  function typeLabel(t) {
    return t === "university" ? "Вуз" : "Колледж";
  }

  function renderList(data) {
    listEl.innerHTML = "";
    if (!data.length) {
      listEl.innerHTML = `<li class="list-item"><div class="name">Ничего не найдено</div></li>`;
      return;
    }
    data.forEach(inst => {
      const li = document.createElement("li");
      li.className = "list-item" + (activeId === inst.id ? " active" : "");
      li.dataset.id = inst.id;
      li.innerHTML = `
        <div class="name">${inst.name}</div>
        <div class="meta">${inst.address || ""}</div>
        <span class="type-badge">${typeLabel(inst.type)}</span>
      `;
      li.addEventListener("click", () => {
        activeId = inst.id;
        renderList(getFiltered());
        const m = markers[inst.id];
        if (m) {
          map.setView(m.getLatLng(), 15);
          m.openPopup();
        }
      });
      listEl.appendChild(li);
    });
  }

  function getFiltered() {
    let result = institutions;
    if (currentType !== "all") {
      result = result.filter(i => i.type === currentType);
    }
    if (currentQuery) {
      const q = currentQuery.toLowerCase();
      result = result.filter(i => {
        const nameMatch = (i.name || "").toLowerCase().includes(q);
        const specMatch = (i.specialties || []).some(s => s.toLowerCase().includes(q));
        return nameMatch || specMatch;
      });
    }
    return result;
  }

  function refresh() {
    const data = getFiltered();
    addMarkers(data);
    renderList(data);
  }

  // Events
  searchEl.addEventListener("input", () => {
    currentQuery = searchEl.value.trim();
    refresh();
  });

  filterBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      filterBtns.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      currentType = btn.dataset.type;
      refresh();
    });
  });

  // Init
  refresh();
})();
