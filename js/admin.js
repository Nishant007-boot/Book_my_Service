/* Admin Control Panel API Integration */
document.addEventListener("DOMContentLoaded", async () => {
  if (!bmsApi.getAccessToken()) {
    window.location.replace("/html/login.html?next=admin");
    return;
  }

  try {
    const current = await bmsApi.getCurrentUser();
    if (current.role !== "admin") {
      window.location.replace("/html/profile.html");
      return;
    }
  } catch {
    window.location.replace("/html/login.html?next=admin");
    return;
  }

  const escapeHtml = (value) => String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

  function showToast(message) {
    const toast = document.getElementById("adminToast");
    const text = document.getElementById("adminToastMsg");
    if (!toast || !text) return;
    text.textContent = message;
    toast.classList.add("show");
    clearTimeout(window.__adminToastTimer);
    window.__adminToastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
  }

  async function loadDashboard() {
    const data = await bmsApi.apiRequest("/api/dashboard/admin/");
    document.getElementById("kpiTotalBookings").textContent = data.total_bookings;
    document.getElementById("kpiActiveJobs").textContent = data.active_bookings;
    document.getElementById("kpiCompletedJobs").textContent = data.completed_bookings;
  }

  async function loadBookings() {
    const bookings = await bmsApi.apiRequest("/api/bookings/");
    document.getElementById("kpiTotalBookings").textContent = bookings.length;
    document.getElementById("kpiActiveJobs").textContent =
      bookings.filter((booking) => booking.stage !== "completed").length;
    document.getElementById("kpiCompletedJobs").textContent =
      bookings.filter((booking) => booking.stage === "completed").length;
    renderBookings(bookings);
  }

  function stageBadge(stage) {
    const label = stage.charAt(0).toUpperCase() + stage.slice(1);
    return `<span class="stage-badge stage-${stage}">${escapeHtml(label)}</span>`;
  }

  function renderBookings(bookings) {
    const query = document.getElementById("bookingSearch").value.trim().toLowerCase();
    const stage = document.getElementById("stageFilter").value;
    const filtered = bookings.filter((booking) => {
      const matchesStage = stage === "all" || booking.stage === stage;
      const haystack = [
        booking.reference,
        booking.customer,
        booking.vehicle_registration,
        booking.vehicle_name,
        booking.service_name,
      ].join(" ").toLowerCase();
      return matchesStage && haystack.includes(query);
    });
    const tbody = document.getElementById("bookingsTableBody");
    if (!filtered.length) {
      tbody.innerHTML = '<tr><td colspan="8" class="text-center text-secondary py-4">No bookings match your filter.</td></tr>';
      return;
    }
    tbody.innerHTML = filtered.map((booking) => `
      <tr>
        <td class="fw-bold">${escapeHtml(booking.reference)}</td>
        <td><div class="fw-semibold">${escapeHtml(booking.customer)}</div><div class="text-secondary small">${escapeHtml(booking.customer_id || "")}</div><div class="text-secondary small">${escapeHtml(booking.customer_phone || "")}</div></td>
        <td><div class="fw-semibold">${escapeHtml(booking.vehicle_name)}</div><div class="text-secondary small">${escapeHtml(booking.vehicle_registration)}</div></td>
        <td>${escapeHtml(booking.service_name)}</td>
        <td class="text-nowrap">${escapeHtml(booking.requested_date)}</td>
        <td>${stageBadge(booking.stage)}</td>
        <td>
          <select class="form-select stage-select" data-booking-id="${booking.id}" aria-label="Update booking stage">
            ${["checking", "servicing", "finishing", "completed"].map((value) =>
              `<option value="${value}" ${booking.stage === value ? "selected" : ""}>${value.charAt(0).toUpperCase() + value.slice(1)}</option>`
            ).join("")}
          </select>
        </td>
        <td class="text-nowrap">
          <button class="btn btn-sm btn-outline-primary me-1" data-view-booking="${booking.id}" title="View details"><i class="fa-solid fa-eye"></i></button>
          <button class="btn btn-sm btn-outline-danger" data-delete-booking="${booking.id}" title="Delete booking"><i class="fa-solid fa-trash"></i></button>
        </td>
      </tr>`).join("");
  }

  async function loadServices() {
    const services = await bmsApi.apiRequest("/api/services/?all=true");
    renderServices(services);
  }

  function renderServices(services) {
    const tbody = document.getElementById("servicesTableBody");
    if (!services.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="text-center text-secondary py-4">No services configured.</td></tr>';
      return;
    }
    tbody.innerHTML = services.map((service) => `
      <tr>
        <td><div class="fw-semibold">${escapeHtml(service.name)}</div><div class="text-secondary small">${escapeHtml(service.description)}</div></td>
        <td><span class="badge bg-light text-dark border">${escapeHtml(service.category)}</span></td>
        <td class="fw-bold">&#8377;${Number(service.price).toLocaleString("en-IN")}</td>
        <td>${escapeHtml(service.duration)}</td>
        <td><span class="stage-badge ${service.active ? "user-active" : "user-blocked"}">${service.active ? "Active" : "Hidden"}</span></td>
        <td class="text-nowrap">
          <button class="btn btn-sm btn-outline-primary me-1" data-edit-service="${service.id}" title="Edit service"><i class="fa-solid fa-pen-to-square"></i></button>
          <button class="btn btn-sm btn-outline-danger" data-delete-service="${service.id}" title="Delete service"><i class="fa-solid fa-trash"></i></button>
        </td>
      </tr>`).join("");
  }

  async function loadUsers() {
    const users = await bmsApi.apiRequest("/api/users/");
    document.getElementById("kpiServicesUsers").textContent =
      `${document.querySelectorAll("#servicesTableBody tr").length} / ${users.length}`;
    renderUsers(users);
  }

  function renderUsers(users) {
    const query = document.getElementById("userSearch").value.trim().toLowerCase();
    const filtered = users.filter((user) =>
      [user.id, user.name, user.email, user.phone, user.role].join(" ").toLowerCase().includes(query)
    );
    const tbody = document.getElementById("usersTableBody");
    if (!filtered.length) {
      tbody.innerHTML = '<tr><td colspan="7" class="text-center text-secondary py-4">No users found.</td></tr>';
      return;
    }
    tbody.innerHTML = filtered.map((user) => `
      <tr>
        <td class="fw-semibold">${escapeHtml(user.customer_id || `CUS-${String(user.id).padStart(5, "0")}`)}</td>
        <td class="fw-semibold">${escapeHtml(user.name)}</td>
        <td>${escapeHtml(user.email)}</td>
        <td>${escapeHtml(user.phone)}</td>
        <td><span class="badge bg-light text-dark border">${escapeHtml(user.role)}</span></td>
        <td><span class="stage-badge ${user.status === "active" ? "user-active" : "user-blocked"}">${user.status === "active" ? "Active" : "Blocked"}</span></td>
        <td class="text-nowrap">
          <button class="btn btn-sm btn-outline-primary me-1" data-edit-user="${user.id}" title="Edit user"><i class="fa-solid fa-pen-to-square"></i></button>
          <button class="btn btn-sm btn-outline-danger" data-delete-user="${user.id}" title="Delete user"><i class="fa-solid fa-trash"></i></button>
        </td>
      </tr>`).join("");
  }

  async function loadSettings() {
    const settings = await bmsApi.apiRequest("/api/settings/");
    document.getElementById("headerStationName").textContent = settings.station_name;
    document.getElementById("headerStationMeta").textContent =
      `${settings.address} • Bookings: ${settings.bookings_open ? "Open" : "Paused"}`;
    document.getElementById("settingStationName").value = settings.station_name;
    document.getElementById("settingSupportEmail").value = settings.support_email;
    document.getElementById("settingAddress").value = settings.address;
    document.getElementById("settingBookingsOpen").checked = settings.bookings_open;
    document.getElementById("settingMaintenanceMode").checked = settings.maintenance_mode;
  }

  async function loadAll() {
    await Promise.all([loadDashboard(), loadBookings(), loadServices(), loadUsers(), loadSettings()]);
  }

  document.querySelectorAll(".admin-tab-btn").forEach((button) => {
    button.addEventListener("click", () => {
      document.querySelectorAll(".admin-tab-btn").forEach((item) => item.classList.remove("active"));
      button.classList.add("active");
      document.querySelectorAll(".admin-tab-pane").forEach((pane) => pane.classList.add("d-none"));
      document.getElementById(button.dataset.tab).classList.remove("d-none");
    });
  });

  document.getElementById("bookingSearch").addEventListener("input", () => loadBookings());
  document.getElementById("stageFilter").addEventListener("change", () => loadBookings());
  document.getElementById("userSearch").addEventListener("input", () => loadUsers());

  document.getElementById("adminLogoutBtn").addEventListener("click", async (event) => {
    event.preventDefault();
    await bmsApi.logout();
    window.location.href = "/html/login.html";
  });

  document.getElementById("bookingsTableBody").addEventListener("change", async (event) => {
    if (!event.target.matches(".stage-select")) return;
    try {
      await bmsApi.apiRequest(`/api/bookings/${event.target.dataset.bookingId}/`, {
        method: "PATCH",
        body: JSON.stringify({ stage: event.target.value }),
      });
      showToast("Booking stage updated.");
      await loadAll();
    } catch (error) {
      showToast(error.message);
    }
  });

  document.getElementById("bookingsTableBody").addEventListener("click", async (event) => {
    const viewButton = event.target.closest("[data-view-booking]");
    const deleteButton = event.target.closest("[data-delete-booking]");
    if (viewButton) {
      const booking = await bmsApi.apiRequest(`/api/bookings/${viewButton.dataset.viewBooking}/`);
      document.getElementById("viewBookingBody").innerHTML = `
        <dl class="row mb-0">
          <dt class="col-sm-4">Booking</dt><dd class="col-sm-8">${escapeHtml(booking.reference)}</dd>
          <dt class="col-sm-4">Customer</dt><dd class="col-sm-8">${escapeHtml(booking.customer)}</dd>
          <dt class="col-sm-4">Vehicle</dt><dd class="col-sm-8">${escapeHtml(booking.vehicle_name)} (${escapeHtml(booking.vehicle_registration)})</dd>
          <dt class="col-sm-4">Service</dt><dd class="col-sm-8">${escapeHtml(booking.service_name)}</dd>
          <dt class="col-sm-4">Date</dt><dd class="col-sm-8">${escapeHtml(booking.requested_date)}</dd>
          <dt class="col-sm-4">Notes</dt><dd class="col-sm-8">${escapeHtml(booking.notes)}</dd>
        </dl>`;
      bootstrap.Modal.getOrCreateInstance(document.getElementById("viewBookingModal")).show();
    }
    if (deleteButton && confirm("Delete this booking?")) {
      await bmsApi.apiRequest(`/api/bookings/${deleteButton.dataset.deleteBooking}/`, { method: "DELETE" });
      showToast("Booking deleted.");
      await loadAll();
    }
  });

  document.getElementById("openAddServiceBtn").addEventListener("click", () => {
    document.getElementById("serviceForm").reset();
    document.getElementById("srvId").value = "";
    document.getElementById("srvActive").checked = true;
    document.getElementById("serviceModalTitle").textContent = "Add New Service";
    bootstrap.Modal.getOrCreateInstance(document.getElementById("serviceModal")).show();
  });

  document.getElementById("servicesTableBody").addEventListener("click", async (event) => {
    const edit = event.target.closest("[data-edit-service]");
    const remove = event.target.closest("[data-delete-service]");
    if (edit) {
      const service = await bmsApi.apiRequest(`/api/services/${edit.dataset.editService}/`);
      document.getElementById("srvId").value = service.id;
      document.getElementById("srvName").value = service.name;
      document.getElementById("srvCategory").value = service.category;
      document.getElementById("srvPrice").value = service.price;
      document.getElementById("srvDuration").value = service.duration;
      document.getElementById("srvDesc").value = service.description;
      document.getElementById("srvActive").checked = service.active;
      document.getElementById("serviceModalTitle").textContent = "Edit Service";
      bootstrap.Modal.getOrCreateInstance(document.getElementById("serviceModal")).show();
    }
    if (remove && confirm("Delete this service?")) {
      await bmsApi.apiRequest(`/api/services/${remove.dataset.deleteService}/`, { method: "DELETE" });
      showToast("Service deleted.");
      await loadAll();
    }
  });

  document.getElementById("serviceForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const id = document.getElementById("srvId").value;
    const payload = {
      name: document.getElementById("srvName").value.trim(),
      category: document.getElementById("srvCategory").value,
      price: document.getElementById("srvPrice").value,
      duration: document.getElementById("srvDuration").value.trim(),
      description: document.getElementById("srvDesc").value.trim(),
      active: document.getElementById("srvActive").checked,
    };
    try {
      await bmsApi.apiRequest(id ? `/api/services/${id}/` : "/api/services/", {
        method: id ? "PATCH" : "POST",
        body: JSON.stringify(payload),
      });
      bootstrap.Modal.getOrCreateInstance(document.getElementById("serviceModal")).hide();
      showToast(id ? "Service updated." : "Service created.");
      await loadAll();
    } catch (error) {
      showToast(error.message);
    }
  });

  document.getElementById("openAddUserBtn").addEventListener("click", () => {
    document.getElementById("userForm").reset();
    document.getElementById("usrId").value = "";
    document.getElementById("userModalTitle").textContent = "Add User";
    bootstrap.Modal.getOrCreateInstance(document.getElementById("userModal")).show();
  });

  document.getElementById("usersTableBody").addEventListener("click", async (event) => {
    const edit = event.target.closest("[data-edit-user]");
    const remove = event.target.closest("[data-delete-user]");
    if (edit) {
      const user = await bmsApi.apiRequest(`/api/users/${edit.dataset.editUser}/`);
      document.getElementById("usrId").value = user.id;
      document.getElementById("usrName").value = user.name;
      document.getElementById("usrPhone").value = user.phone || "";
      document.getElementById("usrEmail").value = user.email;
      document.getElementById("usrRole").value = user.role === "admin" ? "Admin" : "Customer";
      document.getElementById("usrStatus").value = user.status === "blocked" ? "Blocked" : "Active";
      document.getElementById("userModalTitle").textContent = "Edit User";
      bootstrap.Modal.getOrCreateInstance(document.getElementById("userModal")).show();
    }
    if (remove && confirm("Delete this user?")) {
      await bmsApi.apiRequest(`/api/users/${remove.dataset.deleteUser}/`, { method: "DELETE" });
      showToast("User deleted.");
      await loadAll();
    }
  });

  document.getElementById("userForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const id = document.getElementById("usrId").value;
    const payload = {
      name: document.getElementById("usrName").value.trim(),
      phone: document.getElementById("usrPhone").value.trim(),
      email: document.getElementById("usrEmail").value.trim(),
      role: document.getElementById("usrRole").value.toLowerCase(),
      status: document.getElementById("usrStatus").value.toLowerCase(),
    };
    if (!id) payload.password = "StrongPass123!";
    try {
      await bmsApi.apiRequest(id ? `/api/users/${id}/` : "/api/users/", {
        method: id ? "PATCH" : "POST",
        body: JSON.stringify(payload),
      });
      bootstrap.Modal.getOrCreateInstance(document.getElementById("userModal")).hide();
      showToast(id ? "User updated." : "User created.");
      await loadAll();
    } catch (error) {
      showToast(error.message);
    }
  });

  document.getElementById("siteSettingsForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    try {
      await bmsApi.apiRequest("/api/settings/", {
        method: "PATCH",
        body: JSON.stringify({
          station_name: document.getElementById("settingStationName").value.trim(),
          support_email: document.getElementById("settingSupportEmail").value.trim(),
          address: document.getElementById("settingAddress").value.trim(),
          bookings_open: document.getElementById("settingBookingsOpen").checked,
          maintenance_mode: document.getElementById("settingMaintenanceMode").checked,
        }),
      });
      showToast("Site settings saved.");
      await loadSettings();
    } catch (error) {
      showToast(error.message);
    }
  });

  bmsApi.apiRequest("/api/services/").then((services) => {
    document.getElementById("abService").innerHTML = services
      .map((service) => `<option value="${service.id}">${escapeHtml(service.name)} (&#8377;${Number(service.price).toLocaleString("en-IN")})</option>`)
      .join("");
  });

  document.getElementById("addBookingForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    try {
      await bmsApi.apiRequest("/api/bookings/", {
        method: "POST",
        body: JSON.stringify({
          service: Number(document.getElementById("abService").value),
          vehicle_registration: document.getElementById("abVehicleNo").value.trim(),
          vehicle_make: document.getElementById("abVehicleName").value.trim(),
          vehicle_model_year: "2024",
          requested_date: document.getElementById("abDate").value,
          notes: document.getElementById("abNotes").value.trim() || "Admin-created booking",
        }),
      });
      bootstrap.Modal.getOrCreateInstance(document.getElementById("addBookingModal")).hide();
      showToast("Booking created.");
      await loadAll();
    } catch (error) {
      showToast(error.message);
    }
  });

  await loadAll();
});
