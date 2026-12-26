// Os desenhos dos guerreiros, armas, escudos e itens (cenario/arte.webp, uma folha só). Sem a imagem, valem os desenhos feitos em código.
// Cada peça: [x, y, largura, altura na folha, ponto de apoio x, y, tamanho no jogo de cada ponto]
const FOLHA = {
  'corpo-5': [4, 4, 771, 820, 526.8, 917.2, 0.2448], 'espectro-a': [781, 4, 564, 584, 316.9, 617.6, 0.3101], 'espectro-b': [1351, 4, 643, 584, 316.9, 617.6, 0.3101],
  'mago-0': [4, 830, 407, 583, 240.3, 575.7, 0.3721], 'mago-1': [417, 830, 405, 583, 239.4, 575.7, 0.3721], 'mago-2': [828, 830, 405, 583, 239.4, 575.7, 0.3721],
  'mago-3': [1239, 830, 406, 583, 239.4, 575.7, 0.3721], 'gargula-a': [4, 1419, 622, 553, 333.7, 630.6, 0.3101], 'gargula-b': [632, 1419, 677, 552, 332.9, 630.6, 0.3101],
  'torre-1': [1315, 1419, 325, 534, 162, 526, 0.44], 'torre-0': [1646, 1419, 325, 533, 162, 526, 0.44], 'torre-2': [4, 1978, 327, 529, 164, 521, 0.44],
  'torre-3': [337, 1978, 367, 521, 173, 513, 0.44], 'princesa-0': [710, 1978, 288, 521, 140.9, 513.2, 0.3578], 'princesa-1': [1004, 1978, 328, 517, 180.3, 509.8, 0.3578],
  'fera-q10': [1338, 1978, 435, 463, 227, 459, 0.5], 'fera-q7': [4, 2513, 396, 452, 196, 450, 0.5], 'fera-q11': [406, 2513, 425, 439, 232, 433, 0.5],
  'fera-q8': [837, 2513, 466, 410, 205, 407, 0.5], 'bau': [1309, 2513, 373, 410, 186.5, 397.6, 0.3876], 'corpo-3': [4, 2971, 323, 407, 229.3, 448.6, 0.4651],
  'corpo-1': [333, 2971, 342, 406, 246.5, 446.2, 0.4651], 'fera-q6': [681, 2971, 485, 402, 250, 400, 0.5], 'corpo-0': [1172, 2971, 330, 392, 216.9, 438.4, 0.4651],
  'corpo-2': [1508, 2971, 325, 390, 222.3, 440.8, 0.4651], 'fera-q3': [4, 3384, 482, 390, 235, 389, 0.5], 'fera-q1': [492, 3384, 465, 390, 226, 389, 0.5],
  'fera-q2': [963, 3384, 307, 390, 128, 388, 0.5], 'fera-q9': [1276, 3384, 451, 350, 183, 347, 0.5], 'arco': [1733, 3384, 119, 323, 96.0, 161.8, 0.4651],
  'fera-q5': [4, 3780, 489, 308, 246, 333, 0.5], 'fera-q12': [499, 3780, 487, 302, 247, 323, 0.5], 'fera-q4': [992, 3780, 477, 300, 232, 297, 0.5],
  'arq-corpo-2': [1475, 3780, 199, 294, 99, 328, 0.51], 'arq-corpo-0': [1680, 3780, 199, 293, 100, 328, 0.51], 'lan-corpo-2': [4, 4094, 184, 293, 92, 328, 0.51],
  'lan-corpo-0': [194, 4094, 184, 292, 93, 328, 0.51], 'arq-corpo-1': [384, 4094, 199, 292, 100, 328, 0.51], 'lan-corpo-3': [589, 4094, 183, 292, 92, 328, 0.51],
  'arq-corpo-3': [778, 4094, 199, 292, 100, 328, 0.51], 'lan-corpo-1': [983, 4094, 184, 291, 93, 328, 0.51], 'cat-base': [1173, 4094, 393, 277, 187.7, 260.5, 0.3876],
  'bandeira': [1572, 4094, 243, 271, 28.2, 270.9, 0.4651], 'perna-e-5': [4, 4393, 314, 242, 319.8, 230.6, 0.2448], 'perna-d-5': [324, 4393, 244, 233, -74.9, 225.5, 0.2448],
  'forca': [574, 4393, 216, 224, 108.2, 111.8, 0.4651], 'critico': [796, 4393, 221, 224, 110.5, 111.8, 0.4651], 'raio': [1023, 4393, 175, 224, 87.3, 111.8, 0.4651],
  'explosao': [1204, 4393, 221, 224, 110.6, 111.8, 0.4651], 'gigante': [1431, 4393, 217, 224, 108.6, 111.8, 0.4651], 'escudo': [1654, 4393, 190, 224, 95.2, 111.8, 0.4651],
  'furia': [4, 4641, 198, 224, 99.0, 111.8, 0.4651], 'armadura': [208, 4641, 224, 221, 111.8, 110.6, 0.4651], 'espinhos': [438, 4641, 224, 218, 111.8, 109.0, 0.4651],
  'escudo-0': [668, 4641, 180, 216, 90.0, 99.4, 0.4907], 'escudo-1': [854, 4641, 180, 209, 90.0, 96.1, 0.5072], 'vida': [1040, 4641, 224, 206, 111.8, 103.2, 0.4651],
  'esc-corpo-0': [1270, 4641, 153, 202, 93.1, 241.8, 0.4651], 'esc-corpo-1': [1429, 4641, 153, 202, 93.5, 241.8, 0.4651], 'esc-corpo-2': [1588, 4641, 153, 202, 93.5, 241.8, 0.4651],
  'esc-corpo-3': [1747, 4641, 153, 202, 93.5, 241.8, 0.4651], 'escudo-5': [4, 4871, 179, 201, 89.5, 92.5, 0.5274], 'escudo-2': [189, 4871, 180, 196, 90.0, 90.2, 0.5408],
  'escudo-3': [375, 4871, 179, 191, 89.5, 87.9, 0.555], 'cat-braco': [560, 4871, 252, 191, 238.4, 166.0, 0.3876], 'ruina': [818, 4871, 403, 183, 201, 175, 0.44],
  'rapidez': [1227, 4871, 224, 182, 111.8, 90.9, 0.4651], 'botas': [1457, 4871, 224, 169, 111.8, 84.4, 0.4651], 'faixa-3': [1687, 4871, 230, 151, 141, 264, 0.44],
  'moeda': [4, 5078, 131, 135, 65.3, 67.2, 0.2907], 'faixa-0': [141, 5078, 253, 127, 126, 267, 0.44], 'faixa-1': [400, 5078, 253, 127, 125, 267, 0.44],
  'arma-5': [659, 5078, 398, 126, 67.1, 60.0, 0.4651], 'faixa-2': [1063, 5078, 256, 126, 128, 267, 0.44], 'arma-0': [1325, 5078, 301, 124, 45.3, 47.6, 0.4651],
  'arma-3': [1632, 5078, 336, 107, 38.7, 52.8, 0.4651], 'espectro-pe-e': [4, 5219, 114, 101, 185.4, 95.1, 0.3101], 'espectro-pe-d': [124, 5219, 119, 100, -66.9, 95.1, 0.3101],
  'perna-e-3': [249, 5219, 135, 94, 131.8, 91.3, 0.4651], 'gargula-pe-e': [390, 5219, 184, 94, 221.4, 108.2, 0.3101], 'perna-e-2': [580, 5219, 131, 93, 127.9, 91.3, 0.4651],
  'perna-e-0': [717, 5219, 128, 93, 124.8, 91.3, 0.4651], 'perna-e-1': [851, 5219, 138, 93, 135.0, 91.3, 0.4651], 'gargula-pe-d': [995, 5219, 200, 92, -21.0, 108.2, 0.3101],
  'perna-d-2': [1201, 5219, 104, 91, -25.0, 91.3, 0.4651], 'perna-d-0': [1311, 5219, 105, 90, -28.1, 91.3, 0.4651], 'perna-d-3': [1422, 5219, 107, 90, -28.1, 91.3, 0.4651],
  'cat-pedra': [1535, 5219, 107, 90, 54.2, 44.4, 0.2907], 'perna-d-1': [1648, 5219, 105, 89, -28.1, 91.3, 0.4651], 'arma-2': [4, 5326, 314, 85, 43.3, 48.5, 0.4651],
  'arma-1': [324, 5326, 333, 80, 55.3, 40.1, 0.4651], 'cajado-0': [663, 5326, 363, 78, 130.9, 39.0, 0.4651], 'cajado-1': [1032, 5326, 363, 78, 130.9, 39.0, 0.4651],
  'cajado-2': [1401, 5326, 363, 78, 130.9, 39.0, 0.4651], 'cajado-3': [4, 5417, 363, 78, 130.9, 38.7, 0.4651], 'mao-5': [373, 5417, 94, 74, 64.1, 35.9, 0.4651],
  'lan-perna-d-0': [473, 5417, 92, 69, -12, 65, 0.51], 'arq-perna-e-0': [571, 5417, 89, 69, 105, 64, 0.51], 'arq-perna-d-0': [666, 5417, 92, 69, -12, 65, 0.51],
  'lan-perna-d-1': [764, 5417, 92, 69, -12, 65, 0.51], 'arq-perna-d-1': [862, 5417, 92, 69, -12, 65, 0.51], 'lan-perna-d-2': [960, 5417, 93, 69, -12, 65, 0.51],
  'arq-perna-d-2': [1059, 5417, 93, 69, -12, 65, 0.51], 'lan-perna-d-3': [1158, 5417, 92, 69, -12, 65, 0.51], 'arq-perna-d-3': [1256, 5417, 93, 69, -11, 65, 0.51],
  'lan-perna-e-0': [1355, 5417, 89, 68, 105, 64, 0.51], 'lan-perna-e-1': [1450, 5417, 89, 68, 105, 64, 0.51], 'arq-perna-e-1': [1545, 5417, 89, 68, 105, 64, 0.51],
  'lan-perna-e-2': [1640, 5417, 88, 68, 104, 64, 0.51], 'arq-perna-e-2': [1734, 5417, 88, 68, 104, 64, 0.51], 'lan-perna-e-3': [1828, 5417, 89, 68, 105, 64, 0.51],
  'arq-perna-e-3': [4, 5501, 89, 68, 105, 64, 0.51], 'mao-2': [99, 5501, 82, 62, 55.5, 30.2, 0.4651], 'mao-0': [187, 5501, 82, 62, 55.5, 30.2, 0.4651],
  'mao-1': [275, 5501, 81, 62, 54.8, 30.2, 0.4651], 'mao-3': [362, 5501, 81, 62, 55.1, 30.2, 0.4651], 'esc-perna-d-0': [449, 5501, 57, 56, -1.6, 53.9, 0.4651],
  'esc-perna-d-1': [512, 5501, 56, 56, -1.6, 53.9, 0.4651], 'esc-perna-d-2': [574, 5501, 56, 56, -1.6, 53.9, 0.4651], 'esc-perna-d-3': [636, 5501, 56, 56, -1.6, 53.9, 0.4651],
  'esc-perna-e-0': [698, 5501, 56, 55, 58.0, 52.3, 0.4651], 'esc-perna-e-1': [760, 5501, 56, 55, 58.4, 52.3, 0.4651], 'esc-perna-e-2': [822, 5501, 56, 55, 58.4, 52.3, 0.4651],
  'esc-perna-e-3': [884, 5501, 56, 55, 58.4, 52.3, 0.4651], 'lanca': [946, 5501, 400, 40, 101.2, 20.2, 0.4651],
};
let niveis = null, gelo = null;
export function usarArte(imagem) { // guarda também a folha na metade e em um quarto: reduzir demais de uma vez deixa o desenho serrilhado
  gelo = new Map(); if (!imagem) { niveis = null; return; } niveis = [imagem]; for (let i = 1; i < 3; i++) { const a = niveis[i - 1], c = new OffscreenCanvas(Math.ceil(imagem.width / 2 ** i), Math.ceil(imagem.height / 2 ** i)), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(a, 0, 0, a.width, a.height, 0, 0, imagem.width / 2 ** i, imagem.height / 2 ** i); niveis.push(c); }
}
export const temArte = (n) => !!niveis && n in FOLHA;
function congelada(n, q) { // a mesma peça azulada, para o escudo de aço
  const nome = n + q; if (gelo.has(nome)) return gelo.get(nome); const [x, y, w, h] = FOLHA[n], d = 2 ** q, c = new OffscreenCanvas(Math.ceil(w / d), Math.ceil(h / d)), g = c.getContext('2d');
  g.drawImage(niveis[q], x / d, y / d, w / d, h / d, 0, 0, w / d, h / d); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(150,232,255,.5)'; g.fillRect(0, 0, w, h); gelo.set(nome, c); return c;
}
export function peca(g, n, k = 1, aco = false) { // com o ponto de apoio na origem
  const [x, y, w, h, ox, oy, e] = FOLHA[n], s = e * k, m = g.getTransform(), tela = s * Math.hypot(m.a, m.b), q = tela < 0.3 ? 2 : tela < 0.6 ? 1 : 0, d = 2 ** q; g.imageSmoothingQuality = 'high';
  if (aco) g.drawImage(congelada(n, q), 0, 0, w / d, h / d, -ox * s, -oy * s, w * s, h * s); else g.drawImage(niveis[q], x / d, y / d, w / d, h / d, -ox * s, -oy * s, w * s, h * s);
}
export function guerreiro(g, team, run, tipo = '') { // de pé, origem nos pés: as pernas andam por trás da roupa. tipo: '' guerreiro, 'esc-' escudeiro, 'lan-' lanceiro, 'arq-' arqueiro
  const s = Math.sin(run), c = Math.cos(run), alto = tipo === 'esc-' ? 9 : 15, perna = (n, k, d) => { g.save(); g.translate(d * 3, -Math.max(0, k) * alto); peca(g, tipo + n + team); g.restore(); };
  perna('perna-e-', s, s ? c : 0); perna('perna-d-', -s, s ? -c : 0); g.save(); g.translate(0, s ? -Math.abs(s) * 2.5 : 0); peca(g, tipo + 'corpo-' + team); g.restore();
}
export function demonio(g, tipo, pose, k) { // olha para a direita. pose 'anda': k 0 a 7; 'atk' arma o golpe e 'hit' acerta: k 0 a 3
  const s = pose === 'anda' ? Math.sin((k / 8) * Math.PI * 2) : 0, pe = (n, u) => { g.save(); g.translate(0, -Math.max(0, u) * 13); peca(g, `${tipo}-pe-${n}`); g.restore(); };
  g.save(); if (pose === 'anda') { pe('e', s); pe('d', -s); g.translate(0, -Math.abs(s) * 4); g.rotate(s * 0.02); } else if (pose === 'atk') { g.translate(-k * 3, 0); g.rotate(-0.035 * k); } else { g.translate(4 + k * 4, 0); g.rotate(0.06 + k * 0.045); }
  if (pose !== 'anda') { pe('e', 0); pe('d', 0); } // no golpe, o corpo inteiro se inclina
  peca(g, `${tipo}-${(pose === 'atk' && k > 0) || (pose === 'hit' && k < 2) ? 'b' : 'a'}`); g.restore();
}
export function faixa(g, n, cor) { // o pano branco da torre, tingido com a cor do time
  const [x, y, w, h, ox, oy, e] = FOLHA[n], c = new OffscreenCanvas(Math.ceil(w), Math.ceil(h)), t = c.getContext('2d'), poe = () => t.drawImage(niveis[0], x, y, w, h, 0, 0, w, h);
  poe(); t.globalCompositeOperation = 'multiply'; t.fillStyle = cor; t.fillRect(0, 0, w, h); t.globalCompositeOperation = 'destination-in'; poe(); g.imageSmoothingQuality = 'high'; g.drawImage(c, -ox * e, -oy * e, w * e, h * e);
}
export function mao(g, team, giro) { g.save(); g.rotate(Math.max(-1.1, Math.min(1.1, (giro + 1) * 0.55)) - giro); peca(g, 'mao-' + team); g.restore(); } // o punho acompanha a arma só até certo ponto, senão o braço viria da frente
