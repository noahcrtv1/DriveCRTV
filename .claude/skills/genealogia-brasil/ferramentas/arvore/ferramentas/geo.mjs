// Faz js/1a-geo.js: o contorno do mundo, as divisas, os estados do Brasil e os nomes que aparecem no mapa.
// Uso: node geo.mjs PASTA_COM_OS_GEOJSON [saida.js]
// Fonte: Natural Earth, domínio público (https://www.naturalearthdata.com).
// Baixe estes cinco arquivos da pasta geojson de https://github.com/nvkelso/natural-earth-vector e ponha numa pasta só deles:
//   ne_10m_land.geojson                             costa
//   ne_10m_admin_0_boundary_lines_land.geojson      divisas de países
//   ne_50m_admin_1_states_provinces_lines.geojson   divisas de estados (só as do Brasil são usadas)
//   ne_50m_admin_1_states_provinces.geojson         nomes dos estados do Brasil
//   ne_50m_admin_0_countries.geojson                nomes dos países, em português
// Este programa só lê JSON. Não executa nada que veio de fora.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const PASTA = process.argv[2], SAIDA = process.argv[3] || path.join(AQUI, '..', 'js', '1a-geo.js');
if (!PASTA) { console.error('Uso: node geo.mjs PASTA_COM_OS_GEOJSON [saida.js]'); process.exit(1); }
const abre = n => JSON.parse(fs.readFileSync(path.join(PASTA, n + '.geojson'), 'utf8')).features;
const E = 2e-3; // grau por unidade gravada: uns 220 metros

/* Tolerância em graus. É a mesma no Brasil inteiro e em Portugal inteiro, com as ilhas. Fora deles o traço é mais simples. */
const DENTRO = .01, FORA = .07;
const FOCOS = [[-74.2, -34, -28, 5.6], [-9.7, 36.8, -6, 42.3], [-31.5, 36.7, -24.8, 39.9], [-17.5, 32.3, -16.1, 33.2]]; // Brasil, Portugal, Açores, Madeira
const tol = ([x, y]) => { let m = FORA; for (const [a, b, c, d] of FOCOS) m = Math.min(m, DENTRO + Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - y, 0, y - d)) * .012); return m; };

/* Douglas-Peucker com a distância dividida pela tolerância do lugar */
function afina(p) {
  const n = p.length, fica = new Uint8Array(n); fica[0] = fica[n - 1] = 1;
  const pil = [[0, n - 1]];
  if (n > 3 && p[0][0] === p[n - 1][0] && p[0][1] === p[n - 1][1]) { // anel fechado: parte no ponto mais longe
    let m = 0, k = 0; for (let i = 1; i < n - 1; i++) { const d = Math.hypot(p[i][0] - p[0][0], p[i][1] - p[0][1]); if (d > m) { m = d; k = i; } }
    fica[k] = 1; pil[0] = [0, k]; pil.push([k, n - 1]);
  }
  while (pil.length) {
    const [i, j] = pil.pop(); if (j - i < 2) continue;
    const [ax, ay] = p[i], bx = p[j][0] - ax, by = p[j][1] - ay, L = bx * bx + by * by; let m = 0, k = 0;
    for (let q = i + 1; q < j; q++) {
      const x = p[q][0] - ax, y = p[q][1] - ay, u = L ? Math.max(0, Math.min(1, (x * bx + y * by) / L)) : 0;
      const d = Math.hypot(x - u * bx, y - u * by) / tol(p[q]); if (d > m) { m = d; k = q; }
    }
    if (m > 1) { fica[k] = 1; pil.push([i, k], [k, j]); }
  }
  return p.filter((_, i) => fica[i]);
}
const partes = g => !g ? [] : g.type === 'Polygon' || g.type === 'MultiLineString' ? g.coordinates : g.type === 'MultiPolygon' ? g.coordinates.flat() : g.type === 'LineString' ? [g.coordinates] : [];
const area = p => { let a = 0; for (let i = 0; i < p.length; i++) { const [x, y] = p[i], [u, v] = p[(i + 1) % p.length]; a += x * v - u * y; } return Math.abs(a / 2); };
const meio = p => p.reduce((a, q) => [a[0] + q[0] / p.length, a[1] + q[1] / p.length], [0, 0]);
const comp = p => { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; };

const terra = abre('ne_10m_land').flatMap(f => partes(f.geometry)).filter(p => { const m = meio(p), z = tol(m); return m[1] > -58 && area(p) > z * z * 8; }).map(afina).filter(p => p.length > 3);
const divisas = abre('ne_10m_admin_0_boundary_lines_land').flatMap(f => partes(f.geometry)).filter(p => meio(p)[1] > -58).map(afina).filter(p => comp(p) > .05);
const estados = abre('ne_50m_admin_1_states_provinces_lines').filter(f => (f.properties.ADM0_NAME || f.properties.adm0_name) === 'Brazil').flatMap(f => partes(f.geometry)).map(afina);

/* O arquivo traz os nomes como se escrevem em Portugal: aqui ficam como no Brasil */
const BR = { 'Iémen': 'Iêmen', Vietname: 'Vietnã', 'Roménia': 'Romênia', 'Polónia': 'Polônia', 'Quénia': 'Quênia', 'Letónia': 'Letônia', 'Irão': 'Irã', 'Maurícia': 'Maurício', 'Madagáscar': 'Madagascar', 'Turquemenistão': 'Turcomenistão', 'Chéquia': 'Tchéquia', 'República da Irlanda': 'Irlanda', 'Bielorrússia': 'Belarus', Myanmar: 'Mianmar', 'República Democrática do Congo': 'Congo', 'República do Congo': 'Congo-Brazzaville', Federal: 'Distrito Federal' };
const br = n => BR[n] || n;
/* Nomes: países (peso 1 a 3, do maior para o menor) e estados do Brasil (peso 0) */
const p2 = x => Math.round(x * 100) / 100;
const nomes = abre('ne_50m_admin_0_countries').map(f => f.properties).filter(p => p.NAME_PT && !/^(Dependency|Indeterminate|Lease)$/.test(p.TYPE) && p.LABELRANK <= 5 && p.LABEL_Y > -58).map(p => [br(p.NAME_PT), p2(p.LABEL_X), p2(p.LABEL_Y), p.LABELRANK <= 2 ? 1 : p.LABELRANK <= 3 ? 2 : 3])
  .concat(abre('ne_50m_admin_1_states_provinces').map(f => f.properties).filter(p => p.adm0_name === 'Brazil' || p.admin === 'Brazil').map(p => [br(p.name_pt || p.name), p2(p.longitude), p2(p.latitude), 0]));

/* grava: diferenças inteiras, 5 bits por letra */
const AB = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const num = v => { let u = v < 0 ? -v * 2 - 1 : v * 2, r = ''; do { const b = u & 31; u >>>= 5; r += AB[u ? b | 32 : b]; } while (u); return r; };
const grava = p => { let ax = 0, ay = 0, r = ''; for (const [x, y] of p) { const X = Math.round(x / E), Y = Math.round(y / E); if (r && X === ax && Y === ay) continue; r += num(X - ax) + num(Y - ay); ax = X; ay = Y; } return r; };
const G = { terra: terra.sort((a, b) => area(b) - area(a)).map(p => grava(p.slice(0, -1))), divisas: divisas.map(grava), estados: estados.map(grava) };
const js = `/* Contorno do mundo. Feito por ferramentas/geo.mjs com dados do Natural Earth, que são de domínio público.
   O detalhe é o mesmo em todo o Brasil e em todo Portugal. No resto do mundo o traço é mais simples.
   Cada texto é uma linha: longitude e latitude em passos de ${E} grau, só as diferenças, 5 bits por letra.
   nomes: [nome, longitude, latitude, peso]. Peso 0 é estado do Brasil; 1 a 3 são países, do maior para o menor. */
const GEO = {
  passo: ${E},
${['terra', 'divisas', 'estados'].map(k => `  ${k}: '${G[k].join(' ')}'.split(' ')`).join(',\n')},
  nomes: ${JSON.stringify(nomes)}
};
`;
fs.writeFileSync(SAIDA, js);
const conta = l => l.reduce((a, p) => a + p.length, 0);
console.log(`${SAIDA} ${(Buffer.byteLength(js) / 1024).toFixed(0)} KB; terra ${terra.length} partes, ${conta(terra)} pontos; divisas ${conta(divisas)}; estados ${conta(estados)}; nomes ${nomes.length}`);
