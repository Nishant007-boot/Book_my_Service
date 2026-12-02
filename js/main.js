/* Shared Page Loader, Image Loader, Session & Site Settings */
(function () {
  // 1. Inject Page Loader Overlay immediately
  const loader = document.createElement("div");
  loader.id = "pageLoader";
  loader.className = "page-loader";
  loader.setAttribute("role", "status");
  loader.setAttribute("aria-label", "Loading page");
  loader.innerHTML = `
    <div class="spinner-border text-primary" style="width: 2.75rem; height: 2.75rem;" aria-hidden="true"></div>
    <div class="page-loader-text">
      <i class="fa-solid fa-wrench me-2 text-primary"></i>Book My Service
    </div>
  `;
  document.documentElement.appendChild(loader);

  function hideLoader() {
    loader.classList.add("loaded");
    setTimeout(() => loader.remove(), 350);
  }

  window.addEventListener("load", hideLoader);
  // Safety fallback in case an external CDN resource is slow
  setTimeout(hideLoader, 2500);

  document.addEventListener("DOMContentLoaded", () => {
    // 2. Smooth Image Loading + Lazy Loading + Fallback
    document.querySelectorAll("img").forEach((img) => {
      if (!img.hasAttribute("loading")) {
        img.setAttribute("loading", "lazy");
      }
      if (img.complete && img.naturalWidth > 0) {
        img.classList.add("img-loaded");
      } else {
        img.classList.add("img-loading");
        img.addEventListener(
          "load",
          () => {
            img.classList.remove("img-loading");
            img.classList.add("img-loaded");
          },
          { once: true }
        );
        img.addEventListener(
          "error",
          () => {
            img.classList.remove("img-loading");
            img.classList.add("img-loaded");
            if (!img.dataset.fallbackApplied) {
              img.dataset.fallbackApplied = "true";
              img.src = "/Assets/car.png";
              img.style.objectFit = "contain";
            }
          },
          { once: true }
        );
      }
    });

    // 3. Maintenance Banner from Admin Settings
    try {
      const rawSettings = localStorage.getItem("bms_admin_settings");
      if (rawSettings) {
        const settings = JSON.parse(rawSettings);
        const nav = document.getElementById("nav-bar");
        if (settings.maintenanceMode && nav) {
          const banner = document.createElement("div");
          banner.className = "alert alert-warning text-center rounded-0 mb-0 py-2 small fw-semibold";
          banner.innerHTML = `<i class="fa-solid fa-triangle-exclamation me-2"></i>Scheduled maintenance is active. Some workshop slots may be limited.`;
          nav.insertAdjacentElement("afterend", banner);
        }
      }
    } catch {
      // Ignore storage parse errors
    }

    // 4. Auth Session Navbar Button Update
    try {
      const rawUser = localStorage.getItem("bms_current_user");
      const loginBtn = document.querySelector('#nav-bar a[href="/html/login.html"]');
      if (rawUser && loginBtn) {
        const user = JSON.parse(rawUser);
        if (loginBtn.textContent.trim() === "Login") {
          loginBtn.innerHTML = `<i class="fa-solid fa-right-from-bracket me-1"></i>Logout (${user.name.split(" ")[0]})`;
          loginBtn.addEventListener("click", (e) => {
            e.preventDefault();
            localStorage.removeItem("bms_current_user");
            window.location.href = "/html/login.html";
          });
        }
      }
    } catch {
      // Ignore storage errors
    }

    // 5. Scroll To Top Button
    const scrollBtn = document.createElement("button");
    scrollBtn.type = "button";
    scrollBtn.className = "scroll-top-btn";
    scrollBtn.setAttribute("aria-label", "Scroll to top");
    scrollBtn.innerHTML = `<i class="fa-solid fa-arrow-up"></i>`;
    document.body.appendChild(scrollBtn);

    window.addEventListener(
      "scroll",
      () => {
        scrollBtn.classList.toggle("visible", window.scrollY > 300);
      },
      { passive: true }
    );
    scrollBtn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });
})();
