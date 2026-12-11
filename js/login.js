/* Login & Registration Functionality */
document.addEventListener("DOMContentLoaded", () => {
  const loginForm = document.getElementById("loginForm");
  const message = document.getElementById("message");
  const params = new URLSearchParams(window.location.search);
  const requireAdmin = params.get("next") === "admin";

  if (loginForm && message && requireAdmin) {
    message.textContent = "Admin verification required to access Workshop Portal / Admin Panel.";
    message.style.color = "#fbbf24";
  }

  if (loginForm) {
    loginForm.addEventListener("submit", (event) => {
      event.preventDefault();

      const username = document.getElementById("username").value.trim();
      const password = document.getElementById("password").value;

      bmsApi.login(username, password)
        .then((data) => {
          const profile = data.user;
          if (requireAdmin && profile.role !== "admin") {
            bmsApi.clearAuth();
            message.textContent = "Access denied: Admin account required for Workshop Portal.";
            message.style.color = "#f87171";
            return;
          }
          message.textContent = "Login successful! Redirecting...";
          message.style.color = "#4ade80";
          setTimeout(() => {
            window.location.href = profile.role === "admin"
              ? "/html/home.html"
              : "/html/profile.html";
          }, 500);
        })
        .catch((error) => {
          message.textContent = error.message;
          message.style.color = "#f87171";
        });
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

      bmsApi.register(name, email, pass)
        .then(() => {
          registerMessage.textContent = "Account created! Redirecting to login...";
          registerMessage.style.color = "#4ade80";
          setTimeout(() => {
            window.location.href = "/html/login.html";
          }, 800);
        })
        .catch((error) => {
          registerMessage.textContent = error.message;
          registerMessage.style.color = "#f87171";
        });
    });
  }
});
