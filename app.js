const actionCards = document.querySelectorAll(".action-card");
const projectionRows = document.querySelectorAll(".projection-row");
const statusPill = document.querySelector(".status-pill");
const cameraModal = document.querySelector(".camera-modal");
const cameraFeed = document.querySelector(".camera-feed");
const cameraPlaceholder = document.querySelector(".camera-placeholder small");
const createModal = document.querySelector(".create-modal");
const projectionList = document.querySelector("#projection-list");
const createForm = document.querySelector(".create-panel");
const nameInput = document.querySelector("#projection-name");
const profileModal = document.querySelector(".profile-modal");
const profileForm = document.querySelector(".profile-panel");
const profileNameInput = document.querySelector("#profile-name");
const greeting = document.querySelector("#greeting");
const avatar = document.querySelector(".avatar");
let cameraStream;
const savedProjections = JSON.parse(localStorage.getItem("holospace-projections") || "[]");
const savedProfile = JSON.parse(localStorage.getItem("holospace-profile") || "null");
let displayName = savedProfile?.name || "David";

function initialsFor(name) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

function renderProfile() {
  greeting.textContent = `Good evening, ${displayName}`;
  avatar.textContent = initialsFor(displayName);
  avatar.setAttribute("aria-label", `Edit profile for ${displayName}`);
}

function openProfile() {
  profileNameInput.value = displayName;
  profileModal.classList.add("is-open");
  profileModal.setAttribute("aria-hidden", "false");
  profileNameInput.focus();
}

function closeProfile() {
  profileModal.classList.remove("is-open");
  profileModal.setAttribute("aria-hidden", "true");
}

function showFeedback(label) {
  const original = statusPill.innerHTML;
  statusPill.innerHTML = `<span class="status-dot"></span> ${label}`;
  window.setTimeout(() => { statusPill.innerHTML = original; }, 1800);
}

actionCards.forEach((card) => {
  card.addEventListener("click", () => {
    if (card.dataset.action === "scan") {
      cameraModal.classList.add("is-open");
      cameraModal.setAttribute("aria-hidden", "false");
      return;
    }
    if (card.dataset.action === "create") {
      createModal.classList.add("is-open");
      createModal.setAttribute("aria-hidden", "false");
      nameInput.focus();
      return;
    }
    showFeedback(`${card.querySelector("strong").textContent} opened`);
  });
});

projectionRows.forEach((row) => {
  row.addEventListener("click", () => {
    showFeedback(`${row.querySelector("strong").textContent} loading`);
  });
});

async function startCamera() {
  if (!navigator.mediaDevices?.getUserMedia) {
    cameraPlaceholder.textContent = "Camera access is not supported in this browser.";
    return;
  }
  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
    cameraFeed.srcObject = cameraStream;
    cameraFeed.classList.add("is-live");
    showFeedback("Camera scan active");
  } catch (error) {
    cameraPlaceholder.textContent = error.name === "NotAllowedError"
      ? "Camera permission was denied. Enable it in browser settings to scan."
      : "Unable to access the camera on this device.";
  }
}

function closeCamera() {
  cameraStream?.getTracks().forEach((track) => track.stop());
  cameraStream = undefined;
  cameraFeed.srcObject = null;
  cameraFeed.classList.remove("is-live");
  cameraModal.classList.remove("is-open");
  cameraModal.setAttribute("aria-hidden", "true");
}

document.querySelector(".scan-button").addEventListener("click", startCamera);
document.querySelector(".close-camera").addEventListener("click", closeCamera);
cameraModal.addEventListener("click", (event) => {
  if (event.target === cameraModal) closeCamera();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && cameraModal.classList.contains("is-open")) closeCamera();
  if (event.key === "Escape" && createModal.classList.contains("is-open")) closeCreate();
  if (event.key === "Escape" && profileModal.classList.contains("is-open")) closeProfile();
});

function projectionMarkup(projection) {
  return `<button class="projection-row" data-projection="${projection.name}">
    <span class="thumbnail ${projection.type}"><i></i></span>
    <span class="projection-info"><strong>${projection.name}</strong><small>Just now · New projection</small></span>
    <span class="row-arrow">→</span>
  </button>`;
}

function renderSavedProjections() {
  savedProjections.slice().reverse().forEach((projection) => {
    projectionList.insertAdjacentHTML("afterbegin", projectionMarkup(projection));
  });
  projectionList.querySelectorAll(".projection-row").forEach((row) => {
    row.addEventListener("click", () => showFeedback(`${row.dataset.projection} loading`));
  });
}

function closeCreate() {
  createModal.classList.remove("is-open");
  createModal.setAttribute("aria-hidden", "true");
  createForm.reset();
}

createForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(createForm);
  const projection = { name: formData.get("name").trim(), type: formData.get("type") };
  savedProjections.push(projection);
  localStorage.setItem("holospace-projections", JSON.stringify(savedProjections));
  projectionList.insertAdjacentHTML("afterbegin", projectionMarkup(projection));
  const newRow = projectionList.firstElementChild;
  newRow.addEventListener("click", () => showFeedback(`${projection.name} loading`));
  closeCreate();
  showFeedback("Projection saved");
});

document.querySelector(".close-create").addEventListener("click", closeCreate);
createModal.addEventListener("click", (event) => {
  if (event.target === createModal) closeCreate();
});
avatar.addEventListener("click", openProfile);
document.querySelector(".open-profile").addEventListener("click", openProfile);
document.querySelector(".close-profile").addEventListener("click", closeProfile);
profileModal.addEventListener("click", (event) => {
  if (event.target === profileModal) closeProfile();
});
profileForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const nextName = profileNameInput.value.trim();
  if (!nextName) {
    profileNameInput.setCustomValidity("Please enter a display name.");
    profileNameInput.reportValidity();
    return;
  }
  profileNameInput.setCustomValidity("");
  displayName = nextName;
  localStorage.setItem("holospace-profile", JSON.stringify({ name: displayName }));
  renderProfile();
  closeProfile();
  showFeedback("Profile saved");
});
profileNameInput.addEventListener("input", () => profileNameInput.setCustomValidity(""));
renderProfile();
renderSavedProjections();
