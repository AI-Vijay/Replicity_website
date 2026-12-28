/* Replicity website engine. Renders everything from window.RP_CONTENT.
   Do not edit by hand: change the content from admin.html. */
(function () {
  "use strict";
  var W = window, D = document;
  var RP = W.RP = W.RP || {};

  /* ================= helpers ================= */
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function arr(a) { return Array.isArray(a) ? a : []; }
  function obj(o) { return o && typeof o === "object" ? o : {}; }
  function paras(t, cls) { return String(t || "").split(/\n\s*\n/).filter(function (x) { return x.trim(); }).map(function (p) { return "<p" + (cls ? ' class="' + cls + '"' : "") + ">" + esc(p.trim()).replace(/\n/g, "<br>") + "</p>"; }).join(""); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function words(text, hl, delay) {
    var wc = 0, hlw = String(hl || "").toLowerCase().split(/\s+/).filter(Boolean);
    return String(text || "").split(/\s+/).filter(Boolean).map(function (w) {
      var isHl = hlw.indexOf(w.toLowerCase()) >= 0;
      return '<span class="w' + (isHl ? " hl" : "") + '"><span style="--i:' + (wc++) + (delay ? ";--d:" + delay + "ms" : "") + '">' + esc(w) + "</span></span>";
    }).join(" ");
  }
  function wordmark(brand) {
    var b = obj(brand), n = String(b.name || "Replicity").toUpperCase();
    if (b.logo) return '<img src="' + esc(b.logo) + '" alt="' + esc(b.name || "Replicity") + '" style="--logo-h:' + (Number(b.logoHeight) || 30) + 'px">';
    var k = n.lastIndexOf("I"), name = k < 0 ? esc(n) : esc(n.slice(0, k)) + '<span class="i">I</span>' + esc(n.slice(k + 1));
    return '<span class="wm"><span>' + name + "</span>" + (b.tagline && b.showTagline === true ? "<small>" + esc(b.tagline) + "</small>" : "") + "</span>";
  }
  function secOn(C, id) { var s = arr(C.sections).filter(function (x) { return x.id === id; })[0]; return !s || s.show !== false; }
  function eyebrow(t, n) { return t ? '<p class="eyebrow rv">' + (n ? "<b>" + esc(n) + "</b>" : "") + esc(t) + "</p>" : ""; }
  function domain(C) { return String(obj(obj(C).site).domain || "").trim().replace(/^https?:\/\//i, "").replace(/\/.*$/, ""); }
  function slug(s) { return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "item"; }
  function initials(n) { return String(n || "").split(/\s+/).map(function (x) { return x[0] || ""; }).join("").slice(0, 2).toUpperCase(); }
  function today() { return new Date(Date.now() + 19800000).toISOString().slice(0, 10); } // date in India (IST)
  /* pages: the home page and the careers page are separate files built from the same content */
  var PAGES = { home: "index.html", careers: "careers.html" }, page = "home";
  function sec(id) { return (page === "home" ? "" : PAGES.home) + "#s-" + id; }
  function careersOn(C) { return !!C.careers && C.careers.show !== false; }
  function openJobs(C) { var t = today(); return arr(obj(C.careers).jobs).filter(function (j) { return j && j.title && j.open !== false && (!j.closes || j.closes >= t); }); }
  /* sections that would be empty are left out of the page and the menu */
  function hasContent(C, id) { return id === "advisory" ? arr(obj(C.advisory).members).length > 0 : id === "voices" ? arr(obj(C.voices).items).length > 0 : id === "clients" ? clientList(C).length > 0 : true; }
  function clientList(C) { return arr(obj(C.clients).items).filter(function (x) { return x && (x.name || x.logo); }); }
  function shown(C) { return arr(C.sections).filter(function (s) { return s.show !== false && hasContent(C, s.id); }); }
  function seeded(seed) { var s = seed % 2147483647; if (s <= 0) s += 2147483646; return function () { s = s * 16807 % 2147483647; return (s - 1) / 2147483646; }; }

  /* ================= icons & art ================= */
  var CAL_ICON = '<svg class="cal" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4M8.5 14h2M13.5 14h2M8.5 17h2"/></svg>';
  /* Meet Schedule: with a Calendly link every button opens Calendly's scheduler over the page (a new tab if it cannot load);
     Calendly then emails the booking, with its date and time, to the Calendly account's address.
     Without a link the in-page request form is used, and the request is emailed to meeting.notifyEmail. */
  function bookingUrl(C) { var u = String(obj(C.meeting).bookingUrl || "").trim(); if (/^(www\.)?calendly\.com\//i.test(u)) u = "https://" + u; return /^https?:\/\//i.test(u) ? u : ""; }
  function meetLink(C, cls, inner) {
    var url = bookingUrl(C);
    return '<a class="' + cls + '" data-meet href="' + (url ? esc(url) + '" target="_blank" rel="noopener' : "#meet") + '">' + inner + "</a>";
  }
  function meetLabel(C) { return esc(obj(C.meeting).label || "Meet Schedule"); }

  var A = "#E8962D", L = "rgba(220,232,245,.18)", L2 = "rgba(220,232,245,.45)";
  function car(y, dur, begin, col, w) {
    return '<rect y="' + y + '" width="' + (w || 14) + '" height="6" rx="2" fill="' + (col || "rgba(220,232,245,.85)") + '"><animate attributeName="x" from="-30" to="430" dur="' + dur + 's" begin="' + begin + 's" repeatCount="indefinite"/></rect>';
  }
  function svcArt(kind) {
    var s = '<svg viewBox="0 0 400 320" fill="none" stroke-linecap="round">';
    switch (kind) {
      case "micro":
        s += '<path d="M0 120H400M0 200H400" stroke="' + L + '"/><path d="M0 160H400" stroke="' + L + '" stroke-dasharray="10 12"/>';
        s += car(133, 6, 0) + car(133, 6, -2.2, A) + car(133, 6, -4, null, 8) + car(173, 7.5, -1) + car(173, 7.5, -3.5, null, 24) + car(173, 7.5, -6, "#EF5B4F");
        s += '<path d="M60 240h80" stroke="' + A + '" stroke-width="2"/><text x="60" y="262" fill="' + L2 + '" font-family="monospace" font-size="11">gap s*, Δv, a, b</text>';
        s += '<path d="M260 70c30 0 40 40 70 40" stroke="' + L2 + '" stroke-dasharray="3 5"/><text x="250" y="60" fill="' + L2 + '" font-family="monospace" font-size="11">lane change</text>';
        break;
      case "meso":
        s += '<path id="mp1" d="M20 260C120 250 140 120 220 110S360 60 390 40" stroke="' + L + '" stroke-width="10"/><path id="mp2" d="M10 60C110 90 160 180 260 200S380 270 395 290" stroke="' + L + '" stroke-width="10"/>';
        for (var i = 0; i < 4; i++) {
          s += '<g><circle r="6" fill="' + (i % 2 ? A : "rgba(220,232,245,.85)") + '"/><circle r="4" cx="-12" fill="rgba(220,232,245,.6)"/><circle r="4" cx="-22" fill="rgba(220,232,245,.4)"/><animateMotion dur="7s" begin="' + (-i * 1.75) + 's" repeatCount="indefinite" rotate="auto"><mpath href="#mp' + (i % 2 + 1) + '"/></animateMotion></g>';
        }
        s += '<circle cx="190" cy="150" r="9" stroke="' + A + '" stroke-width="2"/><text x="206" y="146" fill="' + L2 + '" font-family="monospace" font-size="11">diversion node</text>';
        break;
      case "macro":
        var R = seeded(7), P = [];
        for (var k = 0; k < 14; k++) P.push([40 + R() * 320, 40 + R() * 240]);
        for (k = 0; k < 14; k++) for (var j = k + 1; j < 14; j++) {
          var dx = P[k][0] - P[j][0], dy = P[k][1] - P[j][1];
          if (dx * dx + dy * dy < 14000) { var vc = R(); s += '<path d="M' + P[k][0].toFixed(0) + " " + P[k][1].toFixed(0) + "L" + P[j][0].toFixed(0) + " " + P[j][1].toFixed(0) + '" stroke="' + (vc > .78 ? "#EF5B4F" : vc > .5 ? A : L2) + '" stroke-width="' + (1 + vc * 5).toFixed(1) + '"' + (vc > .78 ? ' class="flow-dash slow"' : "") + "/>"; }
        }
        P.forEach(function (p, q) { s += '<circle cx="' + p[0].toFixed(0) + '" cy="' + p[1].toFixed(0) + '" r="' + (q % 4 ? 3.5 : 7) + '" fill="#0E2033" stroke="rgba(220,232,245,.8)" stroke-width="1.5"' + (q % 4 ? "" : ' class="breathe"') + "/>"; });
        break;
      case "junction":
        s += '<path d="M170 0V320M230 0V320M0 130H400M0 190H400" stroke="' + L + '" stroke-width="1.5"/><path d="M200 0V120M200 200V320M0 160H160M240 160H400" stroke="' + L + '" stroke-dasharray="8 10"/>';
        s += '<path d="M60 175H150Q185 175 185 210V300" stroke="' + A + '" stroke-width="2.5" class="flow-dash"/><path d="M60 175H340" stroke="rgba(220,232,245,.7)" stroke-width="2.5" class="flow-dash"/><path d="M215 300V200Q215 145 160 145H60" stroke="rgba(220,232,245,.5)" stroke-width="2.5" class="flow-dash slow"/>';
        s += '<text x="250" y="250" fill="' + L2 + '" font-family="monospace" font-size="11">s = 1,780 PCU/h/ln</text><text x="250" y="268" fill="' + L2 + '" font-family="monospace" font-size="11">v/c = 0.87</text>';
        break;
      case "signal":
        var ph = [[40, 120, "rgba(79,209,161,.85)"], [160, 40, A], [200, 90, "rgba(79,209,161,.85)"], [290, 30, A]];
        ["Φ1  N-S", "Φ2  E-W", "Φ3  ped"].forEach(function (lab, r) {
          var y = 80 + r * 60; s += '<text x="40" y="' + (y - 10) + '" fill="' + L2 + '" font-family="monospace" font-size="11">' + lab + '</text><rect x="40" y="' + y + '" width="320" height="18" rx="4" fill="rgba(239,91,79,.25)"/>';
          var a = ph[(r * 2) % 4], b = ph[(r * 2 + 1) % 4]; var off = r * 55;
          s += '<rect x="' + (40 + (a[0] - 40 + off) % 300) + '" y="' + y + '" width="' + a[1] + '" height="18" rx="4" fill="' + a[2] + '"/><rect x="' + (40 + (b[0] - 40 + off) % 300) + '" y="' + y + '" width="' + b[1] + '" height="18" rx="4" fill="' + b[2] + '"/>';
        });
        s += '<line x1="40" y1="55" x2="40" y2="270" stroke="#fff" stroke-width="1.5"><animate attributeName="x1" from="40" to="360" dur="6s" repeatCount="indefinite"/><animate attributeName="x2" from="40" to="360" dur="6s" repeatCount="indefinite"/></line><text x="40" y="292" fill="' + L2 + '" font-family="monospace" font-size="11">C = 120 s · offset 34 s</text>';
        break;
      case "od":
        var R2 = seeded(11);
        for (var a2 = 0; a2 < 8; a2++) for (var b2 = 0; b2 < 8; b2++) {
          var v = a2 === b2 ? 0 : R2(); s += '<rect x="' + (90 + b2 * 30) + '" y="' + (40 + a2 * 30) + '" width="26" height="26" rx="4" fill="' + (v > .82 ? A : "rgba(220,232,245," + (v * .55).toFixed(2) + ")") + '"' + (v > .9 ? ' class="blink"' : "") + "/>";
        }
        s += '<text x="90" y="300" fill="' + L2 + '" font-family="monospace" font-size="11">GEH &lt; 5 · R² 0.94</text>';
        break;
      case "crowd":
        s += '<path d="M0 60H150L230 140V180L150 260H0" stroke="' + L + '"/><path d="M400 60H300L240 140V180L300 260H400" stroke="' + L + '"/>';
        s += '<path id="cp" d="M10 160C120 160 180 160 400 160" stroke="none"/>';
        var R3 = seeded(5);
        for (var c = 0; c < 46; c++) {
          var yy = (R3() - .5) * 150, dur = 6 + R3() * 3;
          s += '<circle r="2.6" fill="' + (Math.abs(yy) < 22 ? A : "rgba(220,232,245,.75)") + '"><animateMotion dur="' + dur.toFixed(1) + 's" begin="-' + (R3() * dur).toFixed(1) + 's" repeatCount="indefinite" path="M0 ' + (160 + yy).toFixed(0) + 'C150 ' + (160 + yy).toFixed(0) + " 200 " + (160 + yy * .12).toFixed(0) + " 235 " + (160 + yy * .12).toFixed(0) + "S330 " + (160 + yy * .9).toFixed(0) + " 400 " + (160 + yy).toFixed(0) + '"/></circle>';
        }
        s += '<text x="20" y="40" fill="' + L2 + '" font-family="monospace" font-size="11">holding area</text><text x="300" y="40" fill="' + L2 + '" font-family="monospace" font-size="11">ghat</text>';
        break;
      case "tia":
        s += '<rect x="150" y="110" width="100" height="100" rx="6" stroke="' + A + '" stroke-width="2" fill="rgba(232,150,45,.08)"/><text x="165" y="165" fill="' + A + '" font-family="monospace" font-size="11">SITE</text>';
        s += '<path d="M0 260H400M200 210V320" stroke="' + L + '" stroke-width="10"/><path d="M200 210V260H400" stroke="' + A + '" stroke-width="2.5" class="flow-dash"/><path d="M0 260H200V210" stroke="rgba(220,232,245,.7)" stroke-width="2.5" class="flow-dash slow"/>';
        [40, 70, 55, 90].forEach(function (hgt, q) { s += '<rect x="' + (290 + q * 22) + '" y="' + (190 - hgt) + '" width="14" height="' + hgt + '" rx="3" fill="' + (q === 3 ? A : "rgba(220,232,245,.35)") + '"/>'; });
        s += '<text x="280" y="210" fill="' + L2 + '" font-family="monospace" font-size="11">2026  2031  2036  2041</text>';
        break;
      case "safety":
        s += '<path d="M0 200H400" stroke="' + L + '" stroke-width="22"/><path d="M230 320V0" stroke="' + L + '" stroke-width="22"/>';
        s += '<path d="M20 200H400" stroke="rgba(220,232,245,.7)" stroke-width="2" class="flow-dash"/><path d="M230 310V10" stroke="rgba(220,232,245,.5)" stroke-width="2" class="flow-dash slow"/>';
        s += '<circle cx="230" cy="200" r="18" fill="rgba(239,91,79,.25)" class="breathe"/><circle cx="230" cy="200" r="5" fill="#EF5B4F"/><text x="252" y="186" fill="' + L2 + '" font-family="monospace" font-size="11">TTC 1.2 s · PET 0.8 s</text>';
        s += '<path d="M120 80l14 22h-28z" stroke="' + A + '" stroke-width="2"/><path d="M120 90v6" stroke="' + A + '" stroke-width="2"/>';
        break;
      case "design": // geometric junction design: kerbs with corner radii, channelising islands, swept path
        s += '<path d="M0 110H140Q170 110 170 80V0M230 0V80Q230 110 260 110H400M400 210H260Q230 210 230 240V320M170 320V240Q170 210 140 210H0" stroke="rgba(220,232,245,.6)" stroke-width="1.8"/>';
        s += '<path d="M118 150L150 136L150 164Z" fill="rgba(232,150,45,.18)" stroke="' + A + '" stroke-width="1.6" stroke-linejoin="round"/><path d="M282 170L250 156L250 184Z" fill="rgba(232,150,45,.18)" stroke="' + A + '" stroke-width="1.6" stroke-linejoin="round"/>';
        for (var z = 0; z < 6; z++) s += '<rect x="' + (176 + z * 8.5) + '" y="214" width="4.5" height="22" fill="rgba(220,232,245,.45)"/>';
        s += '<path d="M30 190H120Q200 190 200 270V320" stroke="' + A + '" stroke-width="1.6" stroke-dasharray="5 5"/><path d="M30 166H120Q222 166 222 270V320" stroke="' + A + '" stroke-width="1.6" stroke-dasharray="5 5"/>';
        s += '<rect x="-14" y="-6" width="28" height="12" rx="2" fill="' + A + '"><animateMotion dur="6s" repeatCount="indefinite" rotate="auto" path="M20 178H120Q211 178 211 270V330"/></rect>';
        s += '<text x="246" y="70" fill="' + L2 + '" font-family="monospace" font-size="11">R = 15 m</text><text x="246" y="290" fill="' + L2 + '" font-family="monospace" font-size="11">swept path · 12 m bus</text>';
        break;
      case "transit": // bus route with stops, BRT median lane and moving buses
        s += '<path d="M0 230H400" stroke="' + L + '" stroke-width="30"/><path d="M0 222H400M0 238H400" stroke="' + A + '" stroke-width="1.2" stroke-dasharray="14 8"/>';
        s += '<path id="br1" d="M30 70C110 70 120 150 200 150S300 90 370 110" stroke="rgba(220,232,245,.55)" stroke-width="3" stroke-linecap="round"/>';
        [[30, 70], [120, 118], [200, 150], [290, 108], [370, 110]].forEach(function (p, q) { s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (q % 2 ? 5 : 7) + '" fill="#0E2033" stroke="' + (q % 2 ? "rgba(220,232,245,.8)" : A) + '" stroke-width="2"/>'; });
        for (var bb = 0; bb < 2; bb++) s += '<rect x="-12" y="-5" width="24" height="10" rx="3" fill="' + (bb ? "rgba(220,232,245,.9)" : A) + '"><animateMotion dur="9s" begin="-' + (bb * 4.5) + 's" repeatCount="indefinite" rotate="auto"><mpath href="#br1"/></animateMotion></rect>';
        for (bb = 0; bb < 3; bb++) s += '<rect y="225" width="30" height="10" rx="3" fill="' + A + '"><animate attributeName="x" from="-40" to="430" dur="7s" begin="-' + (bb * 2.3).toFixed(1) + 's" repeatCount="indefinite"/></rect>';
        s += '<text x="30" y="285" fill="' + L2 + '" font-family="monospace" font-size="11">BRT · headway 6 min · fleet 24</text><text x="210" y="190" fill="' + L2 + '" font-family="monospace" font-size="11">stop spacing 450 m</text>';
        break;
      case "ped": // zebra crossing, footpath and walking pedestrians
        s += '<path d="M0 90H400M0 230H400" stroke="rgba(220,232,245,.35)" stroke-width="1.5"/><rect x="0" y="54" width="400" height="36" fill="rgba(220,232,245,.05)"/><rect x="0" y="230" width="400" height="36" fill="rgba(220,232,245,.05)"/>';
        for (var zz = 0; zz < 9; zz++) s += '<rect x="170" y="' + (98 + zz * 14.5) + '" width="60" height="8" fill="rgba(220,232,245,.42)"/>';
        var R4 = seeded(9);
        for (var pp = 0; pp < 12; pp++) { var px = 180 + R4() * 40, d2 = 5 + R4() * 4, up = pp % 2; s += '<circle r="3.2" fill="' + (pp % 3 ? "rgba(220,232,245,.9)" : A) + '"><animateMotion dur="' + d2.toFixed(1) + 's" begin="-' + (R4() * d2).toFixed(1) + 's" repeatCount="indefinite" path="M' + px.toFixed(0) + " " + (up ? 268 : 52) + "V" + (up ? 52 : 268) + '"/></circle>'; }
        for (pp = 0; pp < 10; pp++) { var d3 = 7 + R4() * 5; s += '<circle r="2.6" fill="rgba(220,232,245,.6)"><animateMotion dur="' + d3.toFixed(1) + 's" begin="-' + (R4() * d3).toFixed(1) + 's" repeatCount="indefinite" path="M' + (pp % 2 ? "-10 " + (62 + R4() * 20).toFixed(0) + "H410" : "410 " + (238 + R4() * 20).toFixed(0) + "H-10") + '"/></circle>'; }
        s += '<text x="20" y="40" fill="' + L2 + '" font-family="monospace" font-size="11">footpath LOS C · 1.1 p/m/s</text><text x="248" y="296" fill="' + L2 + '" font-family="monospace" font-size="11">crossing delay 38 s</text>';
        break;
      case "survey": // video analytics: detection boxes and classified counts
        s += '<rect x="20" y="30" width="250" height="190" rx="8" stroke="rgba(220,232,245,.3)" stroke-width="1.5"/><path d="M20 125H270" stroke="' + L + '" stroke-width="40"/><path d="M60 30V220" stroke="' + A + '" stroke-width="1.5" stroke-dasharray="4 4"/>';
        s += '<clipPath id="svcam"><rect x="21" y="31" width="248" height="188" rx="7"/></clipPath><g clip-path="url(#svcam)">'; // vehicles stay inside the camera frame
        [[112, 16, "2W", 6, 0], [138, 28, "CAR", 6, -1.5], [112, 22, "AUTO", 6, -3], [138, 40, "BUS", 6, -4.5]].forEach(function (v) {
          s += '<g><rect x="0" y="' + (v[0] - 8) + '" width="' + v[1] + '" height="16" rx="2" fill="rgba(220,232,245,.75)"/><rect x="-3" y="' + (v[0] - 11) + '" width="' + (v[1] + 6) + '" height="22" stroke="#4FD1A1" stroke-width="1.2"/><text x="-3" y="' + (v[0] - 14) + '" fill="#4FD1A1" font-family="monospace" font-size="9">' + v[2] + '</text><animateTransform attributeName="transform" type="translate" from="-30 0" to="280 0" dur="' + v[3] + 's" begin="' + v[4] + 's" repeatCount="indefinite"/></g>';
        });
        s += "</g>";
        s += '<circle cx="36" cy="44" r="4" fill="#EF5B4F" class="blink"/><text x="46" y="48" fill="' + L2 + '" font-family="monospace" font-size="10">REC</text>';
        [["2W", "1,284"], ["CAR", "642"], ["AUTO", "311"], ["BUS", "48"], ["LCV", "96"]].forEach(function (r, q) { s += '<text x="292" y="' + (60 + q * 30) + '" fill="' + L2 + '" font-family="monospace" font-size="11">' + r[0] + '</text><text x="380" y="' + (60 + q * 30) + '" fill="' + (q ? "rgba(220,232,245,.9)" : A) + '" font-family="monospace" font-size="12" text-anchor="end">' + r[1] + "</text>"; });
        s += '<text x="20" y="262" fill="' + L2 + '" font-family="monospace" font-size="11">classified TMC · 15-min bins · geo-tagged</text>';
        break;
    }
    return s + "</svg>";
  }
  function caseArt(i) {
    var R = seeded(31 + i * 17), s = '<svg viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice" fill="none" stroke-linecap="round">';
    s += '<rect width="600" height="400" fill="#0C1C2E"/>';
    for (var k = 0; k < 34; k++) {
      var x = R() * 600, y = R() * 400, a = R() * Math.PI, len = 120 + R() * 380;
      s += '<path d="M' + (x - Math.cos(a) * len / 2).toFixed(0) + " " + (y - Math.sin(a) * len / 2).toFixed(0) + "Q" + (x + R() * 60 - 30).toFixed(0) + " " + (y + R() * 60 - 30).toFixed(0) + " " + (x + Math.cos(a) * len / 2).toFixed(0) + " " + (y + Math.sin(a) * len / 2).toFixed(0) + '" stroke="rgba(170,195,225,' + (.06 + R() * .14).toFixed(2) + ')" stroke-width="' + (R() > .85 ? 3 : 1.2) + '"/>';
    }
    if (i % 3 === 0) {
      for (k = 0; k < 9; k++) { var cx = 80 + R() * 440, cy = 60 + R() * 280, r = 14 + R() * 26; s += '<circle cx="' + cx.toFixed(0) + '" cy="' + cy.toFixed(0) + '" r="' + r.toFixed(0) + '" fill="rgba(239,91,79,' + (.08 + R() * .18).toFixed(2) + ')"/><circle cx="' + cx.toFixed(0) + '" cy="' + cy.toFixed(0) + '" r="3.5" fill="#E8962D"/>'; }
      s += '<path d="M40 330C160 300 220 200 330 190S520 120 570 60" stroke="#E8962D" stroke-width="3" class="flow-dash"/>';
    } else if (i % 3 === 1) {
      [[170, 150], [330, 120], [440, 250], [250, 290], [100, 270], [520, 140]].forEach(function (p, q) {
        s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (q % 2 ? 22 : 16) + '" stroke="#E8962D" stroke-width="2"' + (q % 2 ? "" : ' fill="rgba(232,150,45,.1)"') + "/>";
      });
      s += '<path d="M170 150L330 120L440 250L250 290L100 270L170 150M330 120L520 140" stroke="rgba(220,232,245,.6)" stroke-width="2" class="flow-dash slow"/>';
    } else {
      s += '<circle cx="250" cy="200" r="46" stroke="#E8962D" stroke-width="2.5"/><circle cx="380" cy="200" r="40" stroke="#E8962D" stroke-width="2.5"/><path d="M296 200H340" stroke="#E8962D" stroke-width="6"/>';
      s += '<path d="M60 200H204M426 200H570M250 30V154M250 246V370M380 30V160M380 240V370" stroke="rgba(220,232,245,.55)" stroke-width="2" class="flow-dash"/>';
      [100, 110, 115, 120, 125, 130].forEach(function (p, q) { s += '<rect x="' + (60 + q * 34) + '" y="' + (360 - q * 8 - 20) + '" width="24" height="' + (20 + q * 8) + '" rx="3" fill="' + (q > 3 ? "rgba(239,91,79,.6)" : "rgba(79,209,161,.5)") + '"/>'; });
    }
    return s + "</svg>";
  }
  function prodArt(i) {
    var s = '<div class="win"><div class="win-bar"><i></i><i></i><i></i><span>' + (i ? "argus · congestion timeline" : "traffic studio · micro") + '</span></div><svg viewBox="0 0 500 270" preserveAspectRatio="xMidYMid slice" fill="none" stroke-linecap="round">';
    if (!i) {
      s += '<path id="pa1" d="M0 120H500" stroke="rgba(220,232,245,.12)" stroke-width="26"/><path id="pa2" d="M240 0V270" stroke="rgba(220,232,245,.12)" stroke-width="26"/><path d="M0 120H500M240 0V270" stroke="rgba(220,232,245,.25)" stroke-dasharray="6 8"/>';
      s += '<path d="M0 128H500" stroke="none" id="pl1"/><path d="M500 112H0" stroke="none" id="pl2"/><path d="M248 0V270" stroke="none" id="pl3"/>';
      for (var k = 0; k < 9; k++) s += '<rect x="-6" y="-2.5" width="' + (k % 3 ? 12 : 22) + '" height="5" rx="1.5" fill="' + (k % 4 ? "rgba(220,232,245,.9)" : "#E8962D") + '"><animateMotion dur="' + (5 + k % 3) + 's" begin="-' + k * .9 + 's" repeatCount="indefinite" rotate="auto"><mpath href="#pl' + (k % 3 + 1) + '"/></animateMotion></rect>';
      s += '<rect x="226" y="92" width="6" height="6" rx="1" fill="#4FD1A1" class="blink"/><rect x="254" y="140" width="6" height="6" rx="1" fill="#EF5B4F" class="blink b2"/>';
      s += '<rect x="330" y="170" width="150" height="80" rx="8" fill="rgba(8,21,35,.85)" stroke="rgba(220,232,245,.15)"/><text x="344" y="194" fill="#93A4B8" font-family="monospace" font-size="10">QUEUE  NB  46 m</text><text x="344" y="214" fill="#93A4B8" font-family="monospace" font-size="10">DELAY  31.4 s</text><text x="344" y="234" fill="#E8962D" font-family="monospace" font-size="10">LOS    C</text>';
    } else {
      var R = seeded(3), gx = [], gy = [], x, y, c;
      for (x = 30; x < 500; x += 58 + R() * 20) gx.push(x);
      for (y = 22; y < 226; y += 40 + R() * 14) gy.push(y);
      function segCol() { c = R(); return c > .88 ? ["#EF5B4F", 3.4, ' class="blink"'] : c > .7 ? ["#E8962D", 3.2, ""] : c > .42 ? ["rgba(79,209,161,.75)", 2.2, ""] : ["rgba(220,232,245,.16)", 1.4, ""]; }
      gy.forEach(function (yy, j) { for (var q = 0; q < gx.length - 1; q++) { var sc = segCol(), y1 = yy + (j % 2 ? 4 : -3) * Math.sin(q), y2 = yy + (j % 2 ? 4 : -3) * Math.sin(q + 1); s += '<path d="M' + gx[q] + " " + y1.toFixed(1) + "L" + gx[q + 1] + " " + y2.toFixed(1) + '" stroke="' + sc[0] + '" stroke-width="' + sc[1] + '"' + sc[2] + "/>"; } });
      gx.forEach(function (xx) { for (var q = 0; q < gy.length - 1; q++) { var sc = segCol(); s += '<path d="M' + xx + " " + gy[q] + "L" + xx + " " + gy[q + 1] + '" stroke="' + sc[0] + '" stroke-width="' + sc[1] + '"' + sc[2] + "/>"; } });
      s += '<path d="M10 210C120 160 200 150 260 100S420 40 495 20" stroke="rgba(220,232,245,.28)" stroke-width="5"/>';
      gx.forEach(function (xx) { gy.forEach(function (yy) { s += '<circle cx="' + xx + '" cy="' + yy + '" r="1.8" fill="rgba(220,232,245,.35)"/>'; }); });
      s += '<rect x="0" y="228" width="500" height="42" fill="rgba(8,21,35,.9)"/>';
      for (k = 0; k < 48; k++) { var hgt = 4 + Math.abs(Math.sin(k / 5.5)) * 22 * (k > 28 && k < 40 ? 1.3 : .7); s += '<rect x="' + (14 + k * 10) + '" y="' + (262 - hgt).toFixed(0) + '" width="6" height="' + hgt.toFixed(0) + '" rx="1" fill="' + (hgt > 22 ? "#EF5B4F" : hgt > 14 ? "#E8962D" : "rgba(220,232,245,.35)") + '"/>'; }
      s += '<line x1="14" y1="232" x2="14" y2="266" stroke="#fff"><animate attributeName="x1" from="14" to="490" dur="8s" repeatCount="indefinite"/><animate attributeName="x2" from="14" to="490" dur="8s" repeatCount="indefinite"/></line>';
    }
    return s + "</svg></div>";
  }

  /* ================= sections ================= */
  var R_ = {};
  R_.hero = function (C) {
    var h = obj(C.hero), th = obj(C.theme);
    var lines = [h.line1, h.line2, h.line3].filter(Boolean);
    var t = '<section class="hero" id="s-hero" data-label="Home">';
    if (th.heroVideo) t += '<div class="hero-video"><video src="' + esc(th.heroVideo) + '" autoplay muted loop playsinline></video></div>';
    t += '<div class="wrap">' + (h.eyebrow ? '<p class="eyebrow rv">' + esc(h.eyebrow) + "</p>" : "");
    t += '<h1 class="split">' + lines.map(function (l, i) { return '<span class="ln">' + words(l, h.highlight, 150 + i * 120) + "</span>"; }).join("") + "</h1>";
    t += h.lead ? '<p class="lead rv" style="--d:500ms">' + esc(h.lead) + "</p>" : "";
    t += '<div class="hero-cta rv" style="--d:650ms">';
    if (h.ctaPrimary) t += '<a class="btn btn-amber mag" data-cta="hero_primary" href="#s-contact">' + esc(h.ctaPrimary) + ' <span class="arr">→</span></a>';
    if (h.ctaSecondary) t += '<a class="btn btn-ghost mag" data-cta="hero_secondary" href="#s-services">' + esc(h.ctaSecondary) + "</a>";
    t += "</div></div>";
    t += '<div class="scroll-cue" aria-hidden="true"><i></i>SCROLL</div></section>';
    return t;
  };
  R_.ticker = function (C) {
    var it = arr(obj(C.ticker).items); if (!it.length) return "";
    var one = it.map(function (x) { return "<span>" + esc(x) + "</span>"; }).join("");
    return '<div class="ticker" id="s-ticker" aria-label="Capabilities"><div class="ticker-track" style="--tdur:' + Math.max(30, it.length * 5) + 's">' + one + one + "</div></div>";
  };
  /* At a glance: the company's own numbers, then the founder's project experience: three numbers beside the cities on a map of India */
  function numHtml(x) {
    var v = String(x.value == null ? "" : x.value), num = /^[\d.,]+$/.test(v);
    return '<div class="num' + (num ? "" : " txt") + '"><span' + (num ? ' data-count="' + esc(v) + '"' : "") + ">" + esc(v) + "</span>" + (x.suffix ? "<small>" + esc(x.suffix) + "</small>" : "") + "</div>";
  }
  function isOngoing(p) { return p.status === "ongoing"; }
  /* India as India shows it, with all of Jammu & Kashmir and Ladakh (Natural Earth data via QGIS), equirectangular; b = west, east, south, north */
  var INDIA = { b: [67.5,98,6,37.6], w: 896, h: 1000, d: "M19 443l2-2-1-6 2-3 14-1 1-11 2 2 2-2 2 2 18 0 4 3 8 0 4-4 9-3 4-1 0 5 6 1 9-6-3-1-1-4 3-4-6-14-5-8 0-9-12 0-5-8 2-19-3-2-7 1-9-5-1-3 2-10 24-28 4 0 4 3 2 6 4 1 12-4 18-4 2-6 7-7 6-12 17-9 8-16 4-12 11-4 6-4-2-6 6-5 7-12 10-5-4-4 3-9-4-8 2-3 8-7 14-4 2-3-10-7-10 0-2-3 2-8-5 3-5-1-12-8-4 0-5-3-1-25-6-15 2-6 5 0 2-6 10-4 2-7-11-4-1-4 2-5-13-3-6-4 1-3-2-1-9 1-8-2 2-4-1-2 1-5 14-9 1-5 10-2 13 1 1-2-6-4 10 3 3-3 15-5 7 4 7-2 5 2 4 7 4-2 7 3 5 7 22 9 3 10 19 7 2 5 17-2 4-5 8-2 6-5 5 1 12-3 3 1 1 3 5 1 2 6 4 2 3-1 3 6 5-4 5 2-5 12-1 7-4 7-5 0-4 4 0 4-6 0 1 7-4 5-14 1-1 1 3 10-3 1 0 7 6 6 8 1-1 7 4 9-5 6-5 0-2 3-4 1-5-3-1-6-10 4 2 9 8 8-2 6 4 6-3 3 2 2 0 4 6-1 1-3 2 0 10 13 5 3 8-1 11 7-1 6 12 3 12 8-4 0-15 14 1 5-5 6 1 3 0 4-4 3-3 8 9 7 4 1 3-3 10 8 8 2 3 8 3-1 14 9 5-1 11 7 8-1 2 7 11 1 5 4 3-4 13 3 0-2 5-1 3-2 5 5 9 1 2 4-1 5 6 1 6 5 4 0 1 3 3 1 9-4 3 2 0 4 4 3 5-3 5 3 3-1 12 6 10-5 2 5 6 2 3-2 5 1 8-3 4 3 2-2 3-10-6-11 2-12 4-9-2-4 15-7 6 4 1 4-3 11 1 4 3 2-4 6 3 1 0 4 7 5 8-1 7 2 1 2 5 1 10-2 6-4 11 4 17 0 4-3 3 2 11-3 4 1 1-4-3-4 3-6-3-5-7 1-2-2-3-4 2-5 10 1 8-4 1 2 7-2 5-3-2-3 2-2 12-8 4-5 6-4 8-1 6-5 10-3 2-3-1-4 10-5 4 5 6 0 8 3 6-4 2 2 1-4 5 1 2-4 10 0 3 3 3-1 0 4-4 1 0 2 5-1 6 9 1 3-5 4 1 5 3-5 4 0 6 8 6-1 6 5-1 4 2 3-1 3-3 0-10 9 0 5 7 12-8-4 0-2-4-3-16 3-23 18-7 3-3 4 0 5 3 9-4 4 0 5-12 11-1 6 4 2 0 4-3 9-9 13-5 15-12-5-7 2-5-4 4 13-2 17-3 4-4-1 1 5-3 6 3 13-1 3-3 0-2 6-1-1-1 2-6-6-3 5-3-22-4-8 0-13-3-11-2 1-1-2-4 3-2-2 0 6-6 7 2 6-6 5-6-10-1 6-1-1-2-8-3-8 2-10 3-3 1-3 7 0 1-3 3 2 0-3 4 2 1-5 6-2 3-16 5 2 3-1 0-2-13-8-12 2-12-3-25 2-16-4-1-17 1-3-5-10-4 8-6-1-6-5-2-7-3-2-1 2 3 5-10-1 1-2-2-3-8-6-1 3 4 2 1 3-2 0-3 4-5 3-2 10 5 1 8 9 7 0 2 5 4 2-2 3-14 0-3 10-6-2-3 9 3 5 10 5 6 0 2 1-2 5 1 7-4 2-1 7 5 5 2 0-2 7 7 2-3 7 3 4 0 9 4 12-1 8-1 1 2 9-6-2 1 5-2-1-1-2-2 2-2-10-4 10-1 0 0-8-1 6-2 0-1-3-3 5-3-5-1 2-2 0 0-8 5-6-1-3-10 14-22 7-8 11 3 13 3 2-8 6-1 3 2 0-1 3-8 4-2 6-24 9-22 16-22 29-15 8-11 14-25 15-4 6 2 3 1-4 1 2-2 10-16 8-11-2-4 2-3 11-6 8-2-2-2 3-1-6-3 0-11 6-6 12-1 7 1 12 3 5-2 13 6 26-3 21-11 20-3 14 3 14 0 27-13-1-3 2-2 3 1 4-9 12-2 6 4 5 9 0 3 5-5-3-8-1-18 6-6 7 1 3-5 13-14 9-8-1-10-9-12-16-7-19-2-15-10-25-5-19-4-4-3-7-9-10-11-25-4-26-10-27-1-1-2-6-4-2-2-6-4-3 2-3-2-5-3-3 2 0-3-3-5-12-4-5-4-15-1-18-5-20-6-16 1-2 4 1-3-1-3-5-1-11 5 0-3-3 2-5-1-1-4 6-1-1 1-6-2-12 2-1-3 0-2-10 9-29-3-2 0-4-2-3 2 0-1-2-3 1 0-3-3 2 3-3-3-2-1-4 1-3 9-6-11 0 2-8-2 0-1-2 2-6 5 0 2-2-7-1-3 1-3-2-2 7-6 4 2 4-5 0 1 2 4-1 4 5-6 10 0 4-28 14-12 1-20-13-7-10-18-17-8-10 4-6 0 3 4 0-1 2 2 2 7-2 1-4 3 3 4-4 1 2 6-3 6-1 6-12-4-1-13 4-3 3-15-3-16-10-3-4 1-2-5-3 0-6 5-4-5 1-3 4-5 0zM768 968l1-5 5-2 2 7 0 6-3 2-1-5-4-3zM768 960l-1-3 3-3 0 4-2 2zM766 939l-4-7 2-2 2 9zM758 939l3-3 1 5-2-1-2-1zM752 930l0-5 2 5-2 0zM735 815l2-3 1 1 2-10 3 1-2-5 0-14 3-6 1-11 5-8 1 5-1 3 1 2-1 7-3 0 1 2-2 2 2 2 1 11-2 3-2 0 2 3-1 4-4 7 1 2-4 17-2 0 1-4 2 0-5-11zM748 810l2-1 1 4-3-3zM741 901l1-4 2 3-3 1zM731 849l3-4 2 2 1 5-2 5-4 0 0-8z", dots: "767,921 765,937 151,856 180,871 163,928 138,847 787,765 750,758 155,835 727,824 162,826 774,802 752,805 740,782" };
  function geoMap(m, C) {
    var fin = function (v) { return v !== "" && v != null && isFinite(+v); };
    var cities = arr(m.cities).filter(function (c) { return c && c.name && fin(c.lat) && fin(c.lng); });
    if (!cities.length) return null;
    var base = obj(m.base); base = base.name && fin(base.lat) && fin(base.lng) ? base : null;
    var byName = {}, cards = {}, projects = arr(m.projects).filter(function (p) { return p && p.title; });
    cities.forEach(function (c) { c = { k: slug(c.name), c: c, p: [] }; byName[String(c.c.name).trim().toLowerCase()] = c; });
    projects.forEach(function (p) { var c = byName[String(p.city || "").trim().toLowerCase()]; if (c) c.p.push(p); });
    arr(obj(C.work).items).forEach(function (x) { if (x && x.title) cards[x.title] = "case-" + slug(x.title); });
    var b = INDIA.b, VW = INDIA.w, VH = INDIA.h, g, ticks = "";
    var X = function (v) { return (v - b[0]) / (b[1] - b[0]) * VW; }, Y = function (v) { return (b[3] - v) / (b[3] - b[2]) * VH; };
    var pc = function (v, all) { return (v / all * 100).toFixed(2) + "%"; }, at = function (p) { return "left:" + pc(X(+p.lng), VW) + ";top:" + pc(Y(+p.lat), VH); };
    var list = Object.keys(byName).map(function (n) { return byName[n]; });
    var cx = 0, cy = 0, r = 0;
    list.forEach(function (c) { cx += X(+c.c.lng) / list.length; cy += Y(+c.c.lat) / list.length; });
    list.forEach(function (c) { r = Math.max(r, Math.hypot(X(+c.c.lng) - cx, Y(+c.c.lat) - cy)); });
    var svg = '<svg class="gm-svg" viewBox="0 0 ' + VW + " " + VH + '" aria-hidden="true" focusable="false"><defs><pattern id="gm-dots" width="13" height="13" patternUnits="userSpaceOnUse"><circle cx="6.5" cy="6.5" r="2.2"/></pattern>' +
      '<path id="gm-in" d="' + INDIA.d + '"/><clipPath id="gm-clip"><use href="#gm-in"/></clipPath><radialGradient id="gm-heat"><stop offset="0" stop-color="#E8962D" stop-opacity=".42"/><stop offset="1" stop-color="#E8962D" stop-opacity="0"/></radialGradient></defs>';
    for (g = 70; g < b[1]; g += 5) { svg += '<line class="gm-grid" x1="' + X(g).toFixed(1) + '" y1="0" x2="' + X(g).toFixed(1) + '" y2="' + VH + '"/>'; ticks += '<span class="gm-tick x" style="left:' + pc(X(g), VW) + '">' + g + "°E</span>"; }
    for (g = 10; g < b[3]; g += 5) { svg += '<line class="gm-grid" x1="0" y1="' + Y(g).toFixed(1) + '" x2="' + VW + '" y2="' + Y(g).toFixed(1) + '"/>'; ticks += '<span class="gm-tick y" style="top:' + pc(Y(g), VH) + '">' + g + "°N</span>"; }
    svg += '<use class="gm-land" href="#gm-in"/><g clip-path="url(#gm-clip)"><rect class="gm-tex" width="' + VW + '" height="' + VH + '"/>' +
      (list.length ? '<circle class="gm-heat" cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + (r + 90).toFixed(1) + '"/>' : "") + '</g><use class="gm-edge" href="#gm-in"/>' +
      INDIA.dots.split(" ").map(function (p) { p = p.split(","); return '<circle class="gm-isl" cx="' + p[0] + '" cy="' + p[1] + '" r="3.4"/>'; }).join("");
    if (base) list.forEach(function (c) { // a gentle arc from the base to each city
      var x1 = X(+base.lng), y1 = Y(+base.lat), x2 = X(+c.c.lng), y2 = Y(+c.c.lat);
      svg += '<path class="gm-arc" data-c="' + c.k + '" d="M' + x1.toFixed(1) + " " + y1.toFixed(1) + "Q" + ((x1 + x2) / 2 - (y2 - y1) * .2).toFixed(1) + " " + ((y1 + y2) / 2 + (x2 - x1) * .2).toFixed(1) + " " + x2.toFixed(1) + " " + y2.toFixed(1) + '"/>';
    });
    svg += "</svg>";
    var side = function (s) { return { left: " l", top: " t", bottom: " b" }[s] || ""; };
    var pins = list.map(function (c) {
      var n = c.p.length, on = c.p.some(isOngoing), done = c.p.some(function (p) { return !isOngoing(p); }), st = on && done ? "both" : on ? "on" : "done";
      return '<button type="button" class="gm-pin s-' + st + '" data-c="' + c.k + '" style="' + at(c.c) + ";--s:" + (n > 2 ? 16 : n > 1 ? 13 : 10) + 'px" aria-label="' + esc(c.c.name + ": " + n + (n === 1 ? " project" : " projects")) + '"><i></i><span class="gm-lbl' + side(c.c.side) + '"><b>' + esc(c.c.name) + "</b></span></button>";
    }).join("");
    if (base) pins += '<span class="gm-base" style="' + at(base) + '"' + (base.showName === false ? ' title="' + esc(base.name) + '"><i></i>' : '><i></i><span class="gm-lbl' + side(base.side) + '"><em>' + esc(base.label || "Base") + "</em><b>" + esc(base.name) + "</b></span>") + "</span>";
    var legend = '<div class="gm-legend"><span><i class="s-done"></i>' + esc(m.completedLabel || "Completed") + '</span><span><i class="s-on"></i>' + esc(m.ongoingLabel || "Ongoing") + "</span>" + (base ? '<span><i class="s-base"></i>' + esc(base.label || "Base") + "</span>" : "") + "</div>";
    /* the panel beside the map shows one city's projects at a time */
    var proj = function (p) {
      var href = p.card && cards[p.card], inner = '<i class="gm-dot ' + (isOngoing(p) ? "s-on" : "s-done") + '"></i><span>' + esc(p.title) + "<small>" + esc(isOngoing(p) ? m.ongoingLabel || "Ongoing" : m.completedLabel || "Completed") + "</small></span>" + (href ? '<em aria-hidden="true">↗</em>' : "");
      return "<li>" + (href ? '<a href="#' + href + '">' + inner + "</a>" : "<div>" + inner + "</div>") + "</li>";
    };
    var read = '<div class="gm-read" aria-live="polite"><div class="gm-card" data-k=""><p class="gm-hint"><i aria-hidden="true"></i><span class="hf">' + esc(m.hint || "Point at a city on the map to see its projects.") + '</span><span class="ht">' + esc(m.hintTouch || "Tap a city on the map to see its projects.") + "</span></p></div>" +
      list.map(function (c) { return '<div class="gm-card" data-k="' + c.k + '" hidden><p class="gm-ct"><b>' + esc(c.c.name) + "</b>" + (c.c.note ? "<span>" + esc(c.c.note) + "</span>" : "") + "</p><ul>" + c.p.map(proj).join("") + "</ul></div>"; }).join("") + "</div>";
    return { map: '<div class="gm-mapcol"><div class="gm-map" style="aspect-ratio:' + VW + " / " + VH + '">' + svg + ticks + pins + legend + "</div></div>", read: read };
  }  R_.stats = function (C) {
    var s = obj(C.stats), a = arr(s.items), f = arr(s.founderItems), map = geoMap(obj(s.map), C);
    var tiles = function (list) {
      return '<div class="stats-grid">' + list.map(function (x, i) {
        return '<div class="stat rv" style="--d:' + i * 90 + 'ms">' + numHtml(x) + "<h3>" + esc(x.label) + "</h3>" + (x.note ? "<p>" + esc(x.note) + "</p>" : "") + "</div>";
      }).join("") + "</div>";
    };
    var t = '<section class="sec paper" id="s-stats" data-label="' + esc(s.eyebrow || "At a glance") + '"><div class="wrap"><div class="sec-head">' +
      '<div>' + eyebrow(s.eyebrow) + '<h2 class="h2 split">' + words(s.heading) + "</h2></div>" + (s.intro ? '<p class="lead rv">' + esc(s.intro) + "</p>" : "") + "</div>";
    if (a.length) t += '<div class="glance">' + (s.groupLabel ? '<p class="glance-tab rv">' + esc(s.groupLabel) + "</p>" : "") + tiles(a) + "</div>";
    var tab = s.founderLabel ? '<p class="glance-tab">' + esc(s.founderLabel) + "</p>" : "", note = s.founderIntro ? '<p class="glance-note">' + esc(s.founderIntro) + "</p>" : "";
    if (map) t += '<div class="glance glance-founder gm rv"><div class="gm-head">' + tab + note + (f.length ? '<div class="gm-nums">' + f.map(function (x) { return '<div class="gm-num">' + numHtml(x) + "<span>" + esc(x.label) + "</span></div>"; }).join("") + "</div>" : "") + "</div>" + map.map + map.read + "</div>";
    else if (f.length) t += '<div class="glance glance-founder rv">' + tab + note + tiles(f) + "</div>";
    return t + "</div></section>";
  };
  R_.services = function (C) {
    var s = obj(C.services), it = arr(s.items);
    var t = '<section class="sec" id="s-services" data-label="Services"><div class="wrap"><div class="svc-wrap"><div class="svc-sticky">' + eyebrow(s.eyebrow, "01 / ") +
      '<h2 class="h2 split">' + words(s.heading) + '</h2><p class="lead rv">' + esc(s.intro) + '</p><div class="svc-visual" aria-hidden="true">';
    it.forEach(function (x, i) { t += '<div class="vis' + (i ? "" : " on") + '" data-i="' + i + '">' + svcArt(x.icon) + "</div>"; });
    t += '<span class="vlabel" id="svc-vlabel">' + esc((it[0] || {}).tag || "") + '</span><span class="vcount" id="svc-vcount">01 / ' + String(it.length).padStart(2, "0") + "</span></div></div>";
    t += '<div class="svc-list">' + it.map(function (x, i) {
      var grp = x.group && (!i || it[i - 1].group !== x.group) ? '<p class="svc-group rv">' + esc(x.group) + "</p>" : "";
      return grp + '<div class="svc rv" data-i="' + i + '" data-tag="' + esc(x.tag) + '"><button class="svc-btn" type="button" aria-expanded="false"><span class="code">' + esc(x.code || String(i + 1).padStart(2, "0")) + "</span><h3>" + esc(x.title) + '</h3><span style="display:flex;gap:12px;align-items:center">' + (x.tag ? '<span class="tag">' + esc(x.tag) + "</span>" : "") + '<span class="plus"></span></span></button>' +
        '<p class="svc-short">' + esc(x.short) + '</p><div class="svc-body"><div><div class="inner">' + paras(x.detail) + '<div class="chips">' + arr(x.bullets).map(function (b) { return "<span>" + esc(b) + "</span>"; }).join("") + "</div></div></div></div></div>";
    }).join("") + "</div></div></div></section>";
    return t;
  };
  R_.method = function (C) {
    var m = obj(C.method), st = arr(m.steps);
    return '<section class="sec method" id="s-method" data-label="Method"><div class="wrap m-head"><div class="sec-head">' +
      "<div>" + eyebrow(m.eyebrow, "02 / ") + '<h2 class="h2 split">' + words(m.heading) + '</h2></div><p class="lead rv">' + esc(m.intro) + "</p></div></div>" +
      '<div class="m-pin" style="--mn:' + st.length + '"><div class="m-sticky"><div class="m-stage">' + st.map(function (x, i) {
        return '<article class="m-card"><div class="n">' + String(i + 1).padStart(2, "0") + "</div><h3>" + esc(x.title) + "</h3><p>" + esc(x.body) + "</p>" + (x.metric ? '<div class="metric">' + esc(x.metric) + "</div>" : "") + "</article>";
      }).join("") + '</div><div class="m-bar"><i></i></div></div></div></section>';
  };
  R_.lab = function (C) {
    var l = obj(C.lab), kj = Number(l.kj) || 150;
    return '<section class="sec paper" id="s-lab" data-label="Flow lab"><div class="wrap"><div class="sec-head"><div>' + eyebrow(l.eyebrow, "03 / ") +
      '<h2 class="h2 split">' + words(l.heading) + '</h2></div><p class="lead rv">' + esc(l.intro) + "</p></div>" +
      '<div class="lab-grid rv"><div class="panel"><canvas class="lab-ring" id="lab-ring" aria-label="Ring road simulation and time-space diagram"></canvas>' +
      '<div class="slider"><label for="lab-k"><span>Density k</span><b><span id="lab-kv">40</span> veh/km/lane</b></label><input class="rng" type="range" id="lab-k" min="5" max="' + (kj - 5) + '" value="' + Math.round(kj * .26) + '" step="1"></div>' +
      '<div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:10px;align-items:center;margin-top:8px"><span class="regime" id="lab-reg"><i></i><span>Free flow</span></span><div class="lab-btns"><button class="pill" type="button" id="lab-brake">Brake one driver</button><button class="pill" type="button" id="lab-reset">Reset</button></div></div></div>' +
      '<div class="lab-side"><div class="lab-read"><div><span>Speed v</span><b><span id="lab-v">0</span><small>km/h</small></b></div><div><span>Flow q</span><b><span id="lab-q">0</span><small>veh/h</small></b></div><div><span>q / q<sub>max</sub></span><b><span id="lab-c">0</span><small>%</small></b></div></div>' +
      '<div class="panel" style="padding:16px"><canvas class="lab-chart" id="lab-chart" aria-label="Flow-density diagram"></canvas><div class="lab-legend" style="margin-top:12px"><span><i></i>Greenshields theory</span><span><i class="dot"></i>Simulated now</span><span><i class="cloud"></i>History</span></div></div>' +
      '<p class="lab-note">q = k · v &nbsp;·&nbsp; v = v<sub>f</sub>(1 − k/k<sub>j</sub>) &nbsp;·&nbsp; v<sub>f</sub> = ' + esc(l.vf || 60) + " km/h, k<sub>j</sub> = " + esc(kj) + " veh/km. " + esc(l.note) + "</p></div></div></div></section>";
  };
  R_.events = function (C) {
    var e = obj(C.events);
    var t = '<section class="sec" id="s-events" data-label="Mass gatherings"><div class="wrap"><div class="ev-grid"><div>' + eyebrow(e.eyebrow, "04 / ") +
      '<h2 class="h2 split">' + words(e.heading) + '</h2><p class="lead rv">' + esc(e.intro) + '</p><div class="ev-tickets">' +
      arr(e.events).map(function (x, i) { return '<div class="ticket rv" style="--d:' + i * 100 + 'ms"><div class="yr">' + esc(x.year) + "</div><div><h4>" + esc(x.name) + "</h4><p>" + esc(x.note) + "</p></div></div>"; }).join("") +
      '</div></div><div class="crowd-box rv"><canvas id="crowd" aria-label="Crowd density simulation"></canvas>' +
      '<div class="crowd-ctl"><div class="seg" role="group" aria-label="Release strategy"><button type="button" class="on" data-mode="staged">Staged release</button><button type="button" data-mode="surge">Uncontrolled surge</button></div>' +
      '<div class="crowd-read"><span>Peak density<b id="cr-d">0.0</b></span><span>Throughput<b id="cr-t">0</b></span><span>On site<b id="cr-n">0</b></span></div></div>' +
      '<div class="los"><span style="background:#4FD1A1">&lt; 1 p/m²</span><span style="background:#B5D96A">1 to 2</span><span style="background:#E8962D">2 to 3</span><span style="background:#F0743E">3 to 4</span><span style="background:#EF5B4F;color:#fff">&gt; 4 critical</span></div>' +
      (e.demoCaption ? '<p class="caption">' + esc(e.demoCaption) + "</p>" : "") + "</div></div>";
    var caps = arr(e.capabilities);
    if (caps.length) t += '<div class="cap-grid">' + caps.map(function (x, i) { return '<div class="cap rv" style="--d:' + (i % 3) * 80 + 'ms"><span class="k">' + String(i + 1).padStart(2, "0") + "</span><h4>" + esc(x.title) + "</h4><p>" + esc(x.body) + "</p></div>"; }).join("") + "</div>";
    return t + "</div></section>";
  };
  /* Projects: each study shows its own video (a narrated summary opens in the viewer, drone footage loops in place) and photos */
  R_.work = function (C) {
    var w = obj(C.work), res = arr(w.research).filter(function (r) { return r && r.title; });
    var t = '<section class="sec paper" id="s-work" data-label="Projects"><div class="wrap"><div class="sec-head"><div>' + eyebrow(w.eyebrow, "03 / ") +
      '<h2 class="h2 split">' + words(w.heading) + '</h2></div><p class="lead rv">' + esc(w.intro) + '</p></div><div class="work-list">' +
      arr(w.items).map(function (x, i) {
        var alt = esc(x.title + (x.place ? ", " + x.place : "")), photos = arr(x.photos).filter(Boolean), still = x.poster || x.image || photos[0] || "", art = "";
        if (x.video && x.loop) art = '<video class="case-loop" muted loop playsinline preload="none" disablepictureinpicture controlslist="nodownload" draggable="false"' + (still ? ' poster="' + esc(still) + '"' : "") + ' data-src="' + esc(x.video) + '" aria-label="' + esc(x.videoLabel || x.title) + '"></video>';
        else if (still) art = '<img src="' + esc(still) + '" alt="' + alt + '" loading="lazy" decoding="async">';
        if (x.video && !x.loop) art += '<button class="case-play" type="button" data-video="' + esc(x.video) + '" data-cap="' + esc(x.videoLabel || x.title) + '"><i aria-hidden="true"></i><span>' + esc(x.videoLabel || "Watch the video") + (x.duration ? " <em>" + esc(x.duration) + "</em>" : "") + "</span></button>";
        if (x.video && x.loop && x.videoLabel) art += '<span class="case-cap">' + esc(x.videoLabel) + "</span>";
        var strip = photos.length ? '<div class="case-photos" role="list" aria-label="Photos from this study">' + photos.map(function (p, k) { return '<button type="button" role="listitem" data-full="' + esc(p) + '" aria-label="Open photo ' + (k + 1) + " of " + photos.length + '"><img src="' + esc(p) + '" alt="" loading="lazy" decoding="async"></button>'; }).join("") + "</div>" : "";
        return '<article class="case rv' + (art ? "" : " case-noart") + '"' + (x.title ? ' id="case-' + slug(x.title) + '"' : "") + ">" + (art ? '<div class="case-art">' + art + (x.kind ? '<span class="badge">' + esc(x.kind) + "</span>" : "") + "</div>" : "") +
          '<div class="case-body"><div class="case-meta">' + (x.place ? "<span>" + esc(x.place) + "</span>" : "") + (x.year ? "<span>" + esc(x.year) + "</span>" : "") + (!art && x.kind ? "<span>" + esc(x.kind) + "</span>" : "") + "</div><h3>" + esc(x.title) + "</h3>" + paras(x.summary) +
          '<div class="case-metrics">' + arr(x.metrics).map(function (m) { return "<span>" + esc(m) + "</span>"; }).join("") + "</div>" + strip + "</div></article>";
      }).join("") + "</div>";
    if (res.length) t += '<div class="research"><div class="research-head rv"><h3>' + esc(w.researchHeading || "Research") + "</h3>" + (w.researchIntro ? "<p>" + esc(w.researchIntro) + "</p>" : "") + '</div><div class="research-list">' +
      res.map(function (r, i) { return '<article class="rv" style="--d:' + i * 80 + 'ms"><div class="case-meta">' + (r.place ? "<span>" + esc(r.place) + "</span>" : "") + (r.year ? "<span>" + esc(r.year) + "</span>" : "") + "</div><h4>" + esc(r.title) + "</h4>" + (r.summary ? "<p>" + esc(r.summary) + "</p>" : "") + "</article>"; }).join("") + "</div></div>";
    return t + "</div></section>";
  };
  R_.products = function (C) {
    var p = obj(C.products);
    return '<section class="sec" id="s-products" data-label="Products"><div class="wrap"><div class="sec-head"><div>' + eyebrow(p.eyebrow, "04 / ") +
      '<h2 class="h2 split">' + words(p.heading) + '</h2></div><p class="lead rv">' + esc(p.intro) + '</p></div><div class="prod-grid">' +
      arr(p.items).map(function (x, i) {
        return '<article class="prod rv" style="--d:' + i * 100 + 'ms"><div class="prod-shot">' + (x.image ? '<img src="' + esc(x.image) + '" alt="' + esc(x.name + (x.kind ? ", " + x.kind : "")) + '" loading="lazy" decoding="async">' : prodArt(i % 2)) + '</div><div class="prod-body"><span class="kind">' + esc(x.kind) + "</span><h3>" + esc(x.name) + "</h3>" + paras(x.body) +
          '<div class="chips">' + arr(x.bullets).map(function (b) { return "<span>" + esc(b) + "</span>"; }).join("") + '</div><div class="status"><b>' + esc(x.status) + "</b>" + (x.link ? '<a class="tlink" href="' + esc(x.link) + '" target="_blank" rel="noopener" data-cta="product_link">Learn more →</a>' : '<a class="tlink" data-cta="product_interest" href="#s-contact">Register interest →</a>') + "</div></div></article>";
      }).join("") + "</div></div></section>";
  };
  R_.sectors = function (C) {
    var s = obj(C.sectors);
    return '<section class="sec" id="s-sectors" data-label="Who we serve"><div class="wrap"><div class="sec-head"><div>' + eyebrow(s.eyebrow) +
      '<h2 class="h2 split">' + words(s.heading) + '</h2></div></div><div class="sector-list">' +
      arr(s.items).map(function (x, i) { return '<div class="sector rv"><span class="k">' + String(i + 1).padStart(2, "0") + "</span><h3>" + esc(x.title) + "</h3><p>" + esc(x.body) + "</p></div>"; }).join("") + "</div></div></section>";
  };
  /* Our clients: a wall of logos and names (hidden until the list has entries) */
  R_.clients = function (C) {
    var s = obj(C.clients);
    return '<section class="sec paper" id="s-clients" data-label="' + esc(s.eyebrow || "Our clients") + '"><div class="wrap"><div class="sec-head"><div>' + eyebrow(s.eyebrow) + '<h2 class="h2 split">' + words(s.heading) + "</h2></div>" + (s.intro ? '<p class="lead rv">' + esc(s.intro) + "</p>" : "") + '</div><ul class="clients">' +
      clientList(C).map(function (x, i) {
        var inner = (x.logo ? '<img src="' + esc(x.logo) + '" alt="' + esc(x.name || "") + '" loading="lazy" decoding="async">' : "") + (x.name ? "<span" + (x.logo ? ' class="cl-n"' : "") + ">" + esc(x.name) + "</span>" : "");
        return '<li class="client rv" style="--d:' + (i % 6) * 60 + 'ms">' + (x.link ? '<a href="' + esc(x.link) + '" target="_blank" rel="noopener">' + inner + "</a>" : "<div>" + inner + "</div>") + "</li>";
      }).join("") + "</ul></div></section>";
  };  /* one profile card, shared by Team and Advisory */
  function person(m, i) {
    return '<article class="team-person rv" style="--d:' + (i % 4) * 90 + 'ms">' +
      (m.photo ? '<img class="team-avatar" src="' + esc(m.photo) + '" alt="' + esc(m.name + (m.role ? ", " + String(m.role).trim() : "")) + '" loading="lazy" decoding="async">' : '<div class="team-avatar team-initials" aria-hidden="true">' + esc(initials(m.name)) + '</div>') +
      '<h3>' + esc(m.name) + '</h3><div class="team-role">' + esc(m.role) + '</div>' +
      (m.bio ? '<div class="team-bio">' + paras(m.bio) + '</div>' : '') +
      (m.linkedin ? '<a class="team-link" href="' + esc(m.linkedin) + '" target="_blank" rel="noopener" aria-label="' + esc(m.name) + ' on LinkedIn">LinkedIn ↗</a>' : '') +
      (m.cv ? '<a class="team-link" href="' + esc(m.cv) + '" target="_blank" rel="noopener" aria-label="View CV of ' + esc(m.name) + ' (PDF)">View CV ↗</a>' : '') +
      '</article>';
  }
  R_.team = function (C) {
    var t = obj(C.team);
    return '<section class="sec team-section" id="s-team" data-label="Team"><div class="wrap">' +
      '<div class="team-heading">' + eyebrow(t.eyebrow) + '<h2 class="h2 split">' + words(t.heading) + '</h2>' +
      '<div class="rv">' + paras(t.intro, "lead") + '</div></div>' +
      '<div class="team-people">' + arr(t.members).map(person).join('') + '</div>' +
      (t.supportTitle ? '<div class="team-support rv">' + esc(t.supportTitle) + '</div>' : '') +
      (t.supportText ? '<p class="team-specialties rv">' + esc(t.supportText) + '</p>' : '') +
      (t.film && t.filmSrc ? '<button class="film-btn rv" type="button" id="film-open" data-src="' + esc(t.filmSrc) + '"><i></i>' + esc(t.filmLabel || "Watch the film") + '</button>' : '') +
      '</div></section>';
  };
  /* Advisors: grouped (e.g. technical advisors, technical support); a card grows with a photo, bio or LinkedIn link once they are added */
  function advisor(m, i) {
    return '<article class="adv rv" style="--d:' + (i % 4) * 70 + 'ms">' +
      (m.photo ? '<img class="adv-photo" src="' + esc(m.photo) + '" alt="' + esc(m.name) + '" loading="lazy" decoding="async">' : '<div class="adv-photo adv-initials" aria-hidden="true">' + esc(initials(String(m.name || "").replace(/^(prof|dr|mr|ms|mrs)\.?\s+/i, ""))) + "</div>") +
      '<div class="adv-body"><h3>' + esc(m.name) + "</h3>" + (m.role ? '<div class="adv-role">' + esc(m.role) + "</div>" : "") +
      (m.bio ? '<div class="adv-bio">' + paras(m.bio) + "</div>" : "") +
      (m.linkedin ? '<a class="team-link" href="' + esc(m.linkedin) + '" target="_blank" rel="noopener" aria-label="' + esc(m.name) + ' on LinkedIn">LinkedIn ↗</a>' : "") + "</div></article>";
  }
  R_.advisory = function (C) {
    var a = obj(C.advisory), groups = [], by = {};
    arr(a.members).filter(function (m) { return m && m.name; }).forEach(function (m) { var g = String(m.group || "").trim(); if (!by[g]) { by[g] = []; groups.push(g); } by[g].push(m); });
    return '<section class="sec team-section adv-section" id="s-advisory" data-label="Advisors"><div class="wrap">' +
      '<div class="team-heading">' + eyebrow(a.eyebrow) + '<h2 class="h2 split">' + words(a.heading) + '</h2>' + (a.intro ? '<div class="rv">' + paras(a.intro, "lead") + '</div>' : '') + '</div>' +
      groups.map(function (g) { return '<div class="adv-group">' + (g ? '<p class="adv-gtitle rv">' + esc(g) + "</p>" : "") + '<div class="adv-grid">' + by[g].map(advisor).join("") + "</div></div>"; }).join("") + '</div></section>';
  };
  R_.voices = function (C) {
    var v = obj(C.voices);
    return '<section class="sec" id="s-voices" data-label="Client voices"><div class="wrap"><div class="sec-head"><div>' + eyebrow(v.eyebrow) + '<h2 class="h2 split">' + words(v.heading) + '</h2></div></div><div class="voices">' +
      arr(v.items).map(function (x, i) { return '<figure class="voice rv" style="--d:' + i * 90 + 'ms;margin:0"><blockquote>“' + esc(x.quote) + '”</blockquote><cite><b>' + esc(x.name) + "</b>" + esc(x.role) + "</cite></figure>"; }).join("") + "</div></div></section>";
  };
  R_.faq = function (C) {
    var f = obj(C.faq);
    return '<section class="sec paper" id="s-faq" data-label="FAQ"><div class="wrap"><div class="faq-grid"><div>' + eyebrow(f.eyebrow) + '<h2 class="h2 split">' + words(f.heading) + '</h2></div><div class="faq rv">' +
      arr(f.items).map(function (x) { return '<details><summary>' + esc(x.q) + '<span class="plus"></span></summary>' + paras(x.a, "ans") + "</details>"; }).join("") + "</div></div></div></section>";
  };
  function mapSrc(url, address) {
    var u = String(url || "").trim(), m = u.match(/src=["']([^"']+)["']/);
    if (m) u = m[1];
    if (/^https:\/\/(www\.)?google\.[a-z.]+\/maps\/embed/.test(u)) return u;
    var q = "";
    try {
      var d = decodeURIComponent(u.replace(/\+/g, " "));
      m = d.match(/!3d(-?[\d.]+)!4d(-?[\d.]+)/) || d.match(/@(-?[\d.]+),(-?[\d.]+)/);
      q = m ? m[1] + "," + m[2] : ((d.match(/[?&](?:q|query)=([^&]+)/) || d.match(/\/place\/([^\/?]+)/) || [])[1] || "");
    } catch (e) {}
    q = q || address || "";
    return q ? "https://maps.google.com/maps?q=" + encodeURIComponent(q) + "&z=16&output=embed" : "";
  }
  R_.contact = function (C) {
    var c = obj(C.contact);
    var tel = String(c.phone || "").replace(/[^\d+]/g, "");
    var t = '<section class="sec contact" id="s-contact" data-label="Contact"><div class="wrap">' + eyebrow(c.eyebrow) + '<h2 class="h2 split">' + words(c.heading) + '</h2><p class="lead rv">' + esc(c.lead) + '</p><div class="contact-grid"><div class="direct rv">';
    if (c.email) t += '<a href="mailto:' + esc(c.email) + '"><span>Email</span><b>' + esc(c.email) + "</b></a>";
    if (c.phone) t += '<a href="tel:' + esc(tel) + '"><span>Phone</span><b>' + esc(c.phone) + "</b></a>";
    if (c.whatsapp) t += '<a href="https://wa.me/' + esc(String(c.whatsapp).replace(/\D/g, "")) + '" target="_blank" rel="noopener"><span>WhatsApp</span><b>Message us →</b></a>';
    t += meetLink(C, "", "<span>Meeting</span><b>" + meetLabel(C) + " →</b>");
    if (c.address) t += (c.mapUrl ? '<a href="' + esc(c.mapUrl) + '" target="_blank" rel="noopener" class="addr-l">' : '<div class="addr">') + "<span>Studio</span><b" + (c.mapUrl ? ' style="font-size:15.5px;color:var(--muted);font-weight:400;line-height:1.55"' : "") + ">" + esc(c.address) + (c.hours ? "<br>" + esc(c.hours) : "") + "</b>" + (c.mapUrl ? "</a>" : "</div>");
    t += '</div><form class="form rv" id="rp-form" novalidate><div class="types" role="group" aria-label="Project type">' +
      arr(c.projectTypes).map(function (x) { return '<label><input type="checkbox" name="type" value="' + esc(x) + '"><span>' + esc(x) + "</span></label>"; }).join("") + "</div>" +
      '<div class="row"><div class="fld"><label for="f-name">Name</label><input id="f-name" name="name" autocomplete="name" required></div><div class="fld"><label for="f-org">Organisation</label><input id="f-org" name="org" autocomplete="organization"></div></div>' +
      '<div class="row"><div class="fld"><label for="f-email">Email</label><input id="f-email" name="email" type="email" autocomplete="email" required></div><div class="fld"><label for="f-phone">Phone</label><input id="f-phone" name="phone" type="tel" autocomplete="tel"></div></div>' +
      '<div class="fld"><label for="f-msg">Location, problem and decision to make</label><textarea id="f-msg" name="message" required></textarea></div><input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<div class="form-foot"><span class="form-msg" id="f-out" role="status"></span><button class="btn btn-amber mag" type="submit">Send enquiry <span class="arr">→</span></button></div></form></div>' +
      (mapSrc(c.mapUrl, c.address) ? '<div class="map rv"><iframe src="' + esc(mapSrc(c.mapUrl, c.address)) + '" title="Map to our studio" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>' + (/^https?:/.test(c.mapUrl || "") ? '<a class="btn btn-amber" href="' + esc(c.mapUrl) + '" target="_blank" rel="noopener">Open in Google Maps</a>' : "") + "</div>" : "") +
      '</div></section>';
    return t;
  };

  /* ================= careers page =================
     careers.html lists the openings. "Apply" opens careers.html?apply=<job id>, a form of its own. It posts straight to
     FormSubmit (multipart), so the recruitment inbox receives every field and the CV as an attachment; the subject line is
     "Job Application <job ID> <position> | <name>". A copy goes to the site's own server when there is one. */
  var CV_MAX = 5 * 1024 * 1024, CV_EXT = /\.(pdf|docx?)$/i, careersView = null;
  function jobKey(j) { return slug(j.jobId || j.title); }
  function careersCfg(C) {
    var c = obj(C.careers), to = String(c.email || obj(C.contact).email || "").trim(), ep = String(c.endpoint || "").trim();
    return { c: c, to: to, endpoint: ep || (to ? "https://formsubmit.co/" + to : "") };
  }
  function jobTags(j) { return [j.jobId ? '<span class="job-id">' + esc(j.jobId) + "</span>" : "", j.type, j.location, j.experience].filter(Boolean).map(function (x) { return /^<span/.test(x) ? x : "<span>" + esc(x) + "</span>"; }).join(""); }
  function jobReqs(j) {
    var list = function (h, l) { return arr(l).length ? '<div class="job-req"><h4>' + h + "</h4><ul>" + arr(l).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></div>" : ""; };
    return list("Responsibilities", j.responsibilities) + list("Eligibility and requirements", j.requirements);
  }
  function careersHTML(C) {
    var c = obj(C.careers), jobs = openJobs(C), v = careersView || {};
    if (v.applied || v.apply) return applyHTML(C, jobs, v);
    var t = '<section class="sec page-hero" id="s-hero" data-label="Careers"><div class="wrap">' + eyebrow(c.eyebrow) + '<h1 class="h2 split">' + words(c.heading) + '</h1><p class="lead rv">' + esc(c.intro) + '</p>' +
      '<div class="hero-cta rv">' + (jobs.length ? '<a class="btn btn-amber" data-cta="careers_roles" href="#s-roles">See open roles <span class="arr">→</span></a>' : "") + '<a class="btn btn-ghost" data-cta="careers_general" href="' + PAGES.careers + '?apply=general">Send a general application</a></div></div></section>';
    t += '<section class="sec paper" id="s-roles" data-label="Open roles"><div class="wrap"><div class="sec-head"><div>' + eyebrow(c.rolesEyebrow || "Open roles") + '<h2 class="h2 split">' + words(c.rolesHeading || "Current openings.") + "</h2></div></div>";
    if (jobs.length) t += '<div class="job-list">' + jobs.map(function (j, i) {
      return '<article class="job rv" id="job-' + esc(jobKey(j)) + '" style="--d:' + (i % 2) * 80 + 'ms"><div class="job-tags">' + jobTags(j) + "</div><h3>" + esc(j.title) + "</h3>" + paras(j.summary, "job-desc") + jobReqs(j) +
        '<div class="job-foot">' + (j.closes ? '<span class="job-dead">Apply by ' + esc(niceDate(j.closes)) + "</span>" : "<span></span>") +
        '<a class="btn btn-amber" data-cta="job_apply" href="' + PAGES.careers + "?apply=" + encodeURIComponent(jobKey(j)) + '">Apply for this role <span class="arr">→</span></a></div></article>';
    }).join("") + "</div>";
    else t += '<p class="lead rv job-none">' + esc(c.noJobsText) + "</p>";
    t += '<p class="job-general rv">Not seeing your role? <a href="' + PAGES.careers + '?apply=general">Send a general application</a> and we keep your CV on file.</p></div></section>';
    return t;
  }
  function applyHTML(C, jobs, v) {
    var k = careersCfg(C), c = k.c, general = c.generalLabel || "General application";
    var job = jobs.filter(function (j) { return jobKey(j) === v.apply; })[0] || null;
    var t = '<section class="sec page-hero apply-hero" id="s-hero" data-label="Apply"><div class="wrap"><a class="apply-back" href="' + PAGES.careers + '">← All openings</a>' + eyebrow((c.label || "Careers") + " · " + (c.formEyebrow || "Apply")) +
      '<h1 class="h2 split">' + words(v.applied ? "Application sent." : job ? job.title : general) + "</h1>";
    if (v.applied) return t + '<div class="meet-done apply-done rv"><div class="tick" aria-hidden="true">✓</div><p>' + esc(c.thanks || "Thank you. Your application has been sent.") + '</p><div class="meet-acts"><a class="btn btn-amber" href="' + PAGES.careers + '">See all openings</a><a class="btn btn-ghost" href="' + PAGES.home + '">Back to the website</a></div></div></div></section>';
    if (job) t += '<div class="job-tags rv">' + jobTags(job) + "</div>" + paras(job.summary, "lead rv") + '<div class="rv">' + jobReqs(job) + "</div>";
    else if (v.apply !== "general") t += '<p class="lead rv">This opening is no longer listed. You can still apply below and choose a position.</p>';
    t += "</div></section>";
    var opt = function (j, label, on) { return '<option value="' + esc(label) + '" data-key="' + esc(j ? jobKey(j) : "general") + '" data-id="' + esc(j ? j.jobId || "" : "") + '" data-title="' + esc(j ? j.title : label) + '"' + (on ? " selected" : "") + ">" + esc(label) + "</option>"; };
    var fld = function (id, label, input, cls) { return '<div class="fld' + (cls ? " " + cls : "") + '"><label for="' + id + '">' + label + "</label>" + input + "</div>"; };
    t += '<section class="sec contact" id="s-apply" data-label="Application"><div class="wrap"><div class="faq-grid"><div>' + eyebrow(c.formEyebrow || "Apply") + '<h2 class="h2 split">' + words(c.formHeading || "Apply for this role.") + '</h2><p class="lead rv">' + esc(c.formIntro) + "</p></div>" +
      '<div class="form rv"><form id="cv-form" action="' + esc(k.endpoint) + '" method="POST" enctype="multipart/form-data" novalidate>' +
      '<input type="hidden" name="_subject" value=""><input type="hidden" name="_template" value="table"><input type="hidden" name="_captcha" value="false"><input type="hidden" name="_next" value="">' +
      '<input type="hidden" name="Job ID" value="' + esc(job ? job.jobId || "" : "") + '"><input type="hidden" name="Source" value="' + esc((obj(C.brand).name || "Replicity") + " website careers form") + '">' +
      '<input type="text" name="_honey" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<div class="row">' + fld("cv-pos", "Position applying for", '<select id="cv-pos" name="Position" required>' + jobs.map(function (j) { return opt(j, (j.jobId ? j.jobId + " · " : "") + j.title, job === j); }).join("") + opt(null, general, !job) + "</select>") +
        fld("cv-name", "Full name", '<input id="cv-name" name="name" autocomplete="name" maxlength="100" required>') + "</div>" +
      '<div class="row">' + fld("cv-email", "Email address", '<input id="cv-email" name="email" type="email" autocomplete="email" maxlength="160" required>') +
        fld("cv-phone", "Contact number", '<input id="cv-phone" name="Phone" type="tel" autocomplete="tel" maxlength="24" required>') + "</div>" +
      '<div class="row">' + fld("cv-qual", "Highest qualification", '<input id="cv-qual" name="Qualification" maxlength="120" placeholder="e.g. M.Tech, Transportation Engineering" required>') +
        fld("cv-inst", "Institute", '<input id="cv-inst" name="Institute" maxlength="120" required>') + "</div>" +
      '<div class="row">' + fld("cv-exp", "Years of experience", '<input id="cv-exp" name="Experience" maxlength="40" placeholder="e.g. 2, or 0 for a fresher" required>') +
        fld("cv-city", "Current city", '<input id="cv-city" name="Current city" autocomplete="address-level2" maxlength="80" required>') + "</div>" +
      '<div class="row">' + fld("cv-join", "Earliest joining date", '<input id="cv-join" name="Earliest joining date" type="date" required>') +
        fld("cv-link", "Portfolio or LinkedIn (optional)", '<input id="cv-link" name="Portfolio or LinkedIn" type="url" maxlength="300" placeholder="https://">') + "</div>" +
      fld("cv-skills", "Skills and software", '<input id="cv-skills" name="Skills" maxlength="300" placeholder="e.g. traffic simulation, AutoCAD, QGIS, Python" required>') +
      fld("cv-msg", "Short note (optional)", '<textarea id="cv-msg" name="Message" maxlength="3000" rows="4"></textarea>') +
      fld("cv-file", "Upload your CV", '<input id="cv-file" name="attachment" type="file" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" aria-describedby="cv-hint" required><small id="cv-hint">PDF preferred. Word (.doc, .docx) also accepted. Up to 5 MB. It is attached to the email our recruitment team receives.</small>') +
      (c.consent ? '<p class="cv-consent">' + esc(c.consent) + "</p>" : "") +
      '<div class="form-foot"><span class="form-msg" id="cv-out" role="status"></span><button class="btn btn-amber" type="submit">Submit application <span class="arr">→</span></button></div>' +
      (k.to ? '<p class="cv-consent cv-to">Your application goes to ' + esc(k.to) + ", with the job ID in the subject line.</p>" : "") + "</form></div></div></div></section>";
    return t;
  }
  function niceDate(d) { var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(d || ""); return m ? +m[3] + " " + ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][m[2] - 1] + " " + m[1] : d; }

  function careersLink(C, inner) { return careersOn(C) ? '<a href="' + PAGES.careers + '"' + (page === "careers" ? ' class="on" aria-current="page"' : "") + ">" + (inner || "") + esc(obj(C.careers).label || "Careers") + "</a>" : ""; }
  function navHTML(C) {
    var secs = shown(C).filter(function (s) { return s.nav; });
    var t = '<div class="progress" aria-hidden="true"><i id="prog"></i></div><header class="nav" id="nav"><div class="wrap"><a class="wordmark" href="' + sec("hero") + '" aria-label="' + esc(obj(C.brand).name || "Replicity") + ' home">' + wordmark(C.brand) + '</a><nav class="nav-links" aria-label="Main">' +
      secs.map(function (s) { return '<a href="' + esc(sec(s.id)) + '" data-id="' + esc(s.id) + '">' + esc(s.label) + "</a>"; }).join("") + careersLink(C) +
      '</nav><div class="nav-cta">' + meetLink(C, "btn btn-ghost btn-meet", CAL_ICON + "<span>" + meetLabel(C) + "</span>") + '<a class="btn btn-amber" data-cta="nav_start_project" href="' + sec("contact") + '">Start a project</a></div><button class="burger" type="button" id="burger" aria-label="Menu" aria-expanded="false"><i></i><i></i><i></i></button></div></header>';
    t += '<div class="mmenu" id="mmenu">' + secs.concat([{ id: "contact", label: "Contact" }]).map(function (s, i) { return '<a href="' + esc(sec(s.id)) + '"><small>' + String(i + 1).padStart(2, "0") + "</small>" + esc(s.label) + "</a>"; }).join("") + careersLink(C, "<small>" + String(secs.length + 2).padStart(2, "0") + "</small>") +
      '<div class="mm-cta">' + meetLink(C, "btn btn-amber", CAL_ICON + meetLabel(C)) + '</div><div class="mfoot">' + esc(obj(C.contact).email) + "<br>" + esc(obj(C.contact).phone) + "</div></div>";
    if (page !== "home") return t;
    var rail = shown(C).filter(function (s) { return s.id !== "ticker"; });
    t += '<nav class="rail" aria-hidden="true">' + rail.map(function (s) { return '<a href="#s-' + esc(s.id) + '" data-id="' + esc(s.id) + '" tabindex="-1">' + esc(s.label) + "<i></i></a>"; }).join("") + "</nav>";
    return t;
  }
  function footHTML(C) {
    return footBase(C) + '<a class="totop" id="totop" href="#s-hero" aria-label="Back to top">↑</a>';
  }
  function footBase(C) {
    var f = obj(C.footer), c = obj(C.contact), b = obj(C.brand);
    var secs = shown(C).filter(function (s) { return s.nav; });
    var name = String(b.name || "Replicity").toUpperCase(), k = name.lastIndexOf("I");
    var big = k < 0 ? esc(name) : esc(name.slice(0, k)) + '<span class="i">I</span>' + esc(name.slice(k + 1));
    return '<footer class="foot"><div class="wrap"><div class="foot-big" aria-hidden="true">' + big + '</div><div class="foot-grid"><div><h2>' + esc(b.tagline) + "</h2><p style=\"margin:0;max-width:40ch\">" + esc(f.note) + "</p></div>" +
      "<div><h2>Explore</h2><ul>" + secs.map(function (s) { return '<li><a href="' + esc(sec(s.id)) + '">' + esc(s.label) + "</a></li>"; }).join("") + (careersOn(C) ? "<li>" + careersLink(C) + "</li>" : "") + "</ul></div>" +
      "<div><h2>Contact</h2><ul>" + (c.email ? '<li><a href="mailto:' + esc(c.email) + '">' + esc(c.email) + "</a></li>" : "") + (c.phone ? '<li><a href="tel:' + esc(String(c.phone).replace(/[^\d+]/g, "")) + '">' + esc(c.phone) + "</a></li>" : "") + (f.linkedin ? '<li><a href="' + esc(f.linkedin) + '" target="_blank" rel="noopener">LinkedIn</a></li>' : "") + "<li>" + meetLink(C, "", meetLabel(C) + " →") + "</li><li>" + esc(c.address) + "</li></ul></div></div>" +
      '<div class="foot-bottom"><span>© <span id="yr">' + new Date().getFullYear() + "</span> " + esc(f.copyright || b.name) + (f.udyam ? " · " + esc(f.udyam) : "") + (f.gstin ? " · GSTIN " + esc(f.gstin) : "") + '</span><a href="#s-hero">Back to top ↑</a></div></div></footer>' +
      (c.whatsapp ? '<a class="wa" id="wa" href="https://wa.me/' + esc(String(c.whatsapp).replace(/\D/g, "")) + '" target="_blank" rel="noopener" aria-label="WhatsApp"><svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7.5-.1 1.5-.6 1.8-1.2.2-.6.2-1.1.1-1.2l-.3-.3z"/></svg></a>' : "") +
      '<div class="modal" id="modal" role="dialog" aria-modal="true" aria-label="Video"><button class="x" type="button" id="modal-x" aria-label="Close">×</button><figure class="modal-fig"><video id="modal-v" controls controlslist="nodownload noplaybackrate noremoteplayback" disablepictureinpicture draggable="false" playsinline preload="metadata"></video><figcaption id="modal-cap"></figcaption></figure></div>' +
      (page === "home" ? '<div class="modal lb" id="lb" role="dialog" aria-modal="true" aria-label="Project photo"><button class="x" type="button" id="lb-x" aria-label="Close">×</button><div class="lb-stage"><img id="lb-img" alt=""></div>' +
        '<button class="lb-nav lb-prev" type="button" id="lb-p" aria-label="Previous photo">‹</button><button class="lb-nav lb-next" type="button" id="lb-nx" aria-label="Next photo">›</button><span class="lb-n mono" id="lb-n"></span></div>' : "") +
      meetDialog(C);
  }
  function meetDialog(C) {
    var m = obj(C.meeting);
    if (bookingUrl(C)) return ""; // the booking link handles it
    var radios = function (name, list) { return arr(list).map(function (x) { return '<label><input type="radio" name="' + name + '" value="' + esc(x) + '"><span>' + esc(x) + "</span></label>"; }).join(""); };
    return '<div class="modal meet-modal" id="meet" role="dialog" aria-modal="true" aria-labelledby="meet-h"><div class="meet-card">' +
      '<button class="x" type="button" id="meet-x" aria-label="Close">×</button>' +
      '<p class="eyebrow">' + CAL_ICON + meetLabel(C) + '</p><h3 id="meet-h">' + esc(m.heading || "Schedule a meeting") + "</h3>" + (m.intro ? '<p class="meet-intro">' + esc(m.intro) + "</p>" : "") +
      '<form id="meet-form" novalidate>' +
      '<fieldset><legend><b>01</b>How should we meet?</legend><div class="types">' + radios("mode", m.modes) + "</div></fieldset>" +
      '<fieldset><legend><b>02</b>Pick a day</legend><div class="types meet-days" id="meet-days"></div></fieldset>' +
      '<fieldset><legend><b>03</b>Pick a time <em>IST · ' + esc(Number(m.duration) || 30) + " min</em></legend><div class=\"types\">" + radios("slot", m.slots) + "</div></fieldset>" +
      '<div class="row"><div class="fld"><label for="m-name">Name</label><input id="m-name" name="name" autocomplete="name" required></div><div class="fld"><label for="m-email">Email</label><input id="m-email" name="email" type="email" autocomplete="email" required></div></div>' +
      '<div class="row"><div class="fld"><label for="m-phone">Phone</label><input id="m-phone" name="phone" type="tel" autocomplete="tel"></div><div class="fld"><label for="m-org">Organisation</label><input id="m-org" name="org" autocomplete="organization"></div></div>' +
      '<div class="fld"><label for="m-agenda">What would you like to discuss?</label><textarea id="m-agenda" name="agenda" rows="3"></textarea></div><input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<div class="form-foot"><span class="form-msg" id="meet-out" role="status"></span><button class="btn btn-amber" type="submit">Request meeting <span class="arr">→</span></button></div></form>' +
      '<div class="meet-done" id="meet-done" hidden><div class="tick" aria-hidden="true">✓</div><h4 id="meet-dh"></h4><p id="meet-sum"></p><div class="meet-acts" id="meet-acts"></div></div>' +
      "</div></div>";
  }

  RP.renderHTML = function (C, pg) {
    C = obj(C); page = PAGES[pg] ? pg : "home";
    var body = navHTML(C) + '<main id="main">';
    if (page === "careers") return body + careersHTML(C) + "</main>" + footHTML(C);
    shown(C).forEach(function (s) { if (R_[s.id]) { try { body += R_[s.id](C); } catch (e) { body += "<!-- section " + esc(s.id) + " failed -->"; } } });
    return body + "</main>" + footHTML(C);
  };

  /* ================= static build (shared by dashboard and build tool) ================= */
  RP.PAGES = PAGES; RP.domain = domain;
  RP.meta = function (C, pg) {
    var s = obj(C.site), c = obj(C.careers), n = obj(C.brand).name || "Replicity", home = pg !== "careers";
    return { title: home ? s.metaTitle || n : c.metaTitle || "Careers | " + n, desc: home ? s.metaDescription || "" : c.metaDescription || c.intro || "", path: home ? "" : PAGES.careers, index: home || careersOn(C) };
  };
  function absUrl(C, p) { var d = domain(C); return /^https?:/i.test(p || "") ? p : d && p != null ? "https://" + d + "/" + String(p).split("/").map(encodeURIComponent).join("/") : ""; }
  RP.jsonLd = function (C, pg) {
    var c = obj(C.contact), t = obj(C.team), name = obj(C.brand).name || "Replicity", home = absUrl(C, "") || undefined, m = RP.meta(C, pg), org = home ? home + "#organization" : "#organization";
    var addr = c.address ? { "@type": "PostalAddress", streetAddress: c.address, addressLocality: "Chhatrapati Sambhajinagar", addressRegion: "Maharashtra", postalCode: "431001", addressCountry: "IN" } : undefined;
    var people = function (l) { return arr(l).filter(function (x) { return x && x.name; }).map(function (x) { return { "@type": "Person", name: x.name, jobTitle: String(x.role || "").trim() || undefined, image: absUrl(C, x.photo) || undefined, sameAs: x.linkedin || undefined }; }); };
    var orgLd = { "@type": "ProfessionalService", "@id": org, name: name, description: obj(C.site).metaDescription || "", url: home, logo: absUrl(C, "files/media/replicity-logo.png") || undefined, image: absUrl(C, obj(C.site).ogImage) || undefined, email: c.email || undefined, telephone: c.phone || undefined, address: addr,
      sameAs: obj(C.footer).linkedin ? [C.footer.linkedin] : undefined };
    var g = [orgLd, { "@type": "WebSite", "@id": home ? home + "#website" : "#website", url: home, name: name, inLanguage: "en-IN", publisher: { "@id": org } }];
    if (pg === "careers") {
      if (home) g.push({ "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: name, item: home }, { "@type": "ListItem", position: 2, name: obj(C.careers).label || "Careers", item: absUrl(C, PAGES.careers) }] });
      var TYPES = { "Full-time": "FULL_TIME", "Part-time": "PART_TIME", Internship: "INTERN", Contract: "CONTRACTOR" };
      openJobs(C).forEach(function (j) {
        if (!j.posted || !j.summary) return; // both are required by Google for a job listing
        var ul = function (h, l) { return arr(l).length ? "<p>" + h + "</p><ul>" + arr(l).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" : ""; };
        g.push({ "@type": "JobPosting", title: j.title, description: paras(j.summary) + ul("What you will do", j.responsibilities) + ul("What we look for", j.requirements), datePosted: j.posted, validThrough: j.closes ? j.closes + "T23:59:59+05:30" : undefined, employmentType: TYPES[j.type], directApply: true,
          hiringOrganization: { "@type": "Organization", name: name, sameAs: home }, jobLocation: { "@type": "Place", address: j.location && !/sambhajinagar/i.test(j.location) ? { "@type": "PostalAddress", addressLocality: j.location, addressCountry: "IN" } : addr } });
      });
    } else {
      orgLd.founder = people(arr(t.members).filter(function (x) { return /founder/i.test(x.role || ""); }));
      orgLd.employee = people(t.members);
      orgLd.knowsAbout = arr(obj(C.services).items).map(function (x) { return x.title; });
      orgLd.hasOfferCatalog = { "@type": "OfferCatalog", name: "Services", itemListElement: arr(obj(C.services).items).map(function (x) { return { "@type": "Offer", itemOffered: { "@type": "Service", name: x.title, description: x.short || undefined } }; }) };
      if (secOn(C, "faq") && arr(obj(C.faq).items).length) g.push({ "@type": "FAQPage", mainEntity: arr(C.faq.items).map(function (x) { return { "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: x.a } }; }) });
    }
    return '<script type="application/ld+json">' + JSON.stringify({ "@context": "https://schema.org", "@graph": g }).replace(/</g, "\\u003c") + "<\/script>";
  };
  /* only the content a page really uses is embedded in it */
  var USED = { careers: ["site", "theme", "brand", "sections", "advisory", "careers", "contact", "meeting", "footer", "analytics"] };
  USED.home = USED.careers.concat(["hero", "ticker", "stats", "services", "method", "lab", "events", "work", "products", "sectors", "clients", "team", "voices", "faq"]);
  RP.buildPage = function (tpl, css, appCode, C, pg) {
    pg = PAGES[pg] ? pg : "home";
    var s = obj(C.site), m = RP.meta(C, pg), url = absUrl(C, m.path), own = {}, gsc = String(s.googleVerification || "").trim();
    gsc = (/content=["']([^"']+)["']/.exec(gsc) || [])[1] || gsc; // the whole <meta> tag from Search Console may be pasted
    USED[pg].forEach(function (k) { if (C[k] !== undefined) own[k] = C[k]; });
    var json = "window.RP_CONTENT = " + JSON.stringify(own).replace(/<\//g, "<\\/").replace(/<!--/g, "<\\!--") + ";";
    var rep = {
      "{{TITLE}}": esc(m.title), "{{DESC}}": esc(m.desc), "{{KEYWORDS}}": pg === "home" && s.keywords ? '<meta name="keywords" content="' + esc(s.keywords) + '">' : "",
      "{{ROBOTS}}": m.index ? "index, follow, max-image-preview:large" : "noindex, nofollow",
      "{{OG_IMAGE}}": esc(absUrl(C, s.ogImage) || s.ogImage || ""), "{{OG_ALT}}": esc((obj(C.brand).name || "Replicity") + (s.tagline ? ", " + s.tagline : "")), "{{SITE_NAME}}": esc(obj(C.brand).name || "Replicity"),
      "{{CANONICAL}}": url && m.index ? '<link rel="canonical" href="' + esc(url) + '">\n<meta property="og:url" content="' + esc(url) + '">' : "",
      "{{VERIFY}}": gsc && pg === "home" ? '<meta name="google-site-verification" content="' + esc(gsc) + '">' : "",
      "{{JSONLD}}": RP.jsonLd(C, pg), "{{PAGE}}": pg
    };
    var out = tpl;
    Object.keys(rep).forEach(function (k) { out = out.split(k).join(rep[k]); });
    out = out.split("/*STYLES*/").join(css);
    out = out.split("<!--PRERENDER-->").join(RP.renderHTML(C, pg));
    out = out.split("/*CONTENT*/").join(json);
    out = out.split("/*APP*/").join(String(appCode).replace(/<\/script/gi, "<\\/script"));
    return out;
  };
  RP.sitemap = function (C) {
    if (!domain(C)) return null;
    var d = new Date().toISOString().slice(0, 10);
    return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + Object.keys(PAGES).map(function (p) { var m = RP.meta(C, p); return m.index ? "  <url><loc>" + esc(absUrl(C, m.path)) + "</loc><lastmod>" + d + "</lastmod></url>\n" : ""; }).join("") + "</urlset>\n";
  };
  RP.robots = function (C) { var d = domain(C); return "User-agent: *\nAllow: /\nDisallow: /admin.html\nDisallow: /api/\n" + (d ? "Sitemap: https://" + d + "/sitemap.xml\n" : ""); };

  if (W.RP_ADMIN || !D || !D.getElementById) return;

  /* ================= runtime ================= */
  var PAGE = (D.body && D.body.getAttribute("data-page")) || "home", first = true;
  var C, root = D.documentElement, motion = true, reduced = W.matchMedia && W.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var tickers = [], cleanups = [], scrollY = 0, vh = W.innerHeight, vw = W.innerWidth, inFrame = W.parent !== W;
  var fine = W.matchMedia && W.matchMedia("(pointer: fine)").matches;

  function applyTheme() {
    var th = obj(C.theme);
    if (th.accent) root.style.setProperty("--amber", th.accent);
    if (th.navy) root.style.setProperty("--navy", th.navy);
    motion = th.motion !== false && !reduced;
    root.classList.toggle("no-motion", !motion);
    var g = D.querySelector(".grain"); if (g) g.style.display = th.grain === false ? "none" : "";
    D.title = RP.meta(C, PAGE).title;
  }

  function mount(keepScroll) {
    var y = W.scrollY;
    cleanups.forEach(function (f) { try { f(); } catch (e) {} }); cleanups = []; tickers = tickers.filter(function (t) { return t.global; });
    applyTheme();
    // the built page already holds this content: use it as it is. Re-render for the live preview, or when a job may have closed since.
    page = PAGE;
    if (PAGE === "careers") { var q = new URLSearchParams(W.location.search); careersView = { apply: q.get("apply") || "", applied: q.get("applied") === "1" }; }
    var view = careersView && (careersView.apply || careersView.applied);
    if (!first || inFrame || view || !D.getElementById("nav") || (PAGE === "careers" && arr(obj(C.careers).jobs).some(function (j) { return j.closes; }))) D.getElementById("app").innerHTML = RP.renderHTML(C, PAGE);
    if (view) D.title = (careersView.applied ? "Application sent" : "Apply") + " | " + (obj(C.brand).name || "Replicity");
    first = false;
    var yr = D.getElementById("yr"); if (yr) yr.textContent = new Date().getFullYear();
    if (keepScroll) W.scrollTo(0, y);
    initReveal(); initNav(); initServices(); initMethod(); initCounters(); initForm(); initMeet(); initCareers(); initMisc(); initGeo();
    if (D.getElementById("lab-ring")) initLab();
    if (D.getElementById("crowd")) initCrowd();
    BG.setOn(obj(C.theme).bgAnimation !== false);
  }

  /* ---------- reveal ---------- */
  function initReveal() {
    var els = D.querySelectorAll(".rv,.split");
    if (!motion || !("IntersectionObserver" in W)) { els.forEach(function (e) { e.classList.add("in"); }); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }); }, { rootMargin: "0px 0px -8% 0px", threshold: .12 });
    els.forEach(function (e) { io.observe(e); });
    cleanups.push(function () { io.disconnect(); });
  }
  /* ---------- founder's project map: a city, its arc and its projects light up together; a tap on a city keeps it lit ---------- */
  function initGeo() { // point at (or tap) a city: its pin and arc light up and the panel lists its projects
    var g = D.querySelector(".gm"), map = g && g.querySelector(".gm-map"); if (!map) return;
    var lock = "", cards = g.querySelectorAll(".gm-card");
    function light(c) { g.classList.toggle("gm-focus", !!c); map.querySelectorAll("[data-c]").forEach(function (e) { e.classList.toggle("on", !!c && e.getAttribute("data-c") === c); }); }
    function show(c) { cards.forEach(function (e) { e.hidden = e.getAttribute("data-k") !== c; }); map.querySelectorAll(".gm-pin").forEach(function (p) { p.classList.toggle("sel", p.getAttribute("data-c") === c); }); }
    function key(e) { var t = e.target && e.target.closest ? e.target.closest("[data-c]") : null; return t && map.contains(t) ? t.getAttribute("data-c") : ""; }
    map.addEventListener("mouseover", function (e) { var c = key(e); light(c || lock); if (c) show(c); });
    map.addEventListener("mouseleave", function () { light(lock); });
    map.addEventListener("focusin", function (e) { var c = key(e); if (c) { light(c); show(c); } });
    map.addEventListener("focusout", function (e) { if (!e.relatedTarget || !map.contains(e.relatedTarget)) light(lock); });
    map.addEventListener("click", function (e) { var p = e.target.closest && e.target.closest(".gm-pin"); if (!p) return; var c = p.getAttribute("data-c"); lock = lock === c ? "" : c; light(lock); show(c); });
  }  /* ---------- counters ---------- */
  function initCounters() {
    var els = D.querySelectorAll("[data-count]");
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return; io.unobserve(e.target);
        var el = e.target, target = parseFloat(String(el.dataset.count).replace(/,/g, ""));
        if (!isFinite(target) || !motion) return;
        var dec = (String(el.dataset.count).split(".")[1] || "").length, t0 = performance.now(), dur = 1600;
        (function f(now) { var p = clamp((now - t0) / dur, 0, 1), k = 1 - Math.pow(1 - p, 4); el.textContent = (target * k).toFixed(dec); if (p < 1) requestAnimationFrame(f); else el.textContent = el.dataset.count; })(t0);
      });
    }, { threshold: .5 });
    els.forEach(function (e) { io.observe(e); });
    cleanups.push(function () { io.disconnect(); });
  }
  /* ---------- nav, progress, rail, menu ---------- */
  function initNav() {
    var nav = D.getElementById("nav"), prog = D.getElementById("prog"), last = 0, burger = D.getElementById("burger"), wa = D.getElementById("wa");
    function onScroll() {
      var y = W.scrollY, max = D.documentElement.scrollHeight - vh;
      nav.classList.toggle("scrolled", y > 30);
      if (!root.classList.contains("menu-open")) nav.classList.toggle("hide", y > 500 && y > last + 4);
      if (y < last - 4) nav.classList.remove("hide");
      last = y;
      if (prog) prog.style.transform = "scaleX(" + (max > 0 ? y / max : 0).toFixed(4) + ")";
      var tt = D.getElementById("totop"); if (tt) tt.classList.toggle("show", y > vh);
      if (wa) wa.classList.toggle("show", y > vh * .8);
    }
    W.addEventListener("scroll", onScroll, { passive: true }); onScroll();
    cleanups.push(function () { W.removeEventListener("scroll", onScroll); });
    burger.addEventListener("click", function () { var o = root.classList.toggle("menu-open"); burger.setAttribute("aria-expanded", o); });
    D.querySelectorAll(".mmenu a").forEach(function (a) { a.addEventListener("click", function () { root.classList.remove("menu-open"); burger.setAttribute("aria-expanded", "false"); }); });
    var secs = D.querySelectorAll("main > [id^='s-']"), links = D.querySelectorAll(".nav-links a,.rail a");
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return; var id = e.target.id.slice(2);
        links.forEach(function (l) { l.classList.toggle("on", l.dataset.id === id); });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    secs.forEach(function (s) { io.observe(s); });
    cleanups.push(function () { io.disconnect(); });
  }
  /* ---------- services: sticky visual + accordion ---------- */
  function initServices() {
    var rows = D.querySelectorAll(".svc"), vis = D.querySelectorAll(".svc-visual .vis"), lab = D.getElementById("svc-vlabel"), cnt = D.getElementById("svc-vcount");
    if (!rows.length) return;
    function setActive(i) {
      rows.forEach(function (r, k) { r.classList.toggle("on", k === i); });
      vis.forEach(function (v, k) { v.classList.toggle("on", k === i); });
      if (lab) lab.textContent = rows[i].dataset.tag || "";
      if (cnt) cnt.textContent = String(i + 1).padStart(2, "0") + " / " + String(rows.length).padStart(2, "0");
    }
    rows.forEach(function (r, i) {
      var b = r.querySelector(".svc-btn");
      b.addEventListener("click", function () { var o = !r.classList.contains("open"); r.classList.toggle("open", o); b.setAttribute("aria-expanded", o); setActive(i); });
      r.addEventListener("mouseenter", function () { if (fine) setActive(i); });
    });
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) setActive(+e.target.dataset.i); }); }, { rootMargin: "-48% 0px -48% 0px" });
    rows.forEach(function (r) { io.observe(r); });
    cleanups.push(function () { io.disconnect(); });
    setActive(0);
  }
  /* ---------- method: pinned horizontal scroll ---------- */
  function initMethod() {
    var pin = D.querySelector(".m-pin"); if (!pin) return;
    var stage = pin.querySelector(".m-stage"), bar = pin.querySelector(".m-bar i");
    var on = motion && vw > 900;
    root.classList.toggle("js-pin", on);
    if (!on) { stage.style.transform = ""; return; }
    tickers.push({ fn: function () {
      var r = pin.getBoundingClientRect(), span = r.height - vh;
      if (r.top > vh || r.bottom < 0) return;
      var p = clamp(-r.top / (span || 1), 0, 1), max = Math.max(0, stage.scrollWidth - vw + 40);
      stage.style.transform = "translate3d(" + (-p * max).toFixed(1) + "px,0,0)";
      if (bar) bar.style.transform = "scaleX(" + p.toFixed(4) + ")";
    } });
  }
  /* open the visitor's email app or webmail in a new tab, so this page stays open */
  function openMail(url) { var a = D.createElement("a"); a.href = url; a.target = "_blank"; a.rel = "noopener"; D.body.appendChild(a); a.click(); a.remove(); }
  /* ---------- form ---------- */
  function initForm() {
    var f = D.getElementById("rp-form"); if (!f) return;
    var out = D.getElementById("f-out"), c = obj(C.contact);
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      if (f.website.value) return;
      var data = { name: f.name.value.trim(), organisation: f.org.value.trim(), email: f.email.value.trim(), phone: f.phone.value.trim(), message: f.message.value.trim(),
        types: Array.prototype.map.call(f.querySelectorAll("input[name=type]:checked"), function (x) { return x.value; }).join(", ") };
      if (!data.name || !/^\S+@\S+\.\S+$/.test(data.email) || !data.message) { out.className = "form-msg err"; out.textContent = "Please add your name, a valid email and a short message."; return; }
      if (c.formEndpoint) {
        out.className = "form-msg"; out.textContent = "Sending…";
        fetch(c.formEndpoint, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(data) })
          .then(function (r) { if (!r.ok) throw 0; track("contact_form_submit", { method: "form_service" }); out.className = "form-msg ok"; out.textContent = "Thank you. We will reply within one working day."; f.reset(); })
          .catch(function () { out.className = "form-msg err"; out.textContent = "Could not send. Please email " + (c.email || "us") + " directly."; });
      } else {
        var body = "Name: " + data.name + "\nOrganisation: " + data.organisation + "\nEmail: " + data.email + "\nPhone: " + data.phone + "\nProject type: " + data.types + "\n\n" + data.message;
        openMail("mailto:" + (c.email || "") + "?subject=" + encodeURIComponent("Project enquiry: " + (data.organisation || data.name)) + "&body=" + encodeURIComponent(body));
        track("contact_form_submit", { method: "email_app" });
        out.className = "form-msg ok"; out.textContent = "Your email app should open with the message ready to send.";
      }
    });
  }
  /* ---------- Meet Schedule dialog ---------- */
  /* With a Calendly link the buttons open Calendly's scheduler over the page. Its script loads only when a visitor
     is about to use it (hover, focus or an idle moment); until it has loaded, or for any other booking link, the link opens in a new tab. */
  var calP = null;
  function loadCalendly() {
    if (calP) return calP;
    calP = new Promise(function (ok, no) {
      if (W.Calendly) return ok();
      var l = D.createElement("link"); l.rel = "stylesheet"; l.href = "https://assets.calendly.com/assets/external/widget.css"; D.head.appendChild(l);
      var s = D.createElement("script"); s.src = "https://assets.calendly.com/assets/external/widget.js"; s.async = true;
      s.onload = function () { W.Calendly ? ok() : no(); }; s.onerror = function () { calP = null; no(); }; D.head.appendChild(s);
    });
    return calP;
  }
  function initCalendly(url) {
    if (!/^https:\/\/calendly\.com\//i.test(url) || inFrame) return;
    var a = D.querySelectorAll("[data-meet]"), warm = function () { loadCalendly().catch(function () {}); };
    a.forEach(function (x) {
      x.addEventListener("pointerenter", warm, { once: true }); x.addEventListener("focus", warm, { once: true });
      x.addEventListener("click", function (e) {
        if (!W.Calendly || e.ctrlKey || e.metaKey || e.shiftKey) return; // not ready, or a new tab was asked for: follow the link
        e.preventDefault();
        W.Calendly.initPopupWidget({ url: url + (url.indexOf("?") < 0 ? "?" : "&") + "hide_gdpr_banner=1" });
      });
    });
    if (W.requestIdleCallback) W.requestIdleCallback(warm, { timeout: 6000 }); else setTimeout(warm, 4000);
    var onMsg = function (e) { if (e.origin === "https://calendly.com" && e.data && e.data.event === "calendly.event_scheduled") track("meeting_booked", { method: "calendly" }); };
    W.addEventListener("message", onMsg); cleanups.push(function () { W.removeEventListener("message", onMsg); });
  }
  function initMeet() {
    var url = bookingUrl(C); if (url) return initCalendly(url);
    var dlg = D.getElementById("meet"); if (!dlg) return;
    var f = D.getElementById("meet-form"), out = D.getElementById("meet-out"), done = D.getElementById("meet-done"), m = obj(C.meeting), c = obj(C.contact), back = null;
    var WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    var dur = Number(m.duration) || 30, two = function (n) { return String(n).padStart(2, "0"); };
    var ymd = function (d) { return d.getFullYear() + "-" + two(d.getMonth() + 1) + "-" + two(d.getDate()); };
    // the next working days from tomorrow (Sundays off, Saturdays optional)
    var list = [], d0 = new Date(); d0.setHours(12, 0, 0, 0);
    for (var i = 1; list.length < (Number(m.days) || 10) && i < 60; i++) { var d = new Date(d0); d.setDate(d0.getDate() + i); if (d.getDay() !== 0 && (d.getDay() !== 6 || m.saturdays !== false)) list.push(d); }
    D.getElementById("meet-days").innerHTML = list.map(function (d) { return '<label><input type="radio" name="day" value="' + ymd(d) + '"><span><small>' + WD[d.getDay()] + "</small>" + d.getDate() + " " + MON[d.getMonth()] + "</span></label>"; }).join("");
    function open(e) {
      if (e) e.preventDefault();
      back = D.activeElement; f.hidden = false; done.hidden = true; out.className = "form-msg"; out.textContent = "";
      dlg.classList.add("on"); root.classList.add("meet-lock");
      setTimeout(function () { var x = f.querySelector("input[name=mode]"); if (x) x.focus(); }, 60);
    }
    function close() { dlg.classList.remove("on"); root.classList.remove("meet-lock"); if (back && back.focus) back.focus(); }
    D.querySelectorAll("[data-meet]").forEach(function (a) { a.addEventListener("click", open); });
    D.getElementById("meet-x").addEventListener("click", close);
    dlg.addEventListener("click", function (e) { if (e.target === dlg) close(); });
    var onKey = function (e) { if (e.key === "Escape" && dlg.classList.contains("on")) close(); };
    D.addEventListener("keydown", onKey); cleanups.push(function () { D.removeEventListener("keydown", onKey); root.classList.remove("meet-lock"); });
    if (W.location.hash === "#meet") open();
    function pick(n) { var x = f.querySelector("input[name=" + n + "]:checked"); return x ? x.value : ""; }
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      if (f.website.value) return;
      var r = { mode: pick("mode"), date: pick("day"), time: pick("slot"), name: f.name.value.trim(), email: f.email.value.trim(), phone: f.phone.value.trim(), organisation: f.org.value.trim(), agenda: f.agenda.value.trim() };
      out.className = "form-msg err";
      if (!r.mode || !r.date || !r.time) { out.textContent = "Please choose how to meet, a day and a time."; return; }
      if (!r.name || !/^\S+@\S+\.\S+$/.test(r.email)) { out.textContent = "Please add your name and a valid email."; return; }
      var day = new Date(r.date + "T12:00:00"), hm = r.time.split(":"), endM = (+hm[0]) * 60 + (+hm[1] || 0) + dur;
      var when = WD[day.getDay()] + " " + day.getDate() + " " + MON[day.getMonth()] + " " + day.getFullYear() + ", " + r.time + " IST (" + dur + " min)", sum = r.mode + " · " + when;
      var stamp = r.date.replace(/-/g, "") + "T", start = stamp + two(hm[0]) + two(hm[1] || 0) + "00", end = stamp + two(Math.floor(endM / 60)) + two(endM % 60) + "00";
      var gcal = "https://calendar.google.com/calendar/render?action=TEMPLATE&ctz=Asia%2FKolkata&text=" + encodeURIComponent("Meeting with " + (obj(C.brand).name || "Replicity") + " (to be confirmed)") +
        "&dates=" + start + "/" + end + "&details=" + encodeURIComponent(sum + (r.agenda ? "\n\n" + r.agenda : "") + "\n\nAwaiting confirmation by email.") + (/studio|office/i.test(r.mode) && c.address ? "&location=" + encodeURIComponent(c.address) : "");
      var body = "Meeting request\n\nHow: " + r.mode + "\nWhen: " + when + "\n\nName: " + r.name + "\nOrganisation: " + r.organisation + "\nEmail: " + r.email + "\nPhone: " + r.phone + "\n\nAgenda:\n" + r.agenda;
      function finish(sent) {
        track("meeting_request_submit", { method: sent ? "form_service" : "email_app" });
        f.hidden = true; done.hidden = false;
        D.getElementById("meet-dh").textContent = sent ? "Request sent" : "One step left: send the email";
        D.getElementById("meet-sum").textContent = sent ? sum + ". We confirm by email within one working day." : "Your email app has opened with the request for " + sum + ". Press send and we confirm within one working day." + (c.email ? " If nothing opened, write to " + c.email + "." : "");
        D.getElementById("meet-acts").innerHTML = '<a class="btn btn-ghost" href="' + esc(gcal) + '" target="_blank" rel="noopener">' + CAL_ICON + "Hold it in Google Calendar</a>" +
          (c.whatsapp ? '<a class="btn btn-ghost" href="https://wa.me/' + esc(String(c.whatsapp).replace(/\D/g, "")) + "?text=" + esc(encodeURIComponent("Hello, I would like to meet: " + sum + ". " + r.name)) + '" target="_blank" rel="noopener">Confirm on WhatsApp</a>' : "") +
          '<button class="btn btn-amber" type="button" id="meet-close">Done</button>';
        D.getElementById("meet-close").addEventListener("click", function () { close(); f.reset(); });
      }
      // sent automatically: to the form service set in the dashboard, else through FormSubmit to the meeting inbox
      var to = String(m.notifyEmail || c.email || "").trim(), ep = c.formEndpoint || (to ? "https://formsubmit.co/ajax/" + to : "");
      if (ep) {
        out.className = "form-msg"; out.textContent = "Sending…";
        fetch(ep, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ _subject: "Meeting request: " + when + " | " + r.name, _template: "table", _captcha: "false", type: "Meeting request", when: when, mode: r.mode, date: r.date, time: r.time + " IST", name: r.name, organisation: r.organisation, email: r.email, phone: r.phone, agenda: r.agenda }) })
          .then(function (x) { if (!x.ok) throw 0; return x.json().catch(function () { return {}; }); })
          .then(function (j) { if (j && String(j.success) === "false") throw 0; finish(true); })
          .catch(function () { out.className = "form-msg err"; out.textContent = "Could not send. Please email " + (c.email || "us") + " or message us on WhatsApp."; });
      } else {
        openMail("mailto:" + (c.email || "") + "?subject=" + encodeURIComponent("Meeting request: " + when) + "&body=" + encodeURIComponent(body));
        finish(false);
      }
    });
  }
  /* ---------- careers: application form ----------
     The form posts itself (multipart) to FormSubmit, which emails every field and the CV as an attachment to the
     recruitment inbox and then sends the applicant back to careers.html?applied=1. Just before that, a copy goes to
     the site's own server (api/index.php) when there is one, for the dashboard's Applications list. */
  function initCareers() {
    var f = D.getElementById("cv-form"); if (!f) return;
    var k = careersCfg(C), out = D.getElementById("cv-out"), btn = f.querySelector("button[type=submit]"), mail = k.to || "us", busy = false, E = f.elements;
    var CHECK = {
      "Position": function (v) { return !v && "Please choose a position."; },
      name: function (v) { return v.trim().length < 2 && "Please add your full name."; },
      email: function (v) { return !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) && "Please add a valid email address."; },
      "Phone": function (v) { return (!/^\+?[\d\s().-]+$/.test(v.trim()) || !/^\d{7,15}$/.test(v.replace(/\D/g, ""))) && "Please add a valid contact number."; },
      "Qualification": function (v) { return !v.trim() && "Please add your highest qualification."; },
      "Institute": function (v) { return !v.trim() && "Please add your institute."; },
      "Experience": function (v) { return !v.trim() && "Please add your years of experience."; },
      "Current city": function (v) { return !v.trim() && "Please add your current city."; },
      "Earliest joining date": function (v) { return !v && "Please choose a date."; },
      "Portfolio or LinkedIn": function (v) { return v.trim() && !/^https?:\/\/\S+\.\S+/i.test(v.trim()) && "Please add a full link starting with https://, or leave it empty."; },
      "Skills": function (v) { return !v.trim() && "Please list your main skills and software."; },
      attachment: function () { var x = E.attachment.files[0]; return !x ? "Please attach your CV." : !CV_EXT.test(x.name) ? "Please attach a PDF or Word file." : x.size > CV_MAX ? "This file is " + (x.size / 1048576).toFixed(1) + " MB. The limit is 5 MB." : !x.size && "This file is empty."; }
    };
    function mark(key, msg) {
      var el = E[key], box = el.parentNode, id = "err-" + slug(key), e = box.querySelector(".fld-err");
      if (msg && !e) { e = D.createElement("small"); e.className = "fld-err"; e.id = id; box.appendChild(e); }
      if (msg) { e.textContent = msg; el.setAttribute("aria-invalid", "true"); el.setAttribute("aria-describedby", (key === "attachment" ? "cv-hint " : "") + id); }
      else { if (e) e.remove(); el.removeAttribute("aria-invalid"); if (key === "attachment") el.setAttribute("aria-describedby", "cv-hint"); else el.removeAttribute("aria-describedby"); }
      return !msg;
    }
    Object.keys(CHECK).forEach(function (key) {
      E[key].addEventListener("change", function () {
        var ok = mark(key, CHECK[key](E[key].value) || "");
        if (key === "attachment" && ok) track("cv_upload", { file_type: E.attachment.files[0].name.split(".").pop().toLowerCase(), file_size_kb: Math.round(E.attachment.files[0].size / 1024) });
      });
    });
    var join = E["Earliest joining date"]; if (join) join.min = today();
    function fail(t) { out.className = "form-msg err"; out.textContent = t; }
    function chosen() { var o = E.Position.options[E.Position.selectedIndex] || {}, d = o.dataset || {}; return { id: d.id || "", title: d.title || E.Position.value }; }
    // a copy for the site's own server, when it has one (on a static host this simply fails and is ignored)
    function copyToServer() {
      if (!/^https?:$/.test(W.location.protocol)) return Promise.resolve();
      var j = chosen(), fd = new FormData(), note = ["Qualification", "Institute", "Experience", "Current city", "Earliest joining date", "Portfolio or LinkedIn", "Skills"].map(function (x) { return E[x].value.trim() ? x + ": " + E[x].value.trim() : ""; }).filter(Boolean).join("\n");
      fd.append("name", E.name.value.trim()); fd.append("email", E.email.value.trim()); fd.append("phone", E.Phone.value.trim());
      fd.append("position", (j.id ? j.id + " " : "") + j.title); fd.append("message", (note + (E.Message.value.trim() ? "\n\n" + E.Message.value.trim() : "")).slice(0, 3000));
      fd.append("cv", E.attachment.files[0]); fd.append("website", "");
      var ctl = W.AbortController ? new AbortController() : null, timer = setTimeout(function () { if (ctl) ctl.abort(); }, 8000);
      return fetch("api/index.php?a=apply", { method: "POST", body: fd, headers: { Accept: "application/json" }, signal: ctl ? ctl.signal : undefined }).catch(function () {}).then(function () { clearTimeout(timer); });
    }
    f.addEventListener("submit", function (ev) {
      ev.preventDefault(); if (busy) return;
      if (E._honey.value) return;
      var bad = Object.keys(CHECK).filter(function (key) { return !mark(key, CHECK[key](E[key].value) || ""); });
      if (bad.length) { fail("Please check the highlighted fields."); E[bad[0]].focus(); return; }
      if (!k.endpoint) { fail("Applications are not open online yet. Please email your CV to " + mail + "."); return; }
      var j = chosen(), name = E.name.value.trim();
      E._subject.value = "Job Application " + (j.id ? j.id + " " : "") + j.title + " | " + name;
      E["Job ID"].value = j.id || "General";
      E._next.value = W.location.href.split(/[?#]/)[0] + "?applied=1";
      E.Position.options[E.Position.selectedIndex].value = (j.id ? j.id + " " : "") + j.title;
      busy = true; btn.disabled = true; out.className = "form-msg"; out.textContent = "Sending your application…";
      track("career_application_submit", { position: j.title, job_id: j.id || "general" });
      copyToServer().then(function () { HTMLFormElement.prototype.submit.call(f); });
      setTimeout(function () { busy = false; btn.disabled = false; }, 15000); // if the visitor comes back without leaving
    });
  }
  /* ---------- Google Analytics 4 ---------- */
  var gaOn = false;
  function track(name, params) { if (gaOn) W.gtag("event", name, params || {}); }
  function initAnalytics() {
    var id = String(obj(C.analytics).ga4Id || "").trim().toUpperCase();
    if (inFrame || !/^https?:$/.test(W.location.protocol) || !/^G-[A-Z0-9]{4,}$/.test(id)) return; // never inside the dashboard preview
    W.dataLayer = W.dataLayer || []; W.gtag = W.gtag || function () { W.dataLayer.push(arguments); };
    W.gtag("js", new Date()); W.gtag("config", id); gaOn = true; // config also records the page view
    var load = function () { var g = D.createElement("script"); g.async = true; g.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(id); D.head.appendChild(g); };
    if (D.readyState === "complete") load(); else W.addEventListener("load", load);
    D.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest("a,button"); if (!a) return;
      var s = a.closest("section,header,footer,.mmenu"), place = s ? (s.id || "").replace(/^s-/, "") || (s.className || "").split(" ")[0] : "page", href = a.getAttribute("href") || "";
      if (a.hasAttribute("data-meet")) return track("meeting_booking_click", { location: place });
      var cta = a.dataset.cta || (/^mailto:/.test(href) ? "email" : /^tel:/.test(href) ? "phone" : /wa\.me/.test(href) ? "whatsapp" : "");
      if (cta) track("cta_click", { cta_name: cta, cta_text: a.textContent.trim().slice(0, 60), location: place });
    }, true);
  }
  /* ---------- misc: magnetic buttons, spotlight, modal, hero parallax ---------- */
  function initMisc() {
    if (fine && motion) {
      D.querySelectorAll(".mag").forEach(function (b) {
        b.addEventListener("pointermove", function (e) { var r = b.getBoundingClientRect(); b.style.transform = "translate(" + ((e.clientX - r.left - r.width / 2) * .22).toFixed(1) + "px," + ((e.clientY - r.top - r.height / 2) * .3).toFixed(1) + "px)"; });
        b.addEventListener("pointerleave", function () { b.style.transform = ""; });
      });
    }
    var fo = D.getElementById("film-open"), m = D.getElementById("modal"), mv = D.getElementById("modal-v"), mc = D.getElementById("modal-cap"), back = null;
    function close() { m.classList.remove("on"); root.classList.remove("meet-lock"); mv.pause(); mv.removeAttribute("src"); mv.load(); if (back && back.focus) back.focus(); }
    function play(src, cap, from) { back = from || null; mv.src = src; if (mc) mc.textContent = cap || ""; m.setAttribute("aria-label", cap || "Video"); m.classList.add("on"); root.classList.add("meet-lock"); mv.play().catch(function () {}); D.getElementById("modal-x").focus(); }
    if (fo) fo.addEventListener("click", function () { play(fo.dataset.src, "", fo); });
    D.querySelectorAll(".case-play").forEach(function (b) { b.addEventListener("click", function () { play(b.dataset.video, b.dataset.cap, b); track("project_video_play", { video: b.dataset.cap }); }); });
    D.getElementById("modal-x").addEventListener("click", close);
    m.addEventListener("click", function (e) { if (e.target === m) close(); });
    // no "Save video as" / "Save image as" menu or dragging out on project videos and photos
    var guard = function (e) { var t = e.target; if (t && t.closest && t.closest("video, .case-art, .case-photos, #lb, #modal")) e.preventDefault(); };
    D.addEventListener("contextmenu", guard); D.addEventListener("dragstart", guard);
    cleanups.push(function () { D.removeEventListener("contextmenu", guard); D.removeEventListener("dragstart", guard); });
    // drone footage plays in place, muted, only while it is on screen
    var loops = D.querySelectorAll("video.case-loop");
    if (loops.length && "IntersectionObserver" in W) {
      var lio = new IntersectionObserver(function (es) { es.forEach(function (e) { var v = e.target; if (e.isIntersecting) { if (!v.src) { v.src = v.dataset.src; } if (motion) v.play().catch(function () {}); } else if (!v.paused) v.pause(); }); }, { threshold: .25 });
      loops.forEach(function (v) { v.muted = true; lio.observe(v); }); cleanups.push(function () { lio.disconnect(); });
    }
    // photos from each study open full size; arrows step through the photos of the same card
    var lb = D.getElementById("lb"), li = D.getElementById("lb-img"), set = [], at = 0, lbBack = null;
    function show(i) { at = (i + set.length) % set.length; li.src = set[at]; D.getElementById("lb-n").textContent = set.length > 1 ? at + 1 + " / " + set.length : ""; }
    function lbClose() { lb.classList.remove("on"); root.classList.remove("meet-lock"); li.removeAttribute("src"); if (lbBack && lbBack.focus) lbBack.focus(); }
    if (lb) {
      D.querySelectorAll(".case-photos").forEach(function (row) {
        var list = Array.prototype.map.call(row.querySelectorAll("[data-full]"), function (b) { return b.dataset.full; });
        row.querySelectorAll("[data-full]").forEach(function (b, i) { b.addEventListener("click", function () { set = list; lbBack = b; show(i); lb.classList.add("on"); root.classList.add("meet-lock"); D.getElementById("lb-x").focus(); }); });
      });
      D.getElementById("lb-x").addEventListener("click", lbClose);
      D.getElementById("lb-p").addEventListener("click", function () { show(at - 1); });
      D.getElementById("lb-nx").addEventListener("click", function () { show(at + 1); });
      lb.addEventListener("click", function (e) { if (e.target === lb || e.target.classList.contains("lb-stage")) lbClose(); });
    }
    var onKey = function (e) {
      if (lb && lb.classList.contains("on")) { if (e.key === "Escape") lbClose(); else if (e.key === "ArrowLeft") show(at - 1); else if (e.key === "ArrowRight") show(at + 1); return; }
      if (e.key === "Escape") { if (m.classList.contains("on")) close(); root.classList.remove("menu-open"); }
    };
    D.addEventListener("keydown", onKey); cleanups.push(function () { D.removeEventListener("keydown", onKey); });
    var h1 = D.querySelector(".hero h1"), hl = D.querySelector(".hero .lead");
    if (h1 && motion) tickers.push({ fn: function () { if (scrollY > vh * 1.2) return; var p = scrollY / vh; h1.style.transform = "translate3d(0," + (p * 90).toFixed(1) + "px,0)"; h1.style.opacity = (1 - p * .9).toFixed(3); if (hl) hl.style.opacity = (1 - p * 1.3).toFixed(3); } });
  }

  /* ================= background microsimulation ================= */
  var BG = (function () {
    var cv, ctx, dpr = 1, w = 0, h = 0, lanes = [], rH = [], rV = [], sigs = [], t = 0, PAN = 520, pan = 0, ang = -0.2, WW = 0, WH = 0, laneW = 7, on = true, hist = [], statT = 0, glow;
    var A_ = 30, B_ = 45, T_ = 1.0, S0 = 3.5;
    var TYPES = [{ p: .45, len: 5, wd: 2.4, v0: 64 }, { p: .28, len: 9, wd: 4.4, v0: 58 }, { p: .14, len: 7, wd: 4, v0: 46 }, { p: .05, len: 20, wd: 5.6, v0: 42 }, { p: .08, len: 15, wd: 5.2, v0: 40 }];
    function pick() { var r = Math.random(), a = 0; for (var i = 0; i < TYPES.length; i++) { a += TYPES[i].p; if (r < a) return TYPES[i]; } return TYPES[1]; }
    // fixed-time two-phase signals: green, 3 s amber, 1 s all-red, common 40 s cycle
    function sig(g, ax) { var tt = ((t - g.off) % g.C + g.C) % g.C; if (ax === 0) return tt < g.gH ? 0 : tt < g.gH + 3 ? 1 : 2; var a = g.gH + 4; return tt < a ? 2 : tt < a + g.gV ? 0 : tt < a + g.gV + 3 ? 1 : 2; }
    function build() {
      w = W.innerWidth; h = W.innerHeight; var mob = w < 760;
      dpr = Math.min(W.devicePixelRatio || 1, mob ? 1.5 : 1.75);
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      var sp = mob ? 150 : 215; laneW = mob ? 6 : 7;
      var Dg = Math.hypot(w, h) + 120; WW = Dg; WH = Dg + PAN;
      rH = []; rV = []; sigs = []; lanes = [];
      var nH = Math.ceil(WH / sp), nV = Math.ceil(WW / sp), i, j;
      for (i = 0; i < nH; i++) rH.push({ p: -WH / 2 + (i + .5) * WH / nH + (Math.random() - .5) * sp * .25, nl: i % 3 === 1 ? 2 : 1 });
      for (j = 0; j < nV; j++) rV.push({ p: -WW / 2 + (j + .5) * WW / nV + (Math.random() - .5) * sp * .25, nl: j % 3 === 1 ? 2 : 1 });
      for (i = 0; i < nH; i++) for (j = 0; j < nV; j++) {
        // arterials (2 lanes) get the longer green; offsets give green waves eastbound and southbound
        var mh = rH[i].nl > 1, mv = rV[j].nl > 1, gH = mh && !mv ? 21 : !mh && mv ? 11 : 16, gV = 32 - gH;
        sigs.push({ gH: gH, gV: gV, C: 40, off: ((rV[j].p + WW / 2) + (rH[i].p + WH / 2)) / 50 % 40, x: rV[j].p, y: rH[i].p });
      }
      function spawn(lane) {
        var n = Math.floor(lane.L / ((mob ? 110 : 92) * (0.8 + Math.random() * .5))), s = Math.random() * 20;
        for (var k = 0; k < n; k++) { var ty = pick(); s += lane.L / n * (0.7 + Math.random() * .6) * .98; if (s >= lane.L) break; lane.veh.push({ s: s, v: ty.v0 * .6, len: ty.len, wd: ty.wd, v0: ty.v0 * (.85 + Math.random() * .3), probe: Math.random() < .025 }); }
      }
      rH.forEach(function (r, i) {
        [1, -1].forEach(function (dir) {
          for (var l = 0; l < r.nl; l++) {
            var lane = { ax: 0, dir: dir, c: r.p + (dir > 0 ? -1 : 1) * (l + .5) * laneW, L: WW, veh: [], st: [] };
            rV.forEach(function (rv, j) { var sc = dir > 0 ? rv.p + WW / 2 : WW / 2 - rv.p; lane.st.push({ s: sc - rv.nl * laneW - 3, g: sigs[i * nV + j] }); });
            lane.st.sort(function (a, b) { return a.s - b.s; }); spawn(lane); lanes.push(lane);
          }
        });
      });
      rV.forEach(function (r, j) {
        [1, -1].forEach(function (dir) {
          for (var l = 0; l < r.nl; l++) {
            var lane = { ax: 1, dir: dir, c: r.p + (dir > 0 ? 1 : -1) * (l + .5) * laneW, L: WH, veh: [], st: [] };
            rH.forEach(function (rh, i) { var sc = dir > 0 ? rh.p + WH / 2 : WH / 2 - rh.p; lane.st.push({ s: sc - rh.nl * laneW - 3, g: sigs[i * nV + j] }); });
            lane.st.sort(function (a, b) { return a.s - b.s; }); spawn(lane); lanes.push(lane);
          }
        });
      });
      // warm up so queues and platoons already exist on first paint
      for (var k = 0; k < 240; k++) step(1 / 12);
    }
    function step(dt) {
      t += dt;
      for (var li = 0; li < lanes.length; li++) {
        var ln = lanes[li], V = ln.veh, n = V.length, Ll = ln.L, st = ln.st;
        for (var k = n - 1; k >= 0; k--) {
          var c = V[k], ld = k + 1 < n ? V[k + 1] : V[0], ls = k + 1 < n ? ld.s : ld.s + Ll;
          var gap = n > 1 ? ls - ld.len - c.s : 1e4, dv = c.v - ld.v;
          for (var q = 0; q < st.length; q++) {
            var ds = st[q].s - c.s; if (ds < -0.5) continue; if (ds > 160) break;
            var sg = sig(st[q].g, ln.ax);
            if (sg === 0 || (sg === 1 && ds < c.v * c.v / (2 * B_))) break;
            if (ds < gap) { gap = ds; dv = c.v; }
            break;
          }
          var ss = S0 + Math.max(0, c.v * T_ + c.v * dv / (2 * Math.sqrt(A_ * B_)));
          var g = Math.max(gap, .3), r = c.v / c.v0;
          var acc = A_ * (1 - r * r * r * r - (ss / g) * (ss / g));
          c.v = Math.max(0, Math.min(c.v + acc * dt, c.v0 * 1.05));
          var mv = c.v * dt; if (mv > gap - .2) { mv = Math.max(0, gap - .2); c.v = Math.min(c.v, mv / dt); }
          c.s += mv;
        }
        while (n && V[n - 1].s >= Ll) { var x = V.pop(); x.s -= Ll; V.unshift(x); }
      }
    }
    function draw() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
      ctx.translate(w / 2, h / 2); ctx.rotate(ang); ctx.translate(0, PAN / 2 - pan);
      var i, r;
      ctx.fillStyle = "rgba(150,185,220,0.045)";
      for (i = 0; i < rH.length; i++) { r = rH[i]; ctx.fillRect(-WW / 2, r.p - r.nl * laneW - 1, WW, 2 * r.nl * laneW + 2); }
      for (i = 0; i < rV.length; i++) { r = rV[i]; ctx.fillRect(r.p - r.nl * laneW - 1, -WH / 2, 2 * r.nl * laneW + 2, WH); }
      ctx.strokeStyle = "rgba(200,220,240,0.09)"; ctx.lineWidth = 1; ctx.setLineDash([6, 10]); ctx.beginPath();
      for (i = 0; i < rH.length; i++) { ctx.moveTo(-WW / 2, rH[i].p); ctx.lineTo(WW / 2, rH[i].p); }
      for (i = 0; i < rV.length; i++) { ctx.moveTo(rV[i].p, -WH / 2); ctx.lineTo(rV[i].p, WH / 2); }
      ctx.stroke(); ctx.setLineDash([]);
      // signal heads
      var P = [new Path2D(), new Path2D(), new Path2D()];
      for (i = 0; i < lanes.length; i++) {
        var ln = lanes[i];
        for (var q = 0; q < ln.st.length; q++) {
          var s = ln.st[q].s, sg = sig(ln.st[q].g, ln.ax), a = ln.dir > 0 ? s - ln.L / 2 : ln.L / 2 - s;
          if (ln.ax === 0) P[sg].rect(a - 1, ln.c - laneW / 2 + 1, 2, laneW - 2); else P[sg].rect(ln.c - laneW / 2 + 1, a - 1, laneW - 2, 2);
        }
      }
      ctx.fillStyle = "rgba(79,209,161,.55)"; ctx.fill(P[0]); ctx.fillStyle = "rgba(232,150,45,.7)"; ctx.fill(P[1]); ctx.fillStyle = "rgba(239,91,79,.6)"; ctx.fill(P[2]);
      // vehicles by speed class
      var fast = new Path2D(), mid = new Path2D(), slow = new Path2D(), halo = new Path2D(), trail = new Path2D(), probes = [];
      for (i = 0; i < lanes.length; i++) {
        var L2 = lanes[i], hx = L2.L / 2;
        for (var k = 0; k < L2.veh.length; k++) {
          var c = L2.veh[k], rr = c.v / c.v0, ctr = L2.dir > 0 ? c.s - c.len / 2 - hx : hx - c.s + c.len / 2, pth = rr > .6 ? fast : rr > .22 ? mid : slow;
          var tl = c.v * .32;
          if (L2.ax === 0) {
            pth.rect(ctr - c.len / 2, L2.c - c.wd / 2, c.len, c.wd);
            if (rr < .22) halo.rect(ctr - c.len / 2 - 2.5, L2.c - c.wd / 2 - 2.5, c.len + 5, c.wd + 5);
            else if (tl > 4) { var bx = ctr - L2.dir * c.len / 2; trail.moveTo(bx, L2.c); trail.lineTo(bx - L2.dir * tl, L2.c); }
            if (c.probe) probes.push(ctr, L2.c);
          } else {
            pth.rect(L2.c - c.wd / 2, ctr - c.len / 2, c.wd, c.len);
            if (rr < .22) halo.rect(L2.c - c.wd / 2 - 2.5, ctr - c.len / 2 - 2.5, c.wd + 5, c.len + 5);
            else if (tl > 4) { var by = ctr - L2.dir * c.len / 2; trail.moveTo(L2.c, by); trail.lineTo(L2.c, by - L2.dir * tl); }
            if (c.probe) probes.push(L2.c, ctr);
          }
        }
      }
      ctx.strokeStyle = "rgba(160,200,240,.16)"; ctx.lineWidth = 1.6; ctx.stroke(trail);
      ctx.fillStyle = "rgba(239,91,79,.13)"; ctx.fill(halo);
      ctx.fillStyle = "rgba(214,228,242,.8)"; ctx.fill(fast);
      ctx.fillStyle = "rgba(232,150,45,.92)"; ctx.fill(mid);
      ctx.fillStyle = "rgba(239,91,79,.92)"; ctx.fill(slow);
      for (i = 0; i < probes.length; i += 2) { ctx.drawImage(glow, probes[i] - 16, probes[i + 1] - 16, 32, 32); }
    }
    function stats(dt) {
      statT += dt; if (statT < .5) return; statT = 0;
      var n = 0, sv = 0, sq = 0;
      for (var i = 0; i < lanes.length; i++) for (var k = 0; k < lanes[i].veh.length; k++) { var c = lanes[i].veh[k]; n++; sv += c.v; if (c.v < 1.5) sq++; }
      var kmh = n ? sv / n * 0.2 * 3.6 : 0;
      hist.push(kmh); if (hist.length > 80) hist.shift();
      var e = function (id) { return D.getElementById(id); };
      if (!e("hud-n")) return;
      e("hud-n").textContent = n.toLocaleString("en-IN"); e("hud-v").textContent = kmh.toFixed(1); e("hud-q").textContent = n ? Math.round(sq / n * 100) : 0;
      e("hud-s").textContent = sigs.length; e("hud-clock").textContent = "t = " + Math.floor(t) + " s";
      var sp = e("hud-spark"); if (!sp) return; var g = sp.getContext("2d"), W2 = sp.width, H2 = sp.height;
      g.clearRect(0, 0, W2, H2); var mn = Math.min.apply(null, hist) - 1, mx = Math.max.apply(null, hist) + 1;
      g.beginPath(); hist.forEach(function (v, i) { var x = i / 79 * W2, y = H2 - 3 - (v - mn) / (mx - mn) * (H2 - 6); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
      g.strokeStyle = "#E8962D"; g.lineWidth = 1.5; g.stroke();
    }
    function opacity() {
      var base = clamp((Number(obj(C.theme).bgIntensity) || 55) / 100, 0, 1);
      var p = clamp(scrollY / (vh * .9), 0, 1);
      cv.style.opacity = on ? lerp(1, base * .85, p).toFixed(3) : 0;
    }
    var lastBuild = 0;
    return {
      init: function () {
        cv = D.getElementById("rp-bg"); if (!cv) { cv = D.createElement("canvas"); cv.id = "rp-bg"; D.body.insertBefore(cv, D.body.firstChild); }
        ctx = cv.getContext("2d");
        glow = D.createElement("canvas"); glow.width = glow.height = 64; var gx = glow.getContext("2d"), gr = gx.createRadialGradient(32, 32, 0, 32, 32, 32);
        gr.addColorStop(0, "rgba(255,255,255,.95)"); gr.addColorStop(.18, "rgba(232,150,45,.55)"); gr.addColorStop(1, "rgba(232,150,45,0)"); gx.fillStyle = gr; gx.fillRect(0, 0, 64, 64);
        cv.style.display = on ? "" : "none";
        build(); lastBuild = w;
        var rt; W.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { if (Math.abs(W.innerWidth - lastBuild) > 60 || Math.abs(W.innerHeight - h) > 200) { build(); lastBuild = w; } }, 250); });
        tickers.push({ global: true, fn: function (dt) {
          if (!on) return;
          if (scrollY !== this.y) { this.y = scrollY; this.still = 0; } else this.still++;
          if (this.still < 6 && this.drawnOnce) { opacity(); return; }
          this.drawnOnce = 1;
          var maxS = D.documentElement.scrollHeight - vh; pan = maxS > 0 ? PAN * scrollY / maxS : 0;
          opacity();
          if (!motion) { if (!this.drawn) { draw(); this.drawn = 1; } return; }
          var d = Math.min(dt, 1 / 20); step(d / 2); step(d / 2); stats(d); draw();
        } });
      },
      setOn: function (v) { on = v; if (cv) { cv.style.display = v ? "" : "none"; } }
    };
  })();

  /* ================= flow lab: IDM ring road ================= */
  function initLab() {
    var cv = D.getElementById("lab-ring"), ch = D.getElementById("lab-chart"), sl = D.getElementById("lab-k");
    var l = obj(C.lab), vf = Number(l.vf) || 60, kj = Number(l.kj) || 150, Lr = 1000;
    var v0 = vf / 3.6, len = 4.5, s0 = Math.max(.5, 1000 / kj - len), T = 1.2, a = 1.0, b = 1.5;
    var cars = [], cloud = [], visible = false, ts, tsx, acc = 0, cloudT = 0, meas = { v: -1, q: 0, k: 0 }, ctx = cv.getContext("2d"), cx = ch.getContext("2d"), dpr = Math.min(W.devicePixelRatio || 1, 2);
    function size() {
      var r = cv.getBoundingClientRect(); cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
      var r2 = ch.getBoundingClientRect(); ch.width = Math.round(r2.width * dpr); ch.height = Math.round(r2.height * dpr);
      ts = D.createElement("canvas"); ts.width = Math.round(cv.width * .44); ts.height = Math.round(cv.height * .78); tsx = ts.getContext("2d");
    }
    function setN(N) {
      N = Math.round(N);
      while (cars.length < N) { // insert into largest gap
        if (!cars.length) { cars.push({ x: 0, v: v0 * .5 }); continue; }
        var bi = 0, bg = -1; for (var i = 0; i < cars.length; i++) { var nx = cars[(i + 1) % cars.length], g = (nx.x - cars[i].x + Lr) % Lr || Lr; if (g > bg) { bg = g; bi = i; } }
        var c0 = cars[bi]; cars.splice(bi + 1, 0, { x: (c0.x + bg / 2) % Lr, v: c0.v });
        cars.sort(function (p, q) { return p.x - q.x; });
      }
      while (cars.length > N) cars.splice(Math.floor(Math.random() * cars.length), 1);
      D.getElementById("lab-kv").textContent = N;
    }
    function step(dt) {
      var n = cars.length, i, nv = new Array(n);
      for (i = 0; i < n; i++) {
        var c = cars[i], ld = cars[(i + 1) % n], gap = n > 1 ? ((ld.x - c.x + Lr) % Lr) - len : 1e4; if (n > 1 && gap < -len + .01) gap = Lr - len;
        var ss = s0 + Math.max(0, c.v * T + c.v * (c.v - ld.v) / (2 * Math.sqrt(a * b)));
        var r = c.v / v0, ac = a * (1 - r * r * r * r - Math.pow(ss / Math.max(gap, .1), 2)) + (Math.random() - .5) * .5;
        nv[i] = Math.max(0, Math.min(c.v + ac * dt, gap > 0 ? gap / dt : 0));
      }
      for (i = 0; i < n; i++) { cars[i].v = nv[i]; cars[i].x = (cars[i].x + nv[i] * dt) % Lr; }
      cars.sort(function (p, q) { return p.x - q.x; });
      if (tsx) { // one time-space column per 0.1 s of simulated time
        var tw = ts.width, th2 = ts.height, dh = Math.max(1.6, dpr * 1.4);
        tsx.drawImage(ts, -1, 0); tsx.fillStyle = "#0B1A2A"; tsx.fillRect(tw - 1, 0, 1, th2);
        for (i = 0; i < n; i++) { tsx.fillStyle = col(cars[i].v / v0); tsx.fillRect(tw - 1, th2 - cars[i].x / Lr * th2 - dh / 2, 1, dh); }
      }
    }
    function col(r) { return r > .6 ? "#4FD1A1" : r > .3 ? "#E8962D" : "#EF5B4F"; }
    function drawRing() {
      var Wc = cv.width, Hc = cv.height; ctx.clearRect(0, 0, Wc, Hc);
      var cx0 = Wc * .29, cy0 = Hc * .5, rx = Wc * .23, ry = Hc * .38;
      ctx.lineWidth = 14 * dpr; ctx.strokeStyle = "rgba(220,232,245,.08)"; ctx.beginPath(); ctx.ellipse(cx0, cy0, rx, ry, 0, 0, 6.2832); ctx.stroke();
      ctx.lineWidth = 1 * dpr; ctx.setLineDash([4 * dpr, 6 * dpr]); ctx.strokeStyle = "rgba(220,232,245,.18)"; ctx.beginPath(); ctx.ellipse(cx0, cy0, rx, ry, 0, 0, 6.2832); ctx.stroke(); ctx.setLineDash([]);
      for (var i = 0; i < cars.length; i++) {
        var c = cars[i], th = c.x / Lr * 6.2832 - 1.5708, x = cx0 + Math.cos(th) * rx, y = cy0 + Math.sin(th) * ry, tg = Math.atan2(Math.cos(th) * ry, -Math.sin(th) * rx);
        ctx.save(); ctx.translate(x, y); ctx.rotate(tg); ctx.fillStyle = col(c.v / v0); ctx.fillRect(-4 * dpr, -2.6 * dpr, 8 * dpr, 5.2 * dpr); ctx.restore();
      }
      ctx.fillStyle = "rgba(220,232,245,.55)"; ctx.font = (10 * dpr) + "px JetBrains Mono, monospace"; ctx.textAlign = "center";
      ctx.fillText("1 km RING · " + cars.length + " VEH", cx0, cy0 - 4 * dpr); ctx.fillStyle = "rgba(220,232,245,.35)"; ctx.fillText("IDM car-following", cx0, cy0 + 12 * dpr);
      // time-space diagram (filled in step(), scrolls left)
      var tw = ts.width, th2 = ts.height;
      var ox = Wc * .54, oy = Hc * .11; ctx.drawImage(ts, ox, oy);
      ctx.strokeStyle = "rgba(220,232,245,.2)"; ctx.lineWidth = 1; ctx.strokeRect(ox, oy, tw, th2);
      ctx.textAlign = "left"; ctx.fillStyle = "rgba(220,232,245,.5)"; ctx.fillText("TIME-SPACE DIAGRAM", ox, oy - 8 * dpr);
      ctx.fillStyle = "rgba(220,232,245,.3)"; ctx.fillText("time →", ox + tw - 50 * dpr, oy + th2 + 14 * dpr); ctx.save(); ctx.translate(ox - 6 * dpr, oy + th2); ctx.rotate(-1.5708); ctx.fillText("position →", 0, 0); ctx.restore();
    }
    function drawChart() {
      var Wc = ch.width, Hc = ch.height, p = 34 * dpr, pw = Wc - p * 1.5, ph = Hc - p * 1.8, qmax = vf * kj / 4;
      cx.clearRect(0, 0, Wc, Hc); cx.font = (10 * dpr) + "px JetBrains Mono, monospace"; cx.fillStyle = "#5A6878";
      var X = function (k) { return p + k / kj * pw; }, Y = function (q) { return p * .6 + ph - q / (qmax * 1.15) * ph; };
      cx.strokeStyle = "rgba(18,37,58,.12)"; cx.lineWidth = 1;
      for (var g = 0; g <= 4; g++) { cx.beginPath(); cx.moveTo(p, Y(qmax * 1.15 * g / 4)); cx.lineTo(p + pw, Y(qmax * 1.15 * g / 4)); cx.stroke(); }
      cx.textAlign = "left"; cx.fillText("q (veh/h)", p, p * .6 - 8 * dpr); cx.textAlign = "right"; cx.fillText("k (veh/km) →", p + pw, Hc - 6 * dpr);
      cx.textAlign = "left"; cx.fillText(Math.round(qmax), p + 4 * dpr, Y(qmax) - 5 * dpr);
      cx.setLineDash([3 * dpr, 4 * dpr]); cx.strokeStyle = "rgba(18,37,58,.35)"; cx.beginPath(); cx.moveTo(X(kj / 2), Y(0)); cx.lineTo(X(kj / 2), Y(qmax)); cx.stroke(); cx.setLineDash([]);
      cx.fillText("k_c", X(kj / 2) + 4 * dpr, Y(0) - 6 * dpr);
      cx.beginPath(); for (var k = 0; k <= kj; k += 1) { var q = vf * k * (1 - k / kj); if (k) cx.lineTo(X(k), Y(q)); else cx.moveTo(X(k), Y(q)); }
      cx.strokeStyle = "#12253A"; cx.lineWidth = 2 * dpr; cx.stroke();
      cloud.forEach(function (pt, i) { cx.fillStyle = "rgba(18,37,58," + (.06 + .22 * i / cloud.length).toFixed(3) + ")"; cx.beginPath(); cx.arc(X(pt[0]), Y(pt[1]), 2.4 * dpr, 0, 6.2832); cx.fill(); });
      cx.fillStyle = "#E8962D"; cx.beginPath(); cx.arc(X(meas.k), Y(meas.q), 7 * dpr, 0, 6.2832); cx.fill(); cx.strokeStyle = "#fff"; cx.lineWidth = 2 * dpr; cx.stroke();
      cx.strokeStyle = "rgba(18,37,58,.35)"; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(p, Y(0)); cx.lineTo(X(meas.k), Y(meas.q)); cx.stroke();
      cx.fillStyle = "#5A6878"; cx.fillText("slope = v", (p + X(meas.k)) / 2 + 6 * dpr, (Y(0) + Y(meas.q)) / 2);
    }
    function measure() {
      var n = cars.length, sv = 0; for (var i = 0; i < n; i++) sv += cars[i].v;
      var vk = n ? sv / n * 3.6 : 0; meas.k = n; meas.v = meas.v < 0 ? vk : lerp(meas.v, vk, .35); meas.q = meas.k * meas.v;
      var qmax = vf * kj / 4;
      D.getElementById("lab-v").textContent = meas.v.toFixed(0); D.getElementById("lab-q").textContent = Math.round(meas.q).toLocaleString("en-IN"); D.getElementById("lab-c").textContent = Math.round(meas.q / qmax * 100);
      var reg = D.getElementById("lab-reg"), kc = kj / 2, cls = n < kc * .75 ? "" : n < kc * 1.1 ? "mid" : "bad";
      reg.className = "regime " + cls; reg.lastChild.textContent = !cls ? "Free flow · stable" : cls === "mid" ? "Near capacity · unstable" : "Congested · stop-and-go waves";
    }
    function resetAll() { // evenly spaced start, so the ring begins in equilibrium
      var N = +sl.value; cars = []; cloud = []; meas.v = -1;
      for (var i = 0; i < N; i++) cars.push({ x: i * Lr / N, v: v0 * .55 });
      D.getElementById("lab-kv").textContent = N;
      if (tsx) { tsx.fillStyle = "#0B1A2A"; tsx.fillRect(0, 0, ts.width, ts.height); }
    }
    size(); resetAll(); for (var w0 = 0; w0 < 600; w0++) step(.1); measure(); drawRing(); drawChart();
    sl.addEventListener("input", function () { setN(+sl.value); });
    D.getElementById("lab-brake").addEventListener("click", function () { if (cars.length) cars[Math.floor(cars.length / 2)].v = 0; });
    D.getElementById("lab-reset").addEventListener("click", resetAll);
    var io = new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }, { rootMargin: "100px" }); io.observe(cv);
    var ro = new ResizeObserver(function () {
      if (Math.round(cv.getBoundingClientRect().width * dpr) === cv.width) return; // first call fires on observe(): keep the warm-up history
      var old = ts; size(); tsx.fillStyle = "#0B1A2A"; tsx.fillRect(0, 0, ts.width, ts.height); if (old) tsx.drawImage(old, ts.width - old.width, 0, old.width, ts.height);
    }); ro.observe(cv);
    cleanups.push(function () { io.disconnect(); ro.disconnect(); });
    tickers.push({ fn: function (dt) {
      if (!visible) return;
      if (motion) { acc += Math.min(dt, .05) * 4; while (acc > .1) { step(.1); acc -= .1; } }
      cloudT += dt; if (cloudT > .4) { cloudT = 0; measure(); cloud.push([meas.k, meas.q]); if (cloud.length > 140) cloud.shift(); }
      drawRing(); drawChart();
    } });
  }

  /* ================= crowd: holding area -> bridge -> ghat ================= */
  function initCrowd() {
    var cv = D.getElementById("crowd"), g = cv.getContext("2d"), dpr = Math.min(W.devicePixelRatio || 1, 2);
    var WX = 84, WY = 40, CS = 2, GX = Math.ceil(WX / CS), GY = Math.ceil(WY / CS), grid = new Float32Array(GX * GY), sm = new Float32Array(GX * GY);
    var P = [], mode = "staged", visible = false, t = 0, spawnAcc = 0, exits = [], peak = 0, sc = 1, GATE = 22;
    function wall(x) { // returns [top, bottom] walkable band in metres
      var full = [3, 37], br = [17, 23];
      if (x < 24) return full; if (x > 62) return full;
      if (x < 32) { var k = (x - 24) / 8, e = .5 - .5 * Math.cos(k * Math.PI); return [lerp(full[0], br[0], e), lerp(full[1], br[1], e)]; }
      if (x > 54) { var k2 = (x - 54) / 8, e2 = .5 - .5 * Math.cos(k2 * Math.PI); return [lerp(br[0], full[0], e2), lerp(br[1], full[1], e2)]; }
      return br;
    }
    function size() { var r = cv.getBoundingClientRect(); cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); sc = cv.width / WX; }
    function gateOpen() { return mode === "surge" || (t % 40) < 30; }
    function rho(x, y) { var i = clamp(Math.floor(x / CS), 0, GX - 1), j = clamp(Math.floor(y / CS), 0, GY - 1); return sm[j * GX + i]; }
    function step(dt) {
      t += dt;
      var rate = mode === "surge" ? 26 : 6; spawnAcc += rate * dt;
      while (spawnAcc > 1) { spawnAcc--; if (P.length < 1500) { var wb = wall(1); P.push({ x: .5 + Math.random() * 3, y: lerp(wb[0] + .5, wb[1] - .5, Math.random()), f: .8 + Math.random() * .4 }); } }
      grid.fill(0);
      for (var i = 0; i < P.length; i++) { var p = P[i], gi = clamp(Math.floor(p.x / CS), 0, GX - 1), gj = clamp(Math.floor(p.y / CS), 0, GY - 1); grid[gj * GX + gi] += 1 / (CS * CS); }
      peak = 0;
      for (var j = 0; j < GY; j++) for (var k = 0; k < GX; k++) { var id = j * GX + k, s = grid[id] * .5, nn = .5; if (k > 0) { s += grid[id - 1] * .125; nn += .125; } if (k < GX - 1) { s += grid[id + 1] * .125; nn += .125; } if (j > 0) { s += grid[id - GX] * .125; nn += .125; } if (j < GY - 1) { s += grid[id + GX] * .125; nn += .125; } sm[id] = s / nn; if (sm[id] > peak && k > 2) peak = sm[id]; }
      var open = gateOpen(), keep = [];
      for (i = 0; i < P.length; i++) {
        p = P[i];
        var r = Math.max(rho(p.x, p.y), rho(p.x + 1.6, p.y));
        var v = r < .3 ? 1.34 : 1.34 * Math.max(0, 1 - Math.exp(-1.913 * (1 / r - 1 / 5.4)));
        v *= p.f;
        var nx = p.x + v * dt, wb2 = wall(nx), mid = (wb2[0] + wb2[1]) / 2, half = (wb2[1] - wb2[0]) / 2;
        var steer = (mid - p.y) * (Math.abs(p.y - mid) > half * .7 ? .9 : .08);
        var up = rho(p.x + 1.5, p.y - 1.8), dn = rho(p.x + 1.5, p.y + 1.8); steer += (up < dn ? -1 : 1) * Math.min(.8, Math.abs(up - dn) * .4);
        var ny = p.y + (steer + (Math.random() - .5) * 1.6) * dt;
        if (mode === "staged" && p.x < GATE && nx >= GATE && (!open || Math.abs(ny - 20) > 2.5)) { nx = GATE - .05; ny += (20 - ny) * .6 * dt; }
        p.x = nx; p.y = clamp(ny, wb2[0] + .25, wb2[1] - .25);
        if (p.x < WX - .3) keep.push(p); else exits.push(t);
      }
      P = keep;
      while (exits.length && exits[0] < t - 20) exits.shift();
    }
    function colr(r) { return r < 1 ? "#4FD1A1" : r < 2 ? "#B5D96A" : r < 3 ? "#E8962D" : r < 4 ? "#F0743E" : "#EF5B4F"; }
    function draw() {
      var Wc = cv.width, Hc = cv.height; g.clearRect(0, 0, Wc, Hc);
      g.fillStyle = "rgba(60,130,190,.18)"; g.fillRect(70 * sc, 0, 14 * sc, Hc); // river
      g.fillStyle = "rgba(220,232,245,.045)"; g.beginPath();
      for (var x = 0; x <= WX; x += 1) { var wb = wall(x); if (x) g.lineTo(x * sc, wb[0] * sc); else g.moveTo(0, wb[0] * sc); }
      for (x = WX; x >= 0; x -= 1) g.lineTo(x * sc, wall(x)[1] * sc); g.closePath(); g.fill();
      g.strokeStyle = "rgba(220,232,245,.25)"; g.lineWidth = 1.2 * dpr; g.stroke();
      for (var j = 0; j < GY; j++) for (var k = 0; k < GX; k++) { var r = sm[j * GX + k]; if (r > 1.2) { g.fillStyle = r > 4 ? "rgba(239,91,79,.22)" : r > 2.5 ? "rgba(232,150,45,.16)" : "rgba(181,217,106,.08)"; g.fillRect(k * CS * sc, j * CS * sc, CS * sc, CS * sc); } }
      if (mode === "staged") { var op = gateOpen(); g.strokeStyle = op ? "#4FD1A1" : "#EF5B4F"; g.lineWidth = 3 * dpr; g.beginPath(); g.moveTo(GATE * sc, 3 * sc); g.lineTo(GATE * sc, 17.5 * sc); g.moveTo(GATE * sc, 22.5 * sc); g.lineTo(GATE * sc, 37 * sc); if (!op) { g.moveTo(GATE * sc, 17.5 * sc); g.lineTo(GATE * sc, 22.5 * sc); } g.stroke(); }
      var rr = Math.max(1.2, 1.5 * dpr * sc / 7);
      for (var i = 0; i < P.length; i++) { var p = P[i]; g.fillStyle = colr(rho(p.x, p.y)); g.fillRect(p.x * sc - rr / 2, p.y * sc - rr / 2, rr, rr); }
      g.font = (9.5 * dpr) + "px JetBrains Mono, monospace"; g.fillStyle = "rgba(220,232,245,.5)";
      g.fillText("HOLDING AREA", 2 * sc, 2.2 * sc); g.fillText("BRIDGE · 6 m", 36 * sc, 15.6 * sc); g.fillText("GHAT", 63 * sc, 2.2 * sc); g.fillText("RIVER", 74 * sc, 39 * sc);
      if (mode === "staged") { g.fillStyle = gateOpen() ? "#4FD1A1" : "#EF5B4F"; g.fillText(gateOpen() ? "GATE OPEN" : "GATE HOLD", (GATE + .8) * sc, 39 * sc); }
    }
    function read() { D.getElementById("cr-d").textContent = peak.toFixed(1) + " p/m²"; D.getElementById("cr-t").textContent = Math.round(exits.length * 3) + " p/min"; D.getElementById("cr-n").textContent = P.length.toLocaleString("en-IN"); }
    size(); for (var w0 = 0; w0 < 1100; w0++) step(.1); draw(); read();
    D.querySelectorAll("#s-events .seg button").forEach(function (b) { b.addEventListener("click", function () { D.querySelectorAll("#s-events .seg button").forEach(function (x) { x.classList.toggle("on", x === b); }); mode = b.dataset.mode; }); });
    var io = new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }, { rootMargin: "100px" }); io.observe(cv);
    var ro = new ResizeObserver(size); ro.observe(cv);
    cleanups.push(function () { io.disconnect(); ro.disconnect(); });
    var rt = 0;
    // runs at 5x real time so a surge builds up within seconds of watching
    tickers.push({ fn: function (dt) { if (!visible) return; if (motion) { var d = Math.min(dt, .05) * 5; step(d / 3); step(d / 3); step(d / 3); } draw(); rt += dt; if (rt > .4) { rt = 0; read(); } } });
  }

  /* ================= loop ================= */
  var lastT = 0, running = true;
  function loop(now) {
    var dt = lastT ? (now - lastT) / 1000 : 1 / 60; lastT = now;
    scrollY = W.scrollY;
    if (running) for (var i = 0; i < tickers.length; i++) { try { tickers[i].fn.call(tickers[i], dt); } catch (e) {} }
    requestAnimationFrame(loop);
  }
  D.addEventListener("visibilitychange", function () { running = !D.hidden; lastT = 0; });
  W.addEventListener("resize", function () { vh = W.innerHeight; vw = W.innerWidth; var p = D.querySelector(".m-pin"); if (p) initMethodResize(); });
  function initMethodResize() { var on = motion && vw > 900; root.classList.toggle("js-pin", on); if (!on) { var st = D.querySelector(".m-stage"); if (st) st.style.transform = ""; } }

  /* cursor glow */
  function initGlow() {
    if (!fine) return;
    var gl = D.createElement("div"); gl.className = "cursor-glow"; D.body.appendChild(gl);
    var x = vw / 2, y = vh / 2, tx = x, ty = y;
    W.addEventListener("pointermove", function (e) { tx = e.clientX; ty = e.clientY; gl.classList.toggle("on", obj(C.theme).cursorGlow !== false && motion); }, { passive: true });
    tickers.push({ global: true, fn: function () { x += (tx - x) * .12; y += (ty - y) * .12; gl.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0)"; } });
  }

  function boot() {
    C = obj(W.RP_CONTENT);
    if (!D.querySelector(".bg-veil")) { var v = D.createElement("div"); v.className = "bg-veil"; D.body.insertBefore(v, D.getElementById("app")); }
    if (!D.querySelector(".grain")) { var gr = D.createElement("div"); gr.className = "grain"; gr.setAttribute("aria-hidden", "true"); D.body.appendChild(gr); }
    initGlow(); mount(false); initAnalytics();
    var bg = function () { if (bg.done) return; bg.done = 1; BG.init(); };
    if (W.requestIdleCallback) W.requestIdleCallback(bg, { timeout: 700 }); else setTimeout(bg, 200);
    requestAnimationFrame(loop);
    if (/^#[\w-]+$/.test(location.hash)) { var el = D.querySelector(location.hash); if (el) setTimeout(function () { el.scrollIntoView(); }, 50); }
    // live preview from the dashboard
    var pend;
    W.addEventListener("message", function (e) {
      if (!inFrame || e.source !== W.parent || (W.location.protocol !== "file:" && e.origin !== W.location.origin)) return; // only our own dashboard
      var m = e.data || {};
      if (m.type === "rp-content" && m.content) { clearTimeout(pend); pend = setTimeout(function () { C = m.content; W.RP_CONTENT = C; mount(true); }, 60); }
      if (m.type === "rp-goto" && m.id) { var el = D.getElementById("s-" + m.id); if (el) el.scrollIntoView({ behavior: "instant", block: "start" }); }
    });
    if (inFrame) try { W.parent.postMessage({ type: "rp-ready", page: PAGE }, "*"); } catch (e) {}
  }
  if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", boot); else boot();
})();
