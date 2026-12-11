/* Services Catalog Filtering */
document.addEventListener("DOMContentLoaded", () => {
  const grid = document.getElementById("servicesGrid");
  const filterBtns = document.querySelectorAll(".filter-btn");

  function getIcon(category) {
    if (category === "Bike & Scooter") return "fa-motorcycle";
    if (category === "AC & Diagnostics") return "fa-snowflake";
    return "fa-car";
  }

  function categoryKey(category) {
    if (category === "Bike & Scooter") return "bike";
    if (category === "AC & Diagnostics") return "diagnostics";
    return "car";
  }

  bmsApi.apiRequest("/api/services/")
    .then((services) => {
      if (!grid) return;
      if (!services.length) {
        grid.innerHTML = '<div class="col-12 text-center py-5 text-secondary">No services are available right now.</div>';
        return;
      }
      grid.innerHTML = services.map((service, index) => {
        const features = (service.description || "20-point safety inspection, Quality parts, Expert technicians")
          .split(",")
          .map((feature) => feature.trim())
          .filter(Boolean);
        return `
          <div class="col-lg-4 col-md-6 service-item" data-category="${categoryKey(service.category)}">
            <div class="package-card ${index === 1 ? "featured" : ""}">
              <div class="package-header">
                <span class="package-icon"><i class="fa-solid ${getIcon(service.category)}"></i></span>
                <span class="package-badge">${service.category}</span>
              </div>
              <h4 class="mb-1">${service.name}</h4>
              <div class="package-price">&#8377;${Number(service.price).toLocaleString("en-IN")}</div>
              <div class="package-meta"><i class="fa-solid fa-clock me-1"></i> Takes ~${service.duration}</div>
              <ul class="package-features">
                ${features.map((feature) => `<li><i class="fa-solid fa-circle-check"></i> ${feature}</li>`).join("")}
              </ul>
              <a href="/html/booking.html?service=${encodeURIComponent(service.name)}" class="btn-brand w-100">Book This Package</a>
            </div>
          </div>`;
      }).join("");
    })
    .catch((error) => {
      if (grid) grid.innerHTML = `<div class="col-12 text-center py-5 text-danger">${error.message}</div>`;
    });

  filterBtns.forEach((button) => {
    button.addEventListener("click", () => {
      filterBtns.forEach((item) => item.classList.remove("active"));
      button.classList.add("active");
      const filter = button.dataset.filter;
      document.querySelectorAll(".service-item").forEach((item) => {
        item.classList.toggle("d-none", filter !== "all" && item.dataset.category !== filter);
      });
    });
  });
});
