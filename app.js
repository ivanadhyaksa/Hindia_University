const STORAGE_KEY = "hindia_university_students_v1";
const AUTH_STORAGE_KEY = "hindia_university_auth_v1";
const AUTH_SESSION_KEY = "hindia_university_auth_session_v1";
const ADMIN_ACCOUNT = {
  email: "admin@hindia.ac.id",
  username: "admin",
  password: "admin123",
  name: "Admin"
};

const initialStudents = [];

let students = loadStudents();
let currentPage = "dashboard";

const pageMap = {
  dashboard: document.getElementById("dashboardPage"),
  mahasiswa: document.getElementById("mahasiswaPage"),
  form: document.getElementById("formPage"),
  statistik: document.getElementById("statistikPage"),
  pengaturan: document.getElementById("pengaturanPage")
};

const pageTitles = {
  dashboard: "Dashboard",
  mahasiswa: "Data Mahasiswa",
  form: "Tambah Mahasiswa",
  statistik: "Statistik",
  pengaturan: "Pengaturan"
};

const navLinks = document.querySelectorAll(".nav-link");
const pageTitle = document.getElementById("pageTitle");
const menuBtn = document.getElementById("menuBtn");
const sidebar = document.getElementById("sidebar");
const notifBtn = document.getElementById("notifBtn");
const statsGrid = document.getElementById("statsGrid");
const recentList = document.getElementById("recentList");
const statusSummary = document.getElementById("statusSummary");
const studentTableBody = document.getElementById("studentTableBody");
const mobileCardList = document.getElementById("mobileCardList");
const globalSearch = document.getElementById("globalSearch");
const prodiFilter = document.getElementById("prodiFilter");
const statusFilter = document.getElementById("statusFilter");
const emptyState = document.getElementById("emptyState");
const studentForm = document.getElementById("studentForm");
const formTitle = document.getElementById("formTitle");
const studentIdInput = document.getElementById("studentId");
const nimInput = document.getElementById("nim");
const namaInput = document.getElementById("nama");
const prodiInput = document.getElementById("prodi");
const semesterInput = document.getElementById("semester");
const genderInput = document.getElementById("gender");
const statusInput = document.getElementById("status");
const programChart = document.getElementById("programChart");
const detailStats = document.getElementById("detailStats");
const toast = document.getElementById("toast");
const loginScreen = document.getElementById("loginScreen");
const appShell = document.getElementById("appShell");
const loginForm = document.getElementById("loginForm");
const loginEmailInput = document.getElementById("loginEmail");
const loginPasswordInput = document.getElementById("loginPassword");
const rememberLoginInput = document.getElementById("rememberLogin");
const togglePasswordBtn = document.getElementById("togglePassword");
const forgotPasswordBtn = document.getElementById("forgotPasswordBtn");
const logoutBtn = document.getElementById("logoutBtn");
const profileAvatar = document.getElementById("profileAvatar");
const profileName = document.getElementById("profileName");


function getStoredAuth() {
  const savedLogin = localStorage.getItem(AUTH_STORAGE_KEY);
  const savedSession = sessionStorage.getItem(AUTH_SESSION_KEY);
  const saved = savedLogin || savedSession;

  if (!saved) return null;

  try {
    return JSON.parse(saved);
  } catch (error) {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    sessionStorage.removeItem(AUTH_SESSION_KEY);
    return null;
  }
}

function saveAuthSession(user, remember) {
  const payload = JSON.stringify({
    email: user.email,
    name: user.name,
    loggedInAt: Date.now()
  });

  if (remember) {
    localStorage.setItem(AUTH_STORAGE_KEY, payload);
    sessionStorage.removeItem(AUTH_SESSION_KEY);
  } else {
    sessionStorage.setItem(AUTH_SESSION_KEY, payload);
    localStorage.removeItem(AUTH_STORAGE_KEY);
  }
}

function clearAuthSession() {
  localStorage.removeItem(AUTH_STORAGE_KEY);
  sessionStorage.removeItem(AUTH_SESSION_KEY);
}

function showDashboard(user = ADMIN_ACCOUNT) {
  loginScreen?.classList.add("auth-hidden");
  appShell?.classList.remove("auth-hidden");

  if (profileName) profileName.textContent = user.name || "Admin";
  if (profileAvatar) profileAvatar.textContent = (user.name || "Admin").charAt(0).toUpperCase();
}

function showLogin() {
  appShell?.classList.add("auth-hidden");
  loginScreen?.classList.remove("auth-hidden");
  loginPasswordInput.value = "";
  loginEmailInput.focus();
}

function initializeAuth() {
  const savedAuth = getStoredAuth();

  if (savedAuth) {
    showDashboard(savedAuth);
    return;
  }

  showLogin();
}

function handleLogin(event) {
  event.preventDefault();

  const identifier = loginEmailInput.value.trim().toLowerCase();
  const password = loginPasswordInput.value.trim();
  const isValidIdentifier = identifier === ADMIN_ACCOUNT.email || identifier === ADMIN_ACCOUNT.username;
  const isValidPassword = password === ADMIN_ACCOUNT.password;

  if (!isValidIdentifier || !isValidPassword) {
    showToast("Email/username atau password salah.");
    return;
  }

  saveAuthSession(ADMIN_ACCOUNT, rememberLoginInput.checked);
  showDashboard(ADMIN_ACCOUNT);
  setPage("dashboard");
  showToast("Login berhasil. Selamat datang, Admin.");
}

function handleLogout() {
  clearAuthSession();
  showLogin();
  showToast("Anda berhasil logout.");
}

function loadStudents() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(initialStudents));
    return [...initialStudents];
  }

  try {
    return JSON.parse(saved);
  } catch (error) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(initialStudents));
    return [...initialStudents];
  }
}

function saveStudents() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(students));
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2200);
}

function showNotificationSummary() {
  const total = students.length;
  const active = countBy("status", "Aktif");
  const inactive = countBy("status", "Nonaktif");
  const leave = countBy("status", "Cuti");

  if (!total) {
    showToast("Belum ada data mahasiswa. Tambahkan data terlebih dahulu.");
    return;
  }

  showToast(`Total ${total} mahasiswa • Aktif ${active} • Nonaktif ${inactive} • Cuti ${leave}`);
}

function updateNotificationBadge() {
  if (!notifBtn) return;

  const total = students.length;

  if (total <= 0) {
    notifBtn.dataset.count = "0";
    notifBtn.classList.remove("has-badge");
    return;
  }

  notifBtn.dataset.count = total > 9 ? "9+" : String(total);
  notifBtn.classList.add("has-badge");
}

function setPage(page) {
  currentPage = page;
  Object.values(pageMap).forEach(section => section.classList.remove("active"));
  pageMap[page].classList.add("active");
  navLinks.forEach(link => link.classList.toggle("active", link.dataset.page === page));
  pageTitle.textContent = pageTitles[page];

  if (page === "form" && !studentIdInput.value) {
    formTitle.textContent = "Tambah Mahasiswa Baru";
  }

  sidebar.classList.remove("open");
  renderAll();
}

function getFilteredStudents() {
  const keyword = globalSearch.value.trim().toLowerCase();
  const selectedProdi = prodiFilter.value;
  const selectedStatus = statusFilter.value;

  return students.filter(student => {
    const matchKeyword = !keyword ||
      student.nim.toLowerCase().includes(keyword) ||
      student.nama.toLowerCase().includes(keyword) ||
      student.prodi.toLowerCase().includes(keyword) ||
      student.status.toLowerCase().includes(keyword);

    const matchProdi = !selectedProdi || student.prodi === selectedProdi;
    const matchStatus = !selectedStatus || student.status === selectedStatus;

    return matchKeyword && matchProdi && matchStatus;
  });
}

function getInitials(name) {
  return name
    .split(" ")
    .slice(0, 2)
    .map(word => word[0])
    .join("")
    .toUpperCase();
}

function getStatusClass(status) {
  if (status === "Aktif") return "active";
  if (status === "Nonaktif") return "inactive";
  return "leave";
}

function countBy(field, value) {
  return students.filter(student => student[field] === value).length;
}

function renderStats() {
  const cards = [
    { label: "Total Mahasiswa", value: students.length, icon: "▦" },
    { label: "Mahasiswa Aktif", value: countBy("status", "Aktif"), icon: "✓" },
    { label: "Laki-laki", value: countBy("gender", "Laki-laki"), icon: "L" },
    { label: "Perempuan", value: countBy("gender", "Perempuan"), icon: "P" },
    { label: "Data Terbaru", value: students.length ? "Ada" : "-", icon: "＋" }
  ];

  statsGrid.innerHTML = cards.map(card => `
    <article class="stat-card">
      <div class="stat-icon">${card.icon}</div>
      <h4>${card.label}</h4>
      <strong>${card.value}</strong>
    </article>
  `).join("");
}

function renderRecent() {
  const recent = [...students]
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 5);

  if (!recent.length) {
    recentList.innerHTML = `<div class="empty-state"><h4>Belum ada data</h4><p>Tambahkan data mahasiswa terlebih dahulu.</p></div>`;
    return;
  }

  recentList.innerHTML = recent.map(student => `
    <div class="recent-item">
      <div>
        <strong>${student.nama}</strong><br>
        <span>${student.nim} • ${student.prodi}</span>
      </div>
      <span class="badge ${getStatusClass(student.status)}">${student.status}</span>
    </div>
  `).join("");
}

function renderStatusSummary() {
  const items = [
    { label: "Aktif", value: countBy("status", "Aktif") },
    { label: "Nonaktif", value: countBy("status", "Nonaktif") },
    { label: "Cuti", value: countBy("status", "Cuti") }
  ];

  statusSummary.innerHTML = items.map(item => `
    <div class="status-item">
      <div>
        <strong>${item.label}</strong><br>
        <span>Status mahasiswa</span>
      </div>
      <strong>${item.value}</strong>
    </div>
  `).join("");
}

function renderFilters() {
  const currentValue = prodiFilter.value;
  const prodiList = [...new Set(students.map(student => student.prodi))].sort();
  prodiFilter.innerHTML = `<option value="">Semua Prodi</option>` +
    prodiList.map(prodi => `<option value="${prodi}">${prodi}</option>`).join("");
  prodiFilter.value = currentValue;
}

function renderTable() {
  const filtered = getFilteredStudents();
  const isEmpty = filtered.length === 0;

  emptyState.classList.toggle("hidden", !isEmpty);

  studentTableBody.innerHTML = filtered.map(student => `
    <tr>
      <td><strong>${student.nim}</strong></td>
      <td>
        <div class="student-name">
          <span class="mini-avatar">${getInitials(student.nama)}</span>
          ${student.nama}
        </div>
      </td>
      <td>${student.prodi}</td>
      <td>Semester ${student.semester}</td>
      <td>${student.gender}</td>
      <td><span class="badge ${getStatusClass(student.status)}">${student.status}</span></td>
      <td>
        <div class="action-group">
          <button class="small-btn edit" onclick="editStudent('${student.id}')">Edit</button>
          <button class="small-btn delete" onclick="deleteStudent('${student.id}')">Hapus</button>
        </div>
      </td>
    </tr>
  `).join("");

  mobileCardList.innerHTML = filtered.map(student => `
    <article class="student-card">
      <div class="student-card-head">
        <div>
          <h4>${student.nama}</h4>
          <p>${student.nim} • ${student.prodi}</p>
        </div>
        <span class="badge ${getStatusClass(student.status)}">${student.status}</span>
      </div>
      <p>Semester ${student.semester}</p>
      <p>${student.gender}</p>
      <div class="action-group">
        <button class="small-btn edit" onclick="editStudent('${student.id}')">Edit</button>
        <button class="small-btn delete" onclick="deleteStudent('${student.id}')">Hapus</button>
      </div>
    </article>
  `).join("");
}

function renderChart() {
  const counts = students.reduce((acc, student) => {
    acc[student.prodi] = (acc[student.prodi] || 0) + 1;
    return acc;
  }, {});

  const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const max = Math.max(...entries.map(([, count]) => count), 1);

  if (!entries.length) {
    programChart.innerHTML = `<div class="empty-state"><h4>Belum ada data</h4><p>Grafik akan muncul setelah data ditambahkan.</p></div>`;
    return;
  }

  programChart.innerHTML = entries.map(([program, count]) => {
    const width = Math.max((count / max) * 100, 8);
    return `
      <div class="bar-row">
        <div class="bar-label"><span>${program}</span><span>${count}</span></div>
        <div class="bar-track"><div class="bar-fill" style="width:${width}%"></div></div>
      </div>
    `;
  }).join("");
}

function renderDetailStats() {
  const total = students.length;
  const active = countBy("status", "Aktif");
  const inactive = countBy("status", "Nonaktif");
  const leave = countBy("status", "Cuti");
  const avgSemester = total
    ? (students.reduce((sum, student) => sum + Number(student.semester), 0) / total).toFixed(1)
    : 0;

  const items = [
    ["Total Data", total],
    ["Mahasiswa Aktif", active],
    ["Mahasiswa Nonaktif", inactive],
    ["Mahasiswa Cuti", leave],
    ["Rata-rata Semester", avgSemester]
  ];

  detailStats.innerHTML = items.map(([label, value]) => `
    <div class="detail-item">
      <span>${label}</span>
      <strong>${value}</strong>
    </div>
  `).join("");
}

function renderAll() {
  renderStats();
  renderRecent();
  renderStatusSummary();
  renderFilters();
  renderTable();
  renderChart();
  renderDetailStats();
  updateNotificationBadge();
}

function resetForm() {
  studentForm.reset();
  studentIdInput.value = "";
  statusInput.value = "Aktif";
  formTitle.textContent = "Tambah Mahasiswa Baru";
}

function editStudent(id) {
  const student = students.find(item => item.id === id);
  if (!student) return;

  studentIdInput.value = student.id;
  nimInput.value = student.nim;
  namaInput.value = student.nama;
  prodiInput.value = student.prodi;
  semesterInput.value = student.semester;
  genderInput.value = student.gender;
  statusInput.value = student.status;
  formTitle.textContent = "Edit Data Mahasiswa";
  setPage("form");
}

function deleteStudent(id) {
  const student = students.find(item => item.id === id);
  if (!student) return;

  const confirmed = confirm(`Hapus data mahasiswa ${student.nama}?`);
  if (!confirmed) return;

  students = students.filter(item => item.id !== id);
  saveStudents();
  renderAll();
  showToast("Data mahasiswa berhasil dihapus.");
}

function exportJSON() {
  const blob = new Blob([JSON.stringify(students, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "data-mahasiswa-hindia-university.json";
  link.click();
  URL.revokeObjectURL(url);
  showToast("File JSON berhasil diexport.");
}

studentForm.addEventListener("submit", event => {
  event.preventDefault();

  const id = studentIdInput.value;
  const nim = nimInput.value.trim();
  const nama = namaInput.value.trim();

  if (!nim || !nama) {
    showToast("NIM dan nama wajib diisi.");
    return;
  }

  const duplicateNim = students.some(student => student.nim === nim && student.id !== id);
  if (duplicateNim) {
    showToast("NIM sudah terdaftar. Gunakan NIM lain.");
    return;
  }

  const payload = {
    nim,
    nama,
    prodi: prodiInput.value,
    semester: semesterInput.value,
    gender: genderInput.value,
    status: statusInput.value
  };

  if (id) {
    students = students.map(student => student.id === id ? { ...student, ...payload } : student);
    showToast("Data mahasiswa berhasil diperbarui.");
  } else {
    students.unshift({
      id: crypto.randomUUID(),
      ...payload,
      createdAt: Date.now()
    });
    showToast("Data mahasiswa berhasil ditambahkan.");
  }

  saveStudents();
  resetForm();
  setPage("mahasiswa");
});


loginForm?.addEventListener("submit", handleLogin);

logoutBtn?.addEventListener("click", handleLogout);

togglePasswordBtn?.addEventListener("click", () => {
  const isPassword = loginPasswordInput.type === "password";
  loginPasswordInput.type = isPassword ? "text" : "password";
  togglePasswordBtn.textContent = isPassword ? "🙈" : "👁";
});

forgotPasswordBtn?.addEventListener("click", () => {
  showToast("Fitur reset password belum diaktifkan pada versi demo.");
});

navLinks.forEach(link => {
  link.addEventListener("click", event => {
    event.preventDefault();
    setPage(link.dataset.page);
  });
});

menuBtn.addEventListener("click", () => sidebar.classList.toggle("open"));
notifBtn?.addEventListener("click", showNotificationSummary);
globalSearch.addEventListener("input", () => {
  renderTable();
  if (currentPage !== "mahasiswa") setPage("mahasiswa");
});
prodiFilter.addEventListener("change", renderTable);
statusFilter.addEventListener("change", renderTable);

document.getElementById("quickAddBtn").addEventListener("click", () => {
  resetForm();
  setPage("form");
});

document.getElementById("addFromTableBtn").addEventListener("click", () => {
  resetForm();
  setPage("form");
});

document.getElementById("cancelBtn").addEventListener("click", () => {
  resetForm();
  setPage("mahasiswa");
});

document.getElementById("exportBtn").addEventListener("click", exportJSON);

document.getElementById("resetDemoBtn").addEventListener("click", () => {
  const confirmed = confirm("Reset data ke kondisi awal?");
  if (!confirmed) return;

  students = [...initialStudents];
  saveStudents();
  renderAll();
  showToast("Data berhasil dikembalikan ke kondisi awal.");
});

document.getElementById("clearAllBtn").addEventListener("click", () => {
  const confirmed = confirm("Yakin ingin menghapus semua data?");
  if (!confirmed) return;

  students = [];
  saveStudents();
  renderAll();
  showToast("Semua data berhasil dihapus.");
});

window.editStudent = editStudent;
window.deleteStudent = deleteStudent;

initializeAuth();
renderAll();
