const state = {
  schools: [],
  filtered: [],
  page: 1,
  pageSize: 20,
};

const els = {
  totalSchools: document.querySelector("#totalSchools"),
  totalDistricts: document.querySelector("#totalDistricts"),
  visibleResults: document.querySelector("#visibleResults"),
  searchInput: document.querySelector("#searchInput"),
  districtFilter: document.querySelector("#districtFilter"),
  sortSelect: document.querySelector("#sortSelect"),
  resetFilters: document.querySelector("#resetFilters"),
  tbody: document.querySelector("#schoolTableBody"),
  emptyState: document.querySelector("#emptyState"),
  prevPage: document.querySelector("#prevPage"),
  nextPage: document.querySelector("#nextPage"),
  pageInfo: document.querySelector("#pageInfo"),
  themeToggle: document.querySelector("#themeToggle"),
  dialog: document.querySelector("#schoolDialog"),
  closeDialog: document.querySelector("#closeDialog"),
};

function normalize(value) {
  return String(value ?? "")
    .trim()
    .toLowerCase();
}

function numeric(value) {
  const parsed = Number(String(value ?? "").replace(/\D/g, ""));
  return Number.isFinite(parsed) ? parsed : Number.MAX_SAFE_INTEGER;
}

function applyFilters() {
  const query = normalize(els.searchInput.value);
  const district = els.districtFilter.value;
  const sort = els.sortSelect.value;

  let result = state.schools.filter((school) => {
    const matchesQuery =
      !query ||
      [school.school, school.district, school.emisCode, school.studentId].some(
        (value) => normalize(value).includes(query),
      );

    const matchesDistrict = !district || school.district === district;
    return matchesQuery && matchesDistrict;
  });

  const sorters = {
    "sn-asc": (a, b) => a.sn - b.sn,
    "school-asc": (a, b) => a.school.localeCompare(b.school),
    "school-desc": (a, b) => b.school.localeCompare(a.school),
    "district-asc": (a, b) => a.district.localeCompare(b.district),
    "emis-asc": (a, b) => numeric(a.emisCode) - numeric(b.emisCode),
    "emis-desc": (a, b) => numeric(b.emisCode) - numeric(a.emisCode),
  };

  result.sort(sorters[sort]);
  state.filtered = result;
  state.page = 1;
  render();
}

function render() {
  const totalPages = Math.max(
    1,
    Math.ceil(state.filtered.length / state.pageSize),
  );
  state.page = Math.min(state.page, totalPages);

  const start = (state.page - 1) * state.pageSize;
  const pageItems = state.filtered.slice(start, start + state.pageSize);

  els.tbody.innerHTML = pageItems
    .map(
      (school) => `
    <tr>
      <td>${school.sn}</td>
      <td class="school-name">${escapeHtml(school.school || "—")}</td>
      <td>${escapeHtml(school.district || "—")}</td>
      <td>${escapeHtml(school.emisCode || "—")}</td>
      <td>${escapeHtml(school.studentId || "—")}</td>
      <td><button class="details-button" data-sn="${school.sn}" type="button">Details</button></td>
    </tr>
  `,
    )
    .join("");

  els.visibleResults.textContent = state.filtered.length.toLocaleString();
  els.pageInfo.textContent = `Page ${state.page} of ${totalPages}`;
  els.prevPage.disabled = state.page <= 1;
  els.nextPage.disabled = state.page >= totalPages;
  els.emptyState.hidden = state.filtered.length !== 0;
  document.querySelector(".table-wrapper").hidden = state.filtered.length === 0;
  document.querySelector(".pagination").hidden = state.filtered.length === 0;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function showDetails(sn) {
  const school = state.schools.find((item) => item.sn === sn);
  if (!school) return;

  document.querySelector("#dialogSchoolName").textContent =
    school.school || "Unnamed school";
  document.querySelector("#dialogDistrict").textContent =
    school.district || "Not provided";
  document.querySelector("#dialogEmis").textContent =
    school.emisCode || "Not provided";
  document.querySelector("#dialogStudentId").textContent =
    school.studentId || "Not provided";
  document.querySelector("#dialogSn").textContent = school.sn;
  els.dialog.showModal();
}

async function init() {
  try {
    const response = await fetch("data/schools.json");
    if (!response.ok) throw new Error("Could not load school data.");
    state.schools = await response.json();

    const districts = [
      ...new Set(state.schools.map((s) => s.district).filter(Boolean)),
    ].sort((a, b) => a.localeCompare(b));

    els.districtFilter.insertAdjacentHTML(
      "beforeend",
      districts
        .map(
          (district) =>
            `<option value="${escapeHtml(district)}">${escapeHtml(district)}</option>`,
        )
        .join(""),
    );

    els.totalSchools.textContent = state.schools.length.toLocaleString();
    els.totalDistricts.textContent = districts.length.toLocaleString();
    state.filtered = [...state.schools];
    render();
  } catch (error) {
    document.querySelector(".directory").innerHTML = `
      <div class="empty-state">
        <h2>Could not load the project data</h2>
        <p>${escapeHtml(error.message)}</p>
        <p>Run the project with the VS Code Live Server extension instead of opening index.html directly.</p>
      </div>
    `;
  }
}

els.searchInput.addEventListener("input", applyFilters);
els.districtFilter.addEventListener("change", applyFilters);
els.sortSelect.addEventListener("change", applyFilters);

els.resetFilters.addEventListener("click", () => {
  els.searchInput.value = "";
  els.districtFilter.value = "";
  els.sortSelect.value = "sn-asc";
  applyFilters();
});

els.prevPage.addEventListener("click", () => {
  state.page -= 1;
  render();
  window.scrollTo({
    top: document.querySelector(".directory").offsetTop - 20,
    behavior: "smooth",
  });
});

els.nextPage.addEventListener("click", () => {
  state.page += 1;
  render();
  window.scrollTo({
    top: document.querySelector(".directory").offsetTop - 20,
    behavior: "smooth",
  });
});

els.tbody.addEventListener("click", (event) => {
  const button = event.target.closest("[data-sn]");
  if (button) showDetails(Number(button.dataset.sn));
});

els.closeDialog.addEventListener("click", () => els.dialog.close());
els.dialog.addEventListener("click", (event) => {
  if (event.target === els.dialog) els.dialog.close();
});

els.themeToggle.addEventListener("click", () => {
  document.body.classList.toggle("dark");
  const isDark = document.body.classList.contains("dark");
  els.themeToggle.textContent = isDark ? "☀️" : "🌙";
  localStorage.setItem("theme", isDark ? "dark" : "light");
});

if (localStorage.getItem("theme") === "dark") {
  document.body.classList.add("dark");
  els.themeToggle.textContent = "☀️";
}

init();
