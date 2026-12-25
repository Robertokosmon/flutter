// Desenho do que só existe no vídeo deitado: os rounds ganhos dos dois lados, o cartão de cada round e o resultado.
import { W, H, ARENA } from './sim.js';
import { contador } from './festa.js';
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, ease = (t) => 1 - Math.pow(1 - clamp(t), 3), back = (t) => { t = clamp(t) - 1; return 1 + 2.7 * t * t * t + 1.7 * t * t; };
const TITULO = { duplas: 'Dupla contra dupla', magos: 'Mago contra mago', masmorra: 'Roguelike: quem mata mais?', guerra: '100 contra 100', pontes: 'Batalha das pontes' }, OURO = '#ffd35a', VIRA = 1.1; // VIRA: segundos depois da vitória em que o ponto entra no placar
const COR = (v, c) => v.TEAMS[c];

function escudo(v, c, x, y, s, gira = 0) { const g = v.g; g.save(); g.translate(x, y); g.rotate(gira); g.scale(s, s); v.shield(COR(v, c), false); g.restore(); }
function pontos(v, c, x, y, ganhos, n, novo, r) { // uma bolinha para cada vitória que falta para levar a série
  const m = (n + 1) / 2, passo = r * 2.7; for (let i = 0; i < m; i++) { const X = x + (i - (m - 1) / 2) * passo, cheio = i < ganhos, k = cheio && i === ganhos - 1 ? novo : 1; v.path('#1d1924', (g) => g.arc(X, y, r, 0, 7), 7); if (cheio) v.path(COR(v, c).c, (g) => g.arc(X, y, r * 0.8 * Math.max(k, 0), 0, 7), 0); else v.path('#4a4157', (g) => g.arc(X, y, r * 0.32, 0, 7), 0); }
}
export function rounds(v, sim) { // dos dois lados do placar da luta
  const S = sim.serie, g = v.g, u = v.winAt ? (v.f - v.winAt) / 60 - VIRA : -1, quem = v.winAt ? S.par.indexOf(v.id(v.winner)) : -1;
  S.par.forEach((c, i) => {
    const T = COR(v, c), marcou = i === quem && u >= 0, q = S.placar[i] + (marcou ? 1 : 0), x = i ? W - 235 : 235, novo = marcou ? back(u / 0.3) : 1, d = i ? 1 : -1;
    v.path('#4c4657', (g) => g.roundRect(x - 200, 22, 400, 232, 22)); v.path('#1d1924', (g) => g.roundRect(x - 189, 33, 378, 210, 15), 0); if (marcou) v.halo(x + d * 70, 140, 210, T.c, clamp(1.4 - u) * 0.9);
    v.label(i ? `Melhor de ${S.n}` : `Round ${S.vez + 1}`, x, 66, 44, i ? '#cfc7dc' : '#fff', { lw: 0.01 }); escudo(v, c, x + d * 88, 148, 1.12);
    g.save(); g.translate(x - d * 62, 146); const s = marcou ? 1 + 0.5 * clamp(1 - u * 1.6) : 1; g.scale(s, s); v.label(String(q), 0, 0, 122, marcou ? OURO : '#fff'); g.restore(); pontos(v, c, x, 219, q, S.n, novo, 14);
  });
}
export function apagar(v, a) { if (a <= 0) return; const g = v.g; g.setTransform(v.k, 0, 0, v.k, 0, 0); g.globalAlpha = clamp(a); g.fillStyle = '#0a080e'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
export function cartao(v, S, t, dura) { // os escudos se chocam, o round aparece e o placar mostra como está a série
  const g = v.g, sai = clamp((dura - t) / 0.22), bate = 0.36, u = t - bate, treme = u > 0 ? Math.exp(-u * 9) * 14 : 0, meio = W / 2, primeiro = S.vez === 0; apagar(v, (primeiro ? 0.86 : lerp(1, 0.86, clamp(t / 0.3))) * sai); g.save(); g.globalAlpha = sai; g.translate(Math.sin(t * 90) * treme, Math.cos(t * 71) * treme);
  S.par.forEach((c, i) => { const d = i ? 1 : -1, x = meio + d * (u < 0 ? lerp(1250, 300, (t / bate) ** 2) : lerp(300, 560, ease(u / 0.4))), T = COR(v, c); v.halo(x, 560, 420, T.c, 0.75 * sai); escudo(v, c, x, 560, 4.3, u < 0 ? 0 : d * 0.1 * Math.exp(-u * 6)); if (u > 0.1) { g.save(); g.globalAlpha = sai * clamp((u - 0.1) * 6); v.label(T.name, x, 830, 96, T.c); g.restore(); } });
  if (u > 0) {
    const k = back(u / 0.25); g.save(); g.translate(meio, 560); g.scale(k, k); v.label(primeiro ? 'x' : `${S.placar[0]} a ${S.placar[1]}`, 0, 0, primeiro ? 190 : 170, '#fff'); g.restore();
    const z = back((u - 0.12) / 0.25); if (u > 0.12) { g.save(); g.translate(meio, primeiro ? 130 : 215); g.scale(z, z); if (primeiro) v.marca(0, 0, 190); else v.label(S.decide ? 'Round decisivo' : `Round ${S.vez + 1}`, 0, 0, 180, S.decide ? OURO : '#fff'); g.restore(); }
    if (primeiro) v.label(`${TITULO[S.modo]}`, meio, 285, 78, '#ff8a94'); if (u > 0.3) { g.globalAlpha = sai * clamp((u - 0.3) * 6); v.label(primeiro ? `Escolha sua cor! Melhor de ${S.n}` : S.decide ? 'Quem vencer leva tudo!' : S.quase >= 0 ? `Se o ${COR(v, S.par[S.quase]).name} vencer, acabou!` : `Melhor de ${S.n}: ganha quem vencer ${(S.n + 1) / 2}`, meio, 975, 72, S.quase >= 0 ? COR(v, S.par[S.quase]).c : primeiro || S.decide ? '#fff' : '#cfc7dc'); }
  }
  g.restore();
}
export function sombraDoTexto(v, z) { const g = v.g, s = g.createLinearGradient(0, 0, W * 0.6, 0); s.addColorStop(0, 'rgba(10,8,14,.97)'); s.addColorStop(0.6, 'rgba(10,8,14,.8)'); s.addColorStop(1, 'rgba(10,8,14,0)'); g.globalAlpha = z; g.fillStyle = s; g.fillRect(0, ARENA.y - 40, W * 0.6, H); g.globalAlpha = 1; }
export function resultado(v, sim, k, plural) { // k: segundos desde que o texto pode aparecer. Fica à esquerda; o vencedor, à direita
  const S = sim.serie, c = v.id(v.winner), T = COR(v, c), g = v.g, x = 455, s = back(k / 0.35), nome = plural ?? T.name, y = S.final ? 415 : 500; g.save(); g.translate(x, y); g.scale(s, s); v.label(nome, 0, 0, 168, T.c); v.label(S.final ? (plural ? 'são os campeões!' : 'é o campeão!') : `${plural ? 'venceram' : 'venceu'} o round ${S.vez + 1}!`, 0, 122, S.final ? 104 : 92, '#fff');
  const i = S.par.indexOf(c); v.label(S.final ? `${plural ? 'Venceram' : 'Venceu'} por ${S.placar[i] + 1} a ${S.placar[1 - i]}` : sim.resumo ?? '', 0, 228, 62, OURO); g.restore();
  if (!S.final) return; contador(v, x, y + 345, (v.f - v.winAt) / 60); if (k > 1) { g.save(); g.globalAlpha = clamp((k - 1) * 4); g.translate(x, y + 580); const m = back((k - 1) / 0.3); g.scale(m, m); v.marca(0, 0, 108); g.restore(); } if (k > 3.7) { g.globalAlpha = clamp((k - 3.7) * 4); v.label('Acertou? Comenta sua cor', x, y + 465, 62, '#fff'); g.globalAlpha = 1; }
}
