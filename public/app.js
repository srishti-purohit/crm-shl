const $ = (id) => document.getElementById(id);
let timer;

async function api(url, options = {}) {
  const res = await fetch(url, { headers: { "Content-Type": "application/json" }, ...options });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Something went wrong.");
  return data;
}

async function load() {
  $("message").className = "";
  $("message").textContent = "Loading leads...";
  try {
    const params = new URLSearchParams({ q: $("search").value, status: $("filter").value });
    const [leads, stats] = await Promise.all([api("/api/leads?" + params), api("/api/stats")]);
    $("sTotal").textContent = stats.total;
    $("sNew").textContent = stats.new;
    $("sConv").textContent = stats.converted;
    render(leads);
  } catch (e) {
    $("list").innerHTML = "";
    $("message").className = "error";
    $("message").textContent = e.message + " Please refresh and try again.";
  }
}

function esc(s) {
  const d = document.createElement("div");
  d.textContent = s;
  return d.innerHTML;
}

function render(leads) {
  $("message").textContent = leads.length ? "" : "No leads found. Click “Add lead” to create one.";
  $("list").innerHTML = leads.map((l) => `
    <li class="card lead">
      <div class="who">
        <div class="avatar">${esc(l.name.trim().charAt(0).toUpperCase())}</div>
        <div class="details">
          <strong>${esc(l.name)}</strong>
          <span class="biz">${esc(l.business)}</span>
          <a href="mailto:${esc(l.email)}">${esc(l.email)}</a>
          <small>${esc(l.phone)}</small>
        </div>
      </div>
      <div class="actions">
        <select class="badge ${l.status}" data-status="${l.id}">
          ${["New", "Contacted", "Converted"].map((s) => `<option ${s === l.status ? "selected" : ""}>${s}</option>`).join("")}
        </select>
        <button class="btn" data-edit='${esc(JSON.stringify(l)).replace(/'/g, "&#39;")}'>Edit</button>
        <button class="btn danger" data-del="${l.id}">Delete</button>
      </div>
    </li>`).join("");
}

function openForm(lead = {}) {
  $("formTitle").textContent = lead.id ? "Edit lead" : "Add lead";
  $("id").value = lead.id || "";
  $("name").value = lead.name || "";
  $("email").value = lead.email || "";
  $("phone").value = lead.phone || "";
  $("business").value = lead.business || "";
  $("status").value = lead.status || "New";
  $("formError").textContent = "";
  $("overlay").classList.remove("hidden");
}
const closeForm = () => $("overlay").classList.add("hidden");

$("addBtn").onclick = () => openForm();
$("cancelBtn").onclick = closeForm;
$("overlay").onclick = (e) => { if (e.target === $("overlay")) closeForm(); };

$("form").onsubmit = async (e) => {
  e.preventDefault();
  const id = $("id").value;
  const body = JSON.stringify({
    name: $("name").value, email: $("email").value, phone: $("phone").value,
    business: $("business").value, status: $("status").value,
  });
  try {
    await api(id ? `/api/leads/${id}` : "/api/leads", { method: id ? "PUT" : "POST", body });
    closeForm();
    load();
  } catch (err) {
    $("formError").textContent = err.message;
  }
};

$("list").onclick = async (e) => {
  try {
    if (e.target.dataset.edit) openForm(JSON.parse(e.target.dataset.edit));
    if (e.target.dataset.del && confirm("Delete this lead?")) {
      await api(`/api/leads/${e.target.dataset.del}`, { method: "DELETE" });
      load();
    }
  } catch (err) { alert(err.message); }
};

$("list").onchange = async (e) => {
  if (!e.target.dataset.status) return;
  try {
    await api(`/api/leads/${e.target.dataset.status}`, { method: "PUT", body: JSON.stringify({ status: e.target.value }) });
    load();
  } catch (err) { alert(err.message); }
};

$("search").oninput = () => { clearTimeout(timer); timer = setTimeout(load, 300); };
$("filter").onchange = load;

load();
