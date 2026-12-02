/* Login & Registration Functionality */
document.addEventListener("DOMContentLoaded", () => {
  const loginForm = document.getElementById("loginForm");
  const message = document.getElementById("message");

  if (loginForm) {
    loginForm.addEventListener("submit", (event) => {
      event.preventDefault();

      const username = document.getElementById("username").value.trim();
      const password = document.getElementById("password").value;

      // Check default admin or registered users in localStorage
      if (username === "admin@admin" && password === "1234") {
        localStorage.setItem(
          "bms_current_user",
          JSON.stringify({ id: "00001", name: "Admin Manager", email: "admin@admin", role: "Admin" })
        );
        message.textContent = "Admin login successful! Redirecting...";
        message.style.color = "#4ade80";
        setTimeout(() => {
          window.location.href = "/html/home.html";
        }, 600);
        return;
      }

      try {
        const rawUsers = localStorage.getItem("bms_admin_users");
        const users = rawUsers ? JSON.parse(rawUsers) : [];
        const matched = users.find((u) => u.email.toLowerCase() === username.toLowerCase());
        if (matched) {
          if (matched.status === "Blocked") {
            message.textContent = "Your account is currently blocked. Please contact support.";
            message.style.color = "#f87171";
            return;
          }
          localStorage.setItem("bms_current_user", JSON.stringify(matched));
          message.textContent = "Login successful! Redirecting...";
          message.style.color = "#4ade80";
          setTimeout(() => {
            window.location.href = matched.role === "Admin" ? "/html/home.html" : "/html/profile.html";
          }, 600);
          return;
        }
      } catch {
        // Fallback below
      }

      message.textContent = "Invalid email or password. Try admin@admin / 1234 or register.";
      message.style.color = "#f87171";
    });
  }

  const registerForm = document.getElementById("registerForm");
  const registerMessage = document.getElementById("registerMessage");

  if (registerForm) {
    registerForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const name = document.getElementById("rusername").value.trim();
      const email = document.getElementById("remail").value.trim();
      const pass = document.getElementById("rpassword").value;
      const cpass = document.getElementById("rcpassword").value;

      if (pass !== cpass) {
        registerMessage.textContent = "Passwords do not match.";
        registerMessage.style.color = "#f87171";
        return;
      }

      try {
        const rawUsers = localStorage.getItem("bms_admin_users");
        const users = rawUsers ? JSON.parse(rawUsers) : [];
        users.push({
          id: String(Math.floor(10000 + Math.random() * 89999)),
          name,
          email,
          phone: "Not provided",
          role: "Customer",
          status: "Active",
        });
        localStorage.setItem("bms_admin_users", JSON.stringify(users));
      } catch {
        // Ignore storage errors
      }

      registerMessage.textContent = "Account created! Redirecting to login...";
      registerMessage.style.color = "#4ade80";
      setTimeout(() => {
        window.location.href = "/html/login.html";
      }, 800);
    });
  }
});
