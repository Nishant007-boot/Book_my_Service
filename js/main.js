/* Shared Page Loader, Image Loader, and Auth Navbar */
(function () {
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
  setTimeout(hideLoader, 2500);

  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll("img").forEach((img) => {
      if (!img.hasAttribute("loading")) img.setAttribute("loading", "lazy");
      if (img.complete && img.naturalWidth > 0) {
        img.classList.add("img-loaded");
      } else {
        img.classList.add("img-loading");
        img.addEventListener("load", () => {
          img.classList.remove("img-loading");
          img.classList.add("img-loaded");
        }, { once: true });
        img.addEventListener("error", () => {
          img.classList.remove("img-loading");
          img.classList.add("img-loaded");
          if (!img.dataset.fallbackApplied) {
            img.dataset.fallbackApplied = "true";
            img.src = "/Assets/car.png";
            img.style.objectFit = "contain";
          }
        }, { once: true });
      }
    });

    const loginBtn = document.querySelector('#nav-bar a[href="/html/login.html"]');
    if (bmsApi.getAccessToken()) {
      bmsApi.getCurrentUser()
        .then((profile) => {
          if (!loginBtn) return;
          loginBtn.innerHTML = `<i class="fa-solid fa-right-from-bracket me-1"></i>Logout (${profile.name.split(" ")[0]})`;
          loginBtn.addEventListener("click", (event) => {
            event.preventDefault();
            bmsApi.logout().finally(() => {
              window.location.href = "/html/login.html";
            });
          });
        })
        .catch(() => bmsApi.clearAuth());
    }

    const scrollBtn = document.createElement("button");
    scrollBtn.type = "button";
    scrollBtn.className = "scroll-top-btn";
    scrollBtn.setAttribute("aria-label", "Scroll to top");
    scrollBtn.innerHTML = '<i class="fa-solid fa-arrow-up"></i>';
    document.body.appendChild(scrollBtn);

    window.addEventListener("scroll", () => {
      scrollBtn.classList.toggle("visible", window.scrollY > 300);
    }, { passive: true });
    scrollBtn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });
})();
