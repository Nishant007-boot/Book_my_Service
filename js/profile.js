/* Profile Dashboard Functionality */
document.addEventListener("DOMContentLoaded", () => {
  const PROFILE_KEY = "bms_customer_profile";

  let currentUser = null;
  try {
    const rawUser = localStorage.getItem("bms_current_user");
    if (rawUser) currentUser = JSON.parse(rawUser);
  } catch {
    currentUser = null;
  }

  let profile = {
    name: currentUser?.name || "Guest User",
    email: currentUser?.email || "Not signed in",
    phone: currentUser?.phone || "Not provided",
    address: "Update your address",
  };

  try {
    const saved = localStorage.getItem(PROFILE_KEY);
    if (saved && (!currentUser || JSON.parse(saved).email === currentUser.email)) {
      profile = { ...profile, ...JSON.parse(saved) };
    }
  } catch {
    // Use profile above
  }

  function applyProfileToDOM(p) {
    document.getElementById("displayName").textContent = p.name;
    document.getElementById("avatarInitial").textContent = p.name.charAt(0).toUpperCase() || "U";
    document.getElementById("displayEmail").textContent = p.email;
    document.getElementById("displayPhone").textContent = p.phone;
    document.getElementById("displayAddress").textContent = p.address;

    document.getElementById("editName").value = p.name;
    document.getElementById("editEmail").value = p.email;
    document.getElementById("editPhone").value = p.phone;
    document.getElementById("editAddress").value = p.address;
  }

  applyProfileToDOM(profile);

  // Filter bookings strictly for the current user (new user => 0 bookings)
  const tbody = document.querySelector("#historyTable tbody");
  let userBookings = [];
  try {
    const rawBookings = localStorage.getItem("bms_admin_bookings");
    if (rawBookings) {
      const allBookings = JSON.parse(rawBookings);
      const userEmail = (currentUser?.email || profile.email || "").toLowerCase();
      userBookings = allBookings.filter((b) => {
        if (b.email && userEmail) {
          return b.email.toLowerCase() === userEmail;
        }
        return currentUser && b.customer && b.customer.toLowerCase() === currentUser.name.toLowerCase();
      });
    }
  } catch {
    userBookings = [];
  }

  const total = userBookings.length;
  const completed = userBookings.filter((b) => b.stage === "Completed").length;
  const active = total - completed;
  const kpiTotal = document.getElementById("kpiUserTotal");
  const kpiActive = document.getElementById("kpiUserActive");
  const kpiCompleted = document.getElementById("kpiUserCompleted");
  if (kpiTotal) kpiTotal.textContent = total;
  if (kpiActive) kpiActive.textContent = active;
  if (kpiCompleted) kpiCompleted.textContent = completed;

  if (tbody) {
    if (!userBookings.length) {
      tbody.innerHTML = `
        <tr>
          <td colspan="5" class="text-center text-secondary py-4">
            No bookings yet. <a href="/html/booking.html">Book your first service</a>.
          </td>
        </tr>`;
    } else {
      const badgeMap = {
        Checking: { cls: "status-pending", icon: "fa-magnifying-glass" },
        Servicing: { cls: "status-progress", icon: "fa-wrench" },
        Finishing: { cls: "status-progress", icon: "fa-wand-magic-sparkles" },
        Completed: { cls: "status-completed", icon: "fa-circle-check" },
      };
      tbody.innerHTML = userBookings
        .map((b) => {
          const st = badgeMap[b.stage] || badgeMap.Checking;
          return `
            <tr data-status="${b.stage}">
              <td class="fw-semibold">${b.id}</td>
              <td>Book My Service Workshop</td>
              <td>${b.service}</td>
              <td>${b.date}</td>
              <td><span class="status-pill ${st.cls}"><i class="fa-solid ${st.icon}"></i> ${b.stage}</span></td>
            </tr>
          `;
        })
        .join("");
    }
  }

  // Status filter
  const statusFilter = document.getElementById("statusFilter");
  if (statusFilter) {
    statusFilter.addEventListener("change", (e) => {
      const value = e.target.value;
      document.querySelectorAll("#historyTable tbody tr[data-status]").forEach((row) => {
        const match = value === "all" || row.dataset.status === value;
        row.classList.toggle("d-none", !match);
      });
    });
  }

  // Edit profile form save
  const editForm = document.getElementById("editProfileForm");
  if (editForm) {
    editForm.addEventListener("submit", (e) => {
      e.preventDefault();
      profile = {
        name: document.getElementById("editName").value.trim(),
        email: document.getElementById("editEmail").value.trim(),
        phone: document.getElementById("editPhone").value.trim(),
        address: document.getElementById("editAddress").value.trim(),
      };
      localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
      applyProfileToDOM(profile);
      bootstrap.Modal.getInstance(document.getElementById("editProfileModal")).hide();
    });
  }
});
