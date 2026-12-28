/* Replicity website dashboard engine. Do not edit by hand. */
(function () {
  "use strict";
  var W = window, D = document, RP = W.RP || {};
  var DEF = clone(W.RP_CONTENT || {}), DATA = clone(DEF), FILES = W.RP_FILES || {};
  var dir = null, cur = "start", undoS = [], redoS = [], lastSnap = JSON.stringify(DATA), pvW = 1440;
  var online = false, csrf = "", baseRev = null, framePage = "home", pendingGoto = null; // online: this dashboard runs on the live website and is signed in

  /* ---------- helpers ---------- */
  function h(tag, at, kids) {
    var e = D.createElement(tag); at = at || {};
    Object.keys(at).forEach(function (k) {
      var v = at[k]; if (v == null || v === false) return;
      if (k === "text") e.textContent = v; else if (k === "html") e.innerHTML = v;
      else if (k.slice(0, 2) === "on") e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? "" : v);
    });
    (kids || []).forEach(function (c) { if (c != null) e.appendChild(typeof c === "string" ? D.createTextNode(c) : c); });
    return e;
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function O(o, k) { if (!o[k] || typeof o[k] !== "object" || Array.isArray(o[k])) o[k] = {}; return o[k]; }
  function A(o, k) { if (!Array.isArray(o[k])) o[k] = []; return o[k]; }
  function status(m) { D.getElementById("status").textContent = m; }
  function slug(s) { return String(s || "file").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "file"; }

  /* ---------- storage (IndexedDB with localStorage fallback) ---------- */
  var dbp;
  function db() { if (!dbp) dbp = new Promise(function (res, rej) { var r = indexedDB.open("replicity-dashboard", 1); r.onupgradeneeded = function () { r.result.createObjectStore("kv"); }; r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); }; }); return dbp; }
  function idbGet(k) { return db().then(function (d) { return new Promise(function (res) { var q = d.transaction("kv").objectStore("kv").get(k); q.onsuccess = function () { res(q.result); }; q.onerror = function () { res(null); }; }); }).catch(function () { return null; }); }
  function idbSet(k, v) { return db().then(function (d) { return new Promise(function (res, rej) { var t = d.transaction("kv", "readwrite"); t.objectStore("kv").put(v, k); t.oncomplete = function () { res(); }; t.onerror = function () { rej(t.error); }; }); }); }
  function idbDel(k) { return db().then(function (d) { return new Promise(function (res) { var t = d.transaction("kv", "readwrite"); t.objectStore("kv").delete(k); t.oncomplete = res; t.onerror = res; }); }).catch(function () {}); }
  function saveDraft(quiet) {
    return idbSet("draft", { data: JSON.stringify(DATA), time: Date.now(), rev: baseRev }).then(function () { if (!quiet) status("Draft saved " + new Date().toLocaleTimeString()); })
      .catch(function () { try { localStorage.setItem("rp_draft", JSON.stringify(DATA)); } catch (e) { status("Could not save the draft. Download the website to keep your work."); } });
  }

  /* ---------- change tracking, undo, live preview ---------- */
  var pushT, snapT;
  function changed() {
    clearTimeout(pushT); pushT = setTimeout(sendPreview, 180);
    clearTimeout(snapT); snapT = setTimeout(function () {
      var s = JSON.stringify(DATA); if (s === lastSnap) return;
      undoS.push(lastSnap); if (undoS.length > 60) undoS.shift(); redoS = []; lastSnap = s; saveDraft(true); status("Unsaved changes · draft kept in this browser"); undoBtns();
    }, 500);
  }
  function undoBtns() { D.getElementById("undo").disabled = !undoS.length; D.getElementById("redo").disabled = !redoS.length; }
  function undo() { if (!undoS.length) return; redoS.push(JSON.stringify(DATA)); lastSnap = undoS.pop(); DATA = JSON.parse(lastSnap); render(); sendPreview(); saveDraft(true); undoBtns(); status("Undone"); }
  function redo() { if (!redoS.length) return; undoS.push(JSON.stringify(DATA)); lastSnap = redoS.pop(); DATA = JSON.parse(lastSnap); render(); sendPreview(); saveDraft(true); undoBtns(); status("Redone"); }
  function sendPreview() { var f = D.getElementById("frame"); try { f.contentWindow.postMessage({ type: "rp-content", content: DATA }, "*"); } catch (e) {} }
  function showPage(pg, id) { if (framePage !== pg) { framePage = pg; pendingGoto = id; D.getElementById("frame").src = RP.PAGES[pg]; } else if (id) goto(id); }
  function goto(id) { var f = D.getElementById("frame"); try { f.contentWindow.postMessage({ type: "rp-goto", id: id }, "*"); } catch (e) {} }

  /* ---------- website server (only when the dashboard is opened on the live website) ---------- */
  function api(a, opt) {
    opt = opt || {}; var init = { method: opt.body !== undefined ? "POST" : "GET", headers: { Accept: "application/json" }, credentials: "same-origin", cache: "no-store" };
    if (opt.body !== undefined) { init.headers["X-CSRF"] = csrf; if (opt.body instanceof FormData) init.body = opt.body; else { init.headers["Content-Type"] = "application/json"; init.body = JSON.stringify(opt.body); } }
    return fetch("api/index.php?a=" + a, init).then(function (r) {
      return r.text().then(function (t) { var j = null; try { j = JSON.parse(t); } catch (e) {} if (!j) { var x = new Error("The website server did not answer correctly."); x.none = true; throw x; }
        if (!r.ok || !j.ok) { var e2 = new Error(j.error || "Request failed"); e2.http = r.status; e2.info = j; if (r.status === 401) gate("login", "Your session has ended. Sign in to continue. Your edits are kept."); throw e2; } return j; });
    });
  }
  function toast(m, bad) { var t = h("div", { class: "toast" + (bad ? " bad" : ""), role: "status", text: m }); D.getElementById("toasts").appendChild(t); setTimeout(function () { t.remove(); }, bad ? 7000 : 3800); }
  function signedIn(r) { online = true; csrf = r.csrf; if (baseRev == null) baseRev = r.rev || null; D.getElementById("gate").hidden = true; D.body.classList.add("online"); render(); }
  function gate(mode, note) {
    var g = D.getElementById("gate"), box = D.getElementById("gatebox"); g.hidden = false; box.innerHTML = "";
    var msg = h("p", { class: "gerr", role: "alert" }), pw = h("input", { type: "password", id: "g-pw", autocomplete: mode === "setup" ? "new-password" : "current-password" }), pw2 = h("input", { type: "password", id: "g-pw2", autocomplete: "new-password" }), code = h("input", { type: "text", id: "g-code", autocomplete: "off" }), user = h("input", { type: "text", id: "g-user", autocomplete: "username", autocapitalize: "none", spellcheck: "false" });
    if (mode === "error") { box.appendChild(h("h2", { text: "The website server is not ready" })); box.appendChild(h("p", { text: note })); box.appendChild(h("button", { type: "button", class: "b pri", text: "Try again", onclick: function () { location.reload(); } })); box.appendChild(h("button", { type: "button", class: "b", text: "Edit without the server", onclick: function () { g.hidden = true; } })); return; }
    var form = h("form", {}, [h("h2", { text: mode === "setup" ? "Create the dashboard sign-in" : "Sign in to the dashboard" }), h("p", { text: note || (mode === "setup" ? "In your hosting file manager, open the folder “replicity-data” (beside public_html) and copy the code from SETUP-CODE.txt." : "Editing, publishing and job applications are protected.") }),
      mode === "setup" ? h("div", {}, [h("label", { class: "l", for: "g-code", text: "Setup code" }), code]) : null,
      h("label", { class: "l", for: "g-user", text: mode === "setup" ? "Choose a username" : "Username" }), user,
      h("label", { class: "l", for: "g-pw", text: mode === "setup" ? "New password (10 characters or more)" : "Password" }), pw,
      mode === "setup" ? h("div", {}, [h("label", { class: "l", for: "g-pw2", text: "Repeat the password" }), pw2]) : null, msg,
      h("button", { type: "submit", class: "b pri", text: mode === "setup" ? "Create sign-in" : "Sign in" })]);
    form.addEventListener("submit", function (e) {
      e.preventDefault(); msg.textContent = "";
      if (mode === "setup" && pw.value !== pw2.value) { msg.textContent = "The two passwords are different."; return; }
      api(mode, { body: mode === "setup" ? { code: code.value, username: user.value, password: pw.value } : { username: user.value, password: pw.value } }).then(function (r) { signedIn(r); toast("Signed in"); }).catch(function (x) { msg.textContent = x.message; });
    });
    box.appendChild(form); (mode === "setup" ? code : user).focus();
  }
  function startServer() {
    if (!/^https?:$/.test(location.protocol)) { D.getElementById("gate").hidden = true; return; }
    api("status").then(function (r) { if (r.auth) signedIn(r); else gate(r.setup ? "setup" : "login", r.hint); })
      .catch(function (e) { if (e.none || !e.http) D.getElementById("gate").hidden = true; else gate("error", e.message); });
  }
  function uploadMedia(name, blob) { var fd = new FormData(); fd.append("file", blob, name); return api("media", { body: fd }).then(function (r) { return r.path; }); }

  /* ---------- field widgets ---------- */
  function fDate(label, o, k, hint) {
    var inp = h("input", { type: "date" }); inp.value = o[k] || ""; inp.addEventListener("input", function () { o[k] = inp.value; changed(); });
    return h("div", {}, [h("label", { class: "l", text: label }), inp, hint ? h("p", { class: "hint", text: hint }) : null]);
  }
  function fText(label, o, k, hint, multi) {
    var inp = multi ? h("textarea", { rows: multi === true ? 4 : multi }) : h("input", { type: "text" });
    inp.value = o[k] == null ? "" : o[k];
    inp.addEventListener("input", function () { o[k] = inp.value; changed(); });
    return h("div", {}, [h("label", { class: "l", text: label }), inp, hint ? h("p", { class: "hint", text: hint }) : null]);
  }
  function fLines(label, o, k, hint) {
    var ta = h("textarea", { rows: 5 }); ta.value = (Array.isArray(o[k]) ? o[k] : []).join("\n");
    ta.addEventListener("input", function () { o[k] = ta.value.split("\n").map(function (x) { return x.trim(); }).filter(Boolean); changed(); });
    return h("div", {}, [h("label", { class: "l", text: label }), ta, h("p", { class: "hint", text: hint || "One per line." })]);
  }
  function fNum(label, o, k, hint, min, max, step) {
    var inp = h("input", { type: "number", min: min, max: max, step: step || 1 }); inp.value = o[k] == null ? "" : o[k];
    inp.addEventListener("input", function () { var v = parseFloat(inp.value); o[k] = isFinite(v) ? v : ""; changed(); });
    return h("div", {}, [h("label", { class: "l", text: label }), inp, hint ? h("p", { class: "hint", text: hint }) : null]);
  }
  function fRange(label, o, k, min, max, hint) {
    var out = h("b", { text: String(o[k]) }), inp = h("input", { type: "range", min: min, max: max }); inp.value = o[k];
    inp.addEventListener("input", function () { o[k] = +inp.value; out.textContent = inp.value; changed(); });
    return h("div", {}, [h("label", { class: "l" }, [label + " · ", out]), inp, hint ? h("p", { class: "hint", text: hint }) : null]);
  }
  function fBool(label, o, k, hint, def) {
    var on = o[k] == null ? def !== false : !!o[k];
    var sw = h("button", { type: "button", class: "sw" + (on ? " on" : ""), "aria-pressed": on, "aria-label": label });
    sw.addEventListener("click", function () { on = !on; o[k] = on; sw.classList.toggle("on", on); sw.setAttribute("aria-pressed", on); changed(); });
    return h("div", { style: "display:flex;gap:14px;align-items:center;margin:14px 0 4px" }, [sw, h("div", {}, [h("div", { style: "font-weight:600", text: label }), hint ? h("div", { class: "hint", style: "margin:0", text: hint }) : null])]);
  }
  function fColor(label, o, k, hint) {
    var c = h("input", { type: "color" }), t = h("input", { type: "text", style: "max-width:130px" }); c.value = o[k] || "#E8962D"; t.value = o[k] || "";
    c.addEventListener("input", function () { o[k] = c.value; t.value = c.value; changed(); });
    t.addEventListener("input", function () { if (/^#[0-9a-f]{6}$/i.test(t.value)) { o[k] = t.value; c.value = t.value; changed(); } });
    return h("div", {}, [h("label", { class: "l", text: label }), h("div", { style: "display:flex;gap:8px;align-items:center" }, [c, t]), hint ? h("p", { class: "hint", text: hint }) : null]);
  }
  function fSelect(label, o, k, opts, hint) {
    var s = h("select"); opts.forEach(function (x) { var op = h("option", { value: x[0], text: x[1] }); if (String(o[k]) === x[0]) op.selected = true; s.appendChild(op); });
    s.addEventListener("change", function () { o[k] = s.value; changed(); });
    return h("div", {}, [h("label", { class: "l", text: label }), s, hint ? h("p", { class: "hint", text: hint }) : null]);
  }
  /* media: image / video / file */
  function shrink(file, maxW, cb) {
    var rd = new FileReader();
    rd.onload = function () {
      var img = new Image();
      img.onload = function () {
        var sc = Math.min(1, maxW / img.width); if (/svg|gif/.test(file.type) || (sc === 1 && file.size < 120000)) return cb(rd.result);
        var cv = D.createElement("canvas"); cv.width = Math.round(img.width * sc); cv.height = Math.round(img.height * sc);
        cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
        var webp = cv.toDataURL("image/webp", .84); // small and sharp; browsers without WebP return PNG
        cb(/^data:image\/webp/.test(webp) ? webp : cv.toDataURL(/png|webp/.test(file.type) ? "image/png" : "image/jpeg", .86));
      };
      img.onerror = function () { cb(rd.result); };
      img.src = rd.result;
    };
    rd.readAsDataURL(file);
  }
  function dataToBytes(d) { var m = /^data:([^;,]+)?(;base64)?,(.*)$/.exec(d); if (!m) return null; var raw = m[2] ? atob(m[3]) : decodeURIComponent(m[3]), u = new Uint8Array(raw.length); for (var i = 0; i < raw.length; i++) u[i] = raw.charCodeAt(i); return { bytes: u, mime: m[1] || "" }; }
  function extFor(mime, name) { var e = (String(name || "").match(/\.([a-z0-9]{2,5})$/i) || [])[1]; if (e) return e.toLowerCase(); return { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/svg+xml": "svg", "video/mp4": "mp4", "video/webm": "webm", "application/pdf": "pdf" }[mime] || "bin"; }
  var PDF_MAX = 5 * 1024 * 1024;
  function checkPdf(f, stem) { // decided by the file's own content; the result always has the right name and type
    if (f.size > PDF_MAX) return Promise.reject(new Error("This PDF is " + (f.size / 1048576).toFixed(1) + " MB. The limit is 5 MB."));
    return f.slice(0, 1024).text().then(function (t) { if (t.indexOf("%PDF-") < 0) throw new Error("“" + f.name + "” is not a PDF. Save the CV as a PDF and choose it again."); return new File([f], stem + ".pdf", { type: "application/pdf" }); });
  }
  function freePath(stem, ext, n) { var p = stem + (n > 1 ? "-" + n : "") + "." + ext; return readPath(p).then(function (b) { return b ? freePath(stem, ext, (n || 1) + 1) : p; }); } // never replace another file in the folder
  function fMedia(label, o, k, kind, hint, maxW) {
    maxW = maxW || 1800;
    var wrap = h("div"), thumb, path = h("input", { type: "text", placeholder: kind === "video" ? "files/media/film.mp4 or https://…" : kind === "pdf" ? "files/media/name-cv.pdf or https://…" : "files/media/photo.jpg or https://…" });
    var accept = kind === "video" ? "video/*" : kind === "image" ? "image/*" : kind === "pdf" ? ".pdf,application/pdf" : "*/*";
    var fi = h("input", { type: "file", accept: accept });
    function show() {
      var v = o[k] || "";
      path.value = /^data:/.test(v) ? "(new upload: saved into files/media when you save)" : v;
      var t;
      if (!v) t = h("div", { class: "thumb empty", text: "none" });
      else if (kind === "video" || /\.(mp4|webm|mov)$/i.test(v) || /^data:video/.test(v)) t = h("div", { class: "thumb empty", text: "▶ video" });
      else if (kind === "pdf") t = h("div", { class: "thumb empty", text: "PDF" });
      else t = h("img", { class: "thumb", src: v, alt: "" });
      if (thumb) thumb.replaceWith(t); thumb = t;
    }
    path.addEventListener("change", function () { if (/^\(new upload/.test(path.value)) return; o[k] = path.value.trim(); show(); changed(); });
    fi.addEventListener("change", function () {
      var f = fi.files[0]; if (!f) return;
      if (kind === "pdf") checkPdf(f, slug(o.name || "team") + "-cv").then(take).catch(function (e) { status("Not added"); toast(e.message, true); }).then(function () { fi.value = ""; });
      else take(f);
    });
    function take(f) {
      var done = function (val) { o[k] = val; show(); changed(); status("Added " + f.name); };
      if (online) { // live website: upload straight away
        var send = function (blob, ext) { status("Uploading " + f.name + "…"); uploadMedia(slug(f.name.replace(/\.[^.]+$/, "")) + "." + ext, blob).then(done).catch(function (e) { status("Not uploaded"); toast(e.message, true); }); };
        if (/^image\//.test(f.type)) shrink(f, maxW, function (d) { var x = dataToBytes(d); send(new Blob([x.bytes], { type: x.mime }), extFor(x.mime)); }); else send(f, extFor(f.type, f.name));
        return;
      }
      if (dir) { // folder connected: write straight into files/media
        var stem = "files/media/" + slug(f.name.replace(/\.[^.]+$/, "")), name = stem + "." + extFor(f.type, f.name);
        var go = function (blob) { writePath(name, blob).then(function () { done(name); }).catch(function () { status("Could not write " + name); }); };
        if (/^image\//.test(f.type) && !/svg/.test(f.type)) shrink(f, maxW, function (d) { var x = dataToBytes(d); name = stem + "." + extFor(x.mime); go(x.bytes); }); else if (kind === "pdf") freePath(stem, "pdf").then(function (p) { name = p; go(f); }); else go(f);
        return;
      }
      if (/^image\//.test(f.type)) return shrink(f, maxW, done);
      if (f.size > 40 * 1024 * 1024) { alert("This file is large. Connect the website folder first (top bar), then choose it again: it will be copied into files/media."); return; }
      var rd = new FileReader(); rd.onload = function () { done(rd.result); }; rd.readAsDataURL(f);
    }
    show();
    wrap.appendChild(h("label", { class: "l", text: label }));
    wrap.appendChild(h("div", { class: "media" }, [thumb, h("label", { class: "b fileb" }, ["Choose…", fi]), h("button", { type: "button", class: "mini del", text: "Remove", onclick: function () { o[k] = ""; show(); changed(); } })]));
    // thumb was replaced inside show(); re-insert reference
    wrap.querySelector(".media").insertBefore(thumb, wrap.querySelector(".media").firstChild);
    wrap.appendChild(path);
    if (hint) wrap.appendChild(h("p", { class: "hint", text: hint }));
    return wrap;
  }

  /* generic list editor */
  function fList(label, list, titleFn, itemFields, blank, addLabel) {
    var box = h("div"), openSet = {};
    function redraw() {
      box.innerHTML = "";
      if (label) box.appendChild(h("label", { class: "l", text: label + " (" + list.length + ")" }));
      var dragFrom = -1;
      list.forEach(function (it, i) {
        var body = null, isOpen = !!openSet[i];
        var head = h("div", { class: "ihead" }, [
          h("span", { class: "grip", title: "Drag to reorder", text: "⋮⋮" }),
          h("div", { class: "ititle", text: titleFn(it, i) || "(untitled)", onclick: function () { openSet[i] = !openSet[i]; redraw(); } }),
          h("div", { class: "iact" }, [
            h("button", { type: "button", class: "mini", title: "Move up", text: "↑", onclick: function () { if (i) { list.splice(i - 1, 0, list.splice(i, 1)[0]); openSet = {}; redraw(); changed(); } } }),
            h("button", { type: "button", class: "mini", title: "Move down", text: "↓", onclick: function () { if (i < list.length - 1) { list.splice(i + 1, 0, list.splice(i, 1)[0]); openSet = {}; redraw(); changed(); } } }),
            h("button", { type: "button", class: "mini", title: "Duplicate", text: "Copy", onclick: function () { list.splice(i + 1, 0, clone(it)); openSet = {}; redraw(); changed(); } }),
            h("button", { type: "button", class: "mini", text: isOpen ? "Close" : "Edit", onclick: function () { openSet[i] = !openSet[i]; redraw(); } }),
            h("button", { type: "button", class: "mini del", title: "Delete", text: "✕", onclick: function () { if (confirm("Delete \"" + (titleFn(it, i) || "this item") + "\"?")) { list.splice(i, 1); openSet = {}; redraw(); changed(); } } })
          ])
        ]);
        var card = h("div", { class: "item", draggable: "true" }, [head]);
        if (isOpen) { body = h("div", { class: "ibody" }); itemFields(body, it, i, function () { card.querySelector(".ititle").textContent = titleFn(it, i) || "(untitled)"; }); card.appendChild(body); }
        card.addEventListener("dragstart", function (e) { if (D.activeElement && /INPUT|TEXTAREA|SELECT/.test(D.activeElement.tagName)) { e.preventDefault(); return; } dragFrom = i; card.classList.add("dragging"); e.dataTransfer.effectAllowed = "move"; });
        card.addEventListener("dragend", function () { card.classList.remove("dragging"); });
        card.addEventListener("dragover", function (e) { e.preventDefault(); card.classList.add("drop"); });
        card.addEventListener("dragleave", function () { card.classList.remove("drop"); });
        card.addEventListener("drop", function (e) { e.preventDefault(); card.classList.remove("drop"); if (dragFrom < 0 || dragFrom === i) return; list.splice(i, 0, list.splice(dragFrom, 1)[0]); openSet = {}; redraw(); changed(); });
        box.appendChild(card);
      });
      box.appendChild(h("button", { type: "button", class: "b add", text: "+ " + (addLabel || "Add"), onclick: function () { list.push(clone(blank)); openSet = {}; openSet[list.length - 1] = true; redraw(); changed(); } }));
    }
    redraw();
    return box;
  }
  /* item-field helper: fields that update the item title live */
  function live(el, upd) { el.addEventListener("input", upd); return el; }

  function card(title, kids, hint) { return h("div", { class: "card" }, [title ? h("h3", { text: title }) : null, hint ? h("p", { class: "hint", style: "margin:-2px 0 6px", text: hint }) : null].concat(kids)); }
  function head(m, title, desc) { m.appendChild(h("h1", { class: "pt", text: title })); if (desc) m.appendChild(h("p", { class: "pd", text: desc })); }
  function headCard(o, withIntro, introLabel) {
    return card("Section heading", [fText("Small label above the heading", o, "eyebrow"), fText("Heading", o, "heading", null, 2), withIntro ? fText(introLabel || "Introduction", o, "intro", null, 4) : null]);
  }

  /* ---------- pages ---------- */
  var ICONS = [["micro", "Micro (lanes & vehicles)"], ["meso", "Meso (platoons)"], ["macro", "Macro (network)"], ["junction", "Junction"], ["signal", "Signal timing"], ["od", "OD matrix"], ["crowd", "Crowd"], ["tia", "Impact / site"], ["safety", "Safety / conflict"], ["design", "Junction design / swept path"], ["transit", "Bus / BRT"], ["ped", "Pedestrians / crossing"], ["survey", "Surveys / video counts"]];
  var PAGES = [
    { g: "WEBSITE", id: "start", t: "Start here", ic: "★" },
    { id: "sections", t: "Menu & sections", ic: "☰" },
    { id: "look", t: "Look & animation", ic: "◐" },
    { id: "seo", t: "Search & sharing", ic: "⌕" },
    { id: "integrations", t: "Analytics & Google", ic: "∿" },
    { g: "PAGE CONTENT", id: "hero", t: "Hero (top)", sec: "hero" },
    { id: "ticker", t: "Capability ticker", sec: "ticker" },
    { id: "stats", t: "At a glance (numbers)", sec: "stats" },
    { id: "services", t: "Services", sec: "services" },
    { id: "method", t: "Method", sec: "method" },
    { id: "events", t: "Kumbh & events", sec: "events" },
    { id: "work", t: "Projects & research", sec: "work" },
    { id: "products", t: "Products", sec: "products" },
    { id: "sectors", t: "Who we work with", sec: "sectors" },
    { id: "clients", t: "Our clients", sec: "clients" },
    { id: "team", t: "About & team", sec: "team" },
    { id: "advisory", t: "Advisors", sec: "advisory" },
    { id: "voices", t: "Client voices", sec: "voices" },
    { id: "faq", t: "FAQ", sec: "faq" },
    { id: "contact", t: "Contact & form", sec: "contact" },
    { id: "meeting", t: "Meet Schedule", ic: "◷" },
    { id: "footer", t: "Footer", ic: "▁" },
    { g: "CAREERS", id: "careers", t: "Careers page & roles", ic: "✎" },
    { id: "applications", t: "Applications", ic: "✉" },
    { g: "PUBLISH", id: "publish", t: "Save & publish", ic: "↑" }
  ];
  function secEntry(id) { return A(DATA, "sections").filter(function (s) { return s.id === id; })[0]; }

  var P = {};
  P.start = function (m) {
    head(m, "Website dashboard", "Edit every part of the Replicity website here. The preview on the right updates as you type.");
    m.appendChild(h("div", { class: "callout" }, [h("ol", { class: "steps" }, [
      h("li", { text: "Click “Connect website folder” (top) and choose the replicity-site folder, the one that contains index.html and admin.html. Allow editing when Chrome or Edge asks." }),
      h("li", { text: "Pick a section on the left and edit. Lists can be added to, copied, deleted and reordered (drag ⋮⋮ or use the arrows). The switch beside a section shows or hides it." }),
      h("li", { text: "Click “Save to website folder”. This rewrites index.html and src/content.js and puts uploaded photos and videos into files/media." }),
      h("li", { text: "Upload the whole folder to your hosting (Hostinger: hPanel › File Manager › public_html). See “Save & publish”." })
    ])]));
    m.appendChild(card("Work is kept safely", [h("p", { style: "margin:0", text: "Every change is kept as a draft in this browser, so closing the tab loses nothing. Undo and Redo (Ctrl+Z / Ctrl+Y) work across the whole site." }),
      h("div", { style: "display:flex;gap:8px;flex-wrap:wrap;margin-top:12px" }, [
        h("label", { class: "b fileb" }, ["Load a saved content.js", h("input", { type: "file", accept: ".js,.json", onchange: function (e) { loadFile(e.target.files[0]); } })]),
        h("button", { type: "button", class: "b", text: "Download content.js", onclick: downloadContent }),
        h("button", { type: "button", class: "b", text: "Discard draft (reload saved site)", onclick: function () { if (confirm("Discard all unsaved edits in this browser and reload the saved website content?")) { idbDel("draft").then(function () { try { localStorage.removeItem("rp_draft"); } catch (e) {} location.reload(); }); } } })
      ])]));
    if (!W.showDirectoryPicker) m.appendChild(h("div", { class: "callout warn", text: "This browser cannot save straight into a folder. Use Google Chrome or Microsoft Edge, or use “Download website (.zip)”." }));
    if (online) m.appendChild(h("div", { class: "callout", text: "You are signed in on the live website. Click “Publish to live website” (top) and your changes are online at once. The folder steps above are only needed when you edit the copy on your computer." }));
    else if (location.protocol === "http:" || location.protocol === "https:") m.appendChild(h("div", { class: "callout warn", text: "You are editing on the live server. Changes here stay in this browser until you save into a copy of the website folder on your computer and upload it again." }));
  };
  P.sections = function (m) {
    head(m, "Menu & sections", "Order, show or hide every section, and choose which appear in the top menu. Labels are used in the menu and the side index.");
    var list = A(DATA, "sections"), box = h("div", { class: "card" });
    function draw() {
      box.innerHTML = "";
      list.forEach(function (s, i) {
        var sw = h("button", { type: "button", class: "sw" + (s.show !== false ? " on" : ""), title: "Show on website" });
        sw.onclick = function () { s.show = s.show === false; draw(); renderTabs(); changed(); };
        var lab = h("input", { type: "text" }); lab.value = s.label || ""; lab.oninput = function () { s.label = lab.value; changed(); };
        var nv = h("input", { type: "checkbox" }); nv.checked = !!s.nav; nv.onchange = function () { s.nav = nv.checked; changed(); };
        box.appendChild(h("div", { class: "secrow" }, [sw, h("div", { style: "display:flex;gap:10px;align-items:center" }, [h("span", { class: "id", text: s.id }), lab]),
          h("label", { class: "tg" }, [nv, "In menu"]),
          h("button", { type: "button", class: "mini", text: "↑", onclick: function () { if (i) { list.splice(i - 1, 0, list.splice(i, 1)[0]); draw(); changed(); } } }),
          h("button", { type: "button", class: "mini", text: "↓", onclick: function () { if (i < list.length - 1) { list.splice(i + 1, 0, list.splice(i, 1)[0]); draw(); changed(); } } })]));
      });
    }
    draw(); m.appendChild(box);
    m.appendChild(h("p", { class: "hint", text: "Tip: keep Home first. “Start a project” in the top bar always points to Contact." }));
  };
  P.look = function (m) {
    head(m, "Look & animation", "Brand colour, the live traffic simulation in the background, and motion effects.");
    var th = O(DATA, "theme"), b = O(DATA, "brand");
    m.appendChild(card("Brand", [fText("Company name", b, "name", "Shown as the wordmark when no logo image is set. The last letter I is coloured in the accent colour, as in the logo."), fText("Tagline", b, "tagline"),
      fMedia("Logo image (optional)", b, "logo", "image", "Leave empty to use the crisp text wordmark. Use a white or light logo on a transparent background."), fNum("Logo height (px)", b, "logoHeight", null, 16, 80)]));
    m.appendChild(card("Colours", [fColor("Accent colour", th, "accent", "The amber of the logo: #E8962D.")]));
    m.appendChild(card("Background animation", [
      fBool("Live traffic simulation in the background", th, "bgAnimation", "A real microsimulation of a signalised grid runs behind the whole site, like a video."),
      fRange("Strength below the top section (%)", th, "bgIntensity", 10, 100, "100 = as strong as at the top. 40 to 60 keeps text easy to read."),
      fMedia("Background video for the top section (optional)", th, "heroVideo", "video", "Plays muted and looped behind the headline, on top of the simulation. Keep it short (under 8 MB)."),
      fBool("Film grain texture", th, "grain", "A very light moving grain, like film.")]));
    m.appendChild(card("Motion", [fBool("Scroll animations", th, "motion", "Words rise in, cards fade up, the Method section scrolls sideways. Visitors who ask their device for reduced motion never see them."),
      fBool("Soft glow following the mouse", th, "cursorGlow", "Desktop only.")]));
  };
  P.seo = function (m) {
    head(m, "Search & sharing", "What Google shows, and the card shown when the link is shared on WhatsApp or LinkedIn.");
    var s = O(DATA, "site");
    m.appendChild(card("Search engines", [fText("Home page title (55 to 65 characters)", s, "metaTitle"), fText("Home page description (140 to 160 characters)", s, "metaDescription", null, 3), fText("Keywords", s, "keywords", "Comma separated.", 3)]));
    var cr = O(DATA, "careers"); m.appendChild(card("Careers page", [fText("Page title (55 to 65 characters)", cr, "metaTitle"), fText("Description (140 to 160 characters)", cr, "metaDescription", null, 3)]));
    m.appendChild(card("Your web address", [fText("Domain", s, "domain", "For example replicity.in (without https://). Used for the canonical link, sharing image and sitemap.xml. Without it, no sitemap is written."),
      online && liveHost() && RP.domain(DATA) !== liveHost() ? h("button", { type: "button", class: "b", style: "margin-top:10px", text: "Use " + liveHost(), onclick: function () { s.domain = liveHost(); changed(); render(); } }) : null]));
    m.appendChild(card("Sharing image", [fMedia("Image (1200 × 630)", s, "ogImage", "image")]));
  };
  function liveHost() { var x = location.hostname; return /\.[a-z]{2,}$/i.test(x) ? x : ""; }
  P.integrations = function (m) {
    head(m, "Analytics & Google", "Connect Google Analytics 4 and Google Search Console. Both values are identifiers, not passwords.");
    var a = O(DATA, "analytics"), s = O(DATA, "site"), ol = function (l) { return h("ol", { class: "steps", style: "margin-top:12px" }, l.map(function (t) { return h("li", { text: t }); })); };
    m.appendChild(card("Google Analytics 4", [fText("Measurement ID", a, "ga4Id", "Looks like G-AB12CD34EF. Leave empty to switch analytics off. Nothing is recorded inside this preview."),
      ol(["Open analytics.google.com › Admin › Create › Property. Set the time zone to India and the currency to INR.", "Data streams › Add stream › Web. Enter your website address and copy the Measurement ID.", "Paste it above and publish the website.", "Open your website in another tab, then Reports › Realtime in Analytics. Your visit appears within a minute.", "Admin › Events: mark career_application_submit, contact_form_submit and meeting_booking_click as key events once they have been received."])]));
    m.appendChild(card("Events that are recorded", [h("p", { class: "hint", style: "margin:0", text: "page_view · meeting_booking_click · meeting_request_submit (request form) · cv_upload · career_application_submit · contact_form_submit · cta_click. Names, emails, phone numbers and messages are never sent." })]));
    m.appendChild(card("Google Search Console", [fText("Verification code", s, "googleVerification", "Paste the “HTML tag” from Search Console, or only its content value."),
      ol(["Set your domain in “Search & sharing” first, so that sitemap.xml exists.", "Open search.google.com/search-console › Add property › URL prefix, and enter your full website address.", "Choose “HTML tag”, paste it above, publish, then click Verify.", "Sitemaps › enter sitemap.xml › Submit.", "In Analytics: Admin › Product links › Search Console links, to see search queries beside visits."])]));
  };
  P.hero = function (m) {
    head(m, "Hero (top of the page)", "The first screen. Three short lines read best; each word rises in.");
    var o = O(DATA, "hero");
    m.appendChild(card("Headline", [fText("Small label (optional, above the headline)", o, "eyebrow"), fText("Line 1", o, "line1"), fText("Line 2", o, "line2"), fText("Line 3 (optional)", o, "line3"), fText("Words to colour in the accent colour", o, "highlight", "Copy the exact word(s) from the lines above, e.g. tested."), fText("Paragraph", o, "lead", null, 4)]));
    m.appendChild(card("Buttons", [h("div", { class: "row" }, [fText("Main button (goes to Contact)", o, "ctaPrimary"), fText("Second button (goes to Services)", o, "ctaSecondary")])]));
  };
  P.ticker = function (m) { head(m, "Capability ticker", "The moving strip under the top section. Pauses when the mouse is over it."); m.appendChild(card(null, [fLines("Items", O(DATA, "ticker"), "items")])); };
  P.stats = function (m) {
    head(m, "At a glance", "The company in numbers, then the founder's project experience in a dark panel below it. Use real, checkable figures.");
    var o = O(DATA, "stats"); m.appendChild(headCard(o, true));
    var nums = function (k) { return fList(null, A(o, k), function (x) { return (x.value || "") + (x.suffix || "") + "  " + (x.label || ""); }, function (b, it, i, up) {
      b.appendChild(h("div", { class: "row" }, [live(fText("Number", it, "value"), up), live(fText("After the number (e.g. +, %, /30)", it, "suffix"), up)]));
      b.appendChild(live(fText("Label", it, "label"), up)); b.appendChild(fText("Small note", it, "note", null, 2));
    }, { value: "0", suffix: "", label: "New number", note: "" }, "Add number"); };
    m.appendChild(card("The company", [fText("Small label above the numbers", o, "groupLabel"), nums("items")]));
    m.appendChild(card("Founder's project experience", [fText("Small label", o, "founderLabel"), nums("founderItems")], "A dark panel with these numbers beside a map of India showing the cities."));
    var mp = O(o, "map"), cardOpts = function () { return [["", "(none)"]].concat(A(O(DATA, "work"), "items").filter(function (x) { return x && x.title; }).map(function (x) { return [x.title, x.title]; })); };
    var coords = function (b, it) { b.appendChild(h("div", { class: "row" }, [fNum("Latitude", it, "lat", "e.g. 23.2599", -90, 90, "any"), fNum("Longitude", it, "lng", "e.g. 77.4126", -180, 180, "any")])); b.appendChild(fSelect("Name on the map", it, "side", [["right", "Right of the dot"], ["left", "Left of the dot"], ["top", "Above the dot"], ["bottom", "Below the dot"]], "Move a name if it overlaps a nearby city.")); };
    m.appendChild(card("Project map", [
      fList("Cities", A(mp, "cities"), function (x) { return x.name; }, function (b, it, i, up) { b.appendChild(live(fText("City or site", it, "name"), up)); b.appendChild(fText("Small note under the name (optional)", it, "note", "e.g. Sagar, Madhya Pradesh. Shown when visitors open the city.")); coords(b, it); }, { name: "New city", note: "", lat: "", lng: "", side: "right" }, "Add city"),
      fList("Projects", A(mp, "projects"), function (x) { return (x.status === "ongoing" ? "Ongoing  ·  " : "Completed  ·  ") + (x.city ? x.city + "  ·  " : "") + (x.title || ""); }, function (b, it, i, up) {
        b.appendChild(live(fText("Project", it, "title", null, 2), up));
        b.appendChild(h("div", { class: "row" }, [live(fText("City (spelled as in Cities)", it, "city"), up), fSelect("Status", it, "status", [["ongoing", "Ongoing"], ["completed", "Completed"]])]));
        b.appendChild(fSelect("Opens this project card when clicked", it, "card", cardOpts(), "Optional. When visitors open the city, this project links to its card in Projects."));
      }, { title: "New project", city: "", status: "ongoing", card: "" }, "Add project"),
      h("div", { class: "row" }, [fText("Word for ongoing", mp, "ongoingLabel"), fText("Word for completed", mp, "completedLabel")]),
      h("div", { class: "row" }, [fText("Hint (computer)", mp, "hint"), fText("Hint (phone)", mp, "hintTouch")]),
      (function () { var b = h("div"), bs = O(mp, "base"); b.appendChild(h("label", { class: "l", text: "Base (the diamond the arcs start from)" })); b.appendChild(h("div", { class: "row" }, [fText("Place", bs, "name"), fText("Small label", bs, "label")])); b.appendChild(fBool("Show the base's name on the map", bs, "showName", "Off: only the diamond and its lines are shown; the legend explains it.")); coords(b, bs); return b; })()
    ], "Cities are placed by latitude and longitude on a map of India (with all of Jammu & Kashmir and Ladakh, as India shows it). To get coordinates, right-click the place in Google Maps and click the numbers to copy them. Pins grow with the number of projects; pointing at or tapping a city lists its projects beside the map."));
  };
  P.services = function (m) {
    head(m, "Services", "Each service is a row that opens, listed under its group. On desktop the animated drawing on the left changes as visitors scroll.");
    var o = O(DATA, "services"); m.appendChild(headCard(o, true));
    m.appendChild(card("Services", [fList(null, A(o, "items"), function (x) { return (x.code ? x.code + "  " : "") + (x.title || ""); }, function (b, it, i, up) {
      b.appendChild(h("div", { class: "row" }, [fText("Number", it, "code"), fText("Tag (short, capitals)", it, "tag")]));
      b.appendChild(fText("Group", it, "group", "A heading is shown above the first service of each group, e.g. Simulation & modelling. Keep services of one group together."));
      b.appendChild(live(fText("Title", it, "title"), up));
      b.appendChild(fSelect("Drawing", it, "icon", ICONS));
      b.appendChild(fText("One-line summary", it, "short", null, 2)); b.appendChild(fText("Full description", it, "detail", null, 5)); b.appendChild(fLines("Key points", it, "bullets"));
    }, { code: "12", group: "", icon: "micro", tag: "NEW", title: "New service", short: "", detail: "", bullets: [] }, "Add service")]));
  };
  P.method = function (m) {
    head(m, "Method", "Steps of your process. On desktop they slide sideways as visitors scroll.");
    var o = O(DATA, "method"); m.appendChild(headCard(o, true));
    m.appendChild(card("Steps", [fList(null, A(o, "steps"), function (x, i) { return (i + 1) + ". " + (x.title || ""); }, function (b, it, i, up) {
      b.appendChild(live(fText("Title", it, "title"), up)); b.appendChild(fText("Text", it, "body", null, 3)); b.appendChild(fText("Metric line (small, amber)", it, "metric"));
    }, { title: "New step", body: "", metric: "" }, "Add step")]));
  };
  P.lab = function (m) {
    head(m, "Flow lab", "The interactive speed, density and flow demonstration with a live ring-road simulation.");
    var o = O(DATA, "lab"); m.appendChild(headCard(o, true));
    m.appendChild(card("Model settings", [h("div", { class: "row" }, [fNum("Free-flow speed vf (km/h)", o, "vf", null, 20, 120), fNum("Jam density kj (veh/km)", o, "kj", null, 60, 220)]), fText("Note under the chart", o, "note", null, 2)]));
  };
  P.events = function (m) {
    head(m, "Kumbh & mass gatherings", "Events you are preparing for, the live crowd model, and what you plan.");
    var o = O(DATA, "events"); m.appendChild(headCard(o, true));
    m.appendChild(card("Events", [fList(null, A(o, "events"), function (x) { return (x.year || "") + "  " + (x.name || ""); }, function (b, it, i, up) {
      b.appendChild(live(fText("Event name", it, "name"), up)); b.appendChild(live(fText("Year", it, "year"), up)); b.appendChild(fText("Note", it, "note", null, 2));
    }, { name: "New event", year: "2029", note: "" }, "Add event")]));
    m.appendChild(card("Capabilities", [fList(null, A(o, "capabilities"), function (x) { return x.title; }, function (b, it, i, up) {
      b.appendChild(live(fText("Title", it, "title"), up)); b.appendChild(fText("Text", it, "body", null, 2));
    }, { title: "New capability", body: "" }, "Add capability")]));
    m.appendChild(card("Crowd model", [fText("Caption under the crowd model", o, "demoCaption", null, 2)]));
  };
  /* a list of photos (plain file paths) */
  function fPhotos(label, o, k, hint) {
    var box = h("div");
    function draw() {
      box.innerHTML = ""; var list = A(o, k);
      box.appendChild(h("label", { class: "l", text: label + " (" + list.length + ")" }));
      list.forEach(function (p, i) {
        var px = {}; Object.defineProperty(px, "v", { get: function () { return list[i]; }, set: function (v) { list[i] = v; } });
        box.appendChild(h("div", { class: "item" }, [h("div", { class: "ibody" }, [fMedia("Photo " + (i + 1), px, "v", "image"),
          h("div", { class: "tb-row" }, [h("button", { type: "button", class: "mini", text: "↑", title: "Move up", onclick: function () { if (i) { list.splice(i - 1, 0, list.splice(i, 1)[0]); draw(); changed(); } } }),
            h("button", { type: "button", class: "mini del", text: "Delete photo", onclick: function () { list.splice(i, 1); draw(); changed(); } })])])]));
      });
      box.appendChild(h("button", { type: "button", class: "b add", text: "+ Add photo", onclick: function () { list.push(""); draw(); changed(); } }));
      if (hint) box.appendChild(h("p", { class: "hint", text: hint }));
    }
    draw(); return box;
  }
  /* Per-project watermark. The dashboard keeps the settings; "Apply watermarks.bat" (in _site-tools, beside the website
     folders) burns them into the files from the untouched originals, so downloaded copies keep the mark. */
  var WM_TEXT = "Kushal Khivansara · Traffic simulation";
  function wmColours(it, lightBg) { // the same rules as _site-tools/watermark.js
    var mode = it.wmColor || "auto", c = mode === "white" ? "#ffffff" : mode === "dark" ? "#1a1a1a" : mode === "custom" ? (it.wmCustom || "#E8962D") : (lightBg ? "#1a1a1a" : "#ffffff");
    var corner = mode === "auto" ? "#ffffff" : c, rgb = parseInt(corner.slice(1), 16), lum = (0.299 * (rgb >> 16 & 255) + 0.587 * (rgb >> 8 & 255) + 0.114 * (rgb & 255)) / 255;
    var cn = parseInt(c.slice(1), 16), clum = (0.299 * (cn >> 16 & 255) + 0.587 * (cn >> 8 & 255) + 0.114 * (cn & 255)) / 255;
    return { centre: c, corner: corner, box: lum > 0.5 ? "rgba(0,0,0,.45)" : "rgba(255,255,255,.65)", edge: clum > 0.5 ? "0,0,0" : "255,255,255" };
  }
  function wmBlock(it, o) {
    if (it.wmStrength == null) it.wmStrength = 40;
    var pv = h("div", { style: "display:flex;gap:10px;flex-wrap:wrap;margin:6px 0 4px" });
    function draw() {
      pv.innerHTML = "";
      var on = it.watermark !== false, txt = o.watermarkText || WM_TEXT, a = Math.min(70, Math.max(10, +it.wmStrength || 40)) / 100;
      [["#f1efe8", true, "Light picture"], ["#1d2733", false, "Dark picture"]].forEach(function (b) {
        var c = wmColours(it, b[1]);
        pv.appendChild(h("div", { style: "position:relative;width:260px;height:120px;border-radius:8px;overflow:hidden;background:" + b[0] + ";font:12px Inter,Segoe UI,sans-serif" }, [
          h("span", { style: "position:absolute;left:8px;top:6px;font-size:10px;color:" + (b[1] ? "#666" : "#aaa"), text: b[2] + (on ? "" : " · no watermark") }),
          on ? h("span", { style: "position:absolute;left:0;right:0;top:50%;transform:translateY(-50%);text-align:center;white-space:nowrap;font-size:13px;color:" + c.centre + ";opacity:" + a + ";text-shadow:0 0 1px rgba(" + c.edge + ",.75),0 0 1px rgba(" + c.edge + ",.75)", text: txt }) : null,
          on ? h("span", { style: "position:absolute;right:8px;bottom:8px;padding:2px 6px;font-size:9px;border-radius:3px;color:" + c.corner + ";background:" + c.box, text: txt }) : null]));
      });
    }
    var box = h("div", { style: "border:1px solid rgba(127,127,127,.3);border-radius:10px;padding:4px 14px 12px;margin-top:14px" }, [
      fBool("Watermark this project's video and photos", it, "watermark", "Your name across the middle and in the corner, burned into the files so copies keep it.", true),
      h("div", { class: "row" }, [fSelect("Watermark colour", it, "wmColor", [["auto", "Auto (best contrast)"], ["white", "White"], ["dark", "Dark grey"], ["custom", "Custom colour"]]),
        fColor("Custom colour", it, "wmCustom", "Used when the colour is Custom. Auto: dark text on light pictures, white on dark.")]),
      fRange("Strength of the middle mark (%)", it, "wmStrength", 10, 70),
      h("label", { class: "l", text: "Preview" }), pv,
      h("p", { class: "hint", text: "The files change when you save to the website folder and then double-click “Apply watermarks.bat” in the _site-tools folder. It keeps the originals in “Project media originals (no watermark)” and rebuilds the pages. Then upload files/media/projects, index.html and src/content.js." })]);
    ["input", "change", "click"].forEach(function (ev) { box.addEventListener(ev, function () { setTimeout(draw, 0); }); });
    draw(); return box;
  }
  P.work = function (m) {
    head(m, "Projects", "The founder's project experience, each study with its own video and photos. Check that each client has agreed before naming them.");
    var o = O(DATA, "work"); m.appendChild(headCard(o, true));
    m.appendChild(card("Watermark", [fText("Watermark text", o, "watermarkText", "Used on every project that has its watermark on. Blank: " + WM_TEXT + ". Colour and strength are set on each project below.")]));
    m.appendChild(card("Projects", [fList(null, A(o, "items"), function (x) { return (x.title || "") + (x.place ? "  ·  " + x.place : ""); }, function (b, it, i, up) {
      b.appendChild(live(fText("Title", it, "title"), up));
      b.appendChild(h("div", { class: "row" }, [live(fText("Place", it, "place"), up), fText("Year", it, "year")]));
      b.appendChild(fText("Badge on the picture (model type)", it, "kind"));
      b.appendChild(fText("Summary (blank line = new paragraph)", it, "summary", null, 5)); b.appendChild(fLines("Key figures (one per line)", it, "metrics"));
      b.appendChild(fMedia("Video (MP4, under 25 MB)", it, "video", "video", "Keep each video under 25 MB so it can be hosted with the website. Narrated videos open in a player with sound."));
      b.appendChild(h("div", { class: "row" }, [fText("Text on the play button", it, "videoLabel"), fText("Length shown (e.g. 3:46)", it, "duration")]));
      b.appendChild(fBool("Play silently in a loop on the card", it, "loop", "For short footage without sound, such as drone clips. Off: a play button opens the video with sound."));
      b.appendChild(fMedia("Cover picture", it, "poster", "image", "Shown before the video plays, or on its own when there is no video. Without any picture the card shows text only."));
      b.appendChild(fPhotos("Photos from the study", it, "photos", "Small thumbnails under the text. Visitors click one to see it full size."));
      b.appendChild(wmBlock(it, o));
    }, { title: "New project", place: "", year: "", kind: "", summary: "", metrics: [], video: "", poster: "", videoLabel: "Watch the video", duration: "", loop: false, photos: [], image: "", watermark: true, wmColor: "auto", wmCustom: "", wmStrength: 40 }, "Add project")]));
    m.appendChild(card("Research", [fText("Heading", o, "researchHeading"), fText("Note", o, "researchIntro", null, 2), fList(null, A(o, "research"), function (x) { return x.title; }, function (b, it, i, up) {
      b.appendChild(live(fText("Title", it, "title"), up)); b.appendChild(h("div", { class: "row" }, [fText("Place", it, "place"), fText("Year", it, "year")])); b.appendChild(fText("Summary", it, "summary", null, 3));
    }, { title: "New research project", place: "", year: "", summary: "" }, "Add research project")], "Research projects, listed compactly below the project cards."));
  };
  P.products = function (m) {
    head(m, "Products", "Your own software. Without a screenshot, an animated drawing is shown.");
    var o = O(DATA, "products"); m.appendChild(headCard(o, true));
    m.appendChild(card("Products", [fList(null, A(o, "items"), function (x) { return x.name; }, function (b, it, i, up) {
      b.appendChild(live(fText("Name", it, "name"), up)); b.appendChild(h("div", { class: "row" }, [fText("Kind", it, "kind"), fText("Status (green dot), e.g. In development", it, "status")]));
      b.appendChild(fText("Description", it, "body", null, 4)); b.appendChild(fLines("Key points", it, "bullets"));
      b.appendChild(fMedia("Screenshot (optional)", it, "image", "image")); b.appendChild(fText("Link (optional)", it, "link", "Empty = “Request access” goes to the contact form."));
    }, { name: "New product", kind: "", status: "", body: "", bullets: [], image: "", link: "" }, "Add product")]));
  };
  P.sectors = function (m) {
    head(m, "Who we work with", "Agencies and departments, shown as a large list. Name real agency types, e.g. NHAI, state PWD.");
    var o = O(DATA, "sectors"); m.appendChild(headCard(o));
    m.appendChild(card("Client types", [fList(null, A(o, "items"), function (x) { return x.title; }, function (b, it, i, up) { b.appendChild(live(fText("Title", it, "title"), up)); b.appendChild(fText("Text", it, "body", null, 2)); }, { title: "New client type", body: "" }, "Add")]));
  };
  P.team = function (m) {
    head(m, "Team", "Manage the team profiles, portraits, CVs and the advisory-support line.");
    var o = O(DATA, "team"); m.appendChild(headCard(o, true, "Company story (blank line = new paragraph)"));
    m.appendChild(card("People", [fList(null, A(o, "members"), function (x) { return (x.name || "") + (x.role ? "  ·  " + x.role : ""); }, function (b, it, i, up) {
      b.appendChild(live(fText("Name", it, "name"), up)); b.appendChild(h("div", { class: "row" }, [live(fText("Role", it, "role"), up), fText("Credential", it, "credential")]));
      b.appendChild(fText("Short bio", it, "bio", null, 4)); b.appendChild(fMedia("Photo (square works best)", it, "photo", "image", null, 640)); b.appendChild(fText("LinkedIn link (optional)", it, "linkedin"));
      b.appendChild(fMedia("CV (PDF, optional)", it, "cv", "pdf", "Up to 5 MB. Shown as “View CV” on this person's card. Anyone visiting the website can open this file. Leave out private details such as a home address or ID numbers."));
    }, { name: "New person", role: "", credential: "", bio: "", photo: "", linkedin: "", cv: "" }, "Add person")]));
    m.appendChild(card("Team section footer", [fText("Technical & advisory support line", o, "supportTitle"), fText("Specialties line", o, "supportText")]));
    m.appendChild(card("Brand film", [fBool("Show the “watch the film” button", o, "film"), fMedia("Video file", o, "filmSrc", "video"), fText("Button text", o, "filmLabel")]));
  };
  P.advisory = function (m) {
    head(m, "Advisors", "Technical advisors and support, shown below the team in compact cards, under their group. Add a photo, bio or LinkedIn link to any person and the card grows to show it. Drag ⋮⋮ or use the arrows to reorder.");
    var o = O(DATA, "advisory"); if (!A(o, "members").length) m.appendChild(h("div", { class: "callout", text: "This section and its menu link appear on the website as soon as the first advisor is added." }));
    m.appendChild(headCard(o, true));
    m.appendChild(card("Advisors", [fList(null, A(o, "members"), function (x) { return (x.name || "") + (x.group ? "  ·  " + x.group : ""); }, function (b, it, i, up) {
      b.appendChild(live(fText("Full name", it, "name"), up)); b.appendChild(live(fText("Designation / affiliation", it, "role"), up));
      b.appendChild(fText("Group", it, "group", "People with the same group are shown together under it, e.g. Technical advisors or Technical support."));
      b.appendChild(fText("Short professional bio", it, "bio", null, 4)); b.appendChild(fMedia("Photo (square works best)", it, "photo", "image", "Without a photo, the initials are shown.", 640)); b.appendChild(fText("LinkedIn link (optional)", it, "linkedin", "Full address, starting with https://"));
    }, { name: "New advisor", role: "", group: "Technical support", bio: "", photo: "", linkedin: "" }, "Add advisor")]));
  };
  P.careers = function (m) {
    head(m, "Careers page & roles", "The page careers.html lists the open roles. Each role's Apply button opens its own application form, and every application is emailed to you with the CV attached.");
    var o = O(DATA, "careers"), day = new Date(Date.now() + 19800000).toISOString().slice(0, 10);
    m.appendChild(card(null, [fBool("Show the Careers page", o, "show", "Off: the menu and footer links disappear and search engines are told to ignore the page.")]));
    m.appendChild(card("Open roles", [fList(null, A(o, "jobs"), function (x) { return (x.jobId ? x.jobId + "  " : "") + (x.title || "") + (x.open === false ? "  ·  closed" : x.closes && x.closes < day ? "  ·  closing date passed" : "") + (x.location ? "  ·  " + x.location : ""); }, function (b, it, i, up) {
      b.appendChild(fBool("Open for applications", it, "open", "Off keeps the role here but hides it from the website."));
      b.appendChild(h("div", { class: "row" }, [live(fText("Job ID", it, "jobId", "e.g. RP03/2026. Shown on the role and in the email subject."), up), live(fText("Position / job title", it, "title"), up)]));
      b.appendChild(h("div", { class: "row" }, [fSelect("Type", it, "type", [["Full-time", "Full-time"], ["Part-time", "Part-time"], ["Internship", "Internship"], ["Contract", "Contract"]]), live(fText("Location", it, "location"), up)]));
      b.appendChild(h("div", { class: "row" }, [fText("Experience (optional)", it, "experience", "For example 2 to 4 years"), fDate("Apply by (optional)", it, "closes", "The role disappears after this day.")]));
      b.appendChild(fText("Job description", it, "summary", "Needed for the role to appear in Google job search.", 4)); b.appendChild(fLines("Responsibilities (optional)", it, "responsibilities")); b.appendChild(fLines("Eligibility and requirements", it, "requirements")); b.appendChild(fDate("Posted on", it, "posted"));
    }, { jobId: "", title: "New role", type: "Full-time", location: "Chhatrapati Sambhajinagar", experience: "", closes: "", summary: "", responsibilities: [], requirements: [], posted: day, open: true }, "Add job role"), fText("Text when no role is open", o, "noJobsText", null, 3)]));
    m.appendChild(card("Top of the page", [fText("Small label", o, "eyebrow"), fText("Headline", o, "heading", null, 2), fText("Introduction", o, "intro", null, 4), fText("Menu label", o, "label")]));
    m.appendChild(card("Where applications are sent", [
      fText("Recruitment email", o, "email", "Every application arrives here, with all the details and the CV attached."),
      fText("Custom form address (optional)", o, "endpoint", "Leave empty to use FormSubmit with the email above. Fill it in only to use another service that accepts file uploads."),
      h("div", { class: "callout" }, [h("b", { text: "One-time setup. " }), "The first application sent from the live website makes FormSubmit email the recruitment address an activation link. Open that email and click Activate once; from then on every application arrives directly. Keep an eye on the spam folder the first time."])
    ]));
    var j0 = openJobs()[0] || { jobId: "RP01/2026", title: "Traffic Simulation Engineer" };
    m.appendChild(card("What you receive", [h("p", { style: "margin:0 0 8px", text: "Subject: Job Application " + (j0.jobId ? j0.jobId + " " : "") + j0.title + " | applicant name" }),
      h("p", { class: "hint", style: "margin:0", text: "The email lists the position, job ID, name, email, contact number, qualification, institute, experience, current city, earliest joining date, portfolio or LinkedIn, skills and note, with the CV (PDF or Word, up to 5 MB) attached. Reply to the email to answer the applicant directly." })]));
    m.appendChild(card("Headings and form", [h("div", { class: "row" }, [fText("Roles heading", o, "rolesHeading"), fText("Form heading", o, "formHeading")]), fText("Form introduction", o, "formIntro", null, 2), fText("Option for people without a specific role", o, "generalLabel"), fText("Consent line above the button", o, "consent", null, 2), fText("Thank-you message after sending", o, "thanks", null, 2)]));
  };
  function openJobs() { var d = new Date(Date.now() + 19800000).toISOString().slice(0, 10); return A(O(DATA, "careers"), "jobs").filter(function (j) { return j && j.title && j.open !== false && (!j.closes || j.closes >= d); }); }
  var appF = { position: "", status: "", from: "", to: "", page: 1 }, appOpen = 0;
  P.applications = function (m) {
    head(m, "Applications", "CVs and details sent through the Careers page. Only signed-in administrators can see them.");
    if (!online) { m.appendChild(h("div", { class: "callout warn", text: "Applications are stored on your web hosting. Open yourdomain/admin.html online and sign in to see them." })); return; }
    var bar = h("div", { class: "card filters" }), list = h("div", { class: "apps", "aria-live": "polite" }), filled = false; m.appendChild(bar); m.appendChild(list);
    function when(s) { return new Date(s).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }); }
    function filters(r) {
      filled = true; bar.innerHTML = "";
      var sel = function (label, k, opts) { var s = h("select", { "aria-label": label }, [h("option", { value: "", text: "All" })].concat(opts.map(function (x) { return h("option", { value: x[0], text: x[1] }); }))); s.value = appF[k]; s.onchange = function () { appF[k] = s.value; appF.page = 1; load(); }; return h("div", {}, [h("label", { class: "l", text: label }), s]); };
      var date = function (label, k) { var i = h("input", { type: "date", "aria-label": label }); i.value = appF[k]; i.onchange = function () { appF[k] = i.value; appF.page = 1; load(); }; return h("div", {}, [h("label", { class: "l", text: label }), i]); };
      [sel("Position", "position", r.positions.map(function (p) { return [p, p]; })), sel("Status", "status", r.statuses.map(function (s) { return [s, s + " (" + (r.counts[s] || 0) + ")"]; })), date("Received from", "from"), date("Received to", "to"),
        h("button", { type: "button", class: "b", text: "Clear filters", onclick: function () { appF = { position: "", status: "", from: "", to: "", page: 1 }; load(); } })].forEach(function (x) { bar.appendChild(x); });
    }
    function row(a, r) {
      var open = appOpen === a.id, st = h("select", { "aria-label": "Status of " + a.name }, r.statuses.map(function (s) { return h("option", { value: s, text: s }); })); st.value = a.status;
      st.onchange = function () { api("application.status", { body: { id: a.id, status: st.value } }).then(function () { toast(a.name + ": " + st.value); load(); }).catch(function (e) { st.value = a.status; toast(e.message, true); }); };
      var it = h("div", { class: "item app s-" + a.status.toLowerCase() }, [h("div", { class: "ihead" }, [
        h("button", { type: "button", class: "ititle", "aria-expanded": String(open), onclick: function () { appOpen = open ? 0 : a.id; draw(r); } }, [a.name, h("small", { text: a.position + " · " + when(a.created_at) })]),
        h("div", { class: "iact" }, [st, h("a", { class: "mini dl", href: "api/index.php?a=cv&id=" + a.id, text: "Download CV" })])])]);
      if (open) it.appendChild(h("div", { class: "ibody" }, [h("dl", {}, [["Email", h("a", { href: "mailto:" + a.email, text: a.email })], ["Contact number", h("a", { href: "tel:" + a.phone.replace(/[^\d+]/g, ""), text: a.phone })], ["Position", a.position], ["Received", when(a.created_at) + " IST"], ["Reference", a.ref], ["CV", a.cv_name + " (" + Math.max(1, Math.round(a.cv_size / 1024)) + " KB)"], ["Message", a.message || "None"]].reduce(function (l, x) { return l.concat([h("dt", { text: x[0] }), h("dd", {}, [x[1]])]); }, [])),
        h("button", { type: "button", class: "mini del", text: "Delete application and CV", onclick: function () { if (confirm("Permanently delete the application and CV of " + a.name + "?")) api("application.delete", { body: { id: a.id } }).then(function () { toast("Application deleted"); load(); }).catch(function (e) { toast(e.message, true); }); } })]));
      return it;
    }
    function draw(r) {
      list.innerHTML = ""; list.appendChild(h("p", { class: "hint", style: "margin:0 0 10px", text: r.total + (r.total === 1 ? " application" : " applications") }));
      if (!r.items.length) list.appendChild(h("div", { class: "callout", text: appF.position || appF.status || appF.from || appF.to ? "No applications match these filters." : "No applications yet. They appear here as soon as someone applies." }));
      r.items.forEach(function (a) { list.appendChild(row(a, r)); });
      if (r.total > r.size) list.appendChild(h("div", { class: "tb-row" }, [h("button", { type: "button", class: "b", text: "← Newer", disabled: r.page < 2, onclick: function () { appF.page--; load(); } }), h("span", { class: "status", text: "Page " + r.page + " of " + Math.ceil(r.total / r.size) }), h("button", { type: "button", class: "b", text: "Older →", disabled: r.page * r.size >= r.total, onclick: function () { appF.page++; load(); } })]));
    }
    function load() {
      if (!filled) list.appendChild(h("p", { class: "hint", text: "Loading…" }));
      api("applications&" + new URLSearchParams(appF)).then(function (r) { if (cur !== "applications") return; filters(r); if (!r.items.length && appF.page > 1) { appF.page--; return load(); } draw(r); }).catch(function (e) { list.innerHTML = ""; list.appendChild(h("div", { class: "callout warn", text: "Applications could not be loaded: " + e.message })); });
    }
    load();
  };
  P.clients = function (m) {
    head(m, "Our clients", "A wall of client logos and names. Add the logos, then switch the section on (left). It stays off the website while the list is empty.");
    var o = O(DATA, "clients"); m.appendChild(headCard(o, true));
    m.appendChild(card("Clients", [fList(null, A(o, "items"), function (x) { return x.name; }, function (b, it, i, up) {
      b.appendChild(live(fText("Name", it, "name"), up));
      b.appendChild(fMedia("Logo", it, "logo", "image", "PNG or SVG with a transparent background works best. Logos show in grey and turn to colour when pointed at.", 600));
      b.appendChild(fText("Website (optional)", it, "link"));
    }, { name: "New client", logo: "", link: "" }, "Add client")]));
  };
  P.voices = function (m) {
    head(m, "Client voices", "Testimonials. Switch this section on (left) once you have real quotes with permission.");
    var o = O(DATA, "voices"); m.appendChild(headCard(o));
    m.appendChild(card("Quotes", [fList(null, A(o, "items"), function (x) { return x.name; }, function (b, it, i, up) { b.appendChild(fText("Quote", it, "quote", null, 4)); b.appendChild(live(fText("Name", it, "name"), up)); b.appendChild(fText("Designation, organisation", it, "role")); }, { quote: "", name: "New quote", role: "" }, "Add quote")]));
  };
  P.faq = function (m) {
    head(m, "FAQ", "Questions that open and close.");
    var o = O(DATA, "faq"); m.appendChild(headCard(o));
    m.appendChild(card("Questions", [fList(null, A(o, "items"), function (x) { return x.q; }, function (b, it, i, up) { b.appendChild(live(fText("Question", it, "q"), up)); b.appendChild(fText("Answer", it, "a", null, 4)); }, { q: "New question?", a: "" }, "Add question")]));
  };
  P.contact = function (m) {
    head(m, "Contact & enquiry form", "Your details and how the form reaches you.");
    var o = O(DATA, "contact");
    m.appendChild(card("Heading", [fText("Small label", o, "eyebrow"), fText("Heading", o, "heading", null, 2), fText("Paragraph", o, "lead", null, 3)]));
    m.appendChild(card("Details", [h("div", { class: "row" }, [fText("Email", o, "email"), fText("Phone", o, "phone")]), fText("WhatsApp number (digits with country code, e.g. 919960251525)", o, "whatsapp", "Shows the WhatsApp button. Leave empty to hide it."),
      fText("Address", o, "address", null, 3), fText("Hours", o, "hours"), fText("Map link", o, "mapUrl", "Paste the full address-bar link of your place on Google Maps, or the Share › Embed a map code. Short maps.app.goo.gl links open correctly, but the map preview then uses the Address above.")]));
    m.appendChild(card("Enquiry form", [fText("Form service address (optional)", o, "formEndpoint", "Without it, the form opens the visitor's email app with the enquiry ready to send to your email. For messages straight to your inbox, create a free form at formspree.io and paste its address (https://formspree.io/f/…) here."),
      fLines("Project types visitors can tick", o, "projectTypes")]));
  };
  P.meeting = function (m) {
    head(m, "Meet Schedule", "The “Meet Schedule” button in the header, mobile menu, contact section and footer. With a Calendly link, every button opens your Calendly scheduler over the page.");
    var o = O(DATA, "meeting");
    m.appendChild(card("Button", [fText("Button text", o, "label"),
      fText("Calendly link", o, "bookingUrl", "For example https://calendly.com/replicity/30min . Calendly emails every booking, with its date and time, to the email address of the Calendly account, so create the account with replicityofficial@gmail.com (or add it under Calendly › Notifications)."),
      h("div", { class: "callout" }, ["Use Replicity's own Calendly link here. A link from another company's account sends the bookings to that company's inbox."])]));
    m.appendChild(card("Request form", [h("p", { class: "hint", style: "margin:0", text: "Used only while the Calendly link above is empty. The request, with the chosen day and time, is emailed automatically to the address below (through FormSubmit, which asks for a one-time activation the first time), or sent to the form service set in Contact & form." }), fText("Requests are emailed to", o, "notifyEmail"), fText("Heading", o, "heading"), fText("Short introduction", o, "intro", null, 2),
      fLines("Ways to meet", o, "modes", "One per line, e.g. Video call (Google Meet)."),
      fLines("Time slots (IST, 24-hour)", o, "slots", "One per line, e.g. 10:00"),
      h("div", { class: "row" }, [fNum("Days offered ahead", o, "days", "Working days from tomorrow.", 3, 30), fNum("Meeting length (minutes)", o, "duration", null, 15, 120, 15)]),
      fBool("Offer Saturdays", o, "saturdays", "Sundays are never offered.")]));
  };
  P.footer = function (m) {
    head(m, "Footer", "Bottom of every page.");
    var o = O(DATA, "footer");
    m.appendChild(card(null, [fText("Short description", o, "note", null, 2), h("div", { class: "row" }, [fText("GSTIN (optional)", o, "gstin"), fText("Registration line (optional)", o, "udyam")]), fText("LinkedIn company page (optional)", o, "linkedin"), fText("Copyright name", o, "copyright")]));
  };
  P.publish = function (m) {
    head(m, "Save & publish", "Put your changes into the website folder, then online.");
    var fs = !!W.showDirectoryPicker;
    if (online) {
      m.appendChild(card("Publish to the live website", [h("p", { style: "margin:0 0 10px", text: "Updates the home page, careers page, sitemap.xml and robots.txt on this server at once. The last 20 versions of the content are kept on the server." }), h("button", { type: "button", class: "b ok", text: "Publish to live website", onclick: publishLive })]));
      var cp = h("input", { type: "password", autocomplete: "current-password", "aria-label": "Current password" }), np = h("input", { type: "password", autocomplete: "new-password", "aria-label": "New password" });
      m.appendChild(card("Dashboard password", [h("div", { class: "row" }, [h("div", {}, [h("label", { class: "l", text: "Current password" }), cp]), h("div", {}, [h("label", { class: "l", text: "New password (10 or more)" }), np])]), h("button", { type: "button", class: "b", style: "margin-top:12px", text: "Change password", onclick: function () { api("password", { body: { current: cp.value, password: np.value } }).then(function (r) { csrf = r.csrf; cp.value = np.value = ""; toast("Password changed"); }).catch(function (e) { toast(e.message, true); }); } })]));
    }
    m.appendChild(card("1 · Save into the website folder", [h("p", { style: "margin:0 0 10px", text: fs ? "Writes index.html, careers.html, src/content.js, sitemap.xml and robots.txt, and copies new photos and videos into files/media." : "This browser cannot write to folders. Use Chrome or Edge, or download the website as a .zip below." }),
      h("div", { style: "display:flex;gap:8px;flex-wrap:wrap" }, [h("button", { type: "button", class: "b", text: dir ? "Folder connected ✓" : "Connect website folder", onclick: function () { connect().then(function () { render(); }).catch(function () {}); } }), h("button", { type: "button", class: "b ok", text: "Save to website folder", disabled: !fs, onclick: saveToFolder })])]));
    m.appendChild(card("2 · Or download everything", [h("p", { style: "margin:0 0 10px", text: "A .zip of the complete website, ready to upload. Photos already in files/media are included when the folder is connected." }),
      h("div", { style: "display:flex;gap:8px;flex-wrap:wrap" }, [h("button", { type: "button", class: "b", text: "Download website (.zip)", onclick: downloadZip }), h("button", { type: "button", class: "b", text: "Download content.js only", onclick: downloadContent })])]));
    m.appendChild(card("3 · Put it online (Hostinger or any web host)", [h("ol", { class: "steps" }, [
      h("li", { text: "hPanel › Websites › File Manager › open public_html." }),
      h("li", { text: "Upload everything inside the replicity-site folder (keep the src, files and api folders, and the hidden file .htaccess)." }),
      h("li", { text: "Set your domain in “Search & sharing” so Google gets a sitemap." }),
      h("li", { text: "Open yourdomain/admin.html, create the password, and publish later edits from there. Or save here and upload index.html, careers.html, src/content.js, sitemap.xml and new files in files/media." })])]));
  };

  /* ---------- sidebar and page render ---------- */
  function renderTabs() {
    var nav = D.getElementById("tabs"); nav.innerHTML = "";
    PAGES.forEach(function (p) {
      if (p.g) nav.appendChild(h("div", { class: "grp", text: p.g }));
      var s = p.sec ? secEntry(p.sec) : null, off = s && s.show === false;
      var row = h("div", { class: "tabrow" + (off ? " off" : "") });
      row.appendChild(h("button", { type: "button", class: "tab" + (cur === p.id ? " on" : ""), onclick: function () { cur = p.id; render(); showPage(p.id === "careers" ? "careers" : p.id === "applications" ? framePage : "home", p.sec || (p.id === "footer" || p.id === "meeting" ? "contact" : null)); D.getElementById("mainwrap").scrollTop = 0; } }, [h("span", { class: "ic", text: p.ic || "·" }), h("span", { text: p.t })]));
      if (s) { var sw = h("button", { type: "button", class: "sw sm" + (off ? "" : " on"), title: off ? "Hidden: click to show" : "Shown: click to hide" }); sw.onclick = function () { s.show = s.show === false; renderTabs(); changed(); if (cur === "sections") render(); }; row.appendChild(sw); }
      nav.appendChild(row);
    });
  }
  function render() { renderTabs(); var m = D.getElementById("main"); m.innerHTML = ""; (P[cur] || P.start)(m); }

  /* ---------- files: folder access ---------- */
  function setFolder(hd) { dir = hd; var c = D.getElementById("folderChip"); c.textContent = hd ? "Website folder: " + hd.name : "Website folder: not connected"; c.classList.toggle("on", !!hd); D.getElementById("connect").textContent = hd ? "Change folder" : "Connect website folder"; }
  function perm(hd) { return hd.queryPermission({ mode: "readwrite" }).then(function (p) { return p === "granted" ? p : hd.requestPermission({ mode: "readwrite" }); }); }
  function connect() {
    if (!W.showDirectoryPicker) { alert("Saving straight into a folder works in Google Chrome and Microsoft Edge. In this browser, use “Download website (.zip)”."); return Promise.reject("unsupported"); }
    return W.showDirectoryPicker({ id: "replicity-site", mode: "readwrite" }).then(function (hd) {
      return hd.getFileHandle("index.html").then(function () { return hd; }, function () { if (!confirm("This folder has no index.html. Use it anyway as the website folder?")) throw "cancel"; return hd; });
    }).then(function (hd) { setFolder(hd); idbSet("dir", hd).catch(function () {}); status("Connected to " + hd.name); return hd; });
  }
  function dirFor(path, create) {
    var parts = path.split("/"), name = parts.pop();
    return parts.reduce(function (p, seg) { return p.then(function (d) { return d.getDirectoryHandle(seg, { create: create }); }); }, Promise.resolve(dir)).then(function (d) { return { dir: d, name: name }; });
  }
  function writePath(path, data) { return dirFor(path, true).then(function (x) { return x.dir.getFileHandle(x.name, { create: true }); }).then(function (fh) { return fh.createWritable(); }).then(function (w) { return w.write(data).then(function () { return w.close(); }); }); }
  function readPath(path, asText) { if (!dir) return Promise.resolve(null); return dirFor(path, false).then(function (x) { return x.dir.getFileHandle(x.name); }).then(function (fh) { return fh.getFile(); }).then(function (f) { return asText ? f.text() : f.arrayBuffer(); }).catch(function () { return null; }); }
  function engine(path) { return readPath(path, true).then(function (t) { return t || FILES[path] || ""; }); }

  /* ---------- build ---------- */
  function contentJs(o) { return "/* Replicity website content. Edit from admin.html (the dashboard), not by hand. */\nwindow.RP_CONTENT = " + JSON.stringify(o, null, 2) + ";\n"; }
  function extractMedia(o) { // data: URLs -> files/media/*
    var files = [], seen = {};
    (function walk(x) {
      Object.keys(x).forEach(function (k) {
        var v = x[k];
        if (typeof v === "string" && v.indexOf("data:") === 0) {
          var d = dataToBytes(v); if (!d) return; var hsh = 0; for (var i = 0; i < v.length; i += 7) hsh = (hsh * 31 + v.charCodeAt(i)) >>> 0;
          var name = "files/media/upload-" + hsh.toString(36) + "." + extFor(d.mime); if (!seen[name]) { seen[name] = 1; files.push({ name: name, data: d.bytes }); } x[k] = name;
        } else if (v && typeof v === "object") walk(v);
      });
    })(o);
    return files;
  }
  var sitemap = RP.sitemap, robots = RP.robots;
  function buildPages(content) { // { "index.html": …, "careers.html": … }
    return Promise.all([engine("src/index.template.html"), engine("src/styles.css"), engine("src/app.js")]).then(function (r) {
      if (!r[0] || !r[1] || !r[2]) throw new Error("Website engine files are missing (src/index.template.html, styles.css, app.js).");
      var o = {}; Object.keys(RP.PAGES).forEach(function (p) { o[RP.PAGES[p]] = RP.buildPage(r[0], r[1], r[2], content, p); }); return o;
    });
  }
  function publishLive() {
    var btn = D.getElementById("publish"); btn.disabled = true; status("Publishing…");
    if (!RP.domain(DATA) && liveHost() && confirm("No domain is set, so Google would get no sitemap. Use " + liveHost() + "?")) O(DATA, "site").domain = liveHost();
    var out = clone(DATA), media = extractMedia(out), sentAs = JSON.stringify(DATA);
    return Promise.all(media.map(function (f) { return uploadMedia(f.name.split("/").pop(), new Blob([f.data])).then(function (p) { if (p !== f.name) out = JSON.parse(JSON.stringify(out).split(JSON.stringify(f.name)).join(JSON.stringify(p))); }); })).then(function () { return buildPages(out); }).then(function (files) {
      files["src/content.js"] = contentJs(out); files["robots.txt"] = robots(out); var sm = sitemap(out); if (sm) files["sitemap.xml"] = sm;
      var send = function (force) { return api("publish", { body: { base: baseRev, force: force, files: files } }); };
      return send(false).catch(function (e) { if (e.info && e.info.conflict && confirm("The live website was changed since you started this draft (from another browser, or by an upload). Publish anyway and replace those changes?")) return send(true); throw e; });
    }).then(function (r) {
      baseRev = r.rev; if (JSON.stringify(DATA) === sentAs) { DATA = out; lastSnap = JSON.stringify(DATA); render(); } // keep anything typed while publishing
      saveDraft(true); status("Published at " + new Date().toLocaleTimeString()); toast("Published to the live website");
      D.getElementById("frame").src = RP.PAGES[framePage] + "?t=" + Date.now();
    }).catch(function (e) { status("Not published"); toast("Not published: " + e.message, true); }).then(function () { btn.disabled = false; });
  }
  function saveToFolder() {
    var go = dir ? perm(dir).then(function (p) { if (p !== "granted") throw "denied"; }) : connect();
    return go.then(function () {
      status("Saving…");
      var out = clone(DATA), media = extractMedia(out);
      return Promise.all(media.map(function (f) { return writePath(f.name, f.data); })).then(function () { return buildPages(out); }).then(function (pages) {
        var jobs = Object.keys(pages).map(function (p) { return writePath(p, pages[p]); }).concat([writePath("src/content.js", contentJs(out)), writePath("robots.txt", robots(out))]);
        var sm = sitemap(out); if (sm) jobs.push(writePath("sitemap.xml", sm));
        return Promise.all(jobs);
      }).then(function () {
        DATA = out; lastSnap = JSON.stringify(DATA); saveDraft(true); render();
        status("Saved to “" + dir.name + "” at " + new Date().toLocaleTimeString() + (media.length ? " · " + media.length + " file(s) copied to files/media" : ""));
        var f = D.getElementById("frame"); f.src = RP.PAGES[framePage] + "?t=" + Date.now(); toast("Saved to the website folder");
      });
    }).catch(function (e) { if (e !== "cancel" && e !== "unsupported") { status("Not saved: " + (e && e.message ? e.message : e)); } });
  }

  /* ---------- zip (store, no compression) ---------- */
  var CRC = (function () { var t = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u) { var c = 0xFFFFFFFF; for (var i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function makeZip(entries) {
    var enc = new TextEncoder(), parts = [], central = [], off = 0;
    entries.forEach(function (e) {
      var data = typeof e.data === "string" ? enc.encode(e.data) : e.data, name = enc.encode(e.name), crc = crc32(data);
      var lh = new DataView(new ArrayBuffer(30)); lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint32(14, crc, true); lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true); lh.setUint16(26, name.length, true);
      parts.push(new Uint8Array(lh.buffer), name, data);
      var ch = new DataView(new ArrayBuffer(46)); ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint32(16, crc, true); ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true); ch.setUint16(28, name.length, true); ch.setUint32(42, off, true);
      central.push(new Uint8Array(ch.buffer), name);
      off += 30 + name.length + data.length;
    });
    var csize = central.reduce(function (s, a) { return s + a.length; }, 0), end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, entries.length, true); end.setUint16(10, entries.length, true); end.setUint32(12, csize, true); end.setUint32(16, off, true);
    return new Blob(parts.concat(central, [new Uint8Array(end.buffer)]), { type: "application/zip" });
  }
  function download(name, blob) { var u = URL.createObjectURL(blob), a = h("a", { href: u, download: name }); D.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000); }
  function downloadContent() { download("content.js", new Blob([contentJs(DATA)], { type: "text/javascript" })); status("content.js downloaded (new uploads are inside it)"); }
  function fetchBytes(p) { if (location.protocol === "file:") return Promise.resolve(null); return fetch(p).then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }).catch(function () { return null; }); }
  function downloadZip() {
    status("Building the .zip…");
    var out = clone(DATA), media = extractMedia(out), root = "replicity-site/", entries = [], missing = [];
    var engineFiles = ["admin.html", "favicon.svg", "READ ME FIRST.txt", "files/README.txt", "src/app.js", "src/admin.js", "src/styles.css", "src/index.template.html", ".htaccess", "api/index.php", "api/config.sample.php", "api/.user.ini", "cloudflare/worker.js", "cloudflare/deploy.sh", "cloudflare/404.html", "wrangler.jsonc", "_headers"];
    return Promise.all(engineFiles.map(function (p) { return engine(p).then(function (t) { if (t) entries.push({ name: root + p, data: t }); }); })).then(function () {
      var F = {}; entries.forEach(function (e) { F[e.name.slice(root.length)] = e.data; });
      entries.push({ name: root + "src/bundle.js", data: "window.RP_FILES = " + JSON.stringify(F).split("</").join("<\\/") + ";\n" });
      entries.push({ name: root + "src/content.js", data: contentJs(out) }, { name: root + "robots.txt", data: robots(out) });
      var sm = sitemap(out); if (sm) entries.push({ name: root + "sitemap.xml", data: sm });
      media.forEach(function (f) { entries.push({ name: root + f.name, data: f.data }); });
      var refs = { "files/media/apple-touch-icon.png": 1 };
      (function collect(o) { Object.keys(o).forEach(function (k) { var v = o[k]; if (typeof v === "string" && /^files\/[\w./ -]+$/.test(v)) refs[v] = 1; else if (v && typeof v === "object") collect(v); }); })(out);
      media.forEach(function (f) { delete refs[f.name]; });
      return Promise.all(Object.keys(refs).map(function (p) { return readPath(p).then(function (b) { return b || fetchBytes(p); }).then(function (b) { if (b) entries.push({ name: root + p, data: new Uint8Array(b) }); else missing.push(p); }); }));
    }).then(function () { return buildPages(out); }).then(function (pages) {
      Object.keys(pages).forEach(function (p) { entries.push({ name: root + p, data: pages[p] }); });
      download("replicity-site.zip", makeZip(entries));
      status("Downloaded replicity-site.zip" + (missing.length ? " · not included (connect the folder to add them): " + missing.join(", ") : ""));
    }).catch(function (e) { status("Could not build the zip: " + (e && e.message ? e.message : e)); });
  }

  /* ---------- load / normalise ---------- */
  function fill(t, d) { // add keys that exist in the defaults but are missing in t
    Object.keys(d).forEach(function (k) {
      if (!(k in t)) t[k] = clone(d[k]);
      else if (d[k] && typeof d[k] === "object" && !Array.isArray(d[k]) && t[k] && typeof t[k] === "object" && !Array.isArray(t[k])) fill(t[k], d[k]);
    });
    return t;
  }
  function normalise(d) {
    d = fill(d && typeof d === "object" ? d : {}, DEF);
    var known = {}; A(DEF, "sections").forEach(function (s) { known[s.id] = 1; });
    d.sections = A(d, "sections").filter(function (s) { return s && known[s.id]; }); // drafts saved by older versions may still list removed sections
    delete d.edge; if (d.contact) { delete d.contact.calendlyUrl; delete d.contact.bookingLabel; } // retired in v1.6
    var have = {}; d.sections.forEach(function (s) { have[s.id] = 1; });
    A(DEF, "sections").forEach(function (s, i, all) { // a new section goes after the one it follows by default
      if (have[s.id]) return; var prev = i && all[i - 1].id, at = d.sections.map(function (x) { return x.id; }).indexOf(prev);
      d.sections.splice(at < 0 ? d.sections.length : at + 1, 0, clone(s)); have[s.id] = 1;
    });
    if ((d.version || 1) < 3) { // drafts from before the Calendly link was added
      if (d.meeting && !d.meeting.bookingUrl) d.meeting.bookingUrl = O(DEF, "meeting").bookingUrl;
      if (d.hero && /· Chhatrapati Sambhajinagar, India$/.test(d.hero.eyebrow || "")) d.hero.eyebrow = O(DEF, "hero").eyebrow;
    }
    if (d.meeting) delete d.meeting.bookingIntro;
    if (d.hero) { delete d.hero.hud; delete d.hero.hudCaption; } // the live readout was removed in v1.8
    if (d.careers) { delete d.careers.points; delete d.careers.aboutHeading; }
    d.version = DEF.version; return d;
  }
  function parseContent(text) {
    var m = text.indexOf("{"), n = text.lastIndexOf("}"); if (m < 0 || n < 0) throw new Error("No content found");
    var body = text.slice(m, n + 1);
    try { return JSON.parse(body); } catch (e) { return (new Function("return (" + body + ")"))(); }
  }
  function loadFile(f) {
    if (!f) return; var rd = new FileReader();
    rd.onload = function () { try { var d = normalise(parseContent(String(rd.result))); undoS.push(JSON.stringify(DATA)); DATA = d; lastSnap = JSON.stringify(DATA); render(); sendPreview(); saveDraft(true); undoBtns(); status("Loaded " + f.name); } catch (e) { alert("That file could not be read as website content."); } };
    rd.readAsText(f);
  }

  /* ---------- preview sizing ---------- */
  function fit() {
    var st = D.getElementById("stage"), f = D.getElementById("frame"); if (!st.clientWidth) return;
    var sc = Math.min(1, st.clientWidth / pvW); f.style.width = pvW + "px"; f.style.height = (st.clientHeight / sc) + "px"; f.style.transform = "scale(" + sc + ")"; f.style.left = Math.max(0, (st.clientWidth - pvW * sc) / 2) + "px";
    D.getElementById("pvSize").textContent = pvW + " px · " + Math.round(sc * 100) + "%";
  }
  [["pvD", 1440], ["pvT", 820], ["pvM", 390]].forEach(function (x) {
    D.getElementById(x[0]).addEventListener("click", function () { pvW = x[1]; ["pvD", "pvT", "pvM"].forEach(function (id) { D.getElementById(id).classList.toggle("on", id === x[0]); }); fit(); setTimeout(sendPreview, 300); });
  });
  W.addEventListener("resize", fit);
  D.getElementById("pvOpen").addEventListener("click", function () { W.open(RP.PAGES[framePage], "_blank"); });
  W.addEventListener("message", function (e) {
    if (!e.data || e.data.type !== "rp-ready" || e.source !== D.getElementById("frame").contentWindow) return;
    framePage = e.data.page || "home"; sendPreview(); if (pendingGoto) { var id = pendingGoto; pendingGoto = null; setTimeout(function () { goto(id); }, 250); }
  });

  /* ---------- top bar ---------- */
  D.getElementById("undo").onclick = undo; D.getElementById("redo").onclick = redo;
  D.getElementById("saveDraft").onclick = function () { saveDraft(false); };
  D.getElementById("connect").onclick = function () { connect().then(function () { if (cur === "publish") render(); }).catch(function () {}); };
  D.getElementById("saveFolder").onclick = saveToFolder;
  D.getElementById("dlZip").onclick = downloadZip;
  D.getElementById("publish").onclick = publishLive;
  D.getElementById("signout").onclick = function () { saveDraft(true).then(function () { return api("logout", { body: {} }); }).then(function () { location.reload(); }).catch(function (e) { toast(e.message, true); }); };
  D.addEventListener("keydown", function (e) {
    if (!(e.ctrlKey || e.metaKey)) return; var k = e.key.toLowerCase();
    if (k === "s") { e.preventDefault(); if (online) publishLive(); else saveToFolder(); }
    else if ((k === "z" && !e.shiftKey) && !/INPUT|TEXTAREA/.test((D.activeElement || {}).tagName)) { e.preventDefault(); undo(); }
    else if ((k === "y" || (k === "z" && e.shiftKey)) && !/INPUT|TEXTAREA/.test((D.activeElement || {}).tagName)) { e.preventDefault(); redo(); }
  });
  W.addEventListener("beforeunload", function () { saveDraft(true); });

  /* ---------- start ---------- */
  Promise.all([idbGet("draft"), idbGet("dir")]).then(function (r) {
    var draft = null, old = false;
    try { draft = r[0] ? JSON.parse(r[0].data) : JSON.parse(localStorage.getItem("rp_draft") || "null"); } catch (e) {}
    // a draft from an earlier website version would bring back the old texts: set it aside instead of loading it
    if (draft && (draft.version || 1) < DEF.version) { old = true; idbSet("draft-before-v" + DEF.version, r[0] || { data: JSON.stringify(draft) }).catch(function () {}); draft = null; try { localStorage.removeItem("rp_draft"); } catch (e) {} idbDel("draft"); }
    if (draft) baseRev = (r[0] && r[0].rev) || (/^https?:$/.test(location.protocol) ? "draft" : null);
    DATA = normalise(draft || clone(DEF)); lastSnap = JSON.stringify(DATA);
    if (r[1]) { r[1].queryPermission({ mode: "readwrite" }).then(function (p) { setFolder(r[1]); if (p !== "granted") D.getElementById("folderChip").textContent = "Website folder: " + r[1].name + " (click Save to reconnect)"; }).catch(function () {}); }
    render(); fit(); undoBtns(); sendPreview();
    status(draft && JSON.stringify(draft) !== JSON.stringify(DEF) ? "Restored your unsaved draft" + (r[0] && r[0].time ? " from " + new Date(r[0].time).toLocaleString() : "") : "Ready");
    if (old) toast("The website was updated, so the older draft in this browser was set aside. You are editing the current content.");
    startServer();
    if (!W.RP_FILES) status("Ready · note: src/bundle.js is missing, connect the folder before saving");
  });
})();
