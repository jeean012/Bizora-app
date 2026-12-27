const SUPABASE_URL = window.BIZORA_CONFIG?.SUPABASE_URL || "https://YOUR-PROJECT.supabase.co";
const SUPABASE_ANON_KEY = window.BIZORA_CONFIG?.SUPABASE_ANON_KEY || "YOUR-ANON-PUBLIC-KEY";
const WORLD = window.BIZORA_LOCATIONS || {};

const demoMode = SUPABASE_URL.includes("YOUR-PROJECT") || SUPABASE_ANON_KEY.includes("YOUR-ANON");
let sb = null;
try {
  if (!demoMode && window.supabase?.createClient) sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
} catch (error) {
  console.warn("Supabase could not be initialized:", error);
}
if (!sb) sb = createDemoClient();
const CATS = ["Food", "Beauty", "Tech", "Fashion", "Services", "Health", "Events"];
const VIEWS = ["home", "discover", "biz", "saved", "account"];
const $ = id => document.getElementById(id);
const esc = t => String(t ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const digits = s => String(s || "").replace(/\D/g, "");
let user = null, profile = null, cat = "", saved = new Set(), cur = "home";
const cache = {};

const demoBusinesses = [
  { id:"demo-1", name:"Kampala Kitchen", category:"Food", country:"Uganda", city:"Kampala", phone:"256700000001", website:"", hours:"Mon-Sat 8am-9pm", description:"Fresh local meals, catering, and doorstep delivery for homes and events.", rating:4.8, review_count:24, promoted:true, verified:true, created_at:"2026-12-12", owner_id:"demo-owner" },
  { id:"demo-2", name:"Glow Studio", category:"Beauty", country:"Uganda", city:"Entebbe", phone:"256700000002", website:"", hours:"Mon-Sat 9am-7pm", description:"Hair, makeup, skincare consultations, and bridal beauty services.", rating:4.7, review_count:18, promoted:false, verified:true, created_at:"2026-12-10", owner_id:"demo-owner" },
  { id:"demo-3", name:"Nairobi Webworks", category:"Tech", country:"Kenya", city:"Nairobi", phone:"254700000003", website:"", hours:"Mon-Fri 8am-5pm", description:"Websites, software, IT support, and digital tools for growing businesses.", rating:4.9, review_count:31, promoted:true, verified:true, created_at:"2026-12-08", owner_id:"demo-owner" },
  { id:"demo-4", name:"Lagos Fresh Market", category:"Food", country:"Nigeria", city:"Lagos", phone:"234700000004", website:"", hours:"Daily 7am-8pm", description:"Farm-fresh produce, pantry essentials, and weekly grocery deliveries.", rating:4.6, review_count:12, promoted:false, verified:false, created_at:"2026-12-05", owner_id:"demo-owner" },
  { id:"demo-5", name:"Accra Stitch", category:"Fashion", country:"Ghana", city:"Accra", phone:"233700000005", website:"", hours:"Mon-Sat 9am-6pm", description:"Custom African fashion, alterations, and modern ready-to-wear.", rating:4.8, review_count:15, promoted:false, verified:true, created_at:"2026-12-03", owner_id:"demo-owner" },
  { id:"demo-6", name:"BrightCare Clinic", category:"Health", country:"Rwanda", city:"Kigali", phone:"250700000006", website:"", hours:"Mon-Sat 7am-8pm", description:"General consultations, family healthcare, and wellness services.", rating:4.5, review_count:9, promoted:false, verified:true, created_at:"2026-12-01", owner_id:"demo-owner" }
];

function createDemoClient() {
  const makeQuery = table => {
    let operation = "select";
    const filters = [];
    let orderConfig = null;
    let limitCount = null;
    let searchTerms = [];
    const query = {
      select: () => query,
      eq: (field, value) => { filters.push([field, value]); return query; },
      gt: (field, value) => { filters.push([field, value, "gt"]); return query; },
      or: expression => { searchTerms = String(expression).match(/%([^%]+)%/g)?.map(x => x.slice(1,-1).toLowerCase()) || []; return query; },
      in: (field, values) => { filters.push([field, values, "in"]); return query; },
      order: (field, options = {}) => { orderConfig = { field, options }; return query; },
      limit: value => { limitCount = value; return query; },
      single: () => Promise.resolve({data:getRows()[0] || null,error:null}),
      insert: row => { operation = "insert"; if (table === "businesses") demoBusinesses.push({ ...row, id:"demo-" + Date.now(), rating:0, review_count:0, promoted:false, verified:false, created_at:new Date().toISOString(), owner_id:"demo-owner" }); return Promise.resolve({data:null,error:null}); },
      update: row => { operation = "update"; if (table === "businesses") { const idFilter = filters.find(([field]) => field === "id"); if (idFilter) { const index = demoBusinesses.findIndex(item => item.id === idFilter[1]); if (index >= 0) demoBusinesses[index] = { ...demoBusinesses[index], ...row }; } } return Promise.resolve({data:null,error:null}); },
      upsert: row => { operation = "upsert"; return Promise.resolve({data:null,error:null}); },
      delete: () => { operation = "delete"; if (table === "businesses") { const idFilter = filters.find(([field]) => field === "id"); if (idFilter) { const index = demoBusinesses.findIndex(item => item.id === idFilter[1]); if (index >= 0) demoBusinesses.splice(index, 1); } } return Promise.resolve({data:null,error:null}); },
      then(resolve, reject) { try { return Promise.resolve({data:getRows(),error:null}).then(resolve,reject); } catch (error) { reject(error); } }
    };
    function getRows() {
      let rows = table === "business_list" || table === "businesses" ? demoBusinesses.slice() : [];
      filters.forEach(([field,value,kind]) => {
        if (kind === "in") rows = rows.filter(row => value.includes(row[field]));
        else if (kind === "gt") rows = rows.filter(row => Number(row[field]) > Number(value));
        else rows = rows.filter(row => row[field] === value);
      });
      if (searchTerms.length) {
        rows = rows.filter(row => searchTerms.some(term => [row.name,row.description,row.category,row.city,row.country].some(value => String(value || "").toLowerCase().includes(term))));
      }
      if (orderConfig) rows.sort((a,b) => {
        const av=a[orderConfig.field], bv=b[orderConfig.field];
        return (orderConfig.options.ascending === false ? 0 : 1) * (bv > av ? 1 : av > bv ? -1 : 0);
      });
      if (limitCount) rows = rows.slice(0, limitCount);
      return rows;
    }
    return query;
  };
  const demoUser = { id:"demo-owner", email:"demo@bizora.local" };
  return {
    auth: {
      getSession: async () => ({data:{session:JSON.parse(localStorage.getItem("bizora-demo-session") || "null")}}),
      signInWithPassword: async ({email}) => { const session={user:{...demoUser,email}}; localStorage.setItem("bizora-demo-session",JSON.stringify(session)); return {data:{session},error:null}; },
      signUp: async ({email}) => { const session={user:{...demoUser,email}}; localStorage.setItem("bizora-demo-session",JSON.stringify(session)); return {data:{session},error:null}; },
      signOut: async () => { localStorage.removeItem("bizora-demo-session"); return {error:null}; },
      signInWithOAuth: async () => ({error:{message:"Google sign-in needs Supabase configuration."}}),
      onAuthStateChange: () => {}
    },
    storage:{from:()=>({upload:async()=>({error:{message:"Photo upload needs Supabase configuration."}}),getPublicUrl:()=>({data:{publicUrl:""}})})},
    from: makeQuery
  };
}

function toast(m) { const t = $("toast"); t.textContent = m; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), 3800); }
function opts(el, items, first) { el.innerHTML = (first !== undefined ? `<option value="">${first}</option>` : "") + items.map(x => `<option>${esc(x)}</option>`).join(""); }
function datalist(el, country) { el.innerHTML = (WORLD[country] || []).map(c => `<option value="${esc(c)}">`).join(""); }
document.addEventListener("click", e => {
  if (e.target.matches("[data-close]")) e.target.closest("dialog").close();
  if (e.target.matches("[data-auth]")) openAuth("in");
  const c = e.target.closest(".card"); if (c) openBiz(c.dataset.id);
});

/* ---------- navigation ---------- */
const go = v => { location.hash = "#/" + v; };
function route() { const h = location.hash.slice(2); show(VIEWS.includes(h) ? h : "home"); }
function show(v) {
  cur = v;
  VIEWS.forEach(x => {
    $("v-" + x).hidden = x !== v;
    const a = document.querySelector(`#tabs [data-v="${x}"]`);
    x === v ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
  });
  const sec = $("v-" + v);
  if (sec.hasAttribute("data-auth")) { sec.querySelector(".gate").hidden = !!user; sec.querySelector(".gated").hidden = !user; }
  window.scrollTo(0, 0); refresh();
}
function refresh() {
  if (cur === "home") loadHome();
  if (cur === "discover") load();
  if (user && cur === "biz") showMine();
  if (user && cur === "saved") loadSaved();
  if (user && cur === "account") { fillProfile(); acctList(); }
}
window.addEventListener("hashchange", route);

/* ---------- setup ---------- */
const countries = Object.keys(WORLD).sort();
opts($("country"), countries, "Worldwide"); opts($("lcountry"), countries); opts($("pcountry"), countries, "Select country"); opts($("lcat"), CATS);
$("country").onchange = () => { opts($("city"), (WORLD[$("country").value] || []).slice().sort(), "All cities"); load(); };
$("lcountry").onchange = () => datalist($("cl"), $("lcountry").value);
$("pcountry").onchange = () => datalist($("pcl"), $("pcountry").value);
function chips() {
  const h = ["All", ...CATS].map(c => `<button class="chip" aria-pressed="${(c === "All" && !cat) || c === cat}">${c}</button>`).join("");
  $("chips").innerHTML = h; $("hchips").innerHTML = h;
}
const pick = e => { const b = e.target.closest(".chip"); if (!b) return; cat = b.textContent === "All" ? "" : b.textContent; chips(); cur === "discover" ? load() : go("discover"); };
$("chips").onclick = pick; $("hchips").onclick = pick;
document.querySelectorAll(".hero-spotlight [data-category]").forEach(link => {
  link.onclick = e => { e.preventDefault(); cat = link.dataset.category; chips(); go("discover"); };
});
["city", "fv", "so"].forEach(i => $(i).addEventListener("change", load));
let tm; $("q").addEventListener("input", () => { clearTimeout(tm); tm = setTimeout(load, 300); });
$("hform").onsubmit = e => { e.preventDefault(); $("q").value = $("hq").value; go("discover"); };
$("profileBtn").onclick = () => go("account");
$("themeQuick").onclick = () => { go("account"); setTimeout(() => $("appearance")?.scrollIntoView({ behavior:"smooth", block:"start" }), 80); };
$("homeCta").onclick = () => (user ? editListing(null) : need("list your business"));

/* ---------- appearance ---------- */
const themeKey = "bizora-theme";
const accentKey = "bizora-accent";

function applyAppearance() {
  let mode = localStorage.getItem(themeKey) || "system";
  if (!["light", "dark", "system"].includes(mode)) mode = "system";
  const accent = localStorage.getItem(accentKey) || "gold";
  const resolved = mode === "system" ? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : mode;
  document.documentElement.dataset.theme = resolved;
  document.documentElement.dataset.accent = accent;
  document.querySelectorAll("[data-theme-option]").forEach(button => {
    const selected = button.dataset.themeOption === mode;
    button.setAttribute("aria-checked", String(selected));
  });
  document.querySelectorAll("[data-accent]").forEach(button => {
    button.setAttribute("aria-checked", String(button.dataset.accent === accent));
  });
}

function setAppearance(mode, accent) {
  if (mode) localStorage.setItem(themeKey, mode);
  if (accent) localStorage.setItem(accentKey, accent);
  applyAppearance();
  toast("Appearance updated.");
}

document.querySelectorAll("[data-theme-option]").forEach(button => {
  button.onclick = () => setAppearance(button.dataset.themeOption, null);
});
document.querySelectorAll("[data-accent]").forEach(button => {
  button.onclick = () => setAppearance(null, button.dataset.accent);
});
matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", applyAppearance);
applyAppearance();

/* ---------- businesses ---------- */
function cardsHtml(rows, empty) {
  rows.forEach(b => (cache[b.id] = b));
  return rows.length ? rows.map(b => `<button class="card${b.promoted ? " feat" : ""}" data-id="${b.id}">
    <div class="card-photo">${b.image_url ? `<img src="${esc(b.image_url)}" alt="${esc(b.name)}">` : `<span aria-hidden="true">${esc((b.name || "?")[0])}</span>`}</div>
    <div class="row"><div class="av">${esc(b.name[0])}</div><div><strong>${esc(b.name)}</strong><div class="meta">${esc(b.category)} · ${esc(b.city)}, ${esc(b.country)}</div></div></div>
    <div class="meta">${esc((b.description || "").slice(0, 110))}</div>
    <div class="row">${b.review_count ? `<span class="star">★ ${Number(b.rating).toFixed(1)}</span><span class="meta">(${b.review_count})</span>` : `<span class="meta">No reviews yet</span>`}
    ${b.verified ? '<span class="tag ok">Verified</span>' : ""}${b.promoted ? '<span class="tag ad">Promoted</span>' : ""}</div></button>`).join("")
    : `<div class="empty">${empty}</div>`;
}
async function load() {
  let q = sb.from("business_list").select("*");
  const t = $("q").value.trim().replace(/[%,()*]/g, " ");
  if (t) q = q.or(`name.ilike.%${t}%,description.ilike.%${t}%,category.ilike.%${t}%,city.ilike.%${t}%`);
  if (cat) q = q.eq("category", cat);
  if ($("country").value) q = q.eq("country", $("country").value);
  if ($("city").value) q = q.eq("city", $("city").value);
  if ($("fv").checked) q = q.eq("verified", true);
  const so = $("so").value;
  q = so === "rt" ? q.order("rating", { ascending: false }) : so === "nw" ? q.order("created_at", { ascending: false })
    : q.order("promoted", { ascending: false }).order("rating", { ascending: false });
  const { data, error } = await q.limit(60);
  if (error) { toast("Could not load businesses: " + error.message); return; }
  $("count").textContent = `${data.length} business${data.length === 1 ? "" : "es"}`;
  $("grid").innerHTML = cardsHtml(data, "No matches. Try a different word, or list the first business here.");
}
async function loadHome() {
  const base = () => sb.from("business_list").select("*").limit(6);
  const [a, b, c, w] = await Promise.all([
    base().eq("promoted", true).order("rating", { ascending: false }),
    base().gt("review_count", 0).order("rating", { ascending: false }),
    base().order("created_at", { ascending: false }),
    sb.from("business_list").select("*").order("promoted", { ascending: false }).order("rating", { ascending: false }).limit(300)]);
  $("rPromo").innerHTML = cardsHtml(a.data || [], "No promoted businesses yet.");
  $("rTop").innerHTML = cardsHtml(b.data || [], "Reviews will appear here as customers rate businesses.");
  $("rNew").innerHTML = cardsHtml(c.data || [], "No businesses yet. Be the first to list one.");
  const by = {}; (w.data || []).forEach(x => (by[x.country] = by[x.country] || []).push(x));
  const cs = Object.keys(by).sort((p, q) => by[q].length - by[p].length || p.localeCompare(q));
  $("wpills").innerHTML = cs.map(k => `<button class="chip" data-c="${esc(k)}">${esc(k)}<b>${by[k].length}</b></button>`).join("");
  $("rWorld").innerHTML = cardsHtml(cs.slice(0, 12).map(k => by[k][0]), "No businesses yet. Be the first to list one.");
  $("wcount").textContent = cs.length ? `${cs.length} countr${cs.length === 1 ? "y" : "ies"} · ${(w.data || []).length} businesses` : "";
}
async function loadSaved() {
  if (!saved.size) { $("savedGrid").innerHTML = cardsHtml([], "Nothing saved yet. Open a business and tap Save."); return; }
  const { data } = await sb.from("business_list").select("*").in("id", [...saved]);
  $("savedGrid").innerHTML = cardsHtml(data || [], "Nothing saved yet.");
}

async function openBiz(id) {
  const b = cache[id] || (await sb.from("business_list").select("*").eq("id", id).single()).data;
  if (!b) return;
  const { data: rv } = await sb.from("reviews").select("rating,comment,user_id").eq("business_id", id).order("created_at", { ascending: false });
  const reviewerIds = [...new Set((rv || []).map(review => review.user_id))];
  const reviewerProfiles = reviewerIds.length
    ? (await sb.from("profile_public").select("id,full_name").in("id", reviewerIds)).data || []
    : [];
  const reviewerNames = new Map(reviewerProfiles.map(reviewer => [reviewer.id, reviewer.full_name]));
  const mine = user && b.owner_id === user.id, on = saved.has(id), wa = digits(b.phone), d = $("dBiz");
  d.innerHTML = `<div class="dlg"><div class="biz-cover">${b.image_url ? `<img src="${esc(b.image_url)}" alt="${esc(b.name)}">` : `<span aria-hidden="true">${esc((b.name || "?")[0])}</span>`}</div><div class="row"><div class="av">${esc(b.name[0])}</div><div><h2>${esc(b.name)}</h2><div class="meta">${esc(b.category)} · ${esc(b.city)}, ${esc(b.country)}</div></div></div>
  <p>${esc(b.description)}</p>${b.hours ? `<div class="meta">Hours: ${esc(b.hours)}</div>` : ""}
  <div class="row">${b.review_count ? `<span class="star">★ ${Number(b.rating).toFixed(1)}</span>` : ""}${b.verified ? '<span class="tag ok">Verified</span>' : ""}</div>
  <div class="acts"><a class="btn pri" href="tel:+${wa}">Call</a><a class="btn" target="_blank" rel="noopener" href="https://wa.me/${wa}">WhatsApp</a>
  ${/^https?:\/\//.test(b.website || "") ? `<a class="btn" target="_blank" rel="noopener" href="${esc(b.website)}">Website</a>` : ""}
  <button class="btn" id="sv">${on ? "Saved" : "Save"}</button>${mine ? '<button class="btn" id="ed">Edit</button>' : ""}<button class="btn" data-close>Close</button></div>
  <h3>Reviews</h3>${(rv || []).length ? rv.map(r => `<div class="rev"><strong>${esc(reviewerNames.get(r.user_id) || "Customer")}</strong> <span class="star">${"★".repeat(r.rating)}</span><br>${esc(r.comment)}</div>`).join("") : '<div class="meta">No reviews yet. Be the first.</div>'}
  <form class="f" id="rf"><select id="rs" aria-label="Rating"><option value="5">5 stars</option><option value="4">4 stars</option><option value="3">3 stars</option><option value="2">2 stars</option><option value="1">1 star</option></select>
  <input id="rt" placeholder="Write a review" required><button class="btn ink">Post review</button></form></div>`;
  if (!d.open) d.showModal();
  $("sv").onclick = async () => {
    if (!user) return need("save businesses");
    const r = on ? await sb.from("saved").delete().eq("business_id", id).eq("user_id", user.id) : await sb.from("saved").insert({ business_id: id });
    if (r.error) return toast(r.error.message);
    on ? saved.delete(id) : saved.add(id); openBiz(id); if (cur === "saved") loadSaved();
  };
  if ($("ed")) $("ed").onclick = () => { d.close(); editListing(b); };
  $("rf").onsubmit = async e => {
    e.preventDefault(); if (!user) return need("post a review");
    const { error } = await sb.from("reviews").upsert({ business_id: id, rating: Number($("rs").value), comment: $("rt").value.trim() }, { onConflict: "business_id,user_id" });
    if (error) return toast(error.message);
    toast("Review posted."); delete cache[id]; refresh(); openBiz(id);
  };
}

/* ---------- my businesses ---------- */
let listingImageUrl = null;

function editListing(b) {
  $("lTitle").textContent = b ? "Edit listing" : "List your business";
  $("lid").value = b?.id || ""; $("lname").value = b?.name || ""; $("lcat").value = b?.category || CATS[0];
  $("lcountry").value = b?.country || profile?.country || "Uganda"; datalist($("cl"), $("lcountry").value);
  $("lcity").value = b?.city || profile?.city || ""; $("lphone").value = b?.phone || profile?.phone || "";
  $("lweb").value = b?.website || ""; $("lhours").value = b?.hours || ""; $("ldesc").value = b?.description || "";
  listingImageUrl = b?.image_url || null;
  $("limage").value = "";
  $("limagePreview").hidden = !listingImageUrl;
  $("limagePreview").innerHTML = listingImageUrl ? `<img src="${esc(listingImageUrl)}" alt="Current cover photo">` : "";
  $("dListing").showModal();
}
$ ("limage").onchange = () => {
  const file = $("limage").files[0];
  if (!file) return;
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
    $("limage").value = "";
    return toast("Choose a JPG, PNG, or WebP image under 5 MB.");
  }
  const previewUrl = URL.createObjectURL(file);
  $("limagePreview").innerHTML = `<img src="${previewUrl}" alt="Cover photo preview">`;
  $("limagePreview").hidden = false;
};
$("addBtn").onclick = () => editListing(null);
$("lForm").onsubmit = async e => {
  e.preventDefault();
  const name = $("lname").value.trim();
  const city = $("lcity").value.trim();
  const phone = $("lphone").value.trim();
  const description = $("ldesc").value.trim();
  if (name.length < 2) return toast("Enter the full business name.");
  if (!city) return toast("Enter the city where the business operates.");
  if (digits(phone).length < 7) return toast("Enter a valid phone or WhatsApp number with country code.");
  if (description.length < 20) return toast("Write at least 20 characters describing what the business offers.");

  const publishButton = $("lForm").querySelector("button[type='submit'], button:not([type])");
  const originalText = publishButton.textContent;
  publishButton.disabled = true; publishButton.textContent = "Publishing…";
  const imageFile = $("limage").files[0];
  if (imageFile) {
    if (demoMode) {
      listingImageUrl = URL.createObjectURL(imageFile);
    } else {
      const extension = imageFile.type === "image/jpeg" ? "jpg" : imageFile.type === "image/png" ? "png" : "webp";
      const path = `${user.id}/${globalThis.crypto?.randomUUID?.() || Date.now()}.${extension}`;
      const upload = await sb.storage.from("business-images").upload(path, imageFile, { cacheControl:"3600", contentType:imageFile.type, upsert:false });
      if (upload.error) {
        publishButton.disabled = false; publishButton.textContent = originalText;
        return toast(`Could not upload photo: ${upload.error.message}`);
      }
      listingImageUrl = sb.storage.from("business-images").getPublicUrl(path).data.publicUrl;
    }
  }
  const row = { name, category: $("lcat").value, country: $("lcountry").value, city,
    phone, website: $("lweb").value.trim() || null, hours: $("lhours").value.trim() || null, description, image_url:listingImageUrl,
    ...(demoMode ? {} : { owner_id:user.id }) };
  const id = $("lid").value;
  const { error } = id ? await sb.from("businesses").update(row).eq("id", id) : await sb.from("businesses").insert(row);
  publishButton.disabled = false; publishButton.textContent = originalText;
  if (error) return toast(error.message);
  $("dListing").close(); toast(id ? "Listing updated." : "Your business is live."); if (id) delete cache[id];
  if (cur === "account" || cur === "biz") refresh(); else go("biz");
};
async function showMine() {
  const { data, error } = await sb.from("business_list").select("id,name,city,country,rating,review_count,verified,promoted").eq("owner_id", user.id).order("created_at", { ascending: false });
  if (error) return toast(error.message);
  const rated = data.filter(b => b.review_count);
  const avg = rated.length ? (rated.reduce((s, b) => s + Number(b.rating), 0) / rated.length).toFixed(1) : "–";
  $("stats").innerHTML = `<div class="stat"><b>${data.length}</b><span>Listings</span></div><div class="stat"><b>${data.reduce((s, b) => s + b.review_count, 0)}</b><span>Reviews</span></div><div class="stat"><b>${avg}</b><span>Avg rating</span></div>`;
  $("mineList").innerHTML = data.length ? data.map(b => `<div class="mine"><span><strong>${esc(b.name)}</strong> ${b.verified ? '<span class="tag ok">Verified</span>' : ""}${b.promoted ? '<span class="tag ad">Promoted</span>' : ""}<br><span class="meta">${esc(b.city)}, ${esc(b.country)}</span></span>
    <span class="acts"><button class="btn" data-view="${b.id}">View</button><button class="btn" data-ed="${b.id}">Edit</button><button class="btn" data-del="${b.id}">Delete</button></span></div>`).join("") : '<div class="meta">You have no listings yet. Tap “List a new business” to add your first.</div>';
}
$("mineList").onclick = async e => {
  const { ed, del, view } = e.target.dataset;
  if (view) openBiz(view);
  if (ed) { const { data } = await sb.from("businesses").select("*").eq("id", ed).single(); editListing(data); }
  if (del && confirm("Delete this listing? This cannot be undone.")) {
    const { error } = await sb.from("businesses").delete().eq("id", del);
    if (error) return toast(error.message); delete cache[del]; showMine();
  }
};

/* ---------- accounts and profile ---------- */
let mode = "in";
function need(what) { toast(`Sign in to ${what}.`); openAuth("in"); }
function openAuth(m) {
  mode = m; $("authTitle").textContent = m === "in" ? "Sign in" : "Create account"; $("nameRow").hidden = m === "in";
  $("authGo").textContent = m === "in" ? "Sign in" : "Create account";
  $("authToggle").textContent = m === "in" ? "New here? Create an account" : "Already have an account? Sign in";
  $("pw").autocomplete = m === "in" ? "current-password" : "new-password"; if (!$("dAuth").open) $("dAuth").showModal();
}
$("authToggle").onclick = () => openAuth(mode === "in" ? "up" : "in");
$("authForm").onsubmit = async e => {
  e.preventDefault();
  const email = $("email").value.trim(), password = $("pw").value;
  const r = mode === "in" ? await sb.auth.signInWithPassword({ email, password })
    : await sb.auth.signUp({ email, password, options: { data: { full_name: $("fname").value.trim() } } });
  if (r.error) return toast(r.error.message);
  if (mode === "up" && !r.data.session) toast("Check your email to confirm your account, then sign in.");
  $("dAuth").close(); $("authForm").reset();
  if (demoMode) await setUser(r.data.session?.user ?? r.data.user ?? null);
};
$("google").onclick = async () => {
  const button = $("google");
  button.disabled = true;
  button.textContent = "Connecting to Google…";
  const redirectTo = ["http:", "https:"].includes(location.protocol)
    ? location.origin
    : (window.BIZORA_CONFIG?.AUTH_REDIRECT_URL || "https://bizora-web-app.vercel.app");
  try {
    const { error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo } });
    if (error) toast(`Google sign-in failed: ${error.message}`);
  } catch (error) {
    toast(`Google sign-in failed: ${error.message || "Please try again."}`);
  } finally {
    button.disabled = false;
    button.textContent = "Continue with Google";
  }
};

function avatarHtml() {
  if (profile?.avatar_url) return `<img src="${esc(profile.avatar_url)}" alt="">`;
  if (!user) return '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></svg>';
  return esc((profile?.full_name || user.email || "?")[0].toUpperCase());
}
const paintIcon = () => { $("profileBtn").innerHTML = avatarHtml(); };
function fillProfile() {
  $("pAv").innerHTML = avatarHtml(); $("pname").value = profile?.full_name || ""; $("pbio").value = profile?.bio || "";
  $("pphone").value = profile?.phone || ""; $("pcountry").value = profile?.country || ""; datalist($("pcl"), $("pcountry").value);
  $("pcity").value = profile?.city || ""; $("pemail").textContent = "Signed in as " + user.email; $("avatar").value = "";
}
$("pcountry").addEventListener("change", () => ($("pcity").value = ""));
$("avatar").onchange = () => { const f = $("avatar").files[0]; if (f) $("pAv").innerHTML = `<img src="${URL.createObjectURL(f)}" alt="">`; };
$("mOut").onclick = async () => { await sb.auth.signOut(); await setUser(null); toast("Signed out."); go("home"); };
$("pForm").onsubmit = async e => {
  e.preventDefault();
  const saveButton = e.currentTarget.querySelector("button[type='submit']") || e.currentTarget.querySelector(".acts button");
  const originalText = saveButton?.textContent;
  if (saveButton) { saveButton.disabled = true; saveButton.textContent = "Saving…"; }
  let url = profile?.avatar_url || null; const f = $("avatar").files[0];
  if (f) {
    if (f.size > 2 * 1024 * 1024) { if (saveButton) { saveButton.disabled = false; saveButton.textContent = originalText; } return toast("Photo must be under 2 MB."); }
    if (!demoMode) {
      const path = `${user.id}/avatar.${(f.name.split(".").pop() || "png").toLowerCase().replace(/[^a-z0-9]/g, "")}`;
      const up = await sb.storage.from("avatars").upload(path, f, { upsert: true, contentType: f.type });
      if (up.error) { if (saveButton) { saveButton.disabled = false; saveButton.textContent = originalText; } return toast(up.error.message); }
      url = sb.storage.from("avatars").getPublicUrl(path).data.publicUrl + "?t=" + Date.now();
    }
  }
  const row = { id:user.id, full_name: $("pname").value.trim(), bio: $("pbio").value.trim(), phone: $("pphone").value.trim(), country: $("pcountry").value || null, city: $("pcity").value.trim(), avatar_url: url };
  const { error } = demoMode
    ? { error:null }
    : await sb.from("profiles").upsert(row, { onConflict:"id" });
  if (saveButton) { saveButton.disabled = false; saveButton.textContent = originalText; }
  if (error) return toast(error.message);
  profile = { ...profile, ...row };
  if (demoMode) localStorage.setItem("bizora-demo-profile", JSON.stringify(profile));
  $("pAv").innerHTML = avatarHtml(); paintIcon();
  toast("Profile saved.");
};
async function setUser(u) {
  user = u; profile = null; saved = new Set();
  if (u) {
    if (demoMode) {
      profile = JSON.parse(localStorage.getItem("bizora-demo-profile") || "null") || { id:u.id, full_name:"BIZORA Demo User", bio:"", phone:"", country:"Uganda", city:"Kampala", avatar_url:null };
    } else {
      const profileResult = await sb.from("profiles").select("*").eq("id", u.id).single();
      profile = profileResult.data;
      if (!profile) {
        const newProfile = { id:u.id, full_name:u.user_metadata?.full_name || u.email?.split("@")[0] || "", bio:"", phone:"", country:null, city:"", avatar_url:u.user_metadata?.avatar_url || u.user_metadata?.picture || null };
        const { data: savedProfile, error: profileError } = await sb.from("profiles").upsert(newProfile, { onConflict:"id" }).select("*").single();
        if (!profileError) profile = savedProfile;
      }
      saved = new Set(((await sb.from("saved").select("business_id")).data || []).map(r => r.business_id));
    }
  }
  paintIcon(); show(cur);
}

/* ---------- AI guide ---------- */
const say = (t, c) => { const m = document.createElement("div"); m.className = "m " + c; m.textContent = t; $("msgs").appendChild(m); $("msgs").scrollTop = 1e6; return m; };
const hist = [];
async function askAI(t) {
  $("chat").classList.add("open"); say(t, "u"); const m = say("Thinking…", "b");
  const context = Object.values(cache).slice(0, 30).map(b => `${b.name} | ${b.category} | ${b.city}, ${b.country} | ${b.review_count ? Number(b.rating).toFixed(1) + " stars" : "no reviews"}${b.verified ? " | verified" : ""} | ${(b.description || "").slice(0, 80)}`).join("\n");
  try {
    const r = await fetch("/api/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ message: t, history: hist.slice(-8), context }) });
    const reply = (await r.json()).reply || "Sorry, please try again.";
    m.textContent = reply; hist.push({ role: "user", content: t }, { role: "assistant", content: reply });
  } catch { m.textContent = "The assistant is unavailable right now."; }
  $("msgs").scrollTop = 1e6;
}
$("chatb").onclick = () => {
  const open = $("chat").classList.toggle("open");
  $("chatb").setAttribute("aria-expanded", String(open));
  $("chat").setAttribute("aria-hidden", String(!open));
  if (open && !$("msgs").children.length) say("Hi, I’m BIZORA AI. I can help you find businesses, use the app, write descriptions and posts, and grow your business. What would you like to do?", "b");
};
$("cf").onsubmit = e => { e.preventDefault(); const t = $("ci").value.trim(); if (t) { $("ci").value = ""; askAI(t); } };
$("qs").innerHTML = ["Find a caterer in Kampala", "How do I list my business?", "Write a description for my business", "How do I get more customers?", "Reply to a bad review", "How should I price my service?", "Business ideas I can start small", "What does Verified mean?"].map(t => `<button type="button">${esc(t)}</button>`).join("");
$("qs").onclick = e => { if (e.target.matches("button")) { if (!$("msgs").children.length) say("Hi, I’m BIZORA AI. Ask me anything about BIZORA or your business.", "b"); askAI(e.target.textContent); } };

async function acctList() {
  const { data } = await sb.from("business_list").select("id,name,city,country,rating,review_count").eq("owner_id", user.id).order("created_at", { ascending: false });
  $("acctList").innerHTML = data?.length ? data.map(b => `<div class="mine"><span><strong>${esc(b.name)}</strong><br><span class="meta">${esc(b.city)}, ${esc(b.country)}${b.review_count ? " · ★ " + Number(b.rating).toFixed(1) : ""}</span></span>
    <span class="acts"><button class="btn" data-view="${b.id}">View</button><button class="btn" data-ed="${b.id}">Edit</button></span></div>`).join("") : '<div class="meta">You have no listings yet.</div>';
}
$("acctList").onclick = $("mineList").onclick;

$("wpills").onclick = e => { const b = e.target.closest(".chip"); if (!b) return; $("country").value = b.dataset.c; $("country").dispatchEvent(new Event("change")); go("discover"); };
$("fAdd").onclick = () => (user ? editListing(null) : need("list your business"));
$("yr").textContent = new Date().getFullYear();

/* ---------- start ---------- */
async function start() {
  chips(); paintIcon();
  const h = location.hash.slice(2); cur = VIEWS.includes(h) ? h : "home";
  const { data: { session } } = await sb.auth.getSession();
  await setUser(session?.user ?? null);
  if (sb.auth.onAuthStateChange) sb.auth.onAuthStateChange((_e, s) => setTimeout(() => { if ((s?.user?.id ?? null) !== (user?.id ?? null)) setUser(s?.user ?? null); }, 0));
}
start().catch(error => {
  console.error(error);
  toast("The app could not start. Refresh the page.");
});
