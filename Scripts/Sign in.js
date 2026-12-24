const API_URL = "http://localhost:5049/api";

function getElement(id) {
  return document.getElementById(id);
}

// Change role
let roles = document.querySelectorAll('input[name="role"]');

roles.forEach(function (r) {
  r.addEventListener("change", function () {
    getElement("hint").textContent = "Enter your details to continue.";
    getElement("go").textContent = "Sign in";
    getElement("ok").hidden = true;
  });
});

// Show and hide password
getElement("eye").addEventListener("click", function () {
  let password = getElement("pw");

  if (password.type === "password") {
    password.type = "text";
    getElement("eye").textContent = "Hide";
  } else {
    password.type = "password";
    getElement("eye").textContent = "Show";
  }
});

// Show error messages
function setError(input, error, message) {
  error.textContent = message;
  input.setAttribute("aria-invalid", message !== "" ? "true" : "false");
}

// Form submit
getElement("f").addEventListener("submit", async function (e) {
  e.preventDefault();

  let email = getElement("email").value.trim();
  let password = getElement("pw").value;

  // Check email
  let emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  let validEmail = emailPattern.test(email);

  if (validEmail) {
    setError(getElement("email"), getElement("e1"), "");
  } else {
    setError(getElement("email"), getElement("e1"), "Enter a valid email");
  }

  // Check password
  if (password.length >= 6) {
    setError(getElement("pw"), getElement("e2"), "");
  } else {
    setError(getElement("pw"), getElement("e2"), "Password must be at least 6 characters");
  }

  if (!validEmail || password.length < 6) {
    getElement("ok").hidden = true;
    return;
  }

  let selectedRole = document.querySelector('input[name="role"]:checked').value;

  const endpoint = selectedRole === "student" ? "student-login" : "instructor-login";

  try {
    getElement("go").disabled = true;
    getElement("go").textContent = "Signing in...";

    const response = await fetch(`${API_URL}/auth/${endpoint}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password }),
    });

    const data = await response.json();

    if (!response.ok) {
      getElement("ok").textContent = data.message || "Invalid email or password.";
      getElement("ok").classList.remove("msg");
      getElement("ok").classList.add("msg-error");
      getElement("ok").hidden = false;
      return;
    }

    const user = selectedRole === "student" ? data.student : data.instructor;

    sessionStorage.setItem(
      "loggedInUser",
      JSON.stringify({
        ...user,
        role: selectedRole,
      }),
    );

    getElement("ok").textContent = "Signed in successfully. Redirecting...";
    getElement("ok").classList.remove("msg-error");
    getElement("ok").classList.add("msg");
    getElement("ok").hidden = false;

    setTimeout(function () {
      window.location.href = selectedRole === "student" ? "studentdashboard.html" : "Instructordashboard.html";
    }, 1000);
  } catch (error) {
    console.error("Login error:", error);
    getElement("ok").textContent = "Unable to connect to the server.";
    getElement("ok").hidden = false;
  } finally {
    getElement("go").disabled = false;
    getElement("go").textContent = "Sign in";
  }
});
