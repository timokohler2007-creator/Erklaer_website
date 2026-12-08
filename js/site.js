/* Wurfspiel – Webseite: Video-Kapitel, Überblick, Layouts, Einstellungen und Simulator
   Benötigt js/engine.js (Firmware-Nachbau) und js/geraete.js (Zeichnungen). */
{
  "use strict";

  // =====================================================================
  //  HIER ANPASSEN
  // =====================================================================
  // true zeigt das Schild «Testvideo». Das fertige Erklärvideo ist eingesetzt.
  const VIDEO_IST_TEST = false;
  // Zum Beispiel "3 Meter". Leer lassen, wenn keine Angabe erscheinen soll.
  const ABWURFDISTANZ = "";
  // Kapitel des Videos (Länge 2:13):
  // [Startzeit, Titel, passender Abschnitt auf der Seite, kurze Beschreibung]
  const KAPITEL = [
    ["0:00", "Begrüssung", "#ueberblick", "Das Spiel im Überblick"],
    ["0:09", "Strom und Einschalten", "#einschalten", "Netzteil einstecken, Hauptschalter ein"],
    ["0:28", "Tastfeld an der Seite", "#bedienung", "Die vier Tasten UP, EN, DOWN und RS"],
    ["0:47", "Fernbedienung", "#fernbedienung", "Dieselben Funktionen mit A, B, C und D"],
    ["1:03", "Smartphone", "#smartphone", "QR-Codes für WLAN und Smartphone-Seite"],
    ["1:42", "Ausschalten", "#ausschalten", "Hauptschalter aus, Netzteil ausstecken"],
    ["1:55", "Abschluss", "#spielmodi", "Kurz zusammengefasst"]
  ];
  // =====================================================================

  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const DPR = () => Math.min(2, window.devicePixelRatio || 1);

  let toastT = 0;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg; t.classList.add("on");
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 2600);
  }

  // ---------- Video und Kapitel ----------
  const film = $("#film"), kl = $("#kapitel");
  const sec = t => { const [m, s] = t.split(":").map(Number); return m * 60 + s; };
  kl.innerHTML = KAPITEL.map(([t, n, a, d]) =>
    `<li><button type="button" data-t="${sec(t)}"><time>${t}</time><span>${n}${d ? `<small>${d}</small>` : ""}</span></button><a href="${a}" aria-label="Mehr zu ${n}">mehr</a></li>`).join("");
  kl.addEventListener("click", e => {
    const b = e.target.closest("button[data-t]");
    if (!b) return;
    const t = +b.dataset.t, d = film.duration;
    film.currentTime = isFinite(d) ? Math.min(t, Math.max(0, d - 0.25)) : t;
    const p = film.play(); if (p && p.catch) p.catch(() => {});
  });
  film.addEventListener("timeupdate", () => {
    let cur = 0;
    KAPITEL.forEach(([t], i) => { if (film.currentTime >= sec(t)) cur = i; });
    $$("#kapitel li").forEach((li, i) => li.classList.toggle("on", i === cur));
  });
  if (VIDEO_IST_TEST) {
    $("#testtag").hidden = false;
    $("#vnote").textContent = "Das ist ein Testvideo. Die Zeitangaben gelten für das fertige Erklärvideo.";
  }
  if (ABWURFDISTANZ) $("#abwurf").textContent = " Empfohlene Abwurfdistanz: " + ABWURFDISTANZ + ".";

  // ---------- Überblick: Punkte auf dem Foto ----------
  function markPart(p) {
    $$(".hs").forEach(h => h.classList.toggle("on", h.dataset.p === p));
    $$("#parts li").forEach(li => li.classList.toggle("on", li.dataset.p === p));
  }
  $$(".hs").forEach(h => h.addEventListener("click", () => markPart(h.dataset.p)));
  $$("#parts li[data-p]").forEach(li => {
    li.addEventListener("mouseenter", () => markPart(li.dataset.p));
    li.addEventListener("click", () => markPart(li.dataset.p));
  });

  // ---------- Einstellungen (Tabelle) ----------
  const SETTINGS = [
    ["Helligkeit Aussen", "25 %", "Helligkeit des LED-Streifens am Rand, von 0 bis 100 %."],
    ["Helligkeit Löcher", "35 %", "Helligkeit der LED-Ringe in den Löchern."],
    ["Aussen-LEDs", "Ein", "Schaltet den LED-Streifen am Rand ein oder aus."],
    ["Loch-LEDs", "Ein", "Schaltet die LED-Ringe in den Löchern ein oder aus."],
    ["Effekte / Animation", "Ein", "Aus: Die Ringe leuchten ruhig in einer Farbe statt animiert."],
    ["Treffer-Leuchtdauer", "1000 ms", "So lange blinkt ein getroffenes Loch auf (0,1 bis 3 s)."],
    ["Sperrzeit pro Loch", "500 ms", "So lange zählt dasselbe Loch nach einem Treffer keinen zweiten (0 bis 2 s)."],
    ["Zeitdruck-Dauer", "120 s", "Spielzeit im Modus Zeitdruck (10 bis 240 s). Der Rekord gilt pro Spielzeit."],
    ["Standby nach", "30 s", "Nach dieser Zeit ohne Bedienung gehen die LEDs in den Ruhemodus (bis 300 s oder aus)."],
    ["Display-Layout", "Classic", "Aussehen der Anzeige: Classic, Arcade, Terminal, Arena oder Bento."]
  ];
  $("#settab").innerHTML = SETTINGS.map(([n, d, t]) => `<tr><td><b>${n}</b></td><td>${d}</td><td>${t}</td></tr>`).join("");
  // Spaltennamen für schmale Bildschirme
  $$("table.stack").forEach(tb => {
    const heads = Array.from(tb.querySelectorAll("thead th")).map(th => th.textContent);
    tb.querySelectorAll("tbody tr").forEach(tr => Array.from(tr.cells).forEach((c, i) => { c.dataset.l = heads[i] || ""; }));
  });

  // ---------- Display-Layouts ----------
  const LY = [
    ["Classic", "Das Standard-Layout: Spielmodi links, in der Mitte eine grosse gelbe Punktzahl, unten die Tastenhilfe."],
    ["Arcade", "Spielhallen-Look in Violett mit englischen Namen: Free Play, Versus, Target Hunt und Time Rush."],
    ["Terminal", "Grüne Schrift auf Schwarz, wie auf einem alten Computer-Terminal."],
    ["Arena", "Modern in Dunkelblau. Die Spielmodi wechseln wie in einem Karussell, die drei Löcher erscheinen in ihren LED-Farben. Im Menü blättern UP und DOWN in die andere Richtung."],
    ["Bento", "Alle Infos in Kacheln, gut lesbar aus Distanz, mit den LED-Farben der Löcher. Im Menü blättern UP und DOWN in die andere Richtung."]
  ];
  const ST = [["menu", "Hauptmenü"], ["frei", "Freies Spiel"], ["spiel", "Classic"], ["ziel", "Zieljagd"], ["zeit", "Zeitdruck"]];
  let ly = 0, st = 0;
  $("#lyBtns").innerHTML = LY.map(([n], i) => `<button type="button" data-i="${i}" aria-pressed="${i === 0}">${n}</button>`).join("");
  $("#stBtns").innerHTML = ST.map(([, n], i) => `<button type="button" data-i="${i}" aria-pressed="${i === 0}">${n}</button>`).join("");
  function showLayout() {
    $("#lyImg").src = `img/display/layout${ly}_${ST[st][0]}.png`;
    $("#lyImg").alt = `Display-Layout ${LY[ly][0]}, Ansicht ${ST[st][1]}`;
    $("#lyName").textContent = LY[ly][0];
    $("#lyText").textContent = LY[ly][1];
    $$("#lyBtns button").forEach((b, i) => b.setAttribute("aria-pressed", i === ly));
    $$("#stBtns button").forEach((b, i) => b.setAttribute("aria-pressed", i === st));
  }
  $("#lyBtns").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { ly = +b.dataset.i; showLayout(); } });
  $("#stBtns").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { st = +b.dataset.i; showLayout(); } });
  showLayout();

  // ---------- Easter Egg: ganz unten rechts 3 Sekunden ins Schwarze drücken ----------
  const eggSpot = $("#eggSpot"), eggRing = $("#eggRing"), egg = $("#egg");
  let eggTimer = 0, eggRaf = 0, eggStart = 0, eggBack = null;
  function eggCancel() { clearTimeout(eggTimer); cancelAnimationFrame(eggRaf); eggRing.classList.remove("on"); }
  function eggOpen() {
    eggBack = document.activeElement;
    egg.hidden = false;
    $("#eggClose").focus();
  }
  function eggShut() { egg.hidden = true; if (eggBack && eggBack.focus) eggBack.focus(); }
  eggSpot.addEventListener("pointerdown", e => {
    e.preventDefault();
    const f = eggSpot.parentElement.getBoundingClientRect();
    eggRing.style.left = (e.clientX - f.left) + "px";
    eggRing.style.top = (e.clientY - f.top) + "px";
    eggRing.style.setProperty("--p", 0);
    eggRing.classList.add("on");
    try { eggSpot.setPointerCapture(e.pointerId); } catch (err) {}
    eggStart = performance.now();
    const tick = () => {
      const p = Math.min(1, (performance.now() - eggStart) / 3000);
      eggRing.style.setProperty("--p", p.toFixed(3));
      if (p < 1) eggRaf = requestAnimationFrame(tick);
    };
    eggRaf = requestAnimationFrame(tick);
    eggTimer = setTimeout(() => { eggCancel(); eggOpen(); }, 3000);
  });
  ["pointerup", "pointercancel"].forEach(ev => eggSpot.addEventListener(ev, eggCancel));
  eggSpot.addEventListener("contextmenu", e => e.preventDefault());
  $("#eggClose").addEventListener("click", eggShut);
  egg.addEventListener("click", e => { if (e.target === egg) eggShut(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !egg.hidden) eggShut(); });

  // ---------- Navigation: aktiven Abschnitt markieren ----------
  const navLinks = $$(".nav a");
  const navIo = new IntersectionObserver(ents => {
    ents.forEach(en => {
      if (!en.isIntersecting) return;
      navLinks.forEach(a => a.classList.toggle("on", a.getAttribute("href") === "#" + en.target.id));
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  ["video", "ueberblick", "aufstellen", "bedienung", "spielmodi", "layouts", "einstellungen", "smartphone", "simulator", "fragen"]
    .forEach(id => { const el = document.getElementById(id); if (el) navIo.observe(el); });

  // =====================================================================
  //  GERÄTE-ZEICHNUNGEN (Bedienbox und Fernbedienung)
  // =====================================================================
  const G = window.Geraete;
  // logische Grösse der Zeichenflächen (inkl. Rand für den Schatten)
  const BOXV = { w: 320, h: 320, ox: 10, oy: 8 };
  const REMV = { w: 220, h: 400, ox: 10, oy: 4 };
  const REMV_RING = { w: 220, h: 500, ox: 10, oy: 4 };

  function fitCanvas(cv, lw, lh) {
    const w = Math.max(1, Math.round(cv.clientWidth * DPR()));
    const h = Math.round(w * lh / lw);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    return w / lw;
  }
  function paintBox(cv, active) {
    const k = fitCanvas(cv, BOXV.w, BOXV.h), c = cv.getContext("2d");
    c.clearRect(0, 0, cv.width, cv.height);
    G.drawBox(c, BOXV.ox * k, BOXV.oy * k, k, active);
  }
  function paintRemote(cv, active, ring) {
    const V = ring ? REMV_RING : REMV;
    const k = fitCanvas(cv, V.w, V.h), c = cv.getContext("2d");
    c.clearRect(0, 0, cv.width, cv.height);
    G.drawRemote(c, V.ox * k, V.oy * k, k, active, ring);
  }
  const drawBoxCv = $("#drawbox"), drawRemCv = $("#drawrem");
  function paintStatic() { paintBox(drawBoxCv, new Set()); paintRemote(drawRemCv, new Set(), true); }

  // =====================================================================
  //  SIMULATOR
  // =====================================================================
  const HOLE_PTS = [10, 20, 30];
  const MODE = ["Hauptmenü", "Freies Spiel", "Classic: Anzahl Spieler", "Classic: Zielpunkte", "Classic", "Zieljagd",
                "Zeitdruck", "Spielende", "Einstellungen", "Info und QR-Codes"];
  let simVisible = false;
  new IntersectionObserver(e => { simVisible = e[0].isIntersecting; }, { rootMargin: "100px" }).observe($("#simulator"));

  // ---------- Display ----------
  const lcd = $("#lcd"), lctx = lcd.getContext("2d");
  const limg = lctx.createImageData(800, 480), lu32 = new Uint32Array(limg.data.buffer);
  let lcdDirty = true;
  function syncLcd() {
    if (!Sim.isOn()) return;
    if (Disp.lcd.dirty || lcdDirty) {
      Disp.lcd.dirty = false; lcdDirty = false;
      lu32.set(Disp.lcd.buf); lctx.putImageData(limg, 0, 0);
    }
  }
  function blackLcd() { lctx.fillStyle = "#000"; lctx.fillRect(0, 0, 800, 480); }
  blackLcd();

  // ---------- Strom ----------
  const pwr = $("#pwr");
  function updPower() {
    const on = Sim.isOn();
    pwr.setAttribute("aria-pressed", on);
    $("#pwrTxt").textContent = on ? "EIN" : "AUS";
    $("#lcdoff").hidden = on;
  }
  function setPower(on) {
    if (on === Sim.isOn()) return;
    if (on) { Link.setConnected(true); Sim.powerOn(); lcdDirty = true; }
    else { Sim.powerOff(); blackLcd(); boxActive.clear(); remActive.clear(); }
    updPower();
  }
  pwr.addEventListener("click", () => setPower(!Sim.isOn()));
  $("#pwrOn").addEventListener("click", () => setPower(true));
  $("#neu").addEventListener("click", () => {
    Sim.powerOff(); Store.clearAll(); Main.clearStorage(); Link.setConnected(true); Sim.powerOn();
    lcdDirty = true; updPower(); toast("Simulator zurückgesetzt: Standardeinstellungen, keine Rekorde");
  });
  function needPower() {
    if (Sim.isOn()) return true;
    toast("Zuerst den Hauptschalter einschalten");
    return false;
  }

  // ---------- Treffer-Rückmeldungen aus der Spiellogik ----------
  const fx = [];      // Bälle und Punkte-Anzeigen
  Hooks.hit = (hole, points, correct) => {
    if (correct === true) fx.push({ type: "pts", hole, text: "+" + points, t: performance.now() });
    else if (correct === false) { fx.push({ type: "pts", hole, text: "falsch", bad: true, t: performance.now() }); toast("Falsches Loch: keine Punkte"); }
    else toast("Im Menü zählen Treffer nicht. Zuerst ein Spiel starten.");
  };
  Hooks.blocked = () => toast("Sperrzeit: zweiter Treffer im gleichen Loch ignoriert");

  function hit(h) {
    if (!needPower()) return;
    fx.push({ type: "ball", hole: h, t: performance.now() });
    Sim.hit(h);
  }

  // ---------- Spielbrett (Masse in mm, wie das echte Brett 800 x 1800) ----------
  const PAD = 60, BW = 800, BH = 1800, VW = BW + 2 * PAD, VH = BH + 2 * PAD;
  const HOLES = [{ x: 426, y: 1016, r: 80 }, { x: 426, y: 785, r: 65 }, { x: 426, y: 545, r: 50 }];   // 10, 20, 30 Punkte
  const LCDR = { x: 347, y: 198, w: 154, h: 92 };
  const brett = $("#brett"), bctx = brett.getContext("2d");
  let woodCv = null, woodK = 0, hoverHole = -1;

  function rnd(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function makeWood(k) {
    const cv = document.createElement("canvas");
    cv.width = Math.round(BW * k); cv.height = Math.round(BH * k);
    const c = cv.getContext("2d"), R = rnd(1907);
    c.scale(k, k);
    const g = c.createLinearGradient(0, 0, BW, 0);
    g.addColorStop(0, "#efd9ae"); g.addColorStop(0.5, "#e8cf9f"); g.addColorStop(1, "#ecd4a6");
    c.fillStyle = g; c.fillRect(0, 0, BW, BH);
    for (let i = 0; i < 110; i++) {
      const x0 = R() * BW, amp = 4 + R() * 18, ph = R() * 6;
      c.strokeStyle = `rgba(${150 + R() * 40 | 0},${100 + R() * 30 | 0},${50 + R() * 20 | 0},${0.05 + R() * 0.12})`;
      c.lineWidth = 0.6 + R() * 2.4;
      c.beginPath();
      for (let y = 0; y <= BH; y += 30) { const x = x0 + Math.sin(y / 260 + ph) * amp + Math.sin(y / 70 + ph * 2) * amp * 0.25; y ? c.lineTo(x, y) : c.moveTo(x, y); }
      c.stroke();
    }
    for (let i = 0; i < 9; i++) {
      const x = 40 + R() * (BW - 80), y = 60 + R() * (BH - 120), rr = 6 + R() * 9;
      const kg = c.createRadialGradient(x, y, 0, x, y, rr * 1.6);
      kg.addColorStop(0, "rgba(120,72,30,.75)"); kg.addColorStop(0.5, "rgba(150,95,45,.35)"); kg.addColorStop(1, "rgba(150,95,45,0)");
      c.fillStyle = kg; c.beginPath(); c.ellipse(x, y, rr * 1.2, rr * 1.6, 0, 0, Math.PI * 2); c.fill();
    }
    return cv;
  }
  // Farbe einer LED sichtbar machen (die echten LEDs wirken heller als ihr Rohwert)
  const boost = v => Math.round(255 * Math.pow(v / 255, 0.55));
  function ledRgb(arr, i) {
    if (!Sim.isOn()) return null;
    const r = arr[i * 3], g = arr[i * 3 + 1], b = arr[i * 3 + 2];
    if (r + g + b < 4) return null;
    return [boost(r), boost(g), boost(b)];
  }
  // Lage der äusseren LEDs: U-Form links hoch, oben quer, rechts runter (LED 1 unten links)
  function outerPos(i, n) {
    const L = BH * 2 + BW, d = (i + 0.5) * L / n;
    if (d < BH) return [0, BH - d];
    if (d < BH + BW) return [d - BH, 0];
    return [BW, d - BH - BW];
  }

  function drawBoard(now) {
    const k = fitCanvas(brett, VW, VH);
    if (!woodCv || woodK !== k) { woodCv = makeWood(k); woodK = k; }
    const c = bctx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, brett.width, brett.height);
    c.setTransform(k, 0, 0, k, PAD * k, PAD * k);
    const L = Main.leds;

    // Leuchten des Randstreifens auf die Wand hinter dem Brett
    c.globalCompositeOperation = "lighter";
    for (let i = 0; i < L.outerCount; i++) {
      const col = ledRgb(L.outer, i); if (!col) continue;
      const [x, y] = outerPos(i, L.outerCount);
      const gx = x === 0 ? -10 : x === BW ? BW + 10 : x, gy = y === 0 ? -10 : y;
      const g = c.createRadialGradient(gx, gy, 0, gx, gy, 80);
      g.addColorStop(0, `rgba(${col},.5)`); g.addColorStop(1, `rgba(${col},0)`);
      c.fillStyle = g; c.fillRect(gx - 80, gy - 80, 160, 160);
    }
    c.globalCompositeOperation = "source-over";

    // Brett
    c.save();
    c.shadowColor = "rgba(0,0,0,.5)"; c.shadowBlur = 30 * k; c.shadowOffsetY = 10 * k;
    c.fillStyle = "#e5cb9b"; c.fillRect(0, 0, BW, BH);
    c.restore();
    c.drawImage(woodCv, 0, 0, BW, BH);
    c.strokeStyle = "rgba(120,85,40,.55)"; c.lineWidth = 3; c.strokeRect(1.5, 1.5, BW - 3, BH - 3);

    // LED-Streifen an der Kante
    for (let i = 0; i < L.outerCount; i++) {
      const col = ledRgb(L.outer, i);
      const [x, y] = outerPos(i, L.outerCount);
      c.fillStyle = col ? `rgb(${col})` : "rgba(90,70,40,.35)";
      if (x === 0 || x === BW) c.fillRect(x === 0 ? -4 : BW, y - 9, 4, 18); else c.fillRect(x - 9, -4, 18, 4);
    }

    // Schild oben links
    c.fillStyle = "rgba(40,30,20,.08)"; c.fillRect(24, 22, 190, 40);
    c.fillStyle = "#3a2e22"; c.font = "500 24px Rubik, Arial, sans-serif"; c.textBaseline = "middle"; c.textAlign = "left";
    c.fillText("VA Timo Kohler", 36, 43);

    // Display mit Plexiglas-Platte
    c.fillStyle = "rgba(255,255,255,.18)"; c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 2;
    c.fillRect(289, 159, 270, 170); c.strokeRect(289, 159, 270, 170);
    c.fillStyle = "rgba(80,80,80,.6)";
    [[301, 171], [547, 171], [301, 317], [547, 317]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 4, 0, Math.PI * 2); c.fill(); });
    c.fillStyle = "#0b0c0e"; c.fillRect(LCDR.x - 11, LCDR.y - 9, LCDR.w + 22, LCDR.h + 18);
    if (Sim.isOn()) { c.imageSmoothingEnabled = true; c.drawImage(lcd, LCDR.x, LCDR.y, LCDR.w, LCDR.h); }
    else { c.fillStyle = "#000"; c.fillRect(LCDR.x, LCDR.y, LCDR.w, LCDR.h); }

    // Löcher mit LED-Ringen
    for (let h = 0; h < 3; h++) {
      const H = HOLES[h], off = L.holeOffset[h], n = L.holeCount[h];
      c.save();
      c.beginPath(); c.arc(H.x, H.y, H.r, 0, Math.PI * 2); c.clip();
      const ig = c.createRadialGradient(H.x, H.y - H.r * 0.3, 0, H.x, H.y, H.r);
      ig.addColorStop(0, "#1b1b1d"); ig.addColorStop(1, "#060607");
      c.fillStyle = ig; c.fillRect(H.x - H.r, H.y - H.r, H.r * 2, H.r * 2);
      c.globalCompositeOperation = "lighter";
      for (let j = 0; j < n; j++) {
        const col = ledRgb(L.holes, off + j); if (!col) continue;
        const a = -Math.PI / 2 + j * 2 * Math.PI / n, lx = H.x + Math.cos(a) * (H.r - 4), ly = H.y + Math.sin(a) * (H.r - 4);
        const g = c.createRadialGradient(lx, ly, 0, lx, ly, H.r * 0.9);
        g.addColorStop(0, `rgba(${col},.8)`); g.addColorStop(1, `rgba(${col},0)`);
        c.fillStyle = g; c.fillRect(lx - H.r, ly - H.r, H.r * 2, H.r * 2);
        c.fillStyle = `rgb(${col})`; c.beginPath(); c.arc(lx, ly, 4.5, 0, Math.PI * 2); c.fill();
      }
      c.restore();
      c.strokeStyle = "#b58f55"; c.lineWidth = 4; c.beginPath(); c.arc(H.x, H.y, H.r, 0, Math.PI * 2); c.stroke();
      if (hoverHole === h) {
        c.save(); c.setLineDash([10, 8]); c.strokeStyle = "#ffffff"; c.lineWidth = 4;
        c.beginPath(); c.arc(H.x, H.y, H.r + 12, 0, Math.PI * 2); c.stroke(); c.restore();
      }
      c.fillStyle = "#121212"; c.font = "800 118px Rubik, 'Arial Black', Arial, sans-serif"; c.textBaseline = "middle"; c.textAlign = "left";
      c.fillText(String(HOLE_PTS[h]), 548, H.y + 6);
    }

    // Ballausgabe
    c.fillStyle = "#0d0d0e"; c.fillRect(289, 1348, 282, 129);
    const og = c.createLinearGradient(0, 1348, 0, 1477);
    og.addColorStop(0, "rgba(255,255,255,.07)"); og.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = og; c.fillRect(289, 1348, 282, 129);
    [[330, 1452], [372, 1455], [414, 1450], [458, 1456], [500, 1451]].forEach(([x, y]) => ball(c, x, y, 20, 1));
    c.strokeStyle = "#b58f55"; c.lineWidth = 3; c.strokeRect(289, 1348, 282, 129);

    // Bälle und Punkte-Anzeigen
    for (let i = fx.length - 1; i >= 0; i--) {
      const f = fx[i], H = HOLES[f.hole], t = (now - f.t);
      if (f.type === "ball") {
        const p = t / 280; if (p >= 1) { fx.splice(i, 1); continue; }
        const e = p * p;
        ball(c, H.x - H.r * 1.3 * (1 - e), H.y + H.r * 1.6 * (1 - e), 20 * (1.6 - e), 1 - p * 0.6);
      } else {
        const p = t / 1100; if (p >= 1) { fx.splice(i, 1); continue; }
        c.globalAlpha = 1 - p;
        c.font = "800 70px Rubik, Arial, sans-serif"; c.textAlign = "center";
        c.lineWidth = 8; c.strokeStyle = "rgba(0,0,0,.55)";
        const ty = H.y - H.r - 30 - p * 90;
        c.strokeText(f.text, H.x, ty);
        c.fillStyle = f.bad ? "#ff5a3c" : "#ffffff"; c.fillText(f.text, H.x, ty);
        c.globalAlpha = 1;
      }
    }
  }
  function ball(c, x, y, r, a) {
    c.globalAlpha = a;
    const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    g.addColorStop(0, "#5a5a60"); g.addColorStop(1, "#0b0b0c");
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    c.globalAlpha = 1;
  }
  function holeAt(e) {
    const b = brett.getBoundingClientRect();
    const x = (e.clientX - b.left) / b.width * VW - PAD, y = (e.clientY - b.top) / b.height * VH - PAD;
    for (let h = 0; h < 3; h++) { const H = HOLES[h]; if (Math.hypot(x - H.x, y - H.y) <= H.r + 25) return h; }
    return -1;
  }
  brett.addEventListener("pointermove", e => { hoverHole = holeAt(e); });
  brett.addEventListener("pointerleave", () => { hoverHole = -1; });
  brett.addEventListener("pointerdown", e => { const h = holeAt(e); if (h >= 0) { e.preventDefault(); hit(h); } });

  // ---------- Bedienbox und Fernbedienung im Simulator ----------
  const simBox = $("#simbox"), simRem = $("#simrem");
  const boxActive = new Set(), remActive = new Set();
  const BOXPIN = { UP: "UP", EN: "OK", DOWN: "DOWN", RS: "RESET" };
  const REMPIN = { A: "OK2", B: "UP2", C: "DOWN2", D: "RESET2" };
  const held = new Map();      // pointerId -> {pin, set, name}

  function keyAt(cv, e, isBox) {
    const b = cv.getBoundingClientRect();
    const V = isBox ? BOXV : REMV;
    const x = (e.clientX - b.left) / b.width * V.w - V.ox, y = (e.clientY - b.top) / b.height * V.h - V.oy;
    if (isBox) {
      for (const [n, kk] of Object.entries(G.BOX.keys)) if (Math.abs(x - kk.x) <= 32 && Math.abs(y - kk.y) <= 32) return n;
    } else {
      for (const [n, kk] of Object.entries(G.REM.keys)) if (x >= kk.x - 6 && x <= kk.x + kk.w + 6 && y >= kk.y - 4 && y <= kk.y + kk.h + 4) return n;
    }
    return null;
  }
  function bindKeys(cv, isBox) {
    cv.addEventListener("pointerdown", e => {
      const n = keyAt(cv, e, isBox); if (!n) return;
      e.preventDefault();
      if (!needPower()) return;
      const pin = (isBox ? BOXPIN : REMPIN)[n], set = isBox ? boxActive : remActive;
      try { cv.setPointerCapture(e.pointerId); } catch (err) {}
      held.set(e.pointerId, { pin, set, name: n });
      set.add(n); Sim.press(pin);
    });
    const up = e => {
      const h = held.get(e.pointerId); if (!h) return;
      held.delete(e.pointerId); h.set.delete(h.name);
      if (Sim.isOn()) Sim.release(h.pin);
    };
    cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
    cv.addEventListener("contextmenu", e => e.preventDefault());
  }
  bindKeys(simBox, true); bindKeys(simRem, false);

  $("#combo").addEventListener("click", () => {
    if (!needPower()) return;
    Sim.settingsCombo(false);
    boxActive.add("UP"); boxActive.add("DOWN");
    setTimeout(() => { boxActive.delete("UP"); boxActive.delete("DOWN"); }, 1200);
  });

  // Tastatur (nur wenn der Simulator sichtbar ist)
  const KEYS = { ArrowUp: ["UP", "UP"], ArrowDown: ["DOWN", "DOWN"], Enter: ["OK", "EN"], Escape: ["RESET", "RS"] };
  const keyDown = new Set();
  document.addEventListener("keydown", e => {
    if (!simVisible || !egg.hidden || e.altKey || e.ctrlKey || e.metaKey) return;
    const a = document.activeElement, tag = a && a.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || tag === "IFRAME") return;
    if ("123".includes(e.key) && e.key.length === 1) { e.preventDefault(); if (!e.repeat) hit(+e.key - 1); return; }
    const m = KEYS[e.key]; if (!m) return;
    if (e.key === "Enter" && (tag === "BUTTON" || tag === "A" || tag === "SUMMARY")) return;
    e.preventDefault();
    if (e.repeat || keyDown.has(e.key)) return;
    if (!needPower()) return;
    keyDown.add(e.key); boxActive.add(m[1]); Sim.press(m[0]);
  });
  document.addEventListener("keyup", e => {
    if (!keyDown.has(e.key)) return;
    keyDown.delete(e.key);
    const m = KEYS[e.key]; boxActive.delete(m[1]);
    if (Sim.isOn()) Sim.release(m[0]);
  });

  // ---------- Direkt starten ----------
  function tapPin(p) { Sim.tap(p); Sim.advance(260); }
  function toMenu() {
    if (Main.status().standby) tapPin("OK");
    let g = 0; while (Main.status().mode !== 0 && g++ < 6) tapPin("RESET");
  }
  function goTo(what) {
    if (!Sim.isOn()) { setPower(true); Sim.advance(1600); }
    toMenu();
    if (what === "info") tapPin("RESET");
    else if (what === "set") { Sim.settingsCombo(false); Sim.advance(1300); }
    else { let g = 0; while (Main.status().menuSelection !== +what && g++ < 8) tapPin("DOWN"); tapPin("OK"); }
    lcdDirty = true;
  }
  $$("[data-go]").forEach(b => b.addEventListener("click", () => {
    goTo(b.dataset.go);
    if (!b.closest("#simulator")) $("#simulator").scrollIntoView({ behavior: "smooth", block: "start" });
  }));

  // ---------- Smartphone ----------
  const phone = $("#phone");
  $("#connect").addEventListener("click", () => {
    if (!Sim.isOn()) { setPower(true); Sim.advance(1500); }
    phone.hidden = false; $("#cover").hidden = true;
    phone.src = "handy.html";
  });
  window.addEventListener("message", e => {
    if (e.source !== phone.contentWindow) return;
    const d = e.data; if (!d || typeof d !== "object") return;
    if (d.k === "wstoast") { toast(d.msg); return; }
    if (d.k !== "wsreq") return;
    let r;
    try { r = Sim.isOn() ? Main.web(d.method, d.url, d.body) : { status: 503, type: "text/plain", body: "aus" }; }
    catch (err) { r = { status: 500, type: "text/plain", body: "Fehler" }; }
    setTimeout(() => e.source.postMessage({ k: "wsres", id: d.id, status: r.status, type: r.type, body: r.body }, "*"), 30);
  });

  // ---------- Statuszeile ----------
  const stat = $("#stat");
  let lastStat = "";
  function updStat() {
    let t;
    if (!Sim.isOn()) t = "Ausgeschaltet";
    else {
      const s = Main.status();
      t = `<b>${MODE[s.mode] || ""}</b>`;
      if ([1, 4, 5, 6, 7].includes(s.mode)) t += ` · ${s.score} Punkte`;
      if (s.mode === 4) t += ` · Spieler ${s.activePlayer + 1} von ${s.playerCount}`;
      if (s.mode === 5) t += ` · Ziel: ${HOLE_PTS[s.targetHole]}er-Loch`;
      if (s.mode === 6) t += ` · noch ${s.secondsLeft} s`;
      if (s.standby) t += " · Ruhemodus";
    }
    if (t !== lastStat) { stat.innerHTML = t; lastStat = t; }
  }

  // ---------- Hauptschleife ----------
  let last = performance.now(), lastStatAt = 0;
  function frame(now) {
    const dt = Math.min(100, Math.max(0, now - last)); last = now;
    if (Sim.isOn()) Sim.advance(dt);
    if (simVisible) {
      syncLcd();
      drawBoard(now);
      paintBox(simBox, boxActive);
      paintRemote(simRem, remActive, false);
      if (now - lastStatAt > 200) { lastStatAt = now; updStat(); }
    }
    requestAnimationFrame(frame);
  }

  // ---------- Start ----------
  function start() {
    paintStatic();
    new ResizeObserver(paintStatic).observe(drawBoxCv);
    updPower(); updStat();
    drawBoard(performance.now()); paintBox(simBox, boxActive); paintRemote(simRem, remActive, false);
    requestAnimationFrame(frame);
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(start, start); else start();
}
