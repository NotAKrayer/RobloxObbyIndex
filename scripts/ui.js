const state = {
  towers: [],
  diffFilters: new Map(),
  qualityFilters: new Map(),
  tagFilters: new Map(),
  typeFilters: new Map(),
  tierFilters: new Map(),
  authorFilters: new Map(),
  gameFilters: new Map(),
  sort: "difficulty",
  dir: "desc",
  selected: null,
  search: "",
  allTags: [],
  allTypes: [],
  allAuthors: [],
  allGames: [],
  authorSearch: "",
  gameSearch: "",
  tagSearch: "",
  typeSearch: "",
  minDiff: null,
  hideAboveLiteral: true
};

function splitAuthors(authorStr){
  if (!authorStr) return [];
  return authorStr.split(",").map(s => s.trim()).filter(Boolean);
}

function splitLocations(locationStr){
  if (!locationStr) return [];
  return locationStr.split(";").map(s => s.trim()).filter(Boolean);
}
function baseGameName(locEntry){
  const idx = locEntry.indexOf(",");
  return (idx === -1 ? locEntry : locEntry.slice(0, idx)).trim();
}
function splitBaseGames(locationStr){
  const set = new Set();
  splitLocations(locationStr).forEach(l => { const b = baseGameName(l); if (b) set.add(b); });
  return Array.from(set);
}

function cycleFilterState(map, key){
  const cur = map.get(key);
  let next;
  if (cur == null) next = "include";
  else if (cur === "include") next = "exclude";
  else next = null;
  if (next == null) map.delete(key);
  else map.set(key, next);
  return next;
}



const listEl = document.getElementById("list");
const infoEl = document.getElementById("info");

const diffMenu = document.getElementById("diffMenu");
const diffBtn = document.getElementById("diffBtn");
const diffDropdown = document.getElementById("diffDropdown");
const diffKinds = document.getElementById("diffKinds");
const diffEtohPanel = document.getElementById("diffEtohPanel");
const diffTierPanel = document.getElementById("diffTierPanel");
const diffJumpPanel = document.getElementById("diffJumpPanel");

const qualityMenu = document.getElementById("qualityMenu");
const qualityBtn = document.getElementById("qualityBtn");
const qualityDropdown = document.getElementById("qualityDropdown");

const tagMenu = document.getElementById("tagMenu");
const tagBtn = document.getElementById("tagBtn");
const tagDropdown = document.getElementById("tagDropdown");
const tagList = document.getElementById("tagList");
const tagSearchInput = document.getElementById("tagSearch");

const typeMenu = document.getElementById("typeMenu");
const typeBtn = document.getElementById("typeBtn");
const typeDropdown = document.getElementById("typeDropdown");
const typeList = document.getElementById("typeList");
const typeSearchInput = document.getElementById("typeSearch");

const authorMenu = document.getElementById("authorMenu");
const authorBtn = document.getElementById("authorBtn");
const authorDropdown = document.getElementById("authorDropdown");
const authorList = document.getElementById("authorList");
const authorSearchInput = document.getElementById("authorSearch");

const gameMenu = document.getElementById("gameMenu");
const gameBtn = document.getElementById("gameBtn");
const gameDropdown = document.getElementById("gameDropdown");
const gameList = document.getElementById("gameList");
const gameSearchInput = document.getElementById("gameSearch");

function buildTristateOption(container, map, key, labelText, onChange){
  const notify = onChange || (() => { updateBtnLabels(); renderList(); });
  const label = document.createElement("label");
  const swatch = document.createElement("span");
  swatch.className = "tristate";
  const curState = map.get(key);
  if (curState === "include") { label.classList.add("state-include"); swatch.classList.add("state-include"); }
  if (curState === "exclude") { label.classList.add("state-exclude"); swatch.classList.add("state-exclude"); }
  label.onclick = (e) => {
    e.preventDefault();
    const next = cycleFilterState(map, key);
    label.classList.remove("state-include", "state-exclude");
    swatch.classList.remove("state-include", "state-exclude");
    if (next === "include") { label.classList.add("state-include"); swatch.classList.add("state-include"); }
    if (next === "exclude") { label.classList.add("state-exclude"); swatch.classList.add("state-exclude"); }
    notify();
  };
  label.appendChild(swatch);
  label.appendChild(document.createTextNode(" " + labelText));
  container.appendChild(label);
  return label;
}

const TIER_BANDS = Array.from({length:26}, (_, i) => String(i)).concat(["25+"]);
const diffSelectAllBtns = [];

function buildDiffOptions(container, map, entries){
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "select-all-btn";
  btn.textContent = "Select All";
  container.appendChild(btn);
  const opts = entries.map(([key, text]) => ({ key, el: buildTristateOption(container, map, key, text) }));
  diffSelectAllBtns.push({ btn, map, opts });
  btn.onclick = (e) => {
    e.stopPropagation();
    const deselect = opts.length > 0 && opts.every(o => map.get(o.key) === "include");
    opts.forEach(o => {
      const sw = o.el.querySelector(".tristate");
      o.el.classList.remove("state-include", "state-exclude");
      sw.classList.remove("state-include", "state-exclude");
      if (deselect) map.delete(o.key);
      else {
        map.set(o.key, "include");
        o.el.classList.add("state-include");
        sw.classList.add("state-include");
      }
    });
    updateBtnLabels();
    renderList();
  };
}

function syncSelectAllBtns(){
  diffSelectAllBtns.forEach(({ btn, map, opts }) => {
    const all = opts.length > 0 && opts.every(o => map.get(o.key) === "include");
    btn.textContent = all ? "Deselect All" : "Select All";
  });
}

buildDiffOptions(diffEtohPanel, state.diffFilters, DIFFS.map((d, i) => [i, d]).concat([[UNKNOWN, "Unknown"]]));

QUALITIES.forEach(q => {
  buildTristateOption(qualityMenu, state.qualityFilters, q, q);
});
(function addQualityUnknownFilterOption(){
  buildTristateOption(qualityMenu, state.qualityFilters, "N/A", "N/A");
})();

function renderTagList(){
  tagList.innerHTML = "";
  const q = state.tagSearch.toLowerCase();
  const names = q ? state.allTags.filter(t => t.toLowerCase().includes(q)) : state.allTags;
  if (!names.length) {
    const empty = document.createElement("div");
    empty.className = "muted";
    empty.style.padding = "4px 6px";
    empty.textContent = "No tags found";
    tagList.appendChild(empty);
    return;
  }
  names.forEach(tag => {
    buildTristateOption(tagList, state.tagFilters, tag, tag);
  });
}

function buildTagMenu(){
  renderTagList();
}

tagSearchInput.addEventListener("click", e => e.stopPropagation());
tagSearchInput.addEventListener("input", e => {
  state.tagSearch = e.target.value;
  renderTagList();
});

function renderTypeList(){
  typeList.innerHTML = "";
  const q = state.typeSearch.toLowerCase();
  const names = q ? state.allTypes.filter(t => t.toLowerCase().includes(q)) : state.allTypes;
  if (!names.length) {
    const empty = document.createElement("div");
    empty.className = "muted";
    empty.style.padding = "4px 6px";
    empty.textContent = "No types found";
    typeList.appendChild(empty);
    return;
  }
  names.forEach(type => {
    buildTristateOption(typeList, state.typeFilters, type, type);
  });
}

function buildTypeMenu(){
  renderTypeList();
}

typeSearchInput.addEventListener("click", e => e.stopPropagation());
typeSearchInput.addEventListener("input", e => {
  state.typeSearch = e.target.value;
  renderTypeList();
});

function computeAllAuthors(){
  const set = new Set();
  state.towers.forEach(t => splitAuthors(t.author).forEach(a => set.add(a)));
  return Array.from(set).sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));
}

function buildAuthorMenu(){
  state.allAuthors = computeAllAuthors();
  renderAuthorList();
}

function renderAuthorList(){
  authorList.innerHTML = "";
  const q = state.authorSearch.toLowerCase();
  const names = q ? state.allAuthors.filter(a => a.toLowerCase().includes(q)) : state.allAuthors;
  if (!names.length) {
    const empty = document.createElement("div");
    empty.className = "muted";
    empty.style.padding = "4px 6px";
    empty.textContent = "No authors found";
    authorList.appendChild(empty);
    return;
  }
  names.forEach(name => {
    buildTristateOption(authorList, state.authorFilters, name, name);
  });
}

authorSearchInput.addEventListener("click", e => e.stopPropagation());
authorSearchInput.addEventListener("input", e => {
  state.authorSearch = e.target.value;
  renderAuthorList();
});

function computeAllGames(){
  const set = new Set();
  state.towers.forEach(t => splitBaseGames(t.location).forEach(g => set.add(g)));
  return Array.from(set).sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));
}

function buildGameMenu(){
  state.allGames = computeAllGames();
  renderGameList();
}

function renderGameList(){
  gameList.innerHTML = "";
  const q = state.gameSearch.toLowerCase();
  const names = q ? state.allGames.filter(g => g.toLowerCase().includes(q)) : state.allGames;
  if (!names.length) {
    const empty = document.createElement("div");
    empty.className = "muted";
    empty.style.padding = "4px 6px";
    empty.textContent = "No games found";
    gameList.appendChild(empty);
    return;
  }
  names.forEach(name => {
    buildTristateOption(gameList, state.gameFilters, name, name);
  });
}

gameSearchInput.addEventListener("click", e => e.stopPropagation());
gameSearchInput.addEventListener("input", e => {
  state.gameSearch = e.target.value;
  renderGameList();
});

buildDiffOptions(diffTierPanel, state.tierFilters, TIER_BANDS.map(band => [band, "Tier " + band]));

function setDiffKind(kind){
  diffKinds.querySelectorAll("button").forEach(b => b.classList.toggle("shown", b.dataset.kind === kind));
  diffEtohPanel.style.display = kind === "etoh" ? "" : "none";
  diffTierPanel.style.display = kind === "tier" ? "" : "none";
  diffJumpPanel.style.display = kind === "jump" ? "" : "none";
}
diffKinds.querySelectorAll("button").forEach(b => {
  b.onclick = (e) => {
    e.stopPropagation();
    setDiffKind(b.dataset.kind);
  };
});

[[diffBtn, diffMenu, diffDropdown],[qualityBtn, qualityMenu, qualityDropdown],[tagBtn, tagMenu, tagDropdown],[typeBtn, typeMenu, typeDropdown],[authorBtn, authorMenu, authorDropdown],[gameBtn, gameMenu, gameDropdown]].forEach(([btn, menu, dd]) => {
  btn.onclick = (e) => {
    e.stopPropagation();
    const wasOpen = menu.classList.contains("open");
    [diffMenu, qualityMenu, tagMenu, typeMenu, authorMenu, gameMenu].forEach(m => m.classList.remove("open"));
    if (!wasOpen) {
      menu.classList.add("open");
      if (menu === tagMenu) tagSearchInput.focus();
      if (menu === typeMenu) typeSearchInput.focus();
      if (menu === authorMenu) authorSearchInput.focus();
      if (menu === gameMenu) gameSearchInput.focus();
    }
  };
});
document.addEventListener("click", (e) => {
  if (!diffDropdown.contains(e.target)) diffMenu.classList.remove("open");
  if (!qualityDropdown.contains(e.target)) qualityMenu.classList.remove("open");
  if (!tagDropdown.contains(e.target)) tagMenu.classList.remove("open");
  if (!typeDropdown.contains(e.target)) typeMenu.classList.remove("open");
  if (!authorDropdown.contains(e.target)) authorMenu.classList.remove("open");
  if (!gameDropdown.contains(e.target)) gameMenu.classList.remove("open");
});

function filterBtnLabel(base, map){
  if (!map.size) return base + " ▾";
  let inc = 0, exc = 0;
  map.forEach(v => v === "exclude" ? exc++ : inc++);
  const parts = [];
  if (inc) parts.push(inc + "+");
  if (exc) parts.push(exc + "-");
  return base + " (" + parts.join(" ") + ") ▾";
}

function diffFilterBtnLabel(){
  let inc = 0, exc = 0;
  [state.diffFilters, state.tierFilters].forEach(m => m.forEach(v => v === "exclude" ? exc++ : inc++));
  const parts = [];
  if (inc) parts.push(inc + "+");
  if (exc) parts.push(exc + "-");
  if (state.minDiff != null) parts.push("Jump ≥ " + state.minDiff);
  return "Difficulty" + (parts.length ? " (" + parts.join(" ") + ")" : "") + " ▾";
}

function updateBtnLabels(){
  diffBtn.textContent = diffFilterBtnLabel();
  qualityBtn.textContent = filterBtnLabel("Quality", state.qualityFilters);
  tagBtn.textContent = filterBtnLabel("Tags", state.tagFilters);
  typeBtn.textContent = filterBtnLabel("Type", state.typeFilters);
  authorBtn.textContent = filterBtnLabel("Authors", state.authorFilters);
  gameBtn.textContent = filterBtnLabel("Game", state.gameFilters);
  syncSelectAllBtns();
}

document.getElementById("clear").onclick = () => {
  state.diffFilters.clear();
  state.qualityFilters.clear();
  state.tagFilters.clear();
  state.typeFilters.clear();
  state.tierFilters.clear();
  state.authorFilters.clear();
  state.gameFilters.clear();
  state.authorSearch = "";
  state.gameSearch = "";
  state.tagSearch = "";
  state.typeSearch = "";
  state.minDiff = null;
  authorSearchInput.value = "";
  gameSearchInput.value = "";
  tagSearchInput.value = "";
  typeSearchInput.value = "";
  renderTagList();
  renderTypeList();
  renderAuthorList();
  renderGameList();
  if (minDiffInput) minDiffInput.value = "";
  setDiffKind("etoh");
  [diffMenu, qualityMenu, tagMenu, typeMenu, authorMenu, gameMenu].forEach(menu => {
    menu.querySelectorAll("label").forEach(label => {
      label.classList.remove("state-include", "state-exclude");
      const sw = label.querySelector(".tristate");
      if (sw) sw.classList.remove("state-include", "state-exclude");
    });
  });
  updateBtnLabels();
  renderList();
};
document.getElementById("sort").onchange = e => { state.sort = e.target.value; renderList(); };
document.getElementById("search").oninput = e => { state.search = e.target.value.trim().toLowerCase(); renderList(); };

const minDiffInput = document.getElementById("minDiff");
if (minDiffInput) {
  minDiffInput.oninput = e => {
    const v = parseFloat(e.target.value.replace(",", "."));
    state.minDiff = isNaN(v) ? null : v;
    updateBtnLabels();
    renderList();
  };
}

const dirBtn = document.getElementById("dir");
dirBtn.onclick = () => {
  state.dir = state.dir === "asc" ? "desc" : "asc";
  dirBtn.textContent = state.dir === "asc" ? "▲ Low → High" : "▼ High → Low";
  renderList();
};

const siteInfoModalOverlay = document.getElementById("siteInfoModalOverlay");
const siteInfoModalBody = document.getElementById("siteInfoModalBody");
document.getElementById("siteInfoBtn").onclick = () => {
  siteInfoModalBody.innerHTML = `
    <div class="site-info">
      <img src="assets/logo.png" class="site-info-logo" alt="Roblox Obby Index logo">
      <div class="site-info-title">
        <span class="c1">Roblox</span> <span class="c2">Obby</span> <span class="c3">Index</span>
      </div>
      <p class="site-info-desc">Roblox Obby Index is a quick and convenient list of all obbies in Roblox, including towers, tiered obbies, jumps, and so on.</p>
      <div class="site-info-credits">
        <div><span>Inspiration</span><b>SCLP</b></div>
        <div><span>Owner &amp; developer</span><b class="role-owner">KirillLegenda (KirillMatter)</b></div>
        <div><span>List Manager</span><b class="role-manager">ddlghl, Fizss45, cynic_l, Normal_Fanftc</b></div>
      </div>
      <div class="site-info-actions">
        <button onclick="window.open('https://discord.gg/D8PVcPR4Uj', '_blank')" class="discord-btn">Our Discord</button>
      </div>
    </div>
  `;
  siteInfoModalOverlay.classList.add("open");
};
document.getElementById("siteInfoModalClose").onclick = () => siteInfoModalOverlay.classList.remove("open");
siteInfoModalOverlay.addEventListener("click", (e) => { if (e.target === siteInfoModalOverlay) siteInfoModalOverlay.classList.remove("open"); });

const hideHardBtn = document.getElementById("hideHardBtn");
if (hideHardBtn) {
  hideHardBtn.onclick = () => {
    state.hideAboveLiteral = !state.hideAboveLiteral;
    hideHardBtn.classList.toggle("on", state.hideAboveLiteral);
    hideHardBtn.setAttribute("aria-pressed", String(state.hideAboveLiteral));
    if (typeof renderList === "function") renderList();
  };
}
