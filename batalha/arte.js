// Os desenhos dos guerreiros, armas, escudos e itens (cenario/arte.webp, uma folha só). Sem a imagem, valem os desenhos feitos em código.
// Cada peça: [x, y, largura, altura na folha, ponto de apoio x, y, tamanho no jogo de cada ponto]
const FOLHA = {
  'corpo-5': [4, 4, 771, 820, 526.8, 917.2, 0.2448], 'mago-0': [781, 4, 407, 583, 240.3, 575.7, 0.3721], 'mago-1': [1194, 4, 405, 583, 239.4, 575.7, 0.3721],
  'mago-2': [4, 830, 405, 583, 239.4, 575.7, 0.3721], 'mago-3': [415, 830, 406, 583, 239.4, 575.7, 0.3721], 'torre-1': [827, 830, 325, 534, 162, 526, 0.44],
  'torre-0': [1158, 830, 325, 533, 162, 526, 0.44], 'torre-2': [1489, 830, 327, 529, 164, 521, 0.44], 'torre-3': [4, 1419, 367, 521, 173, 513, 0.44],
  'princesa-0': [377, 1419, 288, 521, 140.9, 513.2, 0.3578], 'princesa-1': [671, 1419, 328, 517, 180.3, 509.8, 0.3578], 'fera-q10': [1005, 1419, 435, 463, 227, 459, 0.5],
  'fera-q7': [1446, 1419, 396, 452, 196, 450, 0.5], 'fera-q11': [4, 1946, 425, 439, 232, 433, 0.5], 'fera-q8': [435, 1946, 466, 410, 205, 407, 0.5],
  'bau': [907, 1946, 373, 410, 186.5, 397.6, 0.3876], 'corpo-3': [1286, 1946, 323, 407, 229.3, 448.6, 0.4651], 'corpo-1': [1615, 1946, 342, 406, 246.5, 446.2, 0.4651],
  'fera-q6': [4, 2391, 485, 402, 250, 400, 0.5], 'corpo-0': [495, 2391, 330, 392, 216.9, 438.4, 0.4651], 'corpo-2': [831, 2391, 325, 390, 222.3, 440.8, 0.4651],
  'fera-q3': [1162, 2391, 482, 390, 235, 389, 0.5], 'fera-q1': [4, 2799, 465, 390, 226, 389, 0.5], 'fera-q2': [475, 2799, 307, 390, 128, 388, 0.5],
  'gargula-q10': [788, 2799, 357, 385, 192.0, 375.6, 0.5963], 'gargula-q7': [1151, 2799, 355, 381, 188.7, 374.0, 0.5963], 'gargula-q8': [1512, 2799, 419, 377, 195.4, 369.8, 0.5963],
  'gargula-q11': [4, 3195, 387, 376, 205.4, 367.3, 0.5963], 'gargula-q3': [397, 3195, 403, 365, 185.3, 359.7, 0.5963], 'espectro-q10': [806, 3195, 293, 364, 152.2, 360.6, 0.7047],
  'gargula-q1': [1105, 3195, 388, 358, 187.0, 353.8, 0.5963], 'gargula-q6': [1499, 3195, 392, 356, 201.2, 349.7, 0.5963], 'gargula-q2': [4, 3577, 304, 355, 143.4, 351.3, 0.5963],
  'espectro-q7': [314, 3577, 311, 355, 139.7, 350.4, 0.7047], 'fera-q9': [631, 3577, 451, 350, 183, 347, 0.5], 'espectro-q11': [1088, 3577, 315, 347, 166.2, 343.4, 0.7047],
  'gargula-q9': [1409, 3577, 403, 328, 182.0, 318.6, 0.5963], 'arco': [1818, 3577, 119, 323, 96.0, 161.8, 0.4651], 'espectro-q8': [4, 3938, 362, 318, 162.3, 313.7, 0.7047],
  'gargula-q5': [372, 3938, 439, 312, 226.4, 327.0, 0.5963], 'fera-q5': [817, 3938, 489, 308, 246, 333, 0.5], 'gargula-q4': [1312, 3938, 376, 308, 185.3, 296.8, 0.5963],
  'fera-q12': [4, 4262, 487, 302, 247, 323, 0.5], 'fera-q4': [497, 4262, 477, 300, 232, 297, 0.5], 'gargula-q12': [980, 4262, 434, 300, 217.2, 303.5, 0.5963],
  'espectro-q6': [1420, 4262, 354, 300, 172.5, 296.6, 0.7047], 'arq-corpo-2': [1780, 4262, 199, 294, 99, 328, 0.51], 'arq-corpo-0': [4, 4570, 199, 293, 100, 328, 0.51],
  'lan-corpo-2': [209, 4570, 184, 293, 92, 328, 0.51], 'lan-corpo-0': [399, 4570, 184, 292, 93, 328, 0.51], 'arq-corpo-1': [589, 4570, 199, 292, 100, 328, 0.51],
  'lan-corpo-3': [794, 4570, 183, 292, 92, 328, 0.51], 'arq-corpo-3': [983, 4570, 199, 292, 100, 328, 0.51], 'lan-corpo-1': [1188, 4570, 184, 291, 93, 328, 0.51],
  'espectro-q1': [1378, 4570, 321, 286, 161.6, 282.5, 0.7047], 'espectro-q2': [1705, 4570, 244, 278, 117.8, 273.2, 0.7047], 'cat-base': [4, 4869, 393, 277, 187.7, 260.5, 0.3876],
  'espectro-q9': [403, 4869, 361, 273, 147.5, 268.5, 0.7047], 'bandeira': [770, 4869, 243, 271, 28.2, 270.9, 0.4651], 'espectro-q3': [1019, 4869, 331, 249, 151, 253, 0.7398],
  'espectro-q12': [1356, 4869, 379, 247, 190.4, 248.2, 0.7047], 'perna-e-5': [4, 5152, 314, 242, 319.8, 230.6, 0.2448], 'perna-d-5': [324, 5152, 244, 233, -74.9, 225.5, 0.2448],
  'espectro-q5': [574, 5152, 379, 231, 187.3, 245.8, 0.7047], 'espectro-q4': [959, 5152, 322, 226, 160.8, 214.6, 0.7047], 'forca': [1287, 5152, 216, 224, 108.2, 111.8, 0.4651],
  'critico': [1509, 5152, 221, 224, 110.5, 111.8, 0.4651], 'raio': [1736, 5152, 175, 224, 87.3, 111.8, 0.4651], 'explosao': [4, 5400, 221, 224, 110.6, 111.8, 0.4651],
  'gigante': [231, 5400, 217, 224, 108.6, 111.8, 0.4651], 'escudo': [454, 5400, 190, 224, 95.2, 111.8, 0.4651], 'furia': [650, 5400, 198, 224, 99.0, 111.8, 0.4651],
  'armadura': [854, 5400, 224, 221, 111.8, 110.6, 0.4651], 'espinhos': [1084, 5400, 224, 218, 111.8, 109.0, 0.4651], 'escudo-0': [1314, 5400, 180, 216, 90.0, 99.4, 0.4907],
  'escudo-1': [1500, 5400, 180, 209, 90.0, 96.1, 0.5072], 'vida': [1686, 5400, 224, 206, 111.8, 103.2, 0.4651], 'esc-corpo-0': [4, 5630, 153, 202, 93.1, 241.8, 0.4651],
  'esc-corpo-1': [163, 5630, 153, 202, 93.5, 241.8, 0.4651], 'esc-corpo-2': [322, 5630, 153, 202, 93.5, 241.8, 0.4651], 'esc-corpo-3': [481, 5630, 153, 202, 93.5, 241.8, 0.4651],
  'escudo-5': [640, 5630, 179, 201, 89.5, 92.5, 0.5274], 'escudo-2': [825, 5630, 180, 196, 90.0, 90.2, 0.5408], 'escudo-3': [1011, 5630, 179, 191, 89.5, 87.9, 0.555],
  'cat-braco': [1196, 5630, 252, 191, 238.4, 166.0, 0.3876], 'ruina': [1454, 5630, 403, 183, 201, 175, 0.44], 'rapidez': [4, 5838, 224, 182, 111.8, 90.9, 0.4651],
  'botas': [234, 5838, 224, 169, 111.8, 84.4, 0.4651], 'faixa-3': [464, 5838, 230, 151, 141, 264, 0.44], 'moeda': [700, 5838, 131, 135, 65.3, 67.2, 0.2907],
  'faixa-0': [837, 5838, 253, 127, 126, 267, 0.44], 'faixa-1': [1096, 5838, 253, 127, 125, 267, 0.44], 'arma-5': [1355, 5838, 398, 126, 67.1, 60.0, 0.4651],
  'faixa-2': [4, 6026, 256, 126, 128, 267, 0.44], 'arma-0': [266, 6026, 301, 124, 45.3, 47.6, 0.4651], 'arma-3': [573, 6026, 336, 107, 38.7, 52.8, 0.4651],
  'perna-e-3': [915, 6026, 135, 94, 131.8, 91.3, 0.4651], 'perna-e-2': [1056, 6026, 131, 93, 127.9, 91.3, 0.4651], 'perna-e-0': [1193, 6026, 128, 93, 124.8, 91.3, 0.4651],
  'perna-e-1': [1327, 6026, 138, 93, 135.0, 91.3, 0.4651], 'perna-d-2': [1471, 6026, 104, 91, -25.0, 91.3, 0.4651], 'perna-d-0': [1581, 6026, 105, 90, -28.1, 91.3, 0.4651],
  'perna-d-3': [1692, 6026, 107, 90, -28.1, 91.3, 0.4651], 'cat-pedra': [1805, 6026, 107, 90, 54.2, 44.4, 0.2907], 'perna-d-1': [4, 6158, 105, 89, -28.1, 91.3, 0.4651],
  'arma-2': [115, 6158, 314, 85, 43.3, 48.5, 0.4651], 'arma-1': [435, 6158, 333, 80, 55.3, 40.1, 0.4651], 'cajado-0': [774, 6158, 363, 78, 130.9, 39.0, 0.4651],
  'cajado-1': [1143, 6158, 363, 78, 130.9, 39.0, 0.4651], 'cajado-2': [1512, 6158, 363, 78, 130.9, 39.0, 0.4651], 'cajado-3': [4, 6253, 363, 78, 130.9, 38.7, 0.4651],
  'mao-5': [373, 6253, 94, 74, 64.1, 35.9, 0.4651], 'lan-perna-d-0': [473, 6253, 92, 69, -12, 65, 0.51], 'arq-perna-e-0': [571, 6253, 89, 69, 105, 64, 0.51],
  'arq-perna-d-0': [666, 6253, 92, 69, -12, 65, 0.51], 'lan-perna-d-1': [764, 6253, 92, 69, -12, 65, 0.51], 'arq-perna-d-1': [862, 6253, 92, 69, -12, 65, 0.51],
  'lan-perna-d-2': [960, 6253, 93, 69, -12, 65, 0.51], 'arq-perna-d-2': [1059, 6253, 93, 69, -12, 65, 0.51], 'lan-perna-d-3': [1158, 6253, 92, 69, -12, 65, 0.51],
  'arq-perna-d-3': [1256, 6253, 93, 69, -11, 65, 0.51], 'lan-perna-e-0': [1355, 6253, 89, 68, 105, 64, 0.51], 'lan-perna-e-1': [1450, 6253, 89, 68, 105, 64, 0.51],
  'arq-perna-e-1': [1545, 6253, 89, 68, 105, 64, 0.51], 'lan-perna-e-2': [1640, 6253, 88, 68, 104, 64, 0.51], 'arq-perna-e-2': [1734, 6253, 88, 68, 104, 64, 0.51],
  'lan-perna-e-3': [1828, 6253, 89, 68, 105, 64, 0.51], 'arq-perna-e-3': [4, 6337, 89, 68, 105, 64, 0.51], 'mao-2': [99, 6337, 82, 62, 55.5, 30.2, 0.4651],
  'mao-0': [187, 6337, 82, 62, 55.5, 30.2, 0.4651], 'mao-1': [275, 6337, 81, 62, 54.8, 30.2, 0.4651], 'mao-3': [362, 6337, 81, 62, 55.1, 30.2, 0.4651],
  'esc-perna-d-0': [449, 6337, 57, 56, -1.6, 53.9, 0.4651], 'esc-perna-d-1': [512, 6337, 56, 56, -1.6, 53.9, 0.4651], 'esc-perna-d-2': [574, 6337, 56, 56, -1.6, 53.9, 0.4651],
  'esc-perna-d-3': [636, 6337, 56, 56, -1.6, 53.9, 0.4651], 'esc-perna-e-0': [698, 6337, 56, 55, 58.0, 52.3, 0.4651], 'esc-perna-e-1': [760, 6337, 56, 55, 58.4, 52.3, 0.4651],
  'esc-perna-e-2': [822, 6337, 56, 55, 58.4, 52.3, 0.4651], 'esc-perna-e-3': [884, 6337, 56, 55, 58.4, 52.3, 0.4651], 'lanca': [946, 6337, 400, 40, 101.2, 20.2, 0.4651],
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
export function faixa(g, n, cor) { // o pano branco da torre, tingido com a cor do time
  const [x, y, w, h, ox, oy, e] = FOLHA[n], c = new OffscreenCanvas(Math.ceil(w), Math.ceil(h)), t = c.getContext('2d'), poe = () => t.drawImage(niveis[0], x, y, w, h, 0, 0, w, h);
  poe(); t.globalCompositeOperation = 'multiply'; t.fillStyle = cor; t.fillRect(0, 0, w, h); t.globalCompositeOperation = 'destination-in'; poe(); g.imageSmoothingQuality = 'high'; g.drawImage(c, -ox * e, -oy * e, w * e, h * e);
}
export function mao(g, team, giro) { g.save(); g.rotate(Math.max(-1.1, Math.min(1.1, (giro + 1) * 0.55)) - giro); peca(g, 'mao-' + team); g.restore(); } // o punho acompanha a arma só até certo ponto, senão o braço viria da frente
