/* Zeichnungen von Bedienbox und Fernbedienung (nach Fotos des echten Spiels)
   Bedienbox: Einheiten 300 x 300, Fernbedienung: 200 x 480 */
(function () {
  "use strict";
  const ACC = "#27b5ff";

  function rrect(ctx, x, y, w, h, r) {
    const R = Array.isArray(r) ? r : [r, r, r, r];   // tl, tr, br, bl
    ctx.beginPath();
    ctx.moveTo(x + R[0], y);
    ctx.lineTo(x + w - R[1], y); ctx.arcTo(x + w, y, x + w, y + R[1], R[1]);
    ctx.lineTo(x + w, y + h - R[2]); ctx.arcTo(x + w, y + h, x + w - R[2], y + h, R[2]);
    ctx.lineTo(x + R[3], y + h); ctx.arcTo(x, y + h, x, y + h - R[3], R[3]);
    ctx.lineTo(x, y + R[0]); ctx.arcTo(x, y, x + R[0], y, R[0]);
    ctx.closePath();
  }

  const FONT = '"Segoe UI", "Helvetica Neue", Arial, "Liberation Sans", "DejaVu Sans", sans-serif';

  function glowRing(ctx, x, y, w, h, r, s) {
    ctx.save();
    ctx.strokeStyle = ACC; ctx.shadowColor = ACC;
    ctx.lineWidth = 3.2; ctx.shadowBlur = 22 * s;
    rrect(ctx, x, y, w, h, r); ctx.stroke();
    ctx.shadowBlur = 10 * s; ctx.stroke();
    ctx.restore();
  }

  const BOX = {
    w: 300, h: 300, ks: 48,
    keys: {
      UP: { x: 74, y: 64, label: "UP" },
      EN: { x: 74, y: 150, label: "EN" },
      DOWN: { x: 74, y: 236, label: "DOWN" },
      RS: { x: 204, y: 152, label: "RS" }
    }
  };

  function drawBox(ctx, ox, oy, s, active) {
    active = active || new Set();
    ctx.save();
    ctx.translate(ox, oy); ctx.scale(s, s);
    // Schatten
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,.5)"; ctx.shadowBlur = 26 * s; ctx.shadowOffsetY = 10 * s;
    ctx.fillStyle = "#b9bdc0"; rrect(ctx, 0, 0, 300, 300, 9); ctx.fill();
    ctx.restore();
    // Flaeche (silbergrau)
    let g = ctx.createLinearGradient(0, 0, 300, 300);
    g.addColorStop(0, "#d9dcde"); g.addColorStop(.55, "#c7cbce"); g.addColorStop(1, "#b3b7ba");
    ctx.fillStyle = g; rrect(ctx, 0, 0, 300, 300, 9); ctx.fill();
    // Drucklinien (diagonal)
    ctx.save(); rrect(ctx, 0, 0, 300, 300, 9); ctx.clip();
    for (let d = -300, k = 0; d < 600; d += 2.4, k++) {
      ctx.strokeStyle = k % 2 ? "rgba(255,255,255,.16)" : "rgba(70,75,80,.07)";
      ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(d, 300); ctx.lineTo(d + 300, 0); ctx.stroke();
    }
    const sh = ctx.createRadialGradient(70, 40, 0, 70, 40, 260);
    sh.addColorStop(0, "rgba(255,255,255,.28)"); sh.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = sh; ctx.fillRect(0, 0, 300, 300);
    ctx.restore();
    // Kante
    g = ctx.createLinearGradient(0, 0, 300, 300);
    g.addColorStop(0, "rgba(255,255,255,.85)"); g.addColorStop(1, "rgba(60,64,68,.55)");
    ctx.strokeStyle = g; ctx.lineWidth = 2.4; rrect(ctx, 1.2, 1.2, 297.6, 297.6, 8); ctx.stroke();
    // Taster
    const ks = BOX.ks, hk = ks / 2;
    for (const name of Object.keys(BOX.keys)) {
      const k = BOX.keys[name], on = active.has(name);
      ctx.fillStyle = "rgba(0,0,0,.28)"; rrect(ctx, k.x - hk + 1.5, k.y - hk + 3, ks, ks, 5); ctx.fill();
      g = ctx.createLinearGradient(0, k.y - hk, 0, k.y + hk);
      g.addColorStop(0, "#34363b"); g.addColorStop(1, "#0d0e10");
      ctx.fillStyle = g; rrect(ctx, k.x - hk, k.y - hk, ks, ks, 5); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,.10)"; ctx.lineWidth = 1; rrect(ctx, k.x - hk + .5, k.y - hk + .5, ks - 1, ks - 1, 4.5); ctx.stroke();
      // Kappe
      g = ctx.createLinearGradient(0, k.y - 15, 0, k.y + 15);
      g.addColorStop(0, on ? "#1d3a52" : "#141518"); g.addColorStop(1, on ? "#13283a" : "#1f2024");
      ctx.fillStyle = g; rrect(ctx, k.x - 15, k.y - 15, 30, 30, 3); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,.07)"; ctx.lineWidth = 1; rrect(ctx, k.x - 15, k.y - 15, 30, 30, 3); ctx.stroke();
      if (on) glowRing(ctx, k.x - hk - 7, k.y - hk - 7, ks + 14, ks + 14, 9, s);
      // Beschriftung (wie mit Stift auf das Gehaeuse geschrieben)
      ctx.font = `700 19px ${FONT}`; ctx.textBaseline = "middle"; ctx.textAlign = "left";
      ctx.fillStyle = "#26282c";
      ctx.fillText(k.label, k.x + hk + 13, k.y + 1);
    }
    ctx.restore();
  }

  const REM = {
    w: 200, h: 480,
    keys: {
      A: { x: 40, y: 72, w: 120, h: 42, r: [20, 20, 20, 20], frame: [34, 66, 132, 54, 25] },
      B: { x: 40, y: 132, w: 120, h: 48, r: [16, 16, 4, 4], frame: [34, 126, 132, 114, 21] },
      C: { x: 40, y: 184, w: 120, h: 48, r: [4, 4, 16, 16], frame: null },
      D: { x: 40, y: 254, w: 120, h: 36, r: [18, 18, 18, 18], frame: [34, 248, 132, 48, 23], red: true }
    }
  };

  function remoteBodyPath(ctx) {
    ctx.beginPath();
    ctx.moveTo(14, 118);
    ctx.bezierCurveTo(14, 38, 56, 8, 100, 8);
    ctx.bezierCurveTo(144, 8, 186, 38, 186, 118);
    ctx.lineTo(180, 318);
    ctx.quadraticCurveTo(178, 346, 150, 348);
    ctx.lineTo(50, 348);
    ctx.quadraticCurveTo(22, 346, 20, 318);
    ctx.closePath();
  }
  function drawRemote(ctx, ox, oy, s, active, withRing) {
    active = active || new Set();
    ctx.save();
    ctx.translate(ox, oy); ctx.scale(s, s);
    // Schluesselring + Karabiner (hinter dem Gehaeuse)
    if (withRing !== false) {
      const met = ctx.createLinearGradient(70, 0, 130, 0);
      met.addColorStop(0, "#8d9399"); met.addColorStop(.35, "#f1f3f5"); met.addColorStop(.6, "#a9afb5"); met.addColorStop(1, "#e2e5e8");
      ctx.strokeStyle = met; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.ellipse(100, 396, 25, 23, 0, 0, Math.PI * 2); ctx.stroke();
      // Wirbel
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(100, 426, 6, 8, 0, 0, Math.PI * 2); ctx.stroke();
      // Karabiner (Hummerverschluss)
      ctx.fillStyle = met;
      ctx.beginPath();
      ctx.moveTo(100, 433);
      ctx.bezierCurveTo(118, 438, 120, 466, 108, 478);
      ctx.bezierCurveTo(102, 484, 94, 482, 90, 474);
      ctx.bezierCurveTo(82, 458, 86, 440, 100, 433);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(60,64,70,.8)"; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.strokeStyle = "rgba(40,44,50,.75)"; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(104, 442); ctx.bezierCurveTo(110, 452, 110, 464, 104, 472); ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,.55)";
      ctx.beginPath(); ctx.ellipse(95, 452, 2.2, 8, 0.15, 0, Math.PI * 2); ctx.fill();
    }
    // Chrom-Oese unten
    let met = ctx.createLinearGradient(40, 0, 160, 0);
    met.addColorStop(0, "#7d8389"); met.addColorStop(.3, "#f4f6f8"); met.addColorStop(.55, "#9da3a9"); met.addColorStop(.8, "#eef0f2"); met.addColorStop(1, "#8a9096");
    ctx.fillStyle = met;
    ctx.beginPath();
    ctx.moveTo(28, 300); ctx.lineTo(28, 334); ctx.bezierCurveTo(28, 378, 62, 392, 100, 392); ctx.bezierCurveTo(138, 392, 172, 378, 172, 334); ctx.lineTo(172, 300);
    ctx.lineTo(160, 300); ctx.lineTo(160, 334); ctx.bezierCurveTo(160, 366, 134, 378, 100, 378); ctx.bezierCurveTo(66, 378, 40, 366, 40, 334); ctx.lineTo(40, 300);
    ctx.closePath(); ctx.fill();
    // Gehaeuse mit Schatten
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,.55)"; ctx.shadowBlur = 26 * s; ctx.shadowOffsetY = 10 * s;
    ctx.fillStyle = "#0d0e10"; remoteBodyPath(ctx); ctx.fill();
    ctx.restore();
    let g = ctx.createLinearGradient(14, 0, 186, 0);
    g.addColorStop(0, "#34363b"); g.addColorStop(.12, "#17181b"); g.addColorStop(.6, "#0c0d0f"); g.addColorStop(.92, "#141518"); g.addColorStop(1, "#2a2c30");
    ctx.fillStyle = g; remoteBodyPath(ctx); ctx.fill();
    // Glanz
    ctx.save(); remoteBodyPath(ctx); ctx.clip();
    g = ctx.createLinearGradient(0, 0, 0, 140);
    g.addColorStop(0, "rgba(255,255,255,.13)"); g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, 200, 140);
    ctx.fillStyle = "rgba(255,255,255,.06)"; ctx.fillRect(20, 60, 6, 250);
    ctx.restore();
    ctx.strokeStyle = "rgba(255,255,255,.14)"; ctx.lineWidth = 1.6; remoteBodyPath(ctx); ctx.stroke();
    // LED
    ctx.fillStyle = "#2a0b0b"; ctx.beginPath(); ctx.ellipse(100, 42, 6, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,120,120,.35)"; ctx.beginPath(); ctx.ellipse(98.5, 41, 2.2, 1.4, 0, 0, Math.PI * 2); ctx.fill();
    // Tasten
    for (const name of ["A", "B", "C", "D"]) {
      const k = REM.keys[name], on = active.has(name);
      if (k.frame) {
        const f = k.frame;
        ctx.fillStyle = "#040405"; rrect(ctx, f[0], f[1], f[2], f[3], f[4]); ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,.08)"; ctx.lineWidth = 1; rrect(ctx, f[0], f[1], f[2], f[3], f[4]); ctx.stroke();
      }
      g = ctx.createLinearGradient(0, k.y, 0, k.y + k.h);
      if (k.red) { g.addColorStop(0, on ? "#ff5a5f" : "#e0353b"); g.addColorStop(1, on ? "#c32128" : "#a3161c"); }
      else { g.addColorStop(0, on ? "#26445e" : "#2b2c30"); g.addColorStop(1, on ? "#16293a" : "#111215"); }
      ctx.fillStyle = g; rrect(ctx, k.x, k.y, k.w, k.h, k.r); ctx.fill();
      ctx.strokeStyle = k.red ? "rgba(255,200,200,.35)" : "rgba(255,255,255,.14)"; ctx.lineWidth = 1.2;
      rrect(ctx, k.x + .6, k.y + .6, k.w - 1.2, k.h - 1.2, k.r); ctx.stroke();
      ctx.fillStyle = "#ffffff"; ctx.font = `600 ${k.red ? 24 : 26}px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(name, k.x + k.w / 2, k.y + k.h / 2 + 1);
      if (on) glowRing(ctx, k.x - 7, k.y - 7, k.w + 14, k.h + 14, (Array.isArray(k.r) ? Math.max(...k.r) : k.r) + 6, s);
    }
    ctx.restore();
  }

  window.Geraete = { drawBox, drawRemote, BOX, REM, rrect };
})();
