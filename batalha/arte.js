// Os desenhos dos guerreiros, armas, escudos e itens (cenario/arte.webp, uma folha só). Sem a imagem, valem os desenhos feitos em código.
// Cada peça: [x, y, largura, altura na folha, ponto de apoio x, y, tamanho no jogo de cada ponto]
const FOLHA = {
  'corpo-3': [4, 4, 323, 407, 229.3, 448.6, 0.4651], 'corpo-1': [333, 4, 342, 406, 246.5, 446.2, 0.4651], 'corpo-0': [681, 4, 330, 392, 216.9, 438.4, 0.4651],
  'corpo-2': [1017, 4, 325, 390, 222.3, 440.8, 0.4651], 'arco': [4, 417, 119, 323, 96.0, 161.8, 0.4651], 'bandeira': [129, 417, 243, 271, 28.2, 270.9, 0.4651],
  'forca': [378, 417, 216, 224, 108.2, 111.8, 0.4651], 'critico': [600, 417, 221, 224, 110.5, 111.8, 0.4651], 'raio': [827, 417, 175, 224, 87.3, 111.8, 0.4651],
  'explosao': [1008, 417, 221, 224, 110.6, 111.8, 0.4651], 'gigante': [4, 746, 217, 224, 108.6, 111.8, 0.4651], 'escudo': [227, 746, 190, 224, 95.2, 111.8, 0.4651],
  'furia': [423, 746, 198, 224, 99.0, 111.8, 0.4651], 'armadura': [627, 746, 224, 221, 111.8, 110.6, 0.4651], 'espinhos': [857, 746, 224, 218, 111.8, 109.0, 0.4651],
  'escudo-0': [1087, 746, 180, 216, 90.0, 99.4, 0.4907], 'escudo-1': [4, 976, 180, 209, 90.0, 96.1, 0.5072], 'vida': [190, 976, 224, 206, 111.8, 103.2, 0.4651],
  'escudo-5': [420, 976, 179, 201, 89.5, 92.5, 0.5274], 'escudo-2': [605, 976, 180, 196, 90.0, 90.2, 0.5408], 'escudo-3': [791, 976, 179, 191, 89.5, 87.9, 0.555],
  'rapidez': [976, 976, 224, 182, 111.8, 90.9, 0.4651], 'botas': [4, 1191, 224, 169, 111.8, 84.4, 0.4651], 'arma-5': [234, 1191, 398, 126, 67.1, 60.0, 0.4651],
  'arma-0': [638, 1191, 301, 124, 45.3, 47.6, 0.4651], 'arma-3': [945, 1191, 336, 107, 38.7, 52.8, 0.4651], 'perna-e-3': [4, 1366, 135, 94, 131.8, 91.3, 0.4651],
  'perna-e-2': [145, 1366, 131, 93, 127.9, 91.3, 0.4651], 'perna-e-0': [282, 1366, 128, 93, 124.8, 91.3, 0.4651], 'perna-e-1': [416, 1366, 138, 93, 135.0, 91.3, 0.4651],
  'perna-d-2': [560, 1366, 104, 91, -25.0, 91.3, 0.4651], 'perna-d-0': [670, 1366, 105, 90, -28.1, 91.3, 0.4651], 'perna-d-3': [781, 1366, 107, 90, -28.1, 91.3, 0.4651],
  'perna-d-1': [894, 1366, 105, 89, -28.1, 91.3, 0.4651], 'arma-2': [1005, 1366, 314, 85, 43.3, 48.5, 0.4651], 'arma-1': [4, 1466, 333, 80, 55.3, 40.1, 0.4651],
  'cajado-0': [343, 1466, 363, 78, 130.9, 39.0, 0.4651], 'cajado-1': [712, 1466, 363, 78, 130.9, 39.0, 0.4651], 'cajado-2': [4, 1552, 363, 78, 130.9, 39.0, 0.4651],
  'cajado-3': [373, 1552, 363, 78, 130.9, 38.7, 0.4651], 'mao-5': [742, 1552, 94, 74, 64.1, 35.9, 0.4651], 'mao-2': [842, 1552, 82, 62, 55.5, 30.2, 0.4651],
  'mao-0': [930, 1552, 82, 62, 55.5, 30.2, 0.4651], 'mao-1': [1018, 1552, 81, 62, 54.8, 30.2, 0.4651], 'mao-3': [1105, 1552, 81, 62, 55.1, 30.2, 0.4651],
  'lanca': [4, 1636, 400, 40, 101.2, 20.2, 0.4651],
};
let niveis = null, gelo = null;
export function usarArte(imagem) { // guarda também a folha na metade e em um quarto: reduzir demais de uma vez deixa o desenho serrilhado
  if (!imagem) { niveis = gelo = null; return; } niveis = [imagem]; for (let i = 1; i < 3; i++) { const a = niveis[i - 1], c = new OffscreenCanvas(Math.ceil(imagem.width / 2 ** i), Math.ceil(imagem.height / 2 ** i)), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(a, 0, 0, a.width, a.height, 0, 0, imagem.width / 2 ** i, imagem.height / 2 ** i); niveis.push(c); }
  gelo = niveis.map((n) => { const c = new OffscreenCanvas(n.width, n.height), g = c.getContext('2d'); g.drawImage(n, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(150,232,255,.5)'; g.fillRect(0, 0, n.width, n.height); return c; });
}
export const temArte = (n) => !!niveis && n in FOLHA;
export function peca(g, n, k = 1, aco = false) { // com o ponto de apoio na origem
  const [x, y, w, h, ox, oy, e] = FOLHA[n], s = e * k, m = g.getTransform(), tela = s * Math.hypot(m.a, m.b), q = tela < 0.3 ? 2 : tela < 0.6 ? 1 : 0, d = 2 ** q; g.imageSmoothingQuality = 'high';
  g.drawImage((aco ? gelo : niveis)[q], x / d, y / d, w / d, h / d, -ox * s, -oy * s, w * s, h * s);
}
export function guerreiro(g, team, run) { // de pé, origem nos pés: as pernas andam por trás da roupa
  const s = Math.sin(run), c = Math.cos(run), perna = (n, k, d) => { g.save(); g.translate(d * 3, -Math.max(0, k) * 15); peca(g, n + team); g.restore(); };
  perna('perna-e-', s, s ? c : 0); perna('perna-d-', -s, s ? -c : 0); g.save(); g.translate(0, s ? -Math.abs(s) * 2.5 : 0); peca(g, 'corpo-' + team); g.restore();
}
export function mao(g, team, giro) { g.save(); g.rotate(Math.max(-1.1, Math.min(1.1, (giro + 1) * 0.55)) - giro); peca(g, 'mao-' + team); g.restore(); } // o punho acompanha a arma só até certo ponto, senão o braço viria da frente
