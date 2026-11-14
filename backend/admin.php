<?php

session_start();
require_once __DIR__ . "/config/env.php";
$adminUser = getenv("FETCHBACK_ADMIN_USER");
$adminPassword = getenv("FETCHBACK_ADMIN_PASSWORD");

if (!$adminUser || !$adminPassword) {
    http_response_code(500);
    exit("Set FETCHBACK_ADMIN_USER and FETCHBACK_ADMIN_PASSWORD before opening the admin page.");
}

if (
    !isset($_SERVER["PHP_AUTH_USER"], $_SERVER["PHP_AUTH_PW"]) ||
    !hash_equals($adminUser, $_SERVER["PHP_AUTH_USER"]) ||
    !hash_equals($adminPassword, $_SERVER["PHP_AUTH_PW"])
) {
    header('WWW-Authenticate: Basic realm="FetchBack admin"');
    http_response_code(401);
    exit("Admin authentication required.");
}
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>FetchBack Admin</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet">
  <style>
    :root { --primary:#2563eb; --primary-dark:#1e3a8a; --bg:#f5f1e8; --surface:#fffdf8; --text:#172033; --muted:#64748b; --border:#e2daca; --red:#c2413b; --green:#2f855a; --shadow:0 12px 30px rgba(15,23,42,.07); }
    * { box-sizing:border-box; }
    body { position:relative; min-height:100vh; margin:0; overflow-x:hidden; background:var(--bg); color:var(--text); font:16px/1.5 "DM Sans",sans-serif; }
    body::before { position:fixed; z-index:-1; inset:-14px; background:linear-gradient(rgba(245,241,232,.62),rgba(245,241,232,.62)),url("../frontend/assets/main-background.jpg") center top / 720px auto repeat; content:""; filter:blur(4px); opacity:.76; }
    .container { width:min(1120px,calc(100% - 40px)); margin:0 auto; }
    header { border-bottom:1px solid rgba(226,218,202,.9); background:rgba(245,241,232,.78); backdrop-filter:blur(12px); }
    .header-content { min-height:76px; display:flex; align-items:center; justify-content:space-between; gap:20px; }
    .brand { display:inline-flex; align-items:center; gap:9px; color:var(--text); font:700 1.4rem "Space Grotesk",sans-serif; letter-spacing:-.05em; text-decoration:none; }
    .brand-name span { color:var(--primary); }
    .brand-mark { width:30px; height:30px; display:grid; place-items:center; border-radius:9px; background:var(--primary); color:#fff; font:700 1rem "Space Grotesk",sans-serif; letter-spacing:0; }
    .back-link { color:var(--primary); font-weight:700; text-decoration:none; }
    main { padding:42px 0 56px; }
    .page-intro { margin-bottom:28px; } h1,h2 { margin-top:0; font-family:"Space Grotesk",sans-serif; } h1 { margin-bottom:6px; } .page-intro p { margin:0; color:var(--muted); }
    .panel { margin-bottom:24px; padding:24px; border:1px solid var(--border); border-radius:16px; background:var(--surface); box-shadow:var(--shadow); }
    .panel h2 { margin-bottom:6px; } .notice { display:flex; align-items:flex-start; justify-content:space-between; gap:20px; padding:18px 0; border-top:1px solid var(--border); } .notice:first-of-type { border-top:0; }
    .notice h3 { margin:0 0 4px; } .meta { color:var(--muted); font-size:.9rem; } .actions { display:flex; flex-wrap:wrap; gap:8px; }
    button { border:0; border-radius:9px; color:#fff; cursor:pointer; padding:10px 14px; font:700  .9rem "DM Sans",sans-serif; } .approve,.resolve { background:var(--green); } .remove { background:var(--red); }
    button:disabled { opacity:.55; cursor:not-allowed; } .empty { color:var(--muted); } #message { min-height:24px; margin:0 0 18px; color:var(--primary-dark); font-weight:700; }
    @media (max-width:650px) { .container { width:min(100% - 28px,1120px); } .header-content { min-height:68px; } .notice { display:block; } .actions { margin-top:12px; } .panel { padding:18px; } }
  </style>
</head>
<body>
  <header><div class="container header-content"><a class="brand" href="../frontend/"><span class="brand-mark" aria-hidden="true">F</span><span class="brand-name">fetch<span>back</span></span></a><a class="back-link" href="../frontend/">Back to site</a></div></header>
  <main class="container">
    <div class="page-intro"><h1>Admin dashboard</h1><p>Review submitted notices and manage resolved items.</p></div>
    <p id="message" aria-live="polite"></p>
    <section class="panel"><h2>Pending notice requests</h2><div id="requests"><p class="empty">Loading...</p></div></section>
    <section class="panel"><h2>Published notices</h2><div id="notices"><p class="empty">Loading...</p></div></section>
  </main>
  <script>
    const api = "api/admin.php";
    const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#039;" })[character]);
    const item = (notice, pending) => `<article class="notice"><div><h3>${escapeHtml(notice.title)}</h3><div class="meta">${escapeHtml(notice.status)} · ${escapeHtml(notice.category)} · ${escapeHtml(notice.location)} · ${escapeHtml(notice.incidentDate)} · ${escapeHtml(notice.contactPhone || "No phone number")}</div><p>${escapeHtml(notice.description)}</p></div><div class="actions">${pending ? `<button class="approve" data-action="approve" data-id="${notice.id}">Accept notice</button>` : `${notice.resolved ? `<button class="remove" data-action="delete-resolved" data-id="${notice.id}">Remove resolved</button>` : `<button class="resolve" data-action="resolve" data-id="${notice.id}">Mark resolved</button>`}`}</div></article>`;
    async function load() {
      const response = await fetch(api, { headers: { Accept: "application/json" } });
      if (!response.ok) throw new Error("Could not load admin data.");
      const data = await response.json();
      document.querySelector("#requests").innerHTML = data.requests.length ? data.requests.map((notice) => item(notice, true)).join("") : '<p class="empty">No pending requests.</p>';
      document.querySelector("#notices").innerHTML = data.notices.length ? data.notices.map((notice) => item(notice, false)).join("") : '<p class="empty">No published notices.</p>';
    }
    document.addEventListener("click", async (event) => {
      const button = event.target.closest("[data-action]");
      if (!button) return;
      button.disabled = true;
      try {
        const response = await fetch(api, { method:"POST", headers:{"Content-Type":"application/json", Accept:"application/json"}, body:JSON.stringify({ action:button.dataset.action, id:button.dataset.id }) });
        const data = await response.json();
        if (!response.ok) throw new Error(data.detail || "Admin action failed.");
        document.querySelector("#message").textContent = data.message;
        await load();
      } catch (error) { document.querySelector("#message").textContent = error.message; button.disabled = false; }
    });
    load().catch((error) => { document.querySelector("#message").textContent = error.message; document.querySelector("#requests").innerHTML = ""; document.querySelector("#notices").innerHTML = ""; });
  </script>
</body>
</html>
