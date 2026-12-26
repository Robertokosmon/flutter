// Seno, cosseno e companhia feitos só com somas e multiplicações. As contas prontas do navegador mudam na última casa de um aparelho para outro, e numa guerra longa isso troca o vencedor.
const PI = Math.PI, MEIA = PI / 2, VOLTA = PI * 2;
export const EXATAS = {
  sin(x) { let a = x - Math.round(x / VOLTA) * VOLTA; if (a > MEIA) a = PI - a; else if (a < -MEIA) a = -PI - a; const q = a * a; return a * (1 - (q / 6) * (1 - (q / 20) * (1 - (q / 42) * (1 - (q / 72) * (1 - (q / 110) * (1 - (q / 156) * (1 - q / 210))))))); },
  cos: (x) => EXATAS.sin(x + MEIA),
  atan2(y, x) {
    const X = Math.abs(x), Y = Math.abs(y); if (X === 0 && Y === 0) return 0; let k = Math.min(X, Y) / Math.max(X, Y), a = 0; if (k > 0.4142135623730951) { k = (k - 1) / (k + 1); a = PI / 4; }
    const q = k * k; let s = 0; for (let n = 25; n >= 1; n -= 2) s = 1 / n - q * s; a += k * s; if (Y > X) a = MEIA - a; if (x < 0) a = PI - a; return y < 0 ? -a : a;
  },
  exp(x) { let s = 1; const y = x / 64; for (let n = 12; n >= 1; n--) s = 1 + (y / n) * s; for (let i = 0; i < 6; i++) s *= s; return s; },
  pow(b, n) { let s = 1; for (let i = 0; i < n; i++) s *= b; return s; }, // só expoente inteiro
  hypot: (x, y) => Math.sqrt(x * x + y * y),
};
