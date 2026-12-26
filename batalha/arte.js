// Os desenhos dos guerreiros, armas, escudos e itens (cenario/arte.webp, uma folha só). Sem a imagem, valem os desenhos feitos em código.
// Cada peça: [x, y, largura, altura na folha, ponto de apoio x, y, tamanho no jogo de cada ponto]
const FOLHA = {
  'corpo-5': [4, 4, 771, 820, 526.8, 917.2, 0.2448], 'fera-b': [781, 4, 583, 605, 285.4, 678.1, 0.3101], 'espectro-a': [1370, 4, 564, 584, 316.9, 617.6, 0.3101],
  'espectro-b': [4, 830, 643, 584, 316.9, 617.6, 0.3101], 'mago-0': [653, 830, 407, 583, 240.3, 575.7, 0.3721], 'mago-1': [1066, 830, 405, 583, 239.4, 575.7, 0.3721],
  'mago-2': [1477, 830, 405, 583, 239.4, 575.7, 0.3721], 'mago-3': [4, 1420, 406, 583, 239.4, 575.7, 0.3721], 'gargula-a': [416, 1420, 622, 553, 333.7, 630.6, 0.3101],
  'gargula-b': [1044, 1420, 677, 552, 332.9, 630.6, 0.3101], 'fera-a': [4, 2009, 603, 551, 306.4, 624.0, 0.3101], 'torre-1': [613, 2009, 325, 534, 162, 526, 0.44],
  'torre-0': [944, 2009, 325, 533, 162, 526, 0.44], 'torre-2': [1275, 2009, 327, 529, 164, 521, 0.44], 'torre-3': [1608, 2009, 367, 521, 173, 513, 0.44],
  'princesa-0': [4, 2566, 288, 521, 140.9, 513.2, 0.3578], 'princesa-1': [298, 2566, 328, 517, 180.3, 509.8, 0.3578], 'bau': [632, 2566, 373, 410, 186.5, 397.6, 0.3876],
  'corpo-3': [1011, 2566, 323, 407, 229.3, 448.6, 0.4651], 'corpo-1': [1340, 2566, 342, 406, 246.5, 446.2, 0.4651], 'corpo-0': [4, 3093, 330, 392, 216.9, 438.4, 0.4651],
  'corpo-2': [340, 3093, 325, 390, 222.3, 440.8, 0.4651], 'arco': [671, 3093, 119, 323, 96.0, 161.8, 0.4651], 'arq-corpo-2': [796, 3093, 199, 294, 99, 328, 0.51],
  'arq-corpo-0': [1001, 3093, 199, 293, 100, 328, 0.51], 'lan-corpo-2': [1206, 3093, 184, 293, 92, 328, 0.51], 'lan-corpo-0': [1396, 3093, 184, 292, 93, 328, 0.51],
  'arq-corpo-1': [1586, 3093, 199, 292, 100, 328, 0.51], 'lan-corpo-3': [1791, 3093, 183, 292, 92, 328, 0.51], 'arq-corpo-3': [4, 3491, 199, 292, 100, 328, 0.51],
  'lan-corpo-1': [209, 3491, 184, 291, 93, 328, 0.51], 'cat-base': [399, 3491, 393, 277, 187.7, 260.5, 0.3876], 'bandeira': [798, 3491, 243, 271, 28.2, 270.9, 0.4651],
  'perna-e-5': [1047, 3491, 314, 242, 319.8, 230.6, 0.2448], 'perna-d-5': [1367, 3491, 244, 233, -74.9, 225.5, 0.2448], 'forca': [1617, 3491, 216, 224, 108.2, 111.8, 0.4651],
  'critico': [4, 3789, 221, 224, 110.5, 111.8, 0.4651], 'raio': [231, 3789, 175, 224, 87.3, 111.8, 0.4651], 'explosao': [412, 3789, 221, 224, 110.6, 111.8, 0.4651],
  'gigante': [639, 3789, 217, 224, 108.6, 111.8, 0.4651], 'escudo': [862, 3789, 190, 224, 95.2, 111.8, 0.4651], 'furia': [1058, 3789, 198, 224, 99.0, 111.8, 0.4651],
  'armadura': [1262, 3789, 224, 221, 111.8, 110.6, 0.4651], 'espinhos': [1492, 3789, 224, 218, 111.8, 109.0, 0.4651], 'escudo-0': [1722, 3789, 180, 216, 90.0, 99.4, 0.4907],
  'escudo-1': [4, 4019, 180, 209, 90.0, 96.1, 0.5072], 'vida': [190, 4019, 224, 206, 111.8, 103.2, 0.4651], 'esc-corpo-0': [420, 4019, 153, 202, 93.1, 241.8, 0.4651],
  'esc-corpo-1': [579, 4019, 153, 202, 93.5, 241.8, 0.4651], 'esc-corpo-2': [738, 4019, 153, 202, 93.5, 241.8, 0.4651], 'esc-corpo-3': [897, 4019, 153, 202, 93.5, 241.8, 0.4651],
  'escudo-5': [1056, 4019, 179, 201, 89.5, 92.5, 0.5274], 'escudo-2': [1241, 4019, 180, 196, 90.0, 90.2, 0.5408], 'escudo-3': [1427, 4019, 179, 191, 89.5, 87.9, 0.555],
  'cat-braco': [1612, 4019, 252, 191, 238.4, 166.0, 0.3876], 'ruina': [4, 4234, 403, 183, 201, 175, 0.44], 'rapidez': [413, 4234, 224, 182, 111.8, 90.9, 0.4651],
  'botas': [643, 4234, 224, 169, 111.8, 84.4, 0.4651], 'faixa-3': [873, 4234, 230, 151, 141, 264, 0.44], 'moeda': [1109, 4234, 131, 135, 65.3, 67.2, 0.2907],
  'faixa-0': [1246, 4234, 253, 127, 126, 267, 0.44], 'faixa-1': [1505, 4234, 253, 127, 125, 267, 0.44], 'arma-5': [4, 4423, 398, 126, 67.1, 60.0, 0.4651],
  'faixa-2': [408, 4423, 256, 126, 128, 267, 0.44], 'arma-0': [670, 4423, 301, 124, 45.3, 47.6, 0.4651], 'arma-3': [977, 4423, 336, 107, 38.7, 52.8, 0.4651],
  'fera-pe-e': [1319, 4423, 155, 106, 231.4, 100.0, 0.3101], 'fera-pe-d': [1480, 4423, 185, 104, -44.3, 100.0, 0.3101], 'espectro-pe-e': [1671, 4423, 114, 101, 185.4, 95.1, 0.3101],
  'espectro-pe-d': [1791, 4423, 119, 100, -66.9, 95.1, 0.3101], 'perna-e-3': [4, 4555, 135, 94, 131.8, 91.3, 0.4651], 'gargula-pe-e': [145, 4555, 184, 94, 221.4, 108.2, 0.3101],
  'perna-e-2': [335, 4555, 131, 93, 127.9, 91.3, 0.4651], 'perna-e-0': [472, 4555, 128, 93, 124.8, 91.3, 0.4651], 'perna-e-1': [606, 4555, 138, 93, 135.0, 91.3, 0.4651],
  'gargula-pe-d': [750, 4555, 200, 92, -21.0, 108.2, 0.3101], 'perna-d-2': [956, 4555, 104, 91, -25.0, 91.3, 0.4651], 'perna-d-0': [1066, 4555, 105, 90, -28.1, 91.3, 0.4651],
  'perna-d-3': [1177, 4555, 107, 90, -28.1, 91.3, 0.4651], 'cat-pedra': [1290, 4555, 107, 90, 54.2, 44.4, 0.2907], 'perna-d-1': [1403, 4555, 105, 89, -28.1, 91.3, 0.4651],
  'arma-2': [1514, 4555, 314, 85, 43.3, 48.5, 0.4651], 'arma-1': [4, 4655, 333, 80, 55.3, 40.1, 0.4651], 'cajado-0': [343, 4655, 363, 78, 130.9, 39.0, 0.4651],
  'cajado-1': [712, 4655, 363, 78, 130.9, 39.0, 0.4651], 'cajado-2': [1081, 4655, 363, 78, 130.9, 39.0, 0.4651], 'cajado-3': [1450, 4655, 363, 78, 130.9, 38.7, 0.4651],
  'mao-5': [1819, 4655, 94, 74, 64.1, 35.9, 0.4651], 'lan-perna-d-0': [4, 4741, 92, 69, -12, 65, 0.51], 'arq-perna-e-0': [102, 4741, 89, 69, 105, 64, 0.51],
  'arq-perna-d-0': [197, 4741, 92, 69, -12, 65, 0.51], 'lan-perna-d-1': [295, 4741, 92, 69, -12, 65, 0.51], 'arq-perna-d-1': [393, 4741, 92, 69, -12, 65, 0.51],
  'lan-perna-d-2': [491, 4741, 93, 69, -12, 65, 0.51], 'arq-perna-d-2': [590, 4741, 93, 69, -12, 65, 0.51], 'lan-perna-d-3': [689, 4741, 92, 69, -12, 65, 0.51],
  'arq-perna-d-3': [787, 4741, 93, 69, -11, 65, 0.51], 'lan-perna-e-0': [886, 4741, 89, 68, 105, 64, 0.51], 'lan-perna-e-1': [981, 4741, 89, 68, 105, 64, 0.51],
  'arq-perna-e-1': [1076, 4741, 89, 68, 105, 64, 0.51], 'lan-perna-e-2': [1171, 4741, 88, 68, 104, 64, 0.51], 'arq-perna-e-2': [1265, 4741, 88, 68, 104, 64, 0.51],
  'lan-perna-e-3': [1359, 4741, 89, 68, 105, 64, 0.51], 'arq-perna-e-3': [1454, 4741, 89, 68, 105, 64, 0.51], 'mao-2': [1549, 4741, 82, 62, 55.5, 30.2, 0.4651],
  'mao-0': [1637, 4741, 82, 62, 55.5, 30.2, 0.4651], 'mao-1': [1725, 4741, 81, 62, 54.8, 30.2, 0.4651], 'mao-3': [1812, 4741, 81, 62, 55.1, 30.2, 0.4651],
  'esc-perna-d-0': [1899, 4741, 57, 56, -1.6, 53.9, 0.4651], 'esc-perna-d-1': [4, 4816, 56, 56, -1.6, 53.9, 0.4651], 'esc-perna-d-2': [66, 4816, 56, 56, -1.6, 53.9, 0.4651],
  'esc-perna-d-3': [128, 4816, 56, 56, -1.6, 53.9, 0.4651], 'esc-perna-e-0': [190, 4816, 56, 55, 58.0, 52.3, 0.4651], 'esc-perna-e-1': [252, 4816, 56, 55, 58.4, 52.3, 0.4651],
  'esc-perna-e-2': [314, 4816, 56, 55, 58.4, 52.3, 0.4651], 'esc-perna-e-3': [376, 4816, 56, 55, 58.4, 52.3, 0.4651], 'lanca': [438, 4816, 400, 40, 101.2, 20.2, 0.4651],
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
