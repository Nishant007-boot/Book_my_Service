const loginForm = document.getElementById("loginForm");
const message = document.getElementById("message");

loginForm.addEventListener("submit", function (event) {
  // Prevent the page from refreshing
  event.preventDefault();

  // Get values from the HTML inputs
  const username = document.getElementById("username").value;
  const password = document.getElementById("password").value;

  // Basic check (replace with a real backend API call in production)
  if (username === "admin@admin" && password === "1234") {
    message.textContent = "Login successful!";
    message.style.color = "green";
    // Optional: Redirect to another HTML page
    window.location.href = "/html/index.html"; // Change this to your desired page
  } else {
    message.textContent = "Invalid username or password.";
    message.style.color = "red";
  }
});