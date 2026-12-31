/**
 * Curadoria automática da parede de entrada.
 *
 * 1. Escolhe as fotos mais recentes, com limite por série (fotos de título
 *    "Série — detalhe") e por sala, pra um ensaio só não tomar a parede.
 * 2. Ordena pra que cores parecidas fiquem próximas na parede.
 *
 * Opções em galeria/fotos.json, no bloco "curadoria":
 *   automatica  false = a lista "destaques" volta a ser escolhida à mão
 *   quantidade  quantas fotos vão pra entrada
 *   porSerie    máximo de fotos da mesma série na mesma sala
 *   porSala     máximo de fotos da mesma sala
 *   fixas       sempre entram, sem contar limites
 *   fora        nunca entram
 *   favoritas   passam na frente entre fotos do mesmo dia
 */

/* ---------- Cor (OKLab: distâncias parecidas com as que o olho vê) ---------- */

const linear = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const gama = (v) => {
  const x = Math.min(1, Math.max(0, v));
  return Math.round(255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055));
};

function oklab(r, g, b) {
  [r, g, b] = [linear(r), linear(g), linear(b)];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function paraHex([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return (
    '#' +
    [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
    ]
      .map((v) => gama(v).toString(16).padStart(2, '0'))
      .join('')
  );
}

const deHex = (hex) => oklab(...[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)));

/** Luz média + a família de matiz que mais aparece (não a média, que vira cinza). */
export function corDominante(pixels) {
  const FAMILIAS = 12;
  const peso = new Array(FAMILIAS).fill(0);
  const pontos = [];
  for (let i = 0; i < pixels.length; i += 3) {
    const [L, a, b] = oklab(pixels[i], pixels[i + 1], pixels[i + 2]);
    const croma = Math.hypot(a, b);
    const familia = Math.floor(((Math.atan2(b, a) / (2 * Math.PI) + 1) % 1) * FAMILIAS) % FAMILIAS;
    peso[familia] += croma;
    pontos.push({ L, a, b, croma, familia });
  }
  // soma cada família com as vizinhas, pra matiz na divisa não se dividir
  const somado = peso.map((p, i) => p + (peso[(i + 1) % FAMILIAS] + peso.at(i - 1)) / 2);
  const vence = somado.indexOf(Math.max(...somado));
  const dela = pontos.filter(({ familia }) => {
    const d = Math.abs(familia - vence);
    return Math.min(d, FAMILIAS - d) <= 1;
  });
  const total = dela.reduce((s, p) => s + p.croma, 0) || 1;
  const cobre = Math.min(1, (dela.length / pontos.length) * 2.5); // detalhe pequeno pesa menos
  const media = (k) => (dela.reduce((s, p) => s + p[k] * p.croma, 0) / total) * cobre;
  return paraHex([pontos.reduce((s, p) => s + p.L, 0) / pontos.length, media('a'), media('b')]);
}

/* ---------- Escolha ---------- */

const serieDe = (cat, f) => `${cat.slug}|${f.titulo.split(' — ')[0]}`;

function escolher(categorias, op) {
  const { quantidade = 20, porSerie = 2, porSala = 4, fixas = [], fora = [], favoritas = [] } = op;
  const todas = categorias.flatMap((cat) =>
    cat.fotos.map((f, pos) => {
      const fav = favoritas.indexOf(f.arquivo);
      return { ...f, sala: cat.slug, serie: serieDe(cat, f), pos, fav: fav < 0 ? Infinity : fav };
    })
  );
  const ordem = (x, y) =>
    (y.desde || '').localeCompare(x.desde || '') ||
    (x.fav === y.fav ? x.pos - y.pos : x.fav - y.fav);

  const escolhidas = todas.filter((f) => fixas.includes(f.arquivo));
  const conta = {};
  for (const f of todas.sort(ordem)) {
    if (escolhidas.length >= quantidade) break;
    if (escolhidas.includes(f) || fora.includes(f.arquivo)) continue;
    if ((conta[f.serie] || 0) >= porSerie || (conta[f.sala] || 0) >= porSala) continue;
    conta[f.serie] = (conta[f.serie] || 0) + 1;
    conta[f.sala] = (conta[f.sala] || 0) + 1;
    escolhidas.push(f);
  }
  return escolhidas;
}

/* ---------- Arrumação por cor ---------- */

/**
 * A parede enche coluna por coluna: a foto seguinte fica logo abaixo e a que
 * vem uma coluna depois fica ao lado. O custo soma as duas vizinhanças (a de
 * baixo pesa mais, porque vale em qualquer largura de tela).
 */
function arrumar(fotos, colunas = 4) {
  const n = fotos.length;
  if (n < 3) return fotos;
  const lab = fotos.map((f) => deHex(f.cor || '#808080'));
  const dist = lab.map((p, i) =>
    lab.map(
      (q, j) =>
        Math.hypot((p[0] - q[0]) * 0.5, (p[1] - q[1]) * 1.6, (p[2] - q[2]) * 1.6) +
        (i !== j && fotos[i].serie === fotos[j].serie ? 0.06 : 0) // evita série colada
    )
  );
  const passo = Math.max(2, Math.round(n / colunas));
  const custo = (o) => {
    let c = 0;
    for (let i = 1; i < n; i++) {
      c += dist[o[i - 1]][o[i]];
      if (i >= passo) c += 0.35 * dist[o[i - passo]][o[i]];
    }
    return c;
  };

  let melhor = null;
  let menor = Infinity;
  for (let inicio = 0; inicio < n; inicio++) {
    // caminho guloso a partir de cada foto…
    let o = [inicio];
    while (o.length < n) {
      const fim = o.at(-1);
      let prox = -1;
      for (let j = 0; j < n; j++) if (!o.includes(j) && (prox < 0 || dist[fim][j] < dist[fim][prox])) prox = j;
      o.push(prox);
    }
    // …melhorado invertendo trechos e mudando fotos de lugar até não render mais
    let c = custo(o);
    for (let mudou = true; mudou; ) {
      mudou = false;
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          if (i === j) continue;
          const movida = o.filter((_, k) => k !== i);
          movida.splice(j, 0, o[i]);
          const tentativas = [movida];
          if (i < j) tentativas.push([...o.slice(0, i), ...o.slice(i, j + 1).reverse(), ...o.slice(j + 1)]);
          for (const t of tentativas) {
            const ct = custo(t);
            if (ct < c - 1e-9) {
              [o, c, mudou] = [t, ct, true];
            }
          }
        }
      }
    }
    if (c < menor) [melhor, menor] = [o, c];
  }
  // a parede abre pela ponta mais recente
  const desde = (i) => fotos[i].desde || '';
  if (desde(melhor.at(-1)) > desde(melhor[0])) melhor.reverse();
  return melhor.map((i) => fotos[i]);
}

export const curar = (categorias, op) => arrumar(escolher(categorias, op)).map((f) => f.arquivo);
