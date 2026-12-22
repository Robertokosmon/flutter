export type Faction = 0 | 1; // 0 = Azul, 1 = Vermelha
export type Action = "idle" | "walk" | "attack" | "spin" | "dead";
export type Facing = "left" | "right" | "up";

export interface Unit {
  id: number;
  faction: Faction;
  x: number;
  y: number;
  hp: number;
  action: Action;
  /** segundos desde o início da ação atual */
  time: number;
  facing: Facing;
  /** tempo restante da animação de virada */
  turning: number;
  /** tempo restante da reação ao dano */
  hurt: number;
  cooldown: number;
  spinCooldown: number;
  target: Unit | null;
  hitDone: boolean;
  /** lado preferido ao contornar obstáculos */
  side: 1 | -1;
}

/** O que aconteceu no passo; só serve para efeitos (som), não muda a partida. */
export interface SimEvent {
  type: "swing" | "hit" | "spin" | "death";
  x: number;
}

/** Entrada de uma partida. Um servidor multiplayer precisa enviar só isto. */
export interface BattleSetup {
  seed: number;
  perSide: number;
}
