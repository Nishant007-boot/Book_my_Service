/* Services Catalog Filtering & Admin Sync */
document.addEventListener("DOMContentLoaded", () => {
  const grid = document.getElementById("servicesGrid");
  const filterBtns = document.querySelectorAll(".filter-btn");

  function getIconForCategory(category) {
    if (category === "Bike & Scooter") return "fa-motorcycle";
    if (category === "AC & Diagnostics") return "fa-snowflake";
    return "fa-car";
  }

  // If admin customized services in localStorage, render them dynamically
  try {
    const raw = localStorage.getItem("bms_admin_services");
    if (raw && grid) {
      const adminServices = JSON.parse(raw).filter((s) => s.active !== false);
      if (adminServices.length) {
        grid.innerHTML = adminServices
          .map((s, idx) => {
            const catKey =
              s.category === "Bike & Scooter"
                ? "bike"
                : s.category === "AC & Diagnostics"
                  ? "diagnostics"
                  : "car";
            const features = (s.desc || "20-point safety inspection,Quality parts,Expert technicians")
              .split(",")
              .map((f) => f.trim())
              .filter(Boolean);
            const encoded = encodeURIComponent(s.name);
            return `
              <div class="col-lg-4 col-md-6 service-item" data-category="${catKey}">
                <div class="package-card ${idx === 1 ? "featured" : ""}">
                  <div class="package-header">
                    <span class="package-icon"><i class="fa-solid ${getIconForCategory(s.category)}"></i></span>
                    <span class="package-badge">${s.category}</span>
                  </div>
                  <h4 class="mb-1">${s.name}</h4>
                  <div class="package-price">&#8377;${Number(s.price).toLocaleString("en-IN")}</div>
                  <div class="package-meta"><i class="fa-solid fa-clock me-1"></i> Takes ~${s.duration}</div>
                  <ul class="package-features">
                    ${features.map((f) => `<li><i class="fa-solid fa-circle-check"></i> ${f}</li>`).join("")}
                  </ul>
                  <a href="/html/booking.html?service=${encoded}" class="btn-brand w-100">Book This Package</a>
                </div>
              </div>
            `;
          })
          .join("");
      }
    }
  } catch {
    // Keep static fallback cards if storage fails
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const filter = btn.dataset.filter;
      document.querySelectorAll(".service-item").forEach((item) => {
        const show = filter === "all" || item.dataset.category === filter;
        item.classList.toggle("d-none", !show);
      });
    });
  });
});
