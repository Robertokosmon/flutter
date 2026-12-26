// Golpe especial: bater, apanhar e defender enchem a barra de poder. Cheia, o guerreiro solta o especial da sua cor.
// O desenho muda com a cor (fogo, cruz de luz, raízes, lua), mas a força é a mesma, para a luta ser justa.
export const NOMES = ['Anel de Fogo', 'Cruz de Luz', 'Raízes Vivas', 'Lua Cortante', '', 'Noite Eterna']; // o último é o do Cavaleiro Negro
export const CENA = { carga: 30, solta: 0.1, fim: 0.42 }; // quadros com a luta parada; segundos até o golpe e até voltar a lutar
export const ESPECIAL = { // quanto cada coisa enche (de 100), e o golpe: alcance, dano, quantos alvos espera ter por perto
  arena: { bate: 12, apanha: 12, defende: 5, raio: 310, perto: 235, dano: [150, 190], empurra: 1250, tonto: 0.6, alvos: 1 },
  demonios: { bate: 5, apanha: 9, defende: 4, raio: 330, perto: 300, dano: [300, 380], empurra: 900, tonto: 0.5, alvos: 3 },
  guerra: { bate: 5, apanha: 1.1, defende: 0.6, raio: 240, perto: 200, dano: [150, 240], empurra: 620, alvos: 6, heroi: 1.4 }, // heroi: quanto pesa a mais no herói inimigo
  duplas: { bate: 12, apanha: 12, defende: 5, raio: 310, perto: 235, dano: [150, 190], empurra: 1250, tonto: 0.6, alvos: 1 },
  torneio: { bate: 10, apanha: 10, defende: 5, raio: 310, perto: 235, dano: [150, 190], empurra: 1250, tonto: 0.6, alvos: 1 }, // o poder passa de um duelo para o outro
  magos: { bate: 4.4, apanha: 10, defende: 0, raio: 300, perto: 5000, alvos: 1 }, // aqui o especial não tira vida: pinta o chão
  masmorra: { bate: 4, apanha: 9, defende: 3, raio: 330, perto: 300, dano: [300, 380], empurra: 900, alvos: 4 },
};
const longe = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * 0.7);

export function acumula(sim, w, oque) {
  if (!w.alive || sim.over !== null || w.poder >= 100) return;
  w.poder = Math.min(100, w.poder + ESPECIAL[sim.modo][oque]); if (w.poder >= 100) { w.cheio = 0; sim.emit('cheio', { x: w.x, y: w.y, team: w.team }); }
}
// Cuida do especial de w neste quadro. Devolve true enquanto ele está ocupado com isso.
export function especial(sim, w, dt, inimigos) {
  const E = ESPECIAL[sim.modo];
  if (w.state === 'especial') {
    w.vx *= 0.8; w.vy *= 0.8; sim.move(w, dt);
    if (!w.soltou && w.st > CENA.solta) { w.soltou = true; sim.slow = Math.max(sim.slow, 16); sim.emit('solta', { x: w.x, y: w.y, team: w.team, raio: E.raio }); sim.paint(w.x, w.y, E.raio * 0.8, w.team); sim.solta(w, E, inimigos.filter((o) => longe(w, o) < E.raio + (o.kind === 'demon' ? o.radius * 0.5 : 0))); }
    if (w.st > CENA.fim) { sim.setState(w, 'run'); w.cd = 0; } return true;
  }
  if (w.poder < 100 || ['swing', 'windup', 'stun'].includes(w.state) || (sim.herois ?? sim.warriors).some((o) => o.state === 'especial' && o.alive)) return false; // um de cada vez
  w.cheio += dt; const n = inimigos.filter((o) => longe(w, o) < E.perto).length; if (n < (w.cheio > 3 ? 1 : E.alvos)) return false; // espera juntar gente
  sim.setState(w, 'especial'); w.poder = 0; w.soltou = false; w.vx = w.vy = 0; sim.freeze = Math.max(sim.freeze, CENA.carga); sim.emit('especial', { x: w.x, y: w.y, team: w.team }); return true;
}
