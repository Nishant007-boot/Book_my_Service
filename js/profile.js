/* Customer Profile Dashboard */
document.addEventListener("DOMContentLoaded", () => {
  if (!bmsApi.getAccessToken()) {
    window.location.href = "/html/login.html";
    return;
  }

  Promise.all([
    bmsApi.getCurrentUser(),
    bmsApi.apiRequest("/api/dashboard/me/"),
  ]).then(([profile, dashboard]) => {
    const name = profile.name && profile.name !== "..." ? profile.name : "Customer";
    document.getElementById("displayName").textContent = name;
    document.getElementById("avatarInitial").textContent = name.charAt(0).toUpperCase();
    document.getElementById("displayEmail").textContent = profile.email || "";
    document.getElementById("displayPhone").textContent = profile.phone || "Not provided";
    document.getElementById("displayAddress").textContent = profile.address || "Update your address";
    const customerBadge = document.querySelector(".cus-badge");
    if (customerBadge) {
      customerBadge.innerHTML = `<i class="fa-solid fa-id-badge"></i> Cus ID: ${profile.customer_id || "Pending"}`;
    }
    document.getElementById("editName").value = name;
    document.getElementById("editEmail").value = profile.email || "";
    document.getElementById("editPhone").value = profile.phone || "";
    document.getElementById("editAddress").value = profile.address || "";

    document.getElementById("kpiUserTotal").textContent = dashboard.total;
    document.getElementById("kpiUserActive").textContent = dashboard.active;
    document.getElementById("kpiUserCompleted").textContent = dashboard.completed;

    renderBookings(dashboard.recent);
  }).catch((error) => {
    const tbody = document.querySelector("#historyTable tbody");
    if (tbody) tbody.innerHTML = `<tr><td colspan="5" class="text-center text-danger py-4">${error.message}</td></tr>`;
  });

  function renderBookings(bookings) {
    const tbody = document.querySelector("#historyTable tbody");
    if (!tbody) return;
    if (!bookings.length) {
      tbody.innerHTML = `
        <tr>
          <td colspan="5" class="text-center text-secondary py-4">
            No bookings yet. <a href="/html/booking.html">Book your first service</a>.
          </td>
        </tr>`;
      return;
    }

    const badgeMap = {
      checking: { cls: "status-pending", icon: "fa-magnifying-glass" },
      servicing: { cls: "status-progress", icon: "fa-wrench" },
      finishing: { cls: "status-progress", icon: "fa-wand-magic-sparkles" },
      completed: { cls: "status-completed", icon: "fa-circle-check" },
    };
    tbody.innerHTML = bookings.map((booking) => {
      const stage = badgeMap[booking.stage] || badgeMap.checking;
      const label = booking.stage.charAt(0).toUpperCase() + booking.stage.slice(1);
      return `
        <tr data-status="${booking.stage}">
          <td class="fw-semibold">${booking.reference}</td>
          <td>Book My Service Workshop</td>
          <td>${booking.service_name}</td>
          <td>${booking.requested_date}</td>
          <td><span class="status-pill ${stage.cls}"><i class="fa-solid ${stage.icon}"></i> ${label}</span></td>
        </tr>`;
    }).join("");
  }

  const statusFilter = document.getElementById("statusFilter");
  if (statusFilter) {
    statusFilter.addEventListener("change", (event) => {
      document.querySelectorAll("#historyTable tbody tr[data-status]").forEach((row) => {
        row.classList.toggle(
          "d-none",
          event.target.value !== "all" &&
          row.dataset.status !== event.target.value.toLowerCase()
        );
      });
    });
  }

  const editForm = document.getElementById("editProfileForm");
  if (editForm) {
    editForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      try {
        await bmsApi.apiRequest("/api/profile/me/", {
          method: "PATCH",
          body: JSON.stringify({
            name: document.getElementById("editName").value.trim(),
            phone: document.getElementById("editPhone").value.trim(),
            address: document.getElementById("editAddress").value.trim(),
          }),
        });
        window.location.reload();
      } catch (error) {
        alert(error.message);
      }
    });
  }
});
