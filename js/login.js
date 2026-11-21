
// Get login form
const loginForm = document.getElementById("loginForm");

// Handle login submission
loginForm.addEventListener("submit", function(event) {

    // Prevent page refresh
    event.preventDefault();

    // Get user input
    const username = document.getElementById("username").value;
    const password = document.getElementById("password").value;

    // Validate login
    if (username === "" || password === "") {
        alert("Please enter username and password");
    }
    else {
        alert("Login Successful!");

        console.log("Username:", username);
        console.log("Password:", password);
    }

});
