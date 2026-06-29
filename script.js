/* ---------- LOCATIONS (lat/lng for real distance calc) ---------- */
const LOCATIONS = {
  "Malolos City": { lat: 14.8433, lng: 120.8113 },
  "Marilao": { lat: 14.7567, lng: 120.9486 },
  "Meycauayan": { lat: 14.7333, lng: 120.9583 },
  "San Jose Del Monte": { lat: 14.8136, lng: 121.0453 },
  "Baliuag": { lat: 14.9567, lng: 120.8983 },
  "Plaridel": { lat: 14.8889, lng: 120.8597 },
  "Pulilan": { lat: 14.9067, lng: 120.8444 },
  "Calumpit": { lat: 14.9167, lng: 120.7667 },
  "Bocaue": { lat: 14.7944, lng: 120.9333 },
  "Guiguinto": { lat: 14.8444, lng: 120.8806 }
};

/* ---------- STATE ---------- */
let currentUser = null;
let selectedVehicle = { type: "motor", base: 20, perkm: 8 };

/* ---------- UTILITIES ---------- */
function getUsers() {
  return JSON.parse(localStorage.getItem("sakay_users") || "{}");
}
function saveUsers(users) {
  localStorage.setItem("sakay_users", JSON.stringify(users));
}
function getRides(username) {
  return JSON.parse(localStorage.getItem("sakay_rides_" + username) || "[]");
}
function saveRides(username, rides) {
  localStorage.setItem("sakay_rides_" + username, JSON.stringify(rides));
}
function showToast(message, type = "") {
  const container = document.getElementById("toastContainer");
  const toast = document.createElement("div");
  toast.className = "toast " + type;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}
function haversineDistance(a, b) {
  const R = 6371;
  const dLat = (b.lat - a.lat) * Math.PI / 180;
  const dLng = (b.lng - a.lng) * Math.PI / 180;
  const lat1 = a.lat * Math.PI / 180;
  const lat2 = b.lat * Math.PI / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

/* ---------- SPLASH ---------- */
window.addEventListener("load", () => {
  setTimeout(() => {
    document.getElementById("splash").classList.add("hidden");
    const savedUser = localStorage.getItem("sakay_current_user");
    if (savedUser) {
      logUserIn(savedUser);
    } else {
      document.getElementById("authScreen").classList.remove("hidden");
    }
  }, 1800);
  populateLocationDropdowns();
  startClock();
});

/* ---------- AUTH ---------- */
const toggleLink = document.getElementById("toggleLink");
const loginForm = document.getElementById("loginForm");
const signupForm = document.getElementById("signupForm");
const authTitle = document.getElementById("authTitle");
const authToggle = document.getElementById("authToggle");
let isLoginMode = true;

toggleLink.addEventListener("click", (e) => {
  e.preventDefault();
  isLoginMode = !isLoginMode;
  loginForm.classList.toggle("hidden");
  signupForm.classList.toggle("hidden");
  authTitle.textContent = isLoginMode ? "Welcome Back" : "Create Account";
  authToggle.innerHTML = isLoginMode
    ? `Don't have an account? <a href="#" id="toggleLink">Sign up</a>`
    : `Already have an account? <a href="#" id="toggleLink">Log in</a>`;
  document.getElementById("toggleLink").addEventListener("click", arguments.callee);
});

loginForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const username = document.getElementById("loginUser").value.trim();
  const password = document.getElementById("loginPass").value;
  const users = getUsers();

  if (!users[username] || users[username].password !== password) {
    showToast("Invalid username or password", "error");
    return;
  }
  logUserIn(username);
});

signupForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const name = document.getElementById("signupName").value.trim();
  const username = document.getElementById("signupUser").value.trim();
  const phone = document.getElementById("signupPhone").value.trim();
  const password = document.getElementById("signupPass").value;

  const users = getUsers();
  if (users[username]) {
    showToast("Username already taken", "error");
    return;
  }
  users[username] = { name, phone, password, joined: new Date().toISOString() };
  saveUsers(users);
  showToast("Account created! Logging you in...", "success");
  logUserIn(username);
});

function logUserIn(username) {
  const users = getUsers();
  if (!users[username]) return;
  currentUser = username;
  localStorage.setItem("sakay_current_user", username);

  document.getElementById("authScreen").classList.add("hidden");
  document.getElementById("app").classList.remove("hidden");

  const user = users[username];
  document.getElementById("greeting").textContent = `Hello, ${user.name.split(" ")[0]}! 👋`;
  document.getElementById("profileName").textContent = user.name;
  document.getElementById("profileUser").textContent = "@" + username;
  document.getElementById("profilePhone").textContent = "📞 " + user.phone;
  document.getElementById("memberSince").textContent =
    new Date(user.joined).toLocaleDateString("en-PH", { month: "short", year: "numeric" });

  refreshDashboardStats();
  refreshHistory();
  showToast(`Welcome back, ${user.name.split(" ")[0]}!`, "success");
}

document.getElementById("logoutBtn").addEventListener("click", () => {
  localStorage.removeItem("sakay_current_user");
  currentUser = null;
  document.getElementById("app").classList.add("hidden");
  document.getElementById("authScreen").classList.remove("hidden");
  loginForm.reset();
});

/* ---------- TABS ---------- */
document.querySelectorAll(".tab").forEach(tab => {
  tab.addEventListener("click", () => switchTab(tab.dataset.tab));
});
document.querySelectorAll("[data-goto]").forEach(btn => {
  btn.addEventListener("click", () => switchTab(btn.dataset.goto));
});
function switchTab(tabId) {
  document.querySelectorAll(".tab").forEach(t => t.classList.toggle("active", t.dataset.tab === tabId));
  document.querySelectorAll(".tab-content").forEach(c => c.classList.toggle("active", c.id === tabId));
}

/* ---------- CLOCK ---------- */
function startClock() {
  setInterval(() => {
    const now = new Date();
    document.getElementById("clock").textContent = now.toLocaleTimeString("en-PH");
  }, 1000);
}

/* ---------- LOCATIONS DROPDOWNS ---------- */
function populateLocationDropdowns() {
  const pickup = document.getElementById("pickup");
  const dropoff = document.getElementById("dropoff");
  Object.keys(LOCATIONS).forEach(place => {
    pickup.add(new Option(place, place));
    dropoff.add(new Option(place, place));
  });
  pickup.addEventListener("change", updateFarePreview);
  dropoff.addEventListener("change", updateFarePreview);
}

/* ---------- VEHICLE SELECTION ---------- */
document.querySelectorAll(".vehicle-card").forEach(card => {
  card.addEventListener("click", () => {
    document.querySelectorAll(".vehicle-card").forEach(c => c.classList.remove("selected"));
    card.classList.add("selected");
    selectedVehicle = {
      type: card.dataset.type,
      base: parseFloat(card.dataset.base),
      perkm: parseFloat(card.dataset.perkm)
    };
    updateFarePreview();
  });
});

/* ---------- FARE PREVIEW ---------- */
function updateFarePreview() {
  const pickup = document.getElementById("pickup").value;
  const dropoff = document.getElementById("dropoff").value;
  const preview = document.getElementById("farePreview");

  if (!pickup || !dropoff || pickup === dropoff) {
    preview.classList.add("hidden");
    return;
  }

  const distance = haversineDistance(LOCATIONS[pickup], LOCATIONS[dropoff]);
  const fare = selectedVehicle.base + distance * selectedVehicle.perkm;
  const eta = Math.max(5, Math.round(distance * 2.5));

  document.getElementById("previewDistance").textContent = distance.toFixed(1);
  document.getElementById("previewEta").textContent = eta;
  document.getElementById("previewFare").textContent = fare.toFixed(2);
  preview.classList.remove("hidden");
}

/* ---------- BOOKING SUBMIT ---------- */
document.getElementById("bookingForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const pickup = document.getElementById("pickup").value;
  const dropoff = document.getElementById("dropoff").value;

  if (!pickup || !dropoff) {
    showToast("Please select pickup and drop-off", "error");
    return;
  }
  if (pickup === dropoff) {
    showToast("Pickup and drop-off can't be the same", "error");
    return;
  }

  const distance = haversineDistance(LOCATIONS[pickup], LOCATIONS[dropoff]);
  const fare = selectedVehicle.base + distance * selectedVehicle.perkm;
  const eta = Math.max(5, Math.round(distance * 2.5));

  const ride = {
    pickup, dropoff,
    vehicle: selectedVehicle.type,
    distance: distance.toFixed(1),
    fare: fare.toFixed(2),
    eta,
    date: new Date().toISOString(),
    status: "Completed"
  };

  const rides = getRides(currentUser);
  rides.unshift(ride);
  saveRides(currentUser, rides);

  showToast(`Ride booked! ₱${ride.fare} • ${ride.eta} mins ETA`, "success");
  refreshHistory();
  refreshDashboardStats();
  e.target.reset();
  document.getElementById("farePreview").classList.add("hidden");
  switchTab("history");
});

/* ---------- HISTORY ---------- */
function refreshHistory() {
  const rides = getRides(currentUser);
  const list = document.getElementById("historyList");

  if (rides.length === 0) {
    list.innerHTML = `<p class="empty-msg">No rides yet. Book your first ride!</p>`;
    return;
  }

  list.innerHTML = rides.map(r => `
    <div class="ride-item">
      <div class="ride-route">${r.pickup} → ${r.dropoff}</div>
      <div class="ride-meta">
        <span>${vehicleIcon(r.vehicle)} ${r.distance} km • ₱${r.fare}</span>
        <span class="badge">${r.status}</span>
      </div>
      <div class="ride-meta">
        <span>${new Date(r.date).toLocaleString("en-PH")}</span>
      </div>
    </div>
  `).join("");
}
function vehicleIcon(type) {
  return type === "motor" ? "🏍️" : type === "car" ? "🚗" : "🛺";
}

/* ---------- DASHBOARD STATS ---------- */
function refreshDashboardStats() {
  const rides = getRides(currentUser);
  document.getElementById("totalRides").textContent = rides.length;
  const total = rides.reduce((sum, r) => sum + parseFloat(r.fare), 0);
  document.getElementById("totalSpent").textContent = "₱" + total.toFixed(2);
}

/* ---------- CLEAR HISTORY ---------- */
document.getElementById("clearHistoryBtn").addEventListener("click", () => {
  if (confirm("Clear all ride history?")) {
    saveRides(currentUser, []);
    refreshHistory();
    refreshDashboardStats();
    showToast("Ride history cleared", "success");
  }
});
