const STORAGE_KEYS = {
  bookings: "bms_admin_bookings",
  services: "bms_admin_services",
  users: "bms_admin_users",
  settings: "bms_admin_settings",
};

const STAGES = ["Checking", "Servicing", "Finishing", "Completed"];

const DEFAULT_BOOKINGS = [
  {
    id: "BK-101",
    customer: "Nishanth",
    phone: "0123456789",
    vehicleNo: "TN56-AA-0001",
    vehicleName: "Tata Tiago (2026)",
    service: "Comprehensive Car Care",
    date: "2026-12-01",
    stage: "Servicing",
    notes: "Routine 20,000 km checkup and AC filter cleaning.",
  },
  {
    id: "BK-102",
    customer: "Arjun Kumar",
    phone: "9876543210",
    vehicleNo: "TN58-BC-4421",
    vehicleName: "Honda City (2023)",
    service: "AC Service & Gas Refill",
    date: "2026-12-01",
    stage: "Checking",
    notes: "Low cooling at idle.",
  },
  {
    id: "BK-103",
    customer: "Priya Sharma",
    phone: "9123456780",
    vehicleNo: "TN57-XY-8810",
    vehicleName: "Royal Enfield Classic 350",
    service: "Standard Bike Service",
    date: "2026-12-01",
    stage: "Finishing",
    notes: "Chain lubrication and brake pad inspection.",
  },
  {
    id: "BK-104",
    customer: "Karthik R",
    phone: "9988776655",
    vehicleNo: "TN59-DE-1190",
    vehicleName: "Hyundai Creta (2024)",
    service: "Basic Car Service",
    date: "2026-11-30",
    stage: "Completed",
    notes: "Engine oil replaced and washed.",
  },
];

const DEFAULT_SERVICES = [
  { id: "SRV-1", name: "Basic Car Service", category: "Car Care", price: 2499, duration: "3 Hours", active: true, desc: "Engine oil, oil filter, air filter cleaning, wash." },
  { id: "SRV-2", name: "Comprehensive Car Care", category: "Car Care", price: 4499, duration: "5 Hours", active: true, desc: "Synthetic oil, all filters, brake cleaning, OBD-II scan." },
  { id: "SRV-3", name: "AC Service & Gas Refill", category: "AC & Diagnostics", price: 1899, duration: "2 Hours", active: true, desc: "AC gas top-up, condenser wash, vent test." },
  { id: "SRV-4", name: "Standard Bike Service", category: "Bike & Scooter", price: 799, duration: "90 Mins", active: true, desc: "Oil change, chain lube, brake tune-up, foam wash." },
  { id: "SRV-5", name: "Engine & Brake Diagnostics", category: "AC & Diagnostics", price: 1299, duration: "2 Hours", active: true, desc: "ECU fault scan, brake & suspension check." },
  { id: "SRV-6", name: "Deep Spa & Ceramic Polish", category: "Car Care", price: 2999, duration: "4 Hours", active: true, desc: "Interior sanitization, 3-step rubbing & wax." },
];

const DEFAULT_USERS = [
  { id: "00234", name: "Nishanth", email: "Nishanth@gmail.com", phone: "0123456789", role: "Customer", status: "Active" },
  { id: "00235", name: "Arjun Kumar", email: "arjun@gmail.com", phone: "9876543210", role: "Customer", status: "Active" },
  { id: "00236", name: "Priya Sharma", email: "priya@gmail.com", phone: "9123456780", role: "Customer", status: "Active" },
  { id: "00001", name: "Admin Manager", email: "admin@admin", phone: "9000000001", role: "Admin", status: "Active" },
];

const DEFAULT_SETTINGS = {
  stationName: "Honda Service Station — Book My Service",
  address: "Near Mattuthavani, Madurai, Tamil Nadu - 625006",
  supportEmail: "support@bookmyservice.com",
  bookingsOpen: true,
  maintenanceMode: false,
};

function loadState(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : structuredClone(fallback);
  } catch {
    return structuredClone(fallback);
  }
}

function saveState(key, data) {
  localStorage.setItem(key, JSON.stringify(data));
}

let bookings = loadState(STORAGE_KEYS.bookings, DEFAULT_BOOKINGS);
let services = loadState(STORAGE_KEYS.services, DEFAULT_SERVICES);
let users = loadState(STORAGE_KEYS.users, DEFAULT_USERS);
let settings = loadState(STORAGE_KEYS.settings, DEFAULT_SETTINGS);

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function showToast(message) {
  const toast = document.getElementById("adminToast");
  const msg = document.getElementById("adminToastMsg");
  if (!toast || !msg) return;
  msg.textContent = message;
  toast.classList.add("show");
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}

function stageBadgeHtml(stage) {
  const idx = STAGES.indexOf(stage);
  const clsMap = {
    Checking: "stage-checking",
    Servicing: "stage-servicing",
    Finishing: "stage-finishing",
    Completed: "stage-completed",
  };
  const iconMap = {
    Checking: "bi-search",
    Servicing: "bi-wrench-adjustable",
    Finishing: "bi-stars",
    Completed: "bi-check-circle-fill",
  };
  const dots = STAGES.map((s, i) => {
    const filled = i <= idx ? `filled-${stage.toLowerCase()}` : "";
    return `<span class="stage-dot ${filled}" title="${s}"></span>`;
  }).join("");

  return `
    <span class="stage-badge ${clsMap[stage] || "stage-checking"}">
      <i class="bi ${iconMap[stage] || "bi-circle"}"></i> ${escapeHtml(stage)}
    </span>
    <div class="stage-stepper">${dots}</div>
  `;
}

function renderKPIs() {
  const total = bookings.length;
  const completed = bookings.filter((b) => b.stage === "Completed").length;
  const active = total - completed;
  document.getElementById("kpiTotalBookings").textContent = total;
  document.getElementById("kpiActiveJobs").textContent = active;
  document.getElementById("kpiCompletedJobs").textContent = completed;
  document.getElementById("kpiServicesUsers").textContent = `${services.length} / ${users.length}`;
}

function renderBookings() {
  const tbody = document.getElementById("bookingsTableBody");
  const query = document.getElementById("bookingSearch").value.trim().toLowerCase();
  const stageFilter = document.getElementById("stageFilter").value;

  const filtered = bookings.filter((b) => {
    const matchesStage = stageFilter === "all" || b.stage === stageFilter;
    const hay = `${b.id} ${b.customer} ${b.vehicleNo} ${b.vehicleName} ${b.service}`.toLowerCase();
    return matchesStage && hay.includes(query);
  });

  if (!filtered.length) {
    tbody.innerHTML = `<tr><td colspan="8" class="text-center text-secondary py-4">No bookings match your filter.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered
    .map(
      (b) => `
      <tr>
        <td class="fw-bold">${escapeHtml(b.id)}</td>
        <td>
          <div class="fw-semibold">${escapeHtml(b.customer)}</div>
          <div class="text-secondary small">${escapeHtml(b.phone)}</div>
        </td>
        <td>
          <div class="fw-semibold">${escapeHtml(b.vehicleName)}</div>
          <div class="text-secondary small">${escapeHtml(b.vehicleNo)}</div>
        </td>
        <td>${escapeHtml(b.service)}</td>
        <td class="text-nowrap">${escapeHtml(b.date)}</td>
        <td>${stageBadgeHtml(b.stage)}</td>
        <td>
          <select class="form-select stage-select" data-booking-id="${escapeHtml(b.id)}" aria-label="Update completion stage">
            ${STAGES.map(
              (s) => `<option value="${s}" ${b.stage === s ? "selected" : ""}>${s}</option>`
            ).join("")}
          </select>
        </td>
        <td class="text-nowrap">
          <button class="btn btn-sm btn-outline-primary me-1" data-view-booking="${escapeHtml(b.id)}" title="View Details">
            <i class="bi bi-eye"></i>
          </button>
          <button class="btn btn-sm btn-outline-danger" data-delete-booking="${escapeHtml(b.id)}" title="Delete Booking">
            <i class="bi bi-trash"></i>
          </button>
        </td>
      </tr>`
    )
    .join("");
}

function renderServices() {
  const tbody = document.getElementById("servicesTableBody");
  const abSelect = document.getElementById("abService");
  if (abSelect) {
    abSelect.innerHTML = services
      .filter((s) => s.active)
      .map((s) => `<option value="${escapeHtml(s.name)}">${escapeHtml(s.name)} (&#8377;${s.price})</option>`)
      .join("");
  }

  if (!services.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="text-center text-secondary py-4">No services configured.</td></tr>`;
    return;
  }

  tbody.innerHTML = services
    .map(
      (s) => `
      <tr>
        <td>
          <div class="fw-semibold">${escapeHtml(s.name)}</div>
          <div class="text-secondary small">${escapeHtml(s.desc)}</div>
        </td>
        <td><span class="badge bg-light text-dark border">${escapeHtml(s.category)}</span></td>
        <td class="fw-bold">&#8377;${Number(s.price).toLocaleString("en-IN")}</td>
        <td>${escapeHtml(s.duration)}</td>
        <td>
          <span class="stage-badge ${s.active ? "user-active" : "user-blocked"}">
            ${s.active ? "Active" : "Hidden"}
          </span>
        </td>
        <td class="text-nowrap">
          <button class="btn btn-sm btn-outline-primary me-1" data-edit-service="${escapeHtml(s.id)}" title="Modify Service">
            <i class="bi bi-pencil-square"></i>
          </button>
          <button class="btn btn-sm btn-outline-secondary me-1" data-toggle-service="${escapeHtml(s.id)}" title="Toggle Visibility">
            <i class="bi ${s.active ? "bi-eye-slash" : "bi-eye"}"></i>
          </button>
          <button class="btn btn-sm btn-outline-danger" data-delete-service="${escapeHtml(s.id)}" title="Delete Service">
            <i class="bi bi-trash"></i>
          </button>
        </td>
      </tr>`
    )
    .join("");
}

function renderUsers() {
  const tbody = document.getElementById("usersTableBody");
  const query = document.getElementById("userSearch").value.trim().toLowerCase();
  const filtered = users.filter((u) =>
    `${u.id} ${u.name} ${u.email} ${u.phone} ${u.role}`.toLowerCase().includes(query)
  );

  if (!filtered.length) {
    tbody.innerHTML = `<tr><td colspan="7" class="text-center text-secondary py-4">No users found.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered
    .map(
      (u) => `
      <tr>
        <td class="fw-semibold">#${escapeHtml(u.id)}</td>
        <td class="fw-semibold">${escapeHtml(u.name)}</td>
        <td>${escapeHtml(u.email)}</td>
        <td>${escapeHtml(u.phone)}</td>
        <td><span class="badge bg-light text-dark border">${escapeHtml(u.role)}</span></td>
        <td>
          <span class="stage-badge ${u.status === "Active" ? "user-active" : "user-blocked"}">
            ${escapeHtml(u.status)}
          </span>
        </td>
        <td class="text-nowrap">
          <button class="btn btn-sm btn-outline-primary me-1" data-edit-user="${escapeHtml(u.id)}" title="Edit User">
            <i class="bi bi-pencil-square"></i>
          </button>
          <button class="btn btn-sm btn-outline-warning me-1" data-toggle-user="${escapeHtml(u.id)}" title="Toggle Active/Blocked">
            <i class="bi bi-shield-exclamation"></i>
          </button>
          <button class="btn btn-sm btn-outline-danger" data-delete-user="${escapeHtml(u.id)}" title="Remove User">
            <i class="bi bi-trash"></i>
          </button>
        </td>
      </tr>`
    )
    .join("");
}

function renderSettings() {
  document.getElementById("headerStationName").textContent = settings.stationName;
  document.getElementById("headerStationMeta").textContent =
    `${settings.address} • Bookings: ${settings.bookingsOpen ? "Open" : "Paused"}`;
  document.getElementById("settingStationName").value = settings.stationName;
  document.getElementById("settingSupportEmail").value = settings.supportEmail;
  document.getElementById("settingAddress").value = settings.address;
  document.getElementById("settingBookingsOpen").checked = Boolean(settings.bookingsOpen);
  document.getElementById("settingMaintenanceMode").checked = Boolean(settings.maintenanceMode);
}

function renderAll() {
  renderKPIs();
  renderBookings();
  renderServices();
  renderUsers();
  renderSettings();
}

document.addEventListener("DOMContentLoaded", () => {
  renderAll();

  // Tab switching
  document.querySelectorAll(".admin-tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".admin-tab-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      document.querySelectorAll(".admin-tab-pane").forEach((pane) => pane.classList.add("d-none"));
      document.getElementById(btn.dataset.tab).classList.remove("d-none");
    });
  });

  // Booking search & filter
  document.getElementById("bookingSearch").addEventListener("input", renderBookings);
  document.getElementById("stageFilter").addEventListener("change", renderBookings);
  document.getElementById("userSearch").addEventListener("input", renderUsers);

  // Booking table actions (stage change, view, delete)
  document.getElementById("bookingsTableBody").addEventListener("change", (e) => {
    const select = e.target.closest(".stage-select");
    if (!select) return;
    const id = select.dataset.bookingId;
    const booking = bookings.find((b) => b.id === id);
    if (booking) {
      booking.stage = select.value;
      saveState(STORAGE_KEYS.bookings, bookings);
      renderKPIs();
      renderBookings();
      showToast(`Booking ${id} updated to "${booking.stage}"`);
    }
  });

  document.getElementById("bookingsTableBody").addEventListener("click", (e) => {
    const viewBtn = e.target.closest("[data-view-booking]");
    const delBtn = e.target.closest("[data-delete-booking]");
    if (viewBtn) {
      const b = bookings.find((item) => item.id === viewBtn.dataset.viewBooking);
      if (!b) return;
      document.getElementById("viewBookingBody").innerHTML = `
        <div class="mb-2"><strong>Booking ID:</strong> ${escapeHtml(b.id)}</div>
        <div class="mb-2"><strong>Customer:</strong> ${escapeHtml(b.customer)} (${escapeHtml(b.phone)})</div>
        <div class="mb-2"><strong>Vehicle:</strong> ${escapeHtml(b.vehicleName)} — ${escapeHtml(b.vehicleNo)}</div>
        <div class="mb-2"><strong>Service Package:</strong> ${escapeHtml(b.service)}</div>
        <div class="mb-2"><strong>Scheduled Date:</strong> ${escapeHtml(b.date)}</div>
        <div class="mb-2"><strong>Current Stage:</strong> ${escapeHtml(b.stage)}</div>
        <div><strong>Notes:</strong> ${escapeHtml(b.notes || "None")}</div>
      `;
      bootstrap.Modal.getOrCreateInstance(document.getElementById("viewBookingModal")).show();
    } else if (delBtn) {
      const id = delBtn.dataset.deleteBooking;
      bookings = bookings.filter((b) => b.id !== id);
      saveState(STORAGE_KEYS.bookings, bookings);
      renderKPIs();
      renderBookings();
      showToast(`Booking ${id} removed`);
    }
  });

  // Add Walk-in Booking
  document.getElementById("addBookingForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const newBooking = {
      id: `BK-${Math.floor(105 + Math.random() * 890)}`,
      customer: document.getElementById("abName").value.trim(),
      phone: document.getElementById("abPhone").value.trim(),
      vehicleNo: document.getElementById("abVehicleNo").value.trim(),
      vehicleName: document.getElementById("abVehicleName").value.trim(),
      service: document.getElementById("abService").value,
      date: document.getElementById("abDate").value,
      stage: "Checking",
      notes: document.getElementById("abNotes").value.trim(),
    };
    bookings.unshift(newBooking);
    saveState(STORAGE_KEYS.bookings, bookings);
    e.target.reset();
    bootstrap.Modal.getInstance(document.getElementById("addBookingModal")).hide();
    renderKPIs();
    renderBookings();
    showToast(`Added booking ${newBooking.id} (Checking)`);
  });

  // Services CRUD
  const serviceModalEl = document.getElementById("serviceModal");
  document.getElementById("openAddServiceBtn").addEventListener("click", () => {
    document.getElementById("serviceModalTitle").textContent = "Add New Service";
    document.getElementById("serviceForm").reset();
    document.getElementById("srvId").value = "";
    document.getElementById("srvActive").checked = true;
    bootstrap.Modal.getOrCreateInstance(serviceModalEl).show();
  });

  document.getElementById("servicesTableBody").addEventListener("click", (e) => {
    const editBtn = e.target.closest("[data-edit-service]");
    const toggleBtn = e.target.closest("[data-toggle-service]");
    const delBtn = e.target.closest("[data-delete-service]");

    if (editBtn) {
      const s = services.find((item) => item.id === editBtn.dataset.editService);
      if (!s) return;
      document.getElementById("serviceModalTitle").textContent = "Modify Service";
      document.getElementById("srvId").value = s.id;
      document.getElementById("srvName").value = s.name;
      document.getElementById("srvCategory").value = s.category;
      document.getElementById("srvPrice").value = s.price;
      document.getElementById("srvDuration").value = s.duration;
      document.getElementById("srvActive").checked = s.active;
      document.getElementById("srvDesc").value = s.desc;
      bootstrap.Modal.getOrCreateInstance(serviceModalEl).show();
    } else if (toggleBtn) {
      const s = services.find((item) => item.id === toggleBtn.dataset.toggleService);
      if (!s) return;
      s.active = !s.active;
      saveState(STORAGE_KEYS.services, services);
      renderServices();
      showToast(`${s.name} is now ${s.active ? "Active" : "Hidden"}`);
    } else if (delBtn) {
      const id = delBtn.dataset.deleteService;
      services = services.filter((s) => s.id !== id);
      saveState(STORAGE_KEYS.services, services);
      renderKPIs();
      renderServices();
      showToast("Service removed");
    }
  });

  document.getElementById("serviceForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const id = document.getElementById("srvId").value;
    const payload = {
      id: id || `SRV-${Date.now()}`,
      name: document.getElementById("srvName").value.trim(),
      category: document.getElementById("srvCategory").value,
      price: Number(document.getElementById("srvPrice").value),
      duration: document.getElementById("srvDuration").value.trim(),
      active: document.getElementById("srvActive").checked,
      desc: document.getElementById("srvDesc").value.trim(),
    };
    if (id) {
      const idx = services.findIndex((s) => s.id === id);
      if (idx !== -1) services[idx] = payload;
      showToast(`Updated "${payload.name}"`);
    } else {
      services.push(payload);
      showToast(`Added "${payload.name}"`);
    }
    saveState(STORAGE_KEYS.services, services);
    bootstrap.Modal.getInstance(serviceModalEl).hide();
    renderKPIs();
    renderServices();
  });

  // Users CRUD
  const userModalEl = document.getElementById("userModal");
  document.getElementById("openAddUserBtn").addEventListener("click", () => {
    document.getElementById("userModalTitle").textContent = "Add User";
    document.getElementById("userForm").reset();
    document.getElementById("usrId").value = "";
    bootstrap.Modal.getOrCreateInstance(userModalEl).show();
  });

  document.getElementById("usersTableBody").addEventListener("click", (e) => {
    const editBtn = e.target.closest("[data-edit-user]");
    const toggleBtn = e.target.closest("[data-toggle-user]");
    const delBtn = e.target.closest("[data-delete-user]");

    if (editBtn) {
      const u = users.find((item) => item.id === editBtn.dataset.editUser);
      if (!u) return;
      document.getElementById("userModalTitle").textContent = "Edit User";
      document.getElementById("usrId").value = u.id;
      document.getElementById("usrName").value = u.name;
      document.getElementById("usrPhone").value = u.phone;
      document.getElementById("usrEmail").value = u.email;
      document.getElementById("usrRole").value = u.role;
      document.getElementById("usrStatus").value = u.status;
      bootstrap.Modal.getOrCreateInstance(userModalEl).show();
    } else if (toggleBtn) {
      const u = users.find((item) => item.id === toggleBtn.dataset.toggleUser);
      if (!u) return;
      u.status = u.status === "Active" ? "Blocked" : "Active";
      saveState(STORAGE_KEYS.users, users);
      renderUsers();
      showToast(`${u.name} is now ${u.status}`);
    } else if (delBtn) {
      const id = delBtn.dataset.deleteUser;
      users = users.filter((u) => u.id !== id);
      saveState(STORAGE_KEYS.users, users);
      renderKPIs();
      renderUsers();
      showToast("User removed");
    }
  });

  document.getElementById("userForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const id = document.getElementById("usrId").value;
    const payload = {
      id: id || String(Math.floor(10000 + Math.random() * 89999)),
      name: document.getElementById("usrName").value.trim(),
      phone: document.getElementById("usrPhone").value.trim(),
      email: document.getElementById("usrEmail").value.trim(),
      role: document.getElementById("usrRole").value,
      status: document.getElementById("usrStatus").value,
    };
    if (id) {
      const idx = users.findIndex((u) => u.id === id);
      if (idx !== -1) users[idx] = payload;
      showToast(`Updated user "${payload.name}"`);
    } else {
      users.push(payload);
      showToast(`Added user "${payload.name}"`);
    }
    saveState(STORAGE_KEYS.users, users);
    bootstrap.Modal.getInstance(userModalEl).hide();
    renderKPIs();
    renderUsers();
  });

  // Site Settings
  document.getElementById("siteSettingsForm").addEventListener("submit", (e) => {
    e.preventDefault();
    settings = {
      stationName: document.getElementById("settingStationName").value.trim(),
      supportEmail: document.getElementById("settingSupportEmail").value.trim(),
      address: document.getElementById("settingAddress").value.trim(),
      bookingsOpen: document.getElementById("settingBookingsOpen").checked,
      maintenanceMode: document.getElementById("settingMaintenanceMode").checked,
    };
    saveState(STORAGE_KEYS.settings, settings);
    renderSettings();
    showToast("Site & workshop settings saved");
  });

  // Reset Demo Data
  document.getElementById("resetDemoBtn").addEventListener("click", () => {
    bookings = structuredClone(DEFAULT_BOOKINGS);
    services = structuredClone(DEFAULT_SERVICES);
    users = structuredClone(DEFAULT_USERS);
    settings = structuredClone(DEFAULT_SETTINGS);
    saveState(STORAGE_KEYS.bookings, bookings);
    saveState(STORAGE_KEYS.services, services);
    saveState(STORAGE_KEYS.users, users);
    saveState(STORAGE_KEYS.settings, settings);
    renderAll();
    showToast("Demo data restored");
  });
});
