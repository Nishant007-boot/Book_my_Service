/* Booking Page API Integration */
document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("bookingForm");
  const select = document.getElementById("service-package");
  const success = document.getElementById("bookingSuccess");

  if (!form || !select) return;

  const params = new URLSearchParams(window.location.search);
  bmsApi.apiRequest("/api/services/")
    .then((services) => {
      select.innerHTML =
        '<option value="">Select a service package...</option>' +
        services.map((service) =>
          `<option value="${service.id}">${service.name} (&#8377;${Number(service.price).toLocaleString("en-IN")})</option>`
        ).join("");
      const requested = params.get("service");
      if (requested) {
        const match = services.find((service) => service.name === requested);
        if (match) select.value = String(match.id);
      }
    })
    .catch((error) => {
      select.insertAdjacentHTML(
        "afterend",
        `<div class="text-danger small mt-2">${error.message}</div>`
      );
    });

  if (bmsApi.getAccessToken()) {
    bmsApi.getCurrentUser()
      .then((profile) => {
        const name = document.getElementById("name");
        const email = document.getElementById("email");
        const phone = document.getElementById("mobile");
        const customerId = document.getElementById("cus_id");
        if (name) name.value = profile.name === "..." ? "" : profile.name;
        if (email) email.value = profile.email || "";
        if (phone) phone.value = profile.phone || "";
        if (customerId) customerId.value = profile.customer_id || "";
      })
      .catch(() => {});
  }

  const dateInput = document.getElementById("booking-date");
  if (dateInput) {
    const today = new Date();
    const local = new Date(today.getTime() - today.getTimezoneOffset() * 60000)
      .toISOString()
      .split("T")[0];
    dateInput.min = local;
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!bmsApi.getAccessToken()) {
      window.location.href = "/html/login.html";
      return;
    }

    const submit = form.querySelector('button[type="submit"]');
    submit.disabled = true;
    submit.innerHTML = '<i class="fa-solid fa-spinner fa-spin me-2"></i>Confirming...';

    const payload = {
      service: Number(select.value),
      vehicle_registration: document.getElementById("vehicle-no").value.trim(),
      vehicle_make: document.getElementById("vehicle-name").value.trim(),
      vehicle_model_year: document.getElementById("vehicle-model").value.trim(),
      requested_date: document.getElementById("booking-date").value,
      notes: document.getElementById("problem").value.trim(),
    };

    try {
      await bmsApi.apiRequest("/api/bookings/", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      success.classList.remove("d-none");
      success.scrollIntoView({ behavior: "smooth", block: "center" });
      form.reset();
      select.value = "";
    } catch (error) {
      success.className = "alert alert-danger mb-4";
      success.innerHTML = `<i class="fa-solid fa-circle-exclamation me-2"></i>${error.message}`;
      success.classList.remove("d-none");
    } finally {
      submit.disabled = false;
      submit.innerHTML = '<i class="fa-solid fa-calendar-check"></i> Confirm Service Booking';
    }
  });
});
