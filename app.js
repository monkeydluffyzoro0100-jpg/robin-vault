const DB_KEY = "robinVaultApp";

let DB = JSON.parse(localStorage.getItem(DB_KEY)) || {
  activeType: "anime",
  dark: false,
  library: { anime: [], manga: [] }
};

function saveDB() {
  localStorage.setItem(DB_KEY, JSON.stringify(DB));
}

function switchType(type) {
  DB.activeType = type;

  document.body.classList.remove("anime-mode", "manga-mode");
  document.body.classList.add(type + "-mode");

  animeBtn.classList.toggle("active", type === "anime");
  mangaBtn.classList.toggle("active", type === "manga");

  saveDB();
  render();
}

darkToggle.onclick = function() {
  DB.dark = !DB.dark;
  document.body.classList.toggle("dark-mode", DB.dark);
  saveDB();
};

saveEntry.onclick = function() {
  const title = titleInput.value;
  const genres = genreInput.value;
  const total = Number(totalInput.value);
  const status = statusInput.value;
  const file = posterInput.files[0];

  if (!file || !title || !total) {
    alert("Fill all fields");
    return;
  }

  const reader = new FileReader();
  reader.onload = function(e) {
    DB.library[DB.activeType].push({
      id: Date.now(),
      title,
      genres,
      status,
      poster: e.target.result,
      progress: {
        current: status === "completed" ? total : 0,
        total
      }
    });

    saveDB();
    render();
  };

  reader.readAsDataURL(file);
  modal.classList.add("hidden");
};

function deleteEntry(id) {
  DB.library[DB.activeType] =
    DB.library[DB.activeType].filter(e => e.id !== id);
  saveDB();
  render();
}

function updateProgress(id, value) {
  const item = DB.library[DB.activeType].find(e => e.id === id);
  if (!item) return;

  item.progress.current = Math.min(value, item.progress.total);

  if (item.progress.current >= item.progress.total) {
    item.status = "completed";
  }

  saveDB();
  render();
}

function moveStatus(id, status) {
  const item = DB.library[DB.activeType].find(e => e.id === id);
  if (!item) return;

  item.status = status;

  if (status === "completed") {
    item.progress.current = item.progress.total;
  }

  saveDB();
  render();
}

function createCard(entry) {
  const percent =
    Math.floor((entry.progress.current / entry.progress.total) * 100);

  const card = document.createElement("div");
  card.className = "card";

  card.innerHTML = `
    <img src="${entry.poster}">
    <div class="card-info">
      <h3>${entry.title}</h3>
      <p>${entry.genres}</p>
      <p>Status: ${entry.status}</p>
      <p>${entry.progress.current}/${entry.progress.total} (${percent}%)</p>

      <div class="progress-bar">
        <div class="progress-fill" style="width:${percent}%"></div>
      </div>

      <input type="number" value="${entry.progress.current}"
        onchange="updateProgress(${entry.id}, Number(this.value))">

      <button onclick="updateProgress(${entry.id}, ${entry.progress.current + 1})">+1</button>

      <select onchange="moveStatus(${entry.id}, this.value)">
        <option value="planned" ${entry.status==="planned"?"selected":""}>Planned</option>
        <option value="watching" ${entry.status==="watching"?"selected":""}>Watching</option>
        <option value="completed" ${entry.status==="completed"?"selected":""}>Completed</option>
        <option value="dropped" ${entry.status==="dropped"?"selected":""}>Dropped</option>
      </select>

      <button onclick="deleteEntry(${entry.id})">Delete</button>
    </div>
  `;

  return card;
}

function render() {
  const vault = document.getElementById("vault");
  const lists = document.getElementById("lists");
  const stats = document.getElementById("stats");

  vault.innerHTML = "";
  lists.innerHTML = "";
  stats.innerHTML = "";

  let data = DB.library[DB.activeType];

  const search = searchInput.value.toLowerCase();
  if (search) {
    data = data.filter(e =>
      e.title.toLowerCase().includes(search) ||
      e.genres.toLowerCase().includes(search)
    );
  }

  const sort = sortSelect.value;
  if (sort === "az") data.sort((a,b)=>a.title.localeCompare(b.title));
  if (sort === "progress")
    data.sort((a,b)=>
      (b.progress.current/b.progress.total) -
      (a.progress.current/a.progress.total)
    );

  data.forEach(e => vault.appendChild(createCard(e)));

  stats.innerHTML = `
    <h3>Stats</h3>
    <p>Total: ${data.length}</p>
    <p>Completed: ${data.filter(e=>e.status==="completed").length}</p>
  `;
}

document.querySelectorAll(".nav-btn").forEach(btn=>{
  btn.onclick = ()=>{
    document.querySelectorAll(".nav-btn").forEach(b=>b.classList.remove("active"));
    btn.classList.add("active");

    document.querySelectorAll(".section").forEach(s=>s.classList.remove("active"));
    document.getElementById(btn.dataset.section).classList.add("active");
  };
});

animeBtn.onclick = ()=>switchType("anime");
mangaBtn.onclick = ()=>switchType("manga");
searchInput.oninput = render;
sortSelect.onchange = render;
addBtn.onclick = ()=>modal.classList.remove("hidden");
closeModal.onclick = ()=>modal.classList.add("hidden");

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("service-worker.js");
}

switchType(DB.activeType);
if (DB.dark) document.body.classList.add("dark-mode");
render();
