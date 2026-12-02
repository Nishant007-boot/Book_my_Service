/* Booking Page Functionality & Admin Sync */
document.addEventListener("DOMContentLoaded", () => {
  const select = document.getElementById("service-package");
  const bookingForm = document.getElementById("bookingForm");
  const successBanner = document.getElementById("bookingSuccess");

  // Populate service packages from Admin storage if available
  try {
    const rawServices = localStorage.getItem("bms_admin_services");
    if (rawServices && select) {
      const services = JSON.parse(rawServices).filter((s) => s.active !== false);
      if (services.length) {
        select.innerHTML =
          `<option value="">Select a service package...</option>` +
          services.map((s) => `<option value="${s.name}">${s.name} (&#8377;${s.price})</option>`).join("") +
          `<option value="Custom Repair">Custom Repair / Inspection</option>`;
      }
    }
  } catch {
    // Keep static options
  }

  // Pre-select service package from URL query param (?service=...)
  const params = new URLSearchParams(window.location.search);
  const serviceParam = params.get("service");
  if (serviceParam && select) {
    for (const option of select.options) {
      if (option.value === serviceParam) {
        select.value = serviceParam;
        break;
      }
    }
  }

  // Check if online bookings are paused in Admin settings
  try {
    const rawSettings = localStorage.getItem("bms_admin_settings");
    if (rawSettings && bookingForm) {
      const settings = JSON.parse(rawSettings);
      if (settings.bookingsOpen === false) {
        const btn = bookingForm.querySelector('button[type="submit"]');
        if (btn) {
          btn.disabled = true;
          btn.innerHTML = `<i class="fa-solid fa-ban me-2"></i>Online Bookings Currently Paused`;
        }
      }
    }
  } catch {
    // Ignore
  }

  if (bookingForm) {
    bookingForm.addEventListener("submit", (event) => {
      event.preventDefault();

      // Save new booking into Admin bookings list
      const newBooking = {
        id: `BK-${Math.floor(105 + Math.random() * 890)}`,
        customer: document.getElementById("name").value.trim(),
        email: document.getElementById("email").value.trim(),
        phone: document.getElementById("mobile").value.trim(),
        vehicleNo: document.getElementById("vehicle-no").value.trim(),
        vehicleName: `${document.getElementById("vehicle-name").value.trim()} (${document.getElementById("vehicle-model").value.trim()})`,
        service: document.getElementById("service-package").value,
        date: document.getElementById("booking-date").value,
        stage: "Checking",
        notes: document.getElementById("problem").value.trim(),
      };

      try {
        const raw = localStorage.getItem("bms_admin_bookings");
        const existing = raw ? JSON.parse(raw) : [];
        existing.unshift(newBooking);
        localStorage.setItem("bms_admin_bookings", JSON.stringify(existing));
      } catch {
        // Ignore storage errors
      }

      if (successBanner) {
        successBanner.classList.remove("d-none");
        successBanner.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      bookingForm.reset();
    });
  }
});

function bookService() {
  const successBanner = document.getElementById("bookingSuccess");
  if (successBanner) {
    successBanner.classList.remove("d-none");
  }
}
