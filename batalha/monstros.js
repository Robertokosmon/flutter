// Desenho dos três demônios. Origem: pés. Pose = { m: balanço do passo -1..1, atk: braço erguido 0..1, hit: golpe 0..1 }.
// É detalhado demais para redesenhar a cada frame: o draw.js guarda cada pose pronta e só carimba.
const INK = '#0b090e', TAU = Math.PI * 2, lerp = (a, b, t) => a + (b - a) * t;
export class Arte {
  constructor(g, halo) { this.g = g; this.halo = halo; }
  // peça com contorno, degradê, luz na borda de cima e sombra na de baixo
  part(p, c, o = {}) {
    const g = this.g, d = typeof p === 'string' ? new Path2D(p) : p, l = o.l ?? 1; g.lineJoin = 'round'; g.lineCap = 'round';
    if (o.lw !== 0) { g.strokeStyle = INK; g.lineWidth = o.lw ?? 6; g.stroke(d); }
    const y0 = o.y0 ?? -150, y1 = o.y1 ?? 0, gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, c[0]); gr.addColorStop(1, c[1]); g.fillStyle = gr; g.fill(d);
    g.save(); g.clip(d); g.save(); g.translate(-3.5 * l, -4); g.strokeStyle = o.sh ?? 'rgba(0,0,0,.34)'; g.lineWidth = o.sw ?? 9; g.stroke(d); g.restore();
    g.translate(1.6 * l, 2); g.strokeStyle = o.hi ?? 'rgba(214,206,232,.42)'; g.lineWidth = 2.6; g.stroke(d); g.restore();
  }
  lines(d, c, w) { const g = this.g; g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(new Path2D(d)); }
  cap(x1, y1, r1, x2, y2, r2) { const a = Math.atan2(y2 - y1, x2 - x1), p = new Path2D(); p.arc(x1, y1, r1, a + Math.PI / 2, a - Math.PI / 2); p.arc(x2, y2, r2, a - Math.PI / 2, a + Math.PI / 2); p.closePath(); return p; }
  mirror(f) { for (const l of [-1, 1]) { this.g.save(); this.g.scale(l, 1); f(l); this.g.restore(); } }
  claw(x, y, a, len, w, l = 1) { const g = this.g; g.save(); g.translate(x, y); g.rotate(a); this.part(`M0 ${-w} Q${len * 0.6} ${-w * 1.1} ${len} ${w * 0.9} Q${len * 0.5} ${w * 0.9} 0 ${w} Z`, ['#f6efdf', '#a89c86'], { lw: 4, y0: -w, y1: w, sw: 3, l, hi: 'rgba(255,255,255,.8)' }); g.restore(); }
  hand(x, y, a, C, k = 1, o = {}) { // palma, dedos e garras curvas
    const g = this.g, n = o.n ?? 4, L = o.len ?? 25, F = o.f ?? 11; g.save(); g.translate(x, y); g.rotate(a); g.scale(k, k * (o.flip ?? 1));
    this.part(this.cap(1, 7, 5, 9, 15, 4), C, { y0: -10, y1: 16, lw: 5 }); this.claw(10, 16, 0.75, L * 0.7, 4.5);
    for (let i = n - 1; i >= 0; i--) { const t = (i / (n - 1)) * 2 - 1, b = t * 0.5, x1 = 6 + Math.cos(b) * 5, y1 = t * 9; const x2 = x1 + Math.cos(b) * F, y2 = y1 + Math.sin(b) * F; this.claw(x2, y2, b + 0.12, L, 4.6); this.part(this.cap(x1, y1, 5.6, x2, y2, 5), C, { y0: -14, y1: 14, lw: 5 }); }
    this.part(this.cap(-2, 0, 11, 5, 0, 12), C, { y0: -12, y1: 12, lw: 5 }); g.restore();
  }
  eye(x, y, d, r = 22) { this.halo(x, y, r * 0.9, 0.42); this.part(d, ['#ff5a3c', '#e00a1c'], { lw: 4.5, sw: 2, y0: y - 6, y1: y + 6, hi: 'rgba(255,220,190,.9)' }); this.g.fillStyle = '#fff3d6'; this.g.beginPath(); this.g.arc(x, y, 1.9, 0, TAU); this.g.fill(); }
  teeth(list) { for (const [x, y, w, h] of list) this.part(`M${x - w} ${y} L${x + w} ${y} L${x + w * 0.1} ${y + h} Z`, ['#fffaf0', '#cfc3ab'], { lw: 2.5, sw: 1.5, y0: y, y1: y + h }); }

  // 1. GÁRGULA: asas de morcego, chifres de carneiro, músculos e rachaduras em brasa
  gargula({ m = 0, atk = 0, hit = 0 } = {}) {
    const g = this.g, C = ['#77718a', '#3a3547'], D = ['#5a5469', '#292533'], M = ['#4b2f3c', '#1f141c'];
    const bat = m * 0.06 - atk * 0.12;
    this.mirror((l) => { g.save(); g.translate(20, -98); g.rotate(-bat); g.translate(-20, 98);
      this.part('M18 -96 Q40 -132 62 -172 Q100 -168 132 -128 Q112 -122 110 -92 Q96 -104 86 -72 Q72 -88 58 -56 Q46 -72 24 -62 Z', M, { l, y0: -170, y1: -56, hi: 'rgba(255,150,150,.28)' });
      this.lines('M62 -170 Q92 -140 110 -94 M62 -170 Q76 -124 86 -74 M62 -170 Q60 -112 58 -58', 'rgba(8,5,8,.55)', 4); this.lines('M62 -169 Q93 -140 110 -96', 'rgba(255,170,170,.2)', 1.5);
      this.part('M14 -92 Q38 -132 57 -176 L68 -172 Q92 -160 132 -128 Q96 -150 66 -160 Q48 -122 26 -84 Z', D, { l, y0: -175, y1: -84 }); this.claw(62, -172, -1.35, 21, 5, l); g.restore(); });
    this.part('M8 -34 Q46 -18 66 -34 Q80 -46 70 -60 L86 -66 L80 -44 Q70 -10 28 -16 Q10 -18 2 -28 Z', D, { y0: -66, y1: -10 }); // cauda
    this.mirror((l) => { const p = Math.max(0, m * l) * 9; g.save(); g.translate(0, -p); this.part(this.cap(24, -18, 8, 21, -6, 8), D, { l, y0: -30, y1: 0 }); for (const [x, a] of [[13, 2.1], [22, 1.5], [31, 0.95]]) this.claw(x, -5, a, 13, 4.5, l); this.part('M10 -7 Q22 -17 35 -7 Q34 1 22 1 Q11 1 10 -7 Z', D, { l, y0: -16, y1: 2, lw: 5 }); this.part('M4 -48 Q30 -56 34 -34 Q34 -20 22 -14 Q12 -22 5 -32 Z', C, { l, y0: -56, y1: -12 }); g.restore(); });
    const arm = (l) => { const on = l === 1, u = on ? atk : 0, h = on ? hit : 0, ex = lerp(lerp(58, 62, u), 50, h), ey = lerp(lerp(-68, -116, u), -72, h), hx = lerp(lerp(60 + m * 3, 74, u), 34, h), hy = lerp(lerp(-34 + m * 5 * l, -154, u), -22, h);
      const a = Math.atan2(hy - ey, hx - ex); this.part(this.cap(36, -94, 14, ex, ey, 11), C, { l, y0: -108, y1: -56 }); this.part(this.cap(ex, ey, 12.5, hx, hy, 8.5), C, { l, y0: ey - 12, y1: hy + 12 }); this.part(`M${ex + 4} ${ey - 9} L${ex + 23} ${ey - 13} L${ex + 9} ${ey + 5} Z`, ['#a79c88', '#5d5347'], { l, lw: 5, y0: ey - 12, y1: ey + 6, sw: 4 }); this.hand(hx, hy, a, C, 0.95); this.part(this.cap(35, -97, 16, 39, -92, 15), C, { l, y0: -112, y1: -76 }); };
    g.save(); g.scale(-1, 1); arm(-1); g.restore();
    this.part('M-38 -104 Q0 -120 38 -104 Q44 -78 26 -56 Q28 -40 14 -34 Q0 -30 -14 -34 Q-28 -40 -26 -56 Q-44 -78 -38 -104 Z', C, { y0: -114, y1: -32 });
    this.lines('M0 -102 L0 -44 M-30 -84 Q-15 -72 -2 -82 M30 -84 Q15 -72 2 -82 M-15 -66 Q-7 -62 -2 -66 M15 -66 Q7 -62 2 -66 M-14 -54 Q-7 -50 -2 -54 M14 -54 Q7 -50 2 -54', 'rgba(14,10,18,.6)', 3.4);
    this.halo(-10, -88, 26, 0.55); this.lines('M-19 -101 L-12 -94 L-15 -87 L-6 -79 L-9 -72 M-12 -94 L-5 -92', '#ff3a1e', 3.2); this.lines('M-19 -101 L-12 -94 L-15 -87 L-6 -79', '#ffc27a', 1.2); this.lines('M22 -70 L17 -63 L20 -57', '#ff3a1e', 2.4);
    arm(1);
    this.mirror((l) => { this.part('M12 -150 Q24 -184 52 -176 Q78 -164 68 -136 Q60 -120 46 -126 Q58 -134 55 -148 Q48 -164 32 -154 Q24 -146 22 -138 Z', ['#a3977f', '#4d443a'], { l, y0: -180, y1: -122 }); this.lines('M28 -170 L33 -156 M41 -177 L43 -161 M55 -174 L51 -159 M67 -162 L56 -153 M70 -146 L57 -145 M64 -131 L56 -138', 'rgba(20,14,10,.6)', 2.8); this.part('M26 -134 L50 -132 L30 -116 Z', D, { l, y0: -136, y1: -116, lw: 5 }); });
    this.part('M-30 -138 Q-26 -160 0 -160 Q26 -160 30 -138 Q32 -122 20 -114 Q16 -100 0 -98 Q-16 -100 -20 -114 Q-32 -122 -30 -138 Z', C, { y0: -160, y1: -98 });
    this.part('M-17 -117 Q0 -124 17 -117 Q14 -102 0 -101 Q-14 -102 -17 -117 Z', ['#2a0a10', '#120307'], { lw: 3, y0: -120, y1: -100, hi: 'rgba(0,0,0,0)' }); this.teeth([[-11, -117, 3.4, 11], [-4, -118, 2.4, 6], [4, -118, 2.4, 6], [11, -117, 3.4, 11]]);
    this.part('M-8 -128 Q0 -134 8 -128 L5 -121 Q0 -118 -5 -121 Z', D, { lw: 3, y0: -132, y1: -118, sw: 3 }); this.mirror(() => this.eye(14, -134, 'M5 -130 L25 -141 Q24 -128 9 -127 Z'));
    this.part('M-28 -146 Q-16 -146 0 -132 Q16 -146 28 -146 Q22 -155 0 -153 Q-22 -155 -28 -146 Z', C, { lw: 4, y0: -156, y1: -132, sw: 3 }); this.lines('M-5 -148 L0 -141 L5 -148', 'rgba(14,10,18,.6)', 2.6);
  }

  // 2. ESPECTRO: caveira chifruda flutuando num manto rasgado, braços de osso compridos
  espectro({ m = 0, atk = 0, hit = 0 } = {}) {
    const g = this.g, B = ['#a7a1b3', '#565063'], K = ['#3e3949', '#141119'], K2 = ['#2a2633', '#0d0b11']; g.save(); g.translate(0, -8 + m * 4);
    this.halo(0, -26, 60, 0.35);
    this.part(`M-30 -112 Q-58 -66 -54 -${22 - m * 4} L-44 -34 L-38 -${6 + m * 4} L-26 -28 L-16 ${3 - m * 3} L-4 -24 L8 ${5 + m * 3} L18 -26 L30 -${4 - m * 3} L38 -32 L52 -${16 + m * 4} Q58 -66 30 -112 Z`, K2, { y0: -112, y1: 0 });
    const arm = (l) => { const on = l === 1, u = on ? atk : 0, h = on ? hit : 0, ex = lerp(lerp(66, 72, u), 58, h), ey = lerp(lerp(-78, -122, u), -74, h), hx = lerp(lerp(66 - m * 3, 76, u), 30, h), hy = lerp(lerp(-36 + m * 4 * l, -164, u), -20, h), a = Math.atan2(hy - ey, hx - ex);
      this.part(this.cap(32, -102, 7, ex, ey, 5), B, { l, y0: -108, y1: -70, lw: 5 }); this.part(this.cap(ex + 3, ey, 4.4, hx + 3, hy, 3.6), B, { l, y0: ey, y1: hy, lw: 5, sw: 4 }); this.part(this.cap(ex - 4, ey, 4, hx - 3, hy, 3.4), B, { l, y0: ey, y1: hy, lw: 5, sw: 4 }); this.part(this.cap(ex - 2, ey, 7.5, ex + 2, ey, 7.5), B, { l, y0: ey - 8, y1: ey + 8, lw: 5 });
      this.hand(hx, hy, a, B, 0.95, { f: 17, len: 31, n: 4 }); this.part(`M18 -116 Q46 -118 ${lerp(56, 60, u)} ${lerp(-84, -106, u)} L${lerp(48, 52, u)} ${lerp(-86, -98, u)} L${lerp(47, 50, u)} ${lerp(-68, -84, u)} L38 -80 L32 -62 L22 -80 Z`, K, { l, y0: -118, y1: -64 }); };
    g.save(); g.scale(-1, 1); arm(-1); g.restore();
    this.part('M-26 -110 Q0 -122 26 -110 Q24 -80 16 -52 Q0 -42 -16 -52 Q-24 -80 -26 -110 Z', ['#1c0a10', '#0c0508'], { lw: 4, y0: -114, y1: -46, hi: 'rgba(255,60,40,.15)' }); this.halo(0, -84, 34, 0.75);
    this.part(this.cap(0, -106, 4, 0, -52, 3.4), B, { lw: 4, y0: -108, y1: -50, sw: 3 }); this.mirror((l) => { for (const [y, w] of [[-101, 20], [-90, 20], [-79, 18], [-68, 14]]) { this.lines(`M2 ${y} Q${w} ${y - 5} ${w} ${y + 8} Q${w - 3} ${y + 12} ${w - 8} ${y + 11}`, INK, 7.5); this.lines(`M2 ${y} Q${w} ${y - 5} ${w} ${y + 8} Q${w - 3} ${y + 12} ${w - 8} ${y + 11}`, '#8f899c', 4); } });
    this.mirror((l) => { this.part('M8 -122 Q36 -120 36 -96 Q34 -70 42 -40 L34 -50 L32 -30 L24 -48 Q20 -78 24 -98 Q20 -110 6 -112 Z', K, { l, y0: -122, y1: -34 }); this.lines('M31 -98 Q28 -74 32 -50', 'rgba(170,160,190,.22)', 2.4); }); arm(1);
    this.part('M-30 -116 Q0 -104 30 -116 Q34 -128 24 -130 L-24 -130 Q-34 -128 -30 -116 Z', K, { y0: -130, y1: -106 }); this.part('M-6 -112 L6 -112 L8 -102 L0 -94 L-8 -102 Z', ['#c9b06a', '#6b5320'], { lw: 4, y0: -112, y1: -94, sw: 3 }); this.g.fillStyle = '#ff2a1e'; g.beginPath(); g.arc(0, -104, 3, 0, TAU); g.fill();
    this.mirror((l) => { this.part('M12 -164 Q18 -190 44 -196 Q42 -204 54 -222 Q62 -200 56 -188 Q46 -176 34 -170 Q28 -164 26 -154 Z', ['#8a8171', '#332c27'], { l, y0: -222, y1: -154 }); this.lines('M22 -178 L30 -168 M33 -188 L40 -176 M44 -196 L54 -190 M49 -208 L58 -204', 'rgba(15,10,8,.6)', 2.6); });
    this.part('M-29 -150 Q-30 -178 0 -178 Q30 -178 29 -150 Q29 -140 20 -136 L17 -122 Q0 -114 -17 -122 L-20 -136 Q-29 -140 -29 -150 Z', B, { y0: -178, y1: -118 });
    this.mirror((l) => { this.part('M4 -148 Q8 -160 22 -159 Q27 -148 20 -141 Q9 -139 4 -148 Z', ['#16060a', '#050203'], { lw: 3, y0: -160, y1: -140, hi: 'rgba(0,0,0,0)' }); this.halo(14, -149, 17, 0.7); this.g.fillStyle = '#ff2a1e'; g.beginPath(); g.arc(13, -149, 5, 0, TAU); g.fill(); this.g.fillStyle = '#ffe9c9'; g.beginPath(); g.arc(13, -150, 2, 0, TAU); g.fill(); });
    this.part('M0 -143 L5 -134 L0 -136 L-5 -134 Z', ['#16060a', '#050203'], { lw: 2, y0: -143, y1: -133, hi: 'rgba(0,0,0,0)' }); this.part('M-15 -130 Q0 -126 15 -130 L13 -121 Q0 -115 -13 -121 Z', ['#16060a', '#050203'], { lw: 2.5, y0: -131, y1: -116, hi: 'rgba(0,0,0,0)' }); this.teeth([[-10, -130, 2.6, 8], [-5, -129, 2.2, 6], [0, -128.5, 2.2, 6], [5, -129, 2.2, 6], [10, -130, 2.6, 8]]);
    this.lines('M-14 -176 L-9 -168 L-13 -163 M20 -170 L15 -165', 'rgba(20,14,24,.65)', 2.4); this.lines('M5 -160 Q14 -167 25 -163 M-5 -160 Q-14 -167 -25 -163', INK, 4); g.restore();
  }

  // 3. FERA: corcunda enorme, quatro olhos, presas de javali, juba e correntes arrebentadas
  fera({ m = 0, atk = 0, hit = 0 } = {}) {
    const g = this.g, C = ['#6d6878', '#322e3c'], D = ['#514c5c', '#231f2a'], J = ['#37323f', '#100e14'];
    this.mirror((l) => { for (const [x, y, a, s] of [[12, -146, -1.35, 30], [34, -140, -1.0, 28], [53, -124, -0.65, 24]]) { g.save(); g.translate(x, y); g.rotate(a); this.part(`M-4 -8 Q${s * 0.6} -7 ${s} 2 Q${s * 0.5} 8 -4 8 Z`, ['#a79c88', '#4d443a'], { l, y0: -8, y1: 8, lw: 5, sw: 4 }); g.restore(); } });
    this.mirror((l) => { const p = Math.max(0, m * l) * 8; g.save(); g.translate(0, -p); for (const [x, a] of [[14, 2.2], [24, 1.55], [34, 0.9]]) this.claw(x, -5, a, 14, 5, l); this.part('M6 -40 Q32 -46 38 -26 Q42 -4 34 0 L12 0 Q6 -8 8 -20 Z', D, { l, y0: -44, y1: 0 }); this.lines('M18 -2 L18 -8 M27 -2 L27 -8', 'rgba(10,8,12,.6)', 3); g.restore(); });
    this.part('M-60 -112 Q-50 -146 0 -148 Q50 -146 60 -112 Q56 -70 36 -44 Q20 -24 0 -24 Q-20 -24 -36 -44 Q-56 -70 -60 -112 Z', C, { y0: -148, y1: -24 });
    this.part('M-26 -76 Q0 -66 26 -76 Q28 -46 14 -34 Q0 -28 -14 -34 Q-28 -46 -26 -76 Z', ['#8a8494', '#4a4555'], { lw: 3, y0: -76, y1: -30 }); this.lines('M-21 -62 Q0 -54 21 -62 M-19 -50 Q0 -43 19 -50 M-13 -40 Q0 -35 13 -40', 'rgba(14,10,18,.5)', 3);
    this.lines('M-44 -78 L-34 -70 M-46 -68 L-36 -60 M40 -86 L48 -72', 'rgba(210,140,140,.4)', 3);
    const arm = (l) => { const on = l === 1, u = on ? atk : 0, h = on ? hit : 0, ex = lerp(lerp(80, 84, u), 66, h), ey = lerp(lerp(-72, -122, u), -70, h), hx = lerp(lerp(74 + m * 2, 80, u), 36, h), hy = lerp(lerp(-30 + m * 4 * l, -172, u), -16, h), a = Math.atan2(hy - ey, hx - ex);
      this.part(this.cap(54, -110, 21, ex, ey, 15), C, { l, y0: -130, y1: -56 }); this.part(this.cap(ex, ey, 17, hx, hy, 15), C, { l, y0: Math.min(ey, hy) - 16, y1: Math.max(ey, hy) + 12 });
      const cx = lerp(ex, hx, 0.62), cy = lerp(ey, hy, 0.62); g.save(); g.translate(cx, cy); g.rotate(a); this.part('M-8 -20 L8 -19 L8 19 L-8 20 Z', ['#8b7a5c', '#3d3020'], { l, y0: -20, y1: 20, lw: 5 }); this.g.fillStyle = '#d8c79c'; for (const y of [-11, 0, 11]) { g.beginPath(); g.arc(0, y, 2.4, 0, TAU); g.fill(); } g.restore();
      for (let i = 0; i < 3; i++) { g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.ellipse(cx + 17 + i * 2 + m * 2, cy + 8 + i * 11, i % 2 ? 3 : 5, 6.5, 0, 0, TAU); g.stroke(); g.strokeStyle = '#a19883'; g.lineWidth = 3; g.stroke(); }
      this.hand(hx, hy, a, C, 1.3, { f: 9, len: 24 });
      this.part('M30 -138 Q62 -146 76 -116 Q80 -98 70 -88 L64 -98 L58 -86 L50 -98 L42 -88 Q30 -108 30 -138 Z', J, { l, y0: -142, y1: -86 }); this.lines('M44 -132 Q50 -118 50 -104 M58 -130 Q64 -116 63 -103', 'rgba(170,160,190,.22)', 2.4); };
    g.save(); g.scale(-1, 1); arm(-1); g.restore(); arm(1);
    this.part('M-44 -126 Q-52 -108 -44 -92 L-36 -98 L-32 -78 L-22 -88 L-14 -68 L-4 -82 L4 -66 L12 -82 L22 -68 L28 -88 L38 -80 L38 -98 L46 -92 Q52 -108 44 -126 Q24 -150 0 -150 Q-24 -150 -44 -126 Z', J, { y0: -150, y1: -68 });
    this.mirror((l) => { this.part('M22 -130 Q44 -136 56 -152 Q60 -168 50 -184 Q76 -172 76 -148 Q70 -122 32 -112 Z', ['#a89d87', '#3c332b'], { l, y0: -184, y1: -112 }); this.lines('M44 -136 L50 -121 M55 -146 L66 -133 M59 -159 L73 -153', 'rgba(15,10,8,.6)', 3); });
    this.part('M-34 -124 Q-30 -146 0 -146 Q30 -146 34 -124 Q36 -108 30 -98 Q28 -80 0 -78 Q-28 -80 -30 -98 Q-36 -108 -34 -124 Z', C, { y0: -146, y1: -78 });
    this.part('M-24 -100 Q0 -108 24 -100 Q22 -84 0 -83 Q-22 -84 -24 -100 Z', ['#2a0a10', '#120307'], { lw: 3, y0: -104, y1: -82, hi: 'rgba(0,0,0,0)' }); this.teeth([[-10, -102, 2.8, 8], [-3, -103, 2.4, 6], [4, -103, 2.4, 6], [11, -102, 2.8, 8]]);
    this.part('M-29 -94 Q0 -84 29 -94 Q28 -75 0 -73 Q-28 -75 -29 -94 Z', C, { y0: -94, y1: -73, lw: 5 }); this.mirror((l) => this.part('M14 -88 Q26 -88 25 -112 Q34 -98 28 -82 Q20 -78 14 -82 Z', ['#fff8ea', '#b5a88f'], { l, lw: 4, y0: -112, y1: -80, sw: 4 })); this.lines('M-6 -80 L-6 -84 M6 -80 L6 -84', 'rgba(14,10,18,.5)', 2.5);
    this.part('M-11 -112 Q0 -119 11 -112 Q12 -103 0 -103 Q-12 -103 -11 -112 Z', D, { lw: 4, y0: -118, y1: -102, sw: 4 }); this.g.fillStyle = INK; g.beginPath(); g.ellipse(-5, -108, 2.6, 2, 0, 0, TAU); g.ellipse(5, -108, 2.6, 2, 0, 0, TAU); g.fill(); g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.arc(0, -103, 6, 0.1, Math.PI - 0.1); g.stroke(); g.strokeStyle = '#d6b660'; g.lineWidth = 2.6; g.stroke();
    this.mirror(() => { this.eye(18, -119, 'M8 -116 L29 -126 Q29 -114 13 -112 Z', 24); this.eye(14, -132, 'M7 -130 L21 -137 Q21 -128 10 -127 Z', 16); }); this.part('M-31 -127 Q-16 -126 0 -115 Q16 -126 31 -127 L30 -132 Q14 -132 0 -122 Q-14 -132 -30 -132 Z', D, { lw: 3.5, y0: -134, y1: -114, sw: 2 });
  }
}
