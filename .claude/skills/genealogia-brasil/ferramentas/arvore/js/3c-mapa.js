/* Mapa: cada pessoa é um ponto no lugar em que os papéis a põem.
   Três alturas: de longe, um buquê por região; mais perto, um buquê por lugar; bem perto, cada ponto com o nome.
   O contorno (1a-geo.js) vai em canvas. Pontos, nomes e caminhos vão em SVG por cima, para ter teclado e leitor de tela. */
const mapa = (() => {
  const palco = $('#palcoMapa');
  palco.innerHTML = `<nav class="mMarg" aria-label="Viajar no mapa"></nav><div class="mJan"><canvas aria-hidden="true"></canvas><svg role="group" aria-label="Mapa com as pessoas da família. Use Tab para ir de um lugar a outro, as setas para andar entre as pessoas e Enter para abrir."></svg></div><div class="mTempo" role="group" aria-label="Ano"></div>`;
  const marg = $('.mMarg', palco), jan = $('.mJan', palco), tela = $('canvas', palco), svg = $('svg', palco), temp = $('.mTempo', palco), ctx = tela.getContext('2d');

  /* ---------- Projeção: Mercator, em graus. Um grau de longitude vale k pixels ---------- */
  const RAD = Math.PI / 180, my = lat => -Math.log(Math.tan(Math.PI / 4 + lat * RAD / 2)) / RAD;
  const lerp = (a, b, t) => a + (b - a) * t, lim = (a, b, x) => Math.max(a, Math.min(b, x)), suave = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  /* ---------- Quem esteve onde ----------
     Nasceu e morreu: só de nasc.lugar e morte.lugar.
     Viveu ou apareceu: o fato conta algo que a própria pessoa fez ali (casou, batizou um filho, foi padrinho, trabalhou, teve casa).
     Só citada: o papel é dali, mas fala da pessoa de longe, ou depois de ela morrer. Na dúvida, fica aqui.
     Talvez: o próprio texto diz "pode ser", "deve ser", "se for ele". */
  const ESTEVE = /^(Nasce\b|Já nasce|É batizad[oa]|Batizam? |Casa (com|a|o|no|na) |Casa [A-Z]|(É|Foi) (padrinho|madrinha|testemunha|nomead[oa]|suspens[oa]|juiz|pres[oa])|Mora |Já mora |Morre,|Morre (com|sem|em \p{Lu}[^.]*\.)|Tem casa|Passa para|Dirige|Pede |(Ele e [\p{L}]+ )?[Rr]ecebem? |Deixa |Aposenta-se|Agradece|Representa |Abre |Está na lista d[eo] |Está viv[oa]|Sai o edital de casamento com|Vai para|Escreve|Volta |Faz o inventário|Doa |Perde |No registro d[ao] filh[ao]|Aparece como (mãe|pai) no registro)|Foi el[ea] quem/u;
  const TALVEZ = /\b(pode ser|deve ser|é provável|talvez|se for el[ea]|falta confirmar)/i;
  const ATO = /\b(batiza|batismo|casa com|examina|é padrinho|é madrinha|assina)\b/i;
  const POSSE = /^Tem casa/; // ter casa no lugar não prova viagem
  const ultimaData = s => { const l = String(s || '').match(/\d{2}\/\d{2}\/\d{4}/g); return l ? dataNum(l[l.length - 1]) : 0; };
  function depoisDaMorte(p, f) {
    const m = p.morte; if (!m || !f.ano) return false;
    const cheia = /^\d{2}\/\d{2}\/\d{4}$/.test(f.data || ''), u = ultimaData(m.texto);
    if (m.ano) return f.ano > m.ano || (f.ano === m.ano && cheia && u > 0 && dataNum(f.data) > u);
    return /antes de|^entre /.test(m.texto || '') && u > 0 && (cheia ? dataNum(f.data) >= u : f.ano > Math.floor(u / 10000));
  }
  function tipoFato(p, f) { // 'viveu', 'citada' ou '' (fala de outra pessoa)
    const papel = (f.docs || []).flatMap(k => DOCS.get(k)?.papeis || []).filter(x => x.pos === p.pos).map(x => x.papel || '').join(', '), incerto = TALVEZ.test(f.texto);
    if ((f.docs || []).length && !papel && !ESTEVE.test(f.texto)) return { t: '' };
    if (/já falecid/.test(papel) || /já tinha(m)? morrido\.?$|^Já (era|tinha)/i.test(f.texto) && !ESTEVE.test(f.texto) || depoisDaMorte(p, f)) return { t: 'citada' };
    if (ESTEVE.test(f.texto) || (incerto && papel && ATO.test(f.texto))) return { t: 'viveu', talvez: incerto };
    return { t: 'citada' };
  }

  /* ---------- Regiões e lugares ----------
     Região é a última parte do campo "regiao" do lugar: "Minas Gerais", "Portugal". As regiões, a ordem delas e os enquadramentos saem dos dados. */
  const NOME_REG = { 'Rio de Janeiro': 'Rio', 'Minas Gerais': 'Minas', 'Espírito Santo': 'ES', 'Santa Catarina': 'SC', 'Rio Grande do Sul': 'RS', 'Rio Grande do Norte': 'RN', 'Mato Grosso': 'MT', 'Mato Grosso do Sul': 'MS', 'Distrito Federal': 'DF', 'Estados Unidos': 'EUA' }; // no celular
  const regDe = l => String(l.regiao || '').split(',').pop().trim() || l.nome;
  const aprox = l => /aproximad/i.test(l.nota || '');
  const MESMO = .02; // em graus, uns 2 km: lugares mais juntos que isso dividem o mesmo ponto
  let pares, lugs, regs, ordem = [], viagens, fora, porPos, anoMin, anoMax, feito = '';
  function junta() {
    lugs = new Map(); regs = new Map(); pares = []; viagens = []; fora = []; porPos = new Map();
    const reg = n => { if (!regs.has(n)) regs.set(n, { nome: n, lugs: [], gente: [], v: 0, alvo: 0 }); return regs.get(n); };
    const papeis = new Map(); for (const d of DOCS.values()) if (d.lugar) papeis.set(d.lugar, (papeis.get(d.lugar) || 0) + 1);
    for (const [s, l] of LUG) { const r = reg(regDe(l)), o = { slug: s, nome: l.nome, l, reg: r, X: l.lon, Y: my(l.lat), aprox: aprox(l), gente: [], papeis: papeis.get(s) || 0, v: 0, alvo: 0, par: null, juntos: [] }; lugs.set(s, o); r.lugs.push(o); }
    anoMin = 9999; anoMax = 0;
    for (const p of D.pessoas) {
      if (VIVOS.has(p.pos) || (ePista(p.pos) && !estado.pistas)) continue;
      const m = new Map(), paradas = [], par = lug => { if (!m.has(lug)) m.set(lug, { pos: p.pos, lug, reg: lug.reg, nasceu: null, morreu: null, viveu: [], citada: [], ano: null }); return m.get(lug); };
      const vida = (z, c) => {
        const lug = z?.lugar && lugs.get(z.lugar), s = String(z?.texto || ''); if (!lug) return;
        const talvez = /provável|\?/.test(s.replace(/\([^)]*\)(?=,)/g, '')), q = par(lug); q[c] = { ano: z.ano, talvez, batismo: /^batizad/.test(s) };
        paradas.push({ q, ano: z.ano, talvez, ord: c === 'nasceu' ? -1 : 1e12 });
      };
      vida(p.nasc, 'nasceu');
      for (const f of [...(p.fatos || [])].sort((a, b) => (a.data ? dataNum(a.data) : (a.ano || 9999) * 1e4) - (b.data ? dataNum(b.data) : (b.ano || 9999) * 1e4))) {
        const lug = lugs.get(f.lugar), t = lug && tipoFato(p, f); if (!t || !t.t) continue;
        const q = par(lug); if (!(t.t === 'viveu' && ((/^Morre/.test(f.texto) && p.morte?.lugar === f.lugar) || (/^Nasce/.test(f.texto) && p.nasc?.lugar === f.lugar)))) q[t.t].push({ ano: f.ano, talvez: t.talvez, f });
        if (t.t === 'viveu' && !POSSE.test(f.texto)) paradas.push({ q, ano: f.ano, talvez: t.talvez, ord: f.data ? dataNum(f.data) : (f.ano || 9999) * 1e4 });
      }
      vida(p.morte, 'morreu');
      if (!m.size) { fora.push(p.pos); continue; }
      const anosDe = q => [q.nasceu?.ano, q.morreu?.ano, ...q.viveu.map(x => x.ano), ...q.citada.map(x => x.ano)].filter(Boolean), todos = [...m.values()].flatMap(anosDe);
      const l = [...m.values()];
      for (const q of l) {
        q.pres = !!(q.nasceu || q.morreu || q.viveu.length);
        q.talvez = q.pres && ![q.nasceu, q.morreu, ...q.viveu].some(x => x && !x.talvez);
        const a = anosDe(q); q.ano = q.nasceu && !q.nasceu.ano ? (todos.length ? Math.min(...todos) : null) : a.length ? Math.min(...a) : null;
        for (const x of a) { anoMin = Math.min(anoMin, x); anoMax = Math.max(anoMax, x); }
        q.lug.gente.push(q); pares.push(q);
      }
      porPos.set(p.pos, l);
      // caminho: junta paradas seguidas no mesmo lugar
      const cam = []; for (const s of paradas.sort((a, b) => a.ord - b.ord)) { const u = cam[cam.length - 1]; if (u && u.q === s.q) { u.fim = s.ano || u.fim; u.talvez = u.talvez && s.talvez; } else cam.push({ q: s.q, ini: s.ano, fim: s.ano, talvez: s.talvez }); }
      l.cam = cam;
      for (let i = 1; i < cam.length; i++) { const a = cam[i - 1], b = cam[i]; viagens.push({ pos: p.pos, i, de: a.q, para: b.q, ini: a.fim, fim: b.ini, talvez: !!(a.talvez || b.talvez), grande: a.q.reg !== b.q.reg }); }
    }
    // duas viagens entre as mesmas regiões: cada uma faz a sua curva
    const vezes = new Map(); for (const v of viagens) if (v.grande) { const c = v.de.reg.nome + '|' + v.para.reg.nome, n = vezes.get(c) || 0; v.rep = n; vezes.set(c, n + 1); }
    // uma pessoa por região: a primeira presença dela ali é a que aparece de longe
    for (const r of regs.values()) {
      const g = new Map(); for (const l of r.lugs) for (const q of l.gente) { const u = g.get(q.pos); if (!u || (!u.pres && q.pres)) g.set(q.pos, q); }
      r.gente = [...g.values()].map(q => ({ q, pos: q.pos, pres: q.pres })); r.X = r.Y = 0; let t = 0;
      const base = r.lugs.filter(l => l.gente.length), us = base.length ? base : r.lugs;
      for (const l of us) { const w = l.gente.length || 1; r.X += l.X * w; r.Y += l.Y * w; t += w; } r.X /= t || 1; r.Y /= t || 1;
      const vaga = arruma(r.gente); r.gente.forEach((x, i) => { x.vaga = vaga[i]; for (const q of porPos.get(x.pos)) if (q.reg === r) { q.vr = vaga[i]; q.dono = q === x.q; } });
      r.raio = raioDe(r.gente.length); r.papeis = r.lugs.reduce((a, l) => a + l.papeis, 0);
    }
    for (const l of lugs.values()) { const vaga = arruma(l.gente); l.gente.forEach((q, i) => { q.vl = vaga[i]; }); l.raio = raioDe(l.gente.length); }
    // lugares no mesmo ponto: quem tem mais gente fica, e os outros descem para baixo da lista dele quando os nomes se abrem
    const l = [...lugs.values()].sort((a, b) => b.gente.length - a.gente.length);
    l.forEach((a, i) => { if (!a.par) for (const b of l.slice(i + 1)) if (!b.par && b.reg === a.reg && Math.hypot(a.X - b.X, a.Y - b.Y) < MESMO) { b.par = a; a.juntos.push(b); } });
    ordem = [...regs.values()].sort((a, b) => b.gente.length - a.gente.length || b.papeis - a.papeis || a.nome.localeCompare(b.nome, 'pt'));
  }
  /* Buquê de girassol. As vagas são repartidas em gomos, um por ramo; dentro do gomo, quem é mais novo fica no meio e quem só é citado, na beira. */
  const raioDe = n => n ? (n < 7 ? (n === 1 ? 0 : 1 / (2 * Math.sin(Math.PI / n))) : .57 * Math.sqrt(n)) + .5 : .5;
  const chaveOrd = (a, b) => ramo(a.pos) - ramo(b.pos) || !!b.pres - !!a.pres || ger(a.pos) - ger(b.pos) || a.pos - b.pos;
  function arruma(l) {
    l.sort(chaveOrd); const n = l.length, v = [];
    for (let i = 0; i < n; i++) { const a = n < 7 ? -Math.PI / 2 + Math.PI / n + i * 2 * Math.PI / n : i * 2.399963, r = n < 7 ? (n === 1 ? 0 : 1 / (2 * Math.sin(Math.PI / n))) : .57 * Math.sqrt(i + .5); v.push([Math.cos(a) * r, Math.sin(a) * r]); }
    const giro = ([x, y]) => (Math.atan2(x, -y) + 2 * Math.PI) % (2 * Math.PI); v.sort((a, b) => giro(a) - giro(b));
    const out = []; for (let i = 0; i < n;) { let j = i; while (j < n && ramo(l[j].pos) === ramo(l[i].pos)) j++; out.push(...v.slice(i, j).sort((a, b) => Math.hypot(...a) - Math.hypot(...b))); i = j; }
    return out;
  }

  /* ---------- Contorno ---------- */
  const VAL = new Uint8Array(128); 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'.split('').forEach((c, i) => { VAL[c.charCodeAt(0)] = i; });
  const le = s => { let i = 0, x = 0, y = 0; const r = [], n = () => { let u = 0, b, d = 0; do { b = VAL[s.charCodeAt(i++)]; u |= (b & 31) << d; d += 5; } while (b & 32); return u & 1 ? -((u + 1) >> 1) : u >> 1; }; while (i < s.length) { x += n(); y += n(); r.push([x * GEO.passo, my(y * GEO.passo)]); } return r; };
  let geo = null;
  function abreGeo() {
    const cx = p => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of p) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return [a, b, c, d]; };
    const terra = GEO.terra.map(le).map(p => ({ p, c: cx(p) })), div = GEO.divisas.map(le).map(p => ({ p, c: cx(p) })), ufs = GEO.estados.map(le).map(p => ({ p, c: cx(p) }));
    const rala = (p, t) => { // tira o que não se vê de longe
      const n = p.length, f = new Uint8Array(n), pil = [[0, n - 1]]; f[0] = f[n - 1] = 1;
      while (pil.length) { const [i, j] = pil.pop(), [ax, ay] = p[i], bx = p[j][0] - ax, by = p[j][1] - ay, L = bx * bx + by * by; let m = 0, k = 0; for (let q = i + 1; q < j; q++) { const x = p[q][0] - ax, y = p[q][1] - ay, u = L ? lim(0, 1, (x * bx + y * by) / L) : 0, d = Math.hypot(x - u * bx, y - u * by); if (d > m) { m = d; k = q; } } if (m > t) { f[k] = 1; pil.push([i, k], [k, j]); } }
      return p.filter((_, i) => f[i]);
    };
    const reto = (P, p, fecha) => { P.moveTo(...p[0]); for (let i = 1; i < p.length; i++) P.lineTo(...p[i]); if (fecha) P.closePath(); };
    const longe = new Path2D(), divL = new Path2D(), ufL = new Path2D(); terra.forEach(({ p, c }) => { if (Math.max(c[2] - c[0], c[3] - c[1]) > .22) reto(longe, rala(p, .055), true); }); div.forEach(({ p }) => reto(divL, rala(p, .06))); ufs.forEach(({ p }) => reto(ufL, rala(p, .04)));
    geo = { terra, div, ufs, longe, divL, ufL, perto: null };
  }
  /* De perto, só o pedaço em volta da tela, com os cantos arredondados como traço de caneta */
  function perto(b) {
    const corta = (p, e, s, v) => { const r = []; for (let i = 0; i < p.length; i++) { const a = p[i], c = p[(i + 1) % p.length], da = (a[e] - v) * s, dc = (c[e] - v) * s; if (da >= 0) r.push(a); if (da >= 0 !== dc >= 0) { const t = da / (da - dc); r.push([lerp(a[0], c[0], t), lerp(a[1], c[1], t)]); } } return r; };
    const P = new Path2D();
    for (const { p, c } of geo.terra) {
      if (c[0] > b[2] || c[2] < b[0] || c[1] > b[3] || c[3] < b[1]) continue;
      let q = p; if (c[0] < b[0] || c[2] > b[2] || c[1] < b[1] || c[3] > b[3]) { q = corta(q, 0, 1, b[0]); q = corta(q, 0, -1, b[2]); q = corta(q, 1, 1, b[1]); q = corta(q, 1, -1, b[3]); }
      const n = q.length; if (n < 3) continue;
      P.moveTo((q[n - 1][0] + q[0][0]) / 2, (q[n - 1][1] + q[0][1]) / 2);
      for (let i = 0; i < n; i++) { const a = q[i], d = q[(i + 1) % n]; P.quadraticCurveTo(a[0], a[1], (a[0] + d[0]) / 2, (a[1] + d[1]) / 2); }
      P.closePath();
    }
    return P;
  }
  function pertoL(l, b) { // divisas: só os pedaços que passam pela tela
    const P = new Path2D();
    for (const { p, c } of l) {
      if (c[0] > b[2] || c[2] < b[0] || c[1] > b[3] || c[3] < b[1]) continue; let on = false;
      for (let i = 1; i < p.length; i++) { const [x, y] = p[i - 1], [u, z] = p[i]; if (Math.max(x, u) < b[0] || Math.min(x, u) > b[2] || Math.max(y, z) < b[1] || Math.min(y, z) > b[3]) { on = false; continue; } if (!on) P.moveTo(x, y); P.lineTo(u, z); on = true; }
    }
    return P;
  }

  /* ---------- Vista: a mesma da página, com voo que sobe e desce em vez de atravessar o mundo rente ao chão ---------- */
  const CX = { x0: -180, x1: 180, y0: my(79), y1: my(-57) };
  class VistaMapa extends Vista {
    poe() {
      const { w, h } = this.tamanho(); if (!w) return;
      const p = (v, t, a, b) => { const c = (b - a) * this.k; return c < t ? (t - c) / 2 - a * this.k : lim(t - b * this.k, -a * this.k, v); };
      this.x = p(this.x, w, CX.x0, CX.x1); this.y = p(this.y, h, CX.y0, CX.y1);
      this.aplica(this.x, this.y, this.k);
    }
    para() { super.para(); this.meta = null; }
    vai(x, y, k, ms) { this.voa(x, y, k, ms); if (this.raf) this.meta = { x, y, k }; }
    voa(x, y, k, ms) {
      this.para(); k = lim(this.min, this.max, k);
      const { w, h } = this.tamanho(), w0 = w / this.k, w1 = w / k, ax = (w / 2 - this.x) / this.k, ay = (h / 2 - this.y) / this.k, dx = (w / 2 - x) / k - ax, dy = (h / 2 - y) / k - ay, d = Math.hypot(dx, dy);
      if (calmo() || ms === 0 || !w) { this.x = x; this.y = y; this.k = k; this.poe(); return; }
      if (d < w0 * .6 && Math.abs(Math.log2(w0 / w1)) < 1.2) { super.vai(x, y, k, ms || 460); return; }
      const R = 1.38, R2 = R * R, d2 = d * d, b0 = (w1 * w1 - w0 * w0 + R2 * R2 * d2) / (2 * w0 * R2 * d || 1), b1 = (w1 * w1 - w0 * w0 - R2 * R2 * d2) / (2 * w1 * R2 * d || 1);
      const r0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0), r1 = Math.log(Math.sqrt(b1 * b1 + 1) - b1), raso = d < 1e-9 * w0 || !isFinite(r1 - r0), S = raso ? Math.abs(Math.log(w1 / w0)) / R : (r1 - r0) / R, T = ms || lim(500, 1700, S * 480), t0 = performance.now();
      const q = t => {
        const e = lim(0, 1, (t - t0) / T), s = suave(e) * S; let u, z;
        if (raso) { u = suave(e); z = w0 * Math.exp((w1 < w0 ? -1 : 1) * R * s); } else { const c = Math.cosh(r0); u = w0 / (R2 * d) * (c * Math.tanh(R * s + r0) - Math.sinh(r0)); z = w0 * c / Math.cosh(R * s + r0); }
        if (e >= 1) { this.raf = 0; this.meta = null; this.x = x; this.y = y; this.k = k; this.poe(); return; }
        this.k = w / z; this.x = w / 2 - (ax + dx * u) * this.k; this.y = h / 2 - (ay + dy * u) * this.k; this.poe(); this.raf = requestAnimationFrame(q);
      };
      this.raf = requestAnimationFrame(q);
    }
  }

  /* ---------- Desenho de cima: SVG ---------- */
  let G, V, est = { ramo: 0, ano: null, tudo: false, foco: 0, lugar: [] }, W = 0, H = 0, U = 1, cel = false;
  const FN = { lug: () => `700 ${cel ? 14 : 15}px Charter, "Bitstream Charter", Georgia, serif`, num: () => `400 ${cel ? 13 : 14}px Charter, "Bitstream Charter", Georgia, serif`, nm: () => `400 ${cel ? 13 : 14}px Charter, "Bitstream Charter", Georgia, serif`, reg: () => `700 ${LR()}px "Bodoni 72", "Bodoni MT", Didot, Georgia, serif`, tit: () => `700 ${cel ? 19 : 23}px "Bodoni 72", "Bodoni MT", Didot, Georgia, serif`, sob: () => `400 ${cel ? 13 : 15}px Charter, "Bitstream Charter", Georgia, serif` };
  const LR = () => regs.size > 4 ? (cel ? 16 : 21) : cel ? 24 : 32; // com muitas regiões, o nome delas é menor
  const larg = (s, f) => { medidor.font = f; return medidor.measureText(s).width; };
  const quantos = (n, a = 'pessoa', b = 'pessoas') => `${n} ${n === 1 ? a : b}`;
  const curto = pos => { const s = semTitulo(pos).split(' ').filter(x => !/^d[aeo]s?$/.test(x)), a = primeiro(pos); const u = s[s.length - 1]; return a.endsWith(u) ? a : `${a} ${u}`; };
  const nomeMapa = pos => { if (innerWidth >= 1400) return semTitulo(pos); const c = curto(pos), p = c.split(' '); return cel && p.length > 2 && c.length > 19 ? `${p[0]} ${p[1][0]}. ${p.slice(2).join(' ')}` : c; };
  const visivel = q => (!est.ramo || ramo(q.pos) === est.ramo) && (est.ano == null || (q.ano != null && q.ano <= est.ano));

  function constroi() {
    const ch = [estado.pistas, estado.esconder, innerWidth >= 1400, cel, W, H].join(); if (ch === feito) return; feito = ch;
    junta(); if (!geo) abreGeo(); svg.style.setProperty('--rN', LR() + 'px');
    G = null; svg.replaceChildren(defsPadroes('mp')); G = S('g'); svg.append(G);
    const cam = {}; for (const k of ['fios', 'halos', 'arcos', 'textos', 'pts', 'nomes', 'rots', 'anosV']) G.append(cam[k] = S('g', { class: 'm-' + k }));
    G.cam = cam;
    for (const r of regs.values()) { r.halo = S('circle', { class: 'mHalo', 'data-r': r.nome }); r.fio = S('path', { class: 'mFio lupa' }); r.pino = S('circle', { class: 'mPino', r: 3.6 }); cam.fios.append(r.fio, r.pino); cam.halos.append(r.halo); }
    for (const l of lugs.values()) {
      l.fio = S('path', { class: 'mFio' }); l.halo = S('circle', { class: `mHalo${l.aprox ? ' aprox' : ''}`, 'data-l': l.slug }); l.quad = !l.gente.length ? S('rect', { class: 'mPapel', 'data-l': l.slug, width: 8, height: 8, x: -4, y: -4 }) : null;
      cam.fios.append(l.fio); cam.halos.append(l.halo); if (l.quad) cam.halos.append(l.quad);
    }
    for (const r of regs.values()) if (!r.gente.length) { r.quad = S('rect', { class: 'mPapel', 'data-r': r.nome, width: 9, height: 9, x: -4.5, y: -4.5 }); cam.halos.append(r.quad); }
    for (const v of viagens) {
      v.el = S('g', { class: `arcoV t${ramo(v.pos)}${v.talvez ? ' talvez' : ''}`, 'data-arco': v.pos }); v.al = S('path', { class: 'alvoA' }); v.b = S('path', { class: 'fundoA' }); v.f = S('path', { class: 'fita' }); v.el.append(v.al, v.b, v.f);
      if (v.grande) { const id = `mv${v.pos}-${v.i}`; v.trilho = S('path', { id, fill: 'none' }); v.tp = S('textPath', { href: '#' + id, startOffset: '50%', 'text-anchor': 'middle' }); v.tx = S('text', { class: 'nmA' }, v.tp); v.lado = S('g', { class: 'nmL' }, S('text'), S('text', { class: 'an' })); v.lt = S('g', { class: `t${ramo(v.pos)} txA`, 'data-arco': v.pos }, v.tx, v.lado); v.el.append(v.trilho); cam.textos.append(v.lt); v.t1 = nomeMapa(v.pos); v.t2 = quando(v); }
      cam.arcos.append(v.el);
    }
    // na ordem do mais novo para o mais antigo, os citados por baixo
    for (const q of [...pares].sort((a, b) => a.pres - b.pres || b.pos - a.pos)) {
      const n = nivel(q.pos), t = ramo(q.pos);
      q.el = S('g', { class: `cel pt t${t} r-${n}${q.pres ? '' : ' so'}${q.talvez ? ' tz' : ''}`, 'data-pos': q.pos, 'data-l': q.lug.slug, tabindex: -1, role: 'button', 'aria-label': `${rotuloFala(q.pos)}. ${relacao(q)}` });
      q.c = S('circle', { class: `casa n-${n}`, r: 5, style: n === 'pista' ? `fill:url(#mph${t})` : null }); q.fd = S('circle', { class: 'fd', r: 6 }); q.el.append(q.fd, q.c); if (q.talvez) q.el.append(q.tz = S('circle', { class: 'orb', r: 8 }));
      cam.pts.append(q.el);
    }
    const rot = (o, at, linhas) => { const g = S('g', { class: 'mRot', role: 'button', tabindex: 0, ...at }); g.append(S('rect', { class: 'alvo' })); o.txt = linhas.map(c => { const t = S('text', { class: c }); g.append(t); return t; }); o.rot = g; cam.rots.append(g); };
    for (const r of regs.values()) rot(r, { 'data-r': r.nome }, ['rN', 'rS', 'rV']);
    for (const l of lugs.values()) { rot(l, { 'data-l': l.slug }, ['lN', 'lC', 'lN']); if (l.aprox) l.rot.append(S('circle', { class: 'mHalo aprox apT', cx: -12, cy: cel ? 11 : 13, r: 5.5 })); }
    medeAberto(); contagem(); limiares(); q0 = null; sujo = true;
  }
  const quando = v => v.ini && v.fim && v.ini !== v.fim ? `entre ${v.ini} e ${v.fim}` : v.fim ? `${v.ini ? 'em' : 'antes de'} ${v.ini && v.ini === v.fim ? v.fim : v.fim + (v.ini ? '' : '')}` : '';

  /* Texto da relação da pessoa com o lugar */
  function relacao(q, aqui = 'aqui') {
    const f = eMulher(q.pos), r = [], ano = x => x.ano ? ` em ${x.ano}` : '', faixa = l => { const a = [...new Set(l.map(x => x.ano).filter(Boolean))].sort((x, y) => x - y); return !a.length ? '' : a.length === 1 ? ` em ${a[0]}` : ` de ${a[0]} a ${a[a.length - 1]}`; };
    if (q.nasceu) r.push(q.nasceu.batismo ? `foi batizad${f ? 'a' : 'o'} ${aqui}${ano(q.nasceu)}` : `${q.nasceu.talvez ? 'deve ter nascido' : 'nasceu'} ${aqui}${ano(q.nasceu)}`);
    if (q.viveu.length && !(q.nasceu?.ano && q.viveu.every(x => x.ano === q.nasceu.ano))) { const c = q.viveu.filter(x => !x.talvez); r.push(c.length ? `viveu ou apareceu ${aqui}${faixa(c)}` : `talvez tenha ${aqui ? 'aparecido ' + aqui : 'aparecido'}${faixa(q.viveu)}`); }
    if (q.morreu) r.push(`${q.morreu.talvez ? 'deve ter morrido' : 'morreu'} ${aqui}${ano(q.morreu)}`);
    if (!r.length) r.push(`só é citad${f ? 'a' : 'o'} ${aqui}${faixa(q.citada)}`);
    const s = r.length > 1 ? r.slice(0, -1).join(', ') + ' e ' + r[r.length - 1] : r[0];
    return maiuscula(s.replace(/ {2,}/g, ' ').trim());
  }

  /* Pessoas com nome: poucas viram lista; muitas viram uma roda, com o lugar no meio */
  const LH = () => cel ? 36 : 21;
  function medeAberto() {
    for (const l of lugs.values()) {
      const n = l.gente.length, lh = LH(), fn = FN.nm(); l.nomes = [];
      l.lt = larg(l.nome, FN.tit());
      if (!n) { l.cx = [-10, -10, 10, 10]; continue; }
      const ws = l.gente.map(q => { q.nm = nomeMapa(q.pos); return q.wn = larg(q.nm, fn); }), mw = Math.max(...ws);
      if (n <= 5) {
        l.gente.forEach((q, i) => { q.vn = [0, (i - (n - 1) / 2) * lh, 1]; }); const hh = n * lh / 2;
        l.tit = [-6, -hh - (cel ? 26 : 30)]; l.cx = [-14, -hh - (cel ? 28 : 34), Math.max(mw + 18, l.lt), hh + 4]; l.fr = 0;
      } else {
        const m = Math.ceil(n / 2), b = m * lh / 2 + lh * .5, a = Math.min(cel ? 60 : b * 1.04, Math.max(30, (Math.min(W, 1100) - 20) / 2 - mw - 14)), dentro = l.lt < 2 * a - 46 && n > 11;
        l.gente.forEach((q, i) => { const d = i < m, j = d ? i : n - 1 - i, k = d ? m : n - m, y = (j - (k - 1) / 2) * lh; q.vn = [(d ? 1 : -1) * a * Math.sqrt(Math.max(.02, 1 - (y / b) ** 2)), y, d ? 1 : -1]; });
        l.tit = dentro ? [-l.lt / 2, -24] : [-l.lt / 2, -b - (cel ? 24 : 30)]; l.cx = [-a - mw - 16, dentro ? -b : -b - 34, a + mw + 16, b]; l.fr = [a, b];
      }
      for (const q of l.gente) {
        const g = S('g', { class: `nm t${ramo(q.pos)}${q.pres ? '' : ' so'}`, 'data-pos': q.pos, 'data-l': l.slug }), d = q.vn[2];
        g.append(S('rect', { x: d > 0 ? -10 : -q.wn - 12, y: -lh / 2, width: q.wn + 22, height: lh, class: 'alvo' }), S('text', { x: d * 10, y: 4.6, 'text-anchor': d > 0 ? 'start' : 'end' })); g.lastChild.textContent = q.nm; q.ng = g; G.cam.nomes.append(g);
      }
    }
  }
  /* Quantos aparecem com o ano e o ramo de agora */
  function contagem() {
    for (const o of [...regs.values(), ...lugs.values()]) {
      const g = (o.lugs ? o.gente.map(x => x.pos).map(p => { const l = porPos.get(p).filter(q => q.reg === o && visivel(q)); return l.length ? { pres: l.some(q => q.pres) } : null; }) : o.gente.filter(visivel)).filter(Boolean);
      o.n = g.filter(q => q.pres).length; o.nc = g.length - o.n;
    }
    for (const r of regs.values()) {
      const s = r.n ? quantos(r.n) : r.nc ? '' : r.papeis && est.ano == null && !est.ramo ? quantos(r.papeis, 'papel', 'papéis') : 'ninguém', c = r.nc ? (r.n ? `e mais ${r.nc} só citad${r.nc > 1 ? 'as' : 'a'}` : `${quantos(r.nc)} só citad${r.nc > 1 ? 'as' : 'a'}`) : '';
      r.linhas = [cel ? NOME_REG[r.nome] || r.nome : r.nome, cel ? s || c : [s, c].filter(Boolean).join(' ')]; if (r === ordem[0] && r.n) r.linhas[2] = 'Chegar perto'; r.rot.classList.toggle('vaz', !r.n); r.vazio = !r.n && !r.nc && (est.ano != null || !!est.ramo); if (r.vazio) r.linhas = [r.linhas[0], ''];
      r.txt.forEach((t, i) => { t.textContent = r.linhas[i] || ''; }); r.rot.setAttribute('aria-label', `${r.nome}, ${[s, c].filter(Boolean).join(' ')}. Chegar perto`);
      if (!r.w || !(est.ramo || est.ano != null)) r.w = Math.max(larg(r.linhas[0], r.n ? FN.reg() : FN.tit()), larg(r.linhas[1], FN.sob()), r.linhas[2] ? larg(r.linhas[2], FN.sob()) + 16 : 0); r.h = LR() * 1.1 + (cel ? 16 : 19) * (r.linhas.length - 1);
    }
    for (const l of lugs.values()) {
      const c = l.n ? String(l.n) : l.nc ? 'só citação' : l.papeis && est.ano == null && !est.ramo ? (cel ? '' : quantos(l.papeis, 'papel', 'papéis')) : '';
      const p = cel && l.nome.length > 11 ? quebra(l.nome, 2)?.l : null; l.ln = p || [l.nome]; l.cont = c; l.w1 = larg(l.ln[l.ln.length - 1], FN.lug()); if (!l.w || !(est.ramo || est.ano != null)) l.w = Math.max(larg(l.ln[0], FN.lug()), l.w1 + (c ? 6 + larg(c, FN.num()) : 0)); l.h = (cel ? 18 : 19) + (p ? 15 : 0); l.vazio = !l.n && !l.nc && (est.ano != null || !!est.ramo);
      l.rot.setAttribute('aria-label', `${l.nome}, ${l.n ? quantos(l.n) : c || (l.vazio ? 'ninguém até aqui' : quantos(l.papeis, 'papel', 'papéis'))}${l.aprox ? ', ponto aproximado' : ''}. Abrir o lugar`);
    }
    if (marg.firstChild) margem();
  }

  /* ---------- Quando cada buquê se abre ---------- */
  const espR = () => 12.6 * U, ESP = () => cel ? 10.5 : 14.5, ESP0 = () => cel ? 6 : 6.8; // distância entre pontos: a maior que couber sem um buquê bater no outro
  /* Tudo que depende do zoom é calculado antes, em degraus de 8%, e lido com uma média entre dois degraus */
  const K0 = 2.2, PK = Math.log(1.08), NK = 118, grau1 = k => lim(0, NK - 1.001, Math.log(k / K0) / PK);
  const espL = (r, k) => { const t = r.esp; if (!t) return ESP(); const u = grau1(k), i = Math.floor(u); return lerp(t[i], t[i + 1], u - i); };
  const rL = (l, k) => l.gente.length ? l.raio * espL(l.reg, k) + (cel ? 3.5 : 5) : cel ? 7 : 9;
  const desl = (o, k) => { const t = o.des; if (!t) return [0, 0]; const u = grau1(k), i = Math.floor(u); return [lerp(t[2 * i], t[2 * i + 2], u - i), lerp(t[2 * i + 1], t[2 * i + 3], u - i)]; };
  const zReg = r => r.gente.length ? r.raio * espR() + 6 : 9, saiu = (r, k) => Math.hypot(...desl(r, k)) > zReg(r) + 2; // saiu: o buquê está fora do ponto certo, preso por um fio
  const cReg = (r, k) => { const [a, b] = desl(r, k); return [r.X * k + a, r.Y * k + b]; };
  const livre = () => { const l = areaLivre(W, H), g = $('#legenda'); if (!cel && g.open && painel.hidden) l.r -= g.offsetWidth + 24; return l; };
  const altoDe = l => l.gente.length ? l.cx[3] - l.cx[1] + 14 : 26;
  function centro(l, k, ab = 0) { // onde fica o meio do lugar: fechado, com o desvio de quem tem vizinho perto; com os nomes abertos, no ponto certo
    const [a, b] = desl(l, k); let y = 0;
    if (l.par) { if (!l.gente.length) ab = ab || l.par.v; y = l.par.gente.length ? l.par.cx[3] : 20; for (const o of l.par.juntos) { if (o === l) break; y += altoDe(o); } y += l.gente.length ? 14 - l.cx[1] : 20; }
    return [l.X * k + lerp(a, 0, ab), l.Y * k + lerp(b, y, ab)];
  }
  /* Buquês que se tapariam são afastados, o mínimo que der, e ficam presos por um fio ao ponto certo.
     Vai do zoom mais perto para o mais longe, e cada degrau começa de onde o outro parou: assim nada pula. */
  function afasta() {
    const R = [...regs.values()], L = [...lugs.values()], tudo = [...R, ...L]; for (const o of tudo) { o.des = new Float64Array(NK * 2); o.sx = o.sy = 0; }
    for (let i = NK - 1; i >= 0; i--) {
      const k = K0 * Math.exp(PK * i), D = [];
      for (const r of R) if (k < r.kAbre * 1.09) D.push({ o: r, r, reg: true, x: r.X * k, y: r.Y * k, z: zReg(r) });
      for (const l of L) if (k > l.reg.kAbre * .86) D.push({ o: l, r: l.reg, reg: false, x: l.X * k, y: l.Y * k, z: rL(l, k) });
      for (const d of D) { d.a = d.x + d.o.sx; d.b = d.y + d.o.sy; }
      for (let n = 0; n < 60; n++) {
        let bateu = false;
        if (n < 52) for (const d of D) { d.a += (d.x - d.a) * .07; d.b += (d.y - d.b) * .07; }
        for (let p = 0; p < D.length; p++) for (let q = p + 1; q < D.length; q++) {
          const A = D[p], B = D[q]; if (A.reg !== B.reg && A.r === B.r) continue;
          let dx = B.a - A.a, dy = B.b - A.b; const m = A.z + B.z + 3; if (Math.abs(dx) >= m || Math.abs(dy) >= m) continue;
          let h = Math.hypot(dx, dy); if (h >= m) continue; const f = m - h; if (h < .01) { dx = Math.cos(q * 2.4); dy = Math.sin(q * 2.4); h = 1; }
          const w = B.z * B.z / (A.z * A.z + B.z * B.z); A.a -= dx / h * f * w; A.b -= dy / h * f * w; B.a += dx / h * f * (1 - w); B.b += dy / h * f * (1 - w); bateu = true;
        }
        if (!bateu && D.every(d => Math.abs(d.a - d.x) + Math.abs(d.b - d.y) < .2)) break;
      }
      for (const d of D) { d.o.sx = d.a - d.x; d.o.sy = d.b - d.y; }
      for (const o of tudo) { o.des[2 * i] = o.sx; o.des[2 * i + 1] = o.sy; }
    }
  }
  let kNomeMax = 0;
  function limiares() {
    const L = [...lugs.values()], c = l => l.gente.length ? [l.raio, cel ? 3.5 : 5] : [0, cel ? 7 : 9]; for (const l of L) { l.kNome = 1e9; l.des = null; }
    for (const r of regs.values()) {
      // para cada zoom, o maior espaço entre pontos que não faz um buquê bater no outro
      const lim2 = []; for (const a of r.lugs) for (const b of L) if (a !== b && a.par !== b && b.par !== a && !(a.par && a.par === b.par)) { const [p, u] = c(a), [q, v] = c(b); if (p + q > 0) lim2.push([Math.hypot(a.X - b.X, a.Y - b.Y) / (p + q), (u + v + 1) / (p + q)]); }
      const solto = [...Array(NK)].map((_, i) => Math.min(ESP(), ...lim2.map(([d, s]) => d * K0 * Math.exp(PK * i) - s)));
      r.esp = solto.map(s => Math.max(ESP0(), s)); r.kAbre = 0; r.des = null;
      // a região se abre quando os lugares dela já não se tapam, ou, no máximo, quando ela inteira está enquadrada
      const i0 = solto.findIndex(s => s >= ESP0()), cheio = quadroDe(r).k; r.kAbre = Math.max(r.lugs.length > 1 ? 34 : 24, Math.min(i0 < 0 ? 1e9 : K0 * Math.exp(PK * (i0 + .5)), cheio * .8));
    }
    afasta();
    for (const r of regs.values()) r.abertura = Math.max(r.kAbre, quadroDe(r).k * (r.lugs.length > 3 ? 1.22 : .7));
    // os nomes se abrem quando a caixa deles não encosta em ninguém. Começa pelos lugares com pouca gente.
    const caixa = (l, k, ab) => { const [x, y] = centro(l, k, ab && l.gente.length ? 1 : 0); if (ab && l.gente.length) return [x + l.cx[0] - 6, y + l.cx[1] - 4, x + l.cx[2] + 6, y + l.cx[3] + 4]; const z = rL(l, k) + 2; return [x - z, y - z, x + z, y + z]; };
    const falta = new Set(L.filter(l => l.gente.length && !l.par).map(l => [l, ...l.juntos]).sort((a, b) => a.reduce((s, l) => s + l.gente.length, 0) - b.reduce((s, l) => s + l.gente.length, 0)));
    for (let z = 24; z < 16000 && falta.size; z *= 1.05) {
      const bx = new Map(L.map(o => [o, caixa(o, z, o.kNome <= z)]));
      for (const g of falta) {
        if (z < g[0].reg.abertura) continue;
        const cs = g.map(l => { if (l.gente.length) return caixa(l, z, true); const [x, y] = centro(l, z, 1); return [x - 12, y - 12, x + 150, y + 12]; });
        if (L.some(o => { if (g.includes(o)) return false; const d = bx.get(o); return cs.some(c => c[0] < d[2] && d[0] < c[2] && c[1] < d[3] && d[1] < c[3]); })) continue;
        falta.delete(g); g.forEach((l, i) => { if (l.gente.length) { l.kNome = z; bx.set(l, cs[i]); } });
      }
    }
    for (const g of falta) for (const l of g) if (l.gente.length) l.kNome = Math.max(4200, l.reg.abertura);
    kNomeMax = Math.max(0, ...L.filter(l => l.kNome < 1e8).map(l => l.kNome)); V.max = Math.max(4200, kNomeMax * 1.5);
  }

  /* ---------- Enquadrar ---------- */
  const folga = () => cel ? { t: 34, r: 26, b: 112, l: 26 } : { t: 52, r: 56, b: 104, l: 56 };
  function encaixa(b, f, kmax = 1e9, kmin = 0) { // b em graus já projetados
    const l = livre(), aw = Math.max(60, l.r - l.l - f.l - f.r), ah = Math.max(60, l.b - l.t - f.t - f.b), k = Math.max(kmin, Math.min(kmax, aw / Math.max(1e-6, b[2] - b[0]), ah / Math.max(1e-6, b[3] - b[1])));
    return { k, x: l.l + f.l + aw / 2 - (b[0] + b[2]) / 2 * k, y: l.t + f.t + ah / 2 - (b[1] + b[3]) / 2 * k };
  }
  /* o maior zoom em que tudo o que se vê desses lugares cabe na parte livre da tela */
  function encaixaLug(ls, f, kmax, kmin = 3) {
    const l = livre(), aw = l.r - l.l - f.l - f.r, ah = l.b - l.t - f.t - f.b; let k = kmax, b;
    for (; ; k /= 1.03) {
      b = [1e9, 1e9, -1e9, -1e9]; const poe = (x, y, x0, y0, x1, y1) => { b[0] = Math.min(b[0], x + x0); b[1] = Math.min(b[1], y + y0); b[2] = Math.max(b[2], x + x1); b[3] = Math.max(b[3], y + y1); };
      for (const o of ls) { if (k < o.reg.kAbre) { const [x, y] = cReg(o.reg, k), z = o.reg.raio * espR() + 8; poe(x, y, -z, -z, z, z); continue; } const ab = k >= o.kNome, [x, y] = centro(o, k, ab ? 1 : 0); if (ab) poe(x, y, ...o.cx); else { const z = rL(o, k); poe(x, y, -z, -z, z, z); } }
      if (k <= Math.max(kmin, V.min) || (b[2] - b[0] <= aw && b[3] - b[1] <= ah)) break;
    }
    return { k, x: l.l + f.l + aw / 2 - (b[0] + b[2]) / 2, y: l.t + f.t + ah / 2 - (b[1] + b[3]) / 2 };
  }
  const caixaDe = l => [Math.min(...l.map(o => o.X)), Math.min(...l.map(o => o.Y)), Math.max(...l.map(o => o.X)), Math.max(...l.map(o => o.Y))];
  function quadroDe(r) {
    const l = r.lugs.filter(o => o.gente.length || !cel), kmin = r.kAbre * 1.03;
    return encaixaLug(l.length ? l : r.lugs, cel ? { t: 24, r: 44, b: 112, l: 64 } : { t: 26, r: 130, b: 88, l: 150 }, Math.max(220, kmin), kmin);
  }
  /* A vista de longe: a caixa de todos os lugares com gente, com uma folga em volta */
  function mundo() {
    const t = [...lugs.values()], g = t.filter(l => l.gente.length), u = g.length ? g : t; let b = [-74, my(6), -34, my(-34)]; // sem lugar nenhum, o Brasil
    if (u.length) { const c = caixaDe(u), f = Math.max(2.5, Math.max(c[2] - c[0], c[3] - c[1]) * .05); b = [c[0] - f, c[1] - f, c[2] + f, c[3] + f]; }
    return encaixa(b, cel ? { t: 26, r: 18, b: 112, l: 18 } : { t: 24, r: 40, b: 80, l: 40 }, 20);
  }

  /* ---------- Rótulos sem bater ---------- */
  /* texto, [lon, lat] candidatos, k de, k até, letra, giro. Países e estados vêm do 1a-geo.js */
  const GEONOMES = (() => {
    const T = { 1: [3.2, 70, 18], 0: [17, 330, 14.5], 2: [9, 130, 15.5], 3: [22, 240, 14] };
    const l = [1, 0, 2, 3].flatMap(p => GEO.nomes.filter(n => n[3] === p && n[0] !== 'Brasil').map(([t, x, y]) => [t, [[x, y]], ...T[p]]));
    return [['Brasil', [[-55, -9], [-57, -13], [-52, -17]], 3, 20, 25], ['Oceano Atlântico', [[-54, 29], [-24, 12], [-8, -24], [-20, -14], [-33, -28], [-30, 24], [-49, 27], [-14, -6]], 3, 40, 26], ['Oceano Atlântico', [[-33, -27], [-36, -3], [-39, -24], [-34, -20], [-13, 38]], 40, 110, 20], ['Oceano Pacífico', [[-100, -20], [-88, -28], [-90, -4], [175, 20]], 3, 40, 24], ['Oceano Índico', [[78, -18], [70, -28]], 3, 40, 24], ['Mar Mediterrâneo', [[17, 34.6], [6, 38.6]], 10, 70, 14.5], ['Linha do Equador', [[-22, 1.1], [-30, 1.1], [-14, 1.1], [-40, 1.1]], 7, 60, 13.5], ...l];
  })();
  const fGeo = z => `italic ${z}px ${z > 15 ? '"Bodoni 72", "Bodoni MT", Didot, Georgia, serif' : 'Charter, "Bitstream Charter", Georgia, serif'}`;
  let geoV = [], obs = () => 0;
  function resolve(k) {
    const ob = [], poe = (x0, y0, x1, y1, p = 1) => ob.push([x0, y0, x1, y1, p]), circ = (x, y, r) => { for (const [a, b] of [[.97, .32], [.76, .72], [.32, .97]]) poe(x - a * r, y - b * r, x + a * r, y + b * r, 1.1); };
    const soma = b => { let s = 0; for (const o of ob) { const ix = Math.min(b[2], o[2]) - Math.max(b[0], o[0]), iy = Math.min(b[3], o[3]) - Math.max(b[1], o[1]); if (ix > 0 && iy > 0) s += ix * iy * o[4]; } return s; };
    const A = V.meta && Math.abs(Math.log2(V.meta.k / k)) < .25 ? V.meta : V, es = k / A.k, lv = livre(), jn = [(lv.l - A.x) * es, (lv.t - A.y) * es, (lv.r - A.x) * es, (lv.b - (cel && !painel.hidden ? 0 : cel ? 100 : 62) - A.y) * es];
    const foraJ = (b, x, y) => x > jn[0] && x < jn[2] && y > jn[1] && y < jn[3] && (b[0] < jn[0] || b[2] > jn[2] || b[1] < jn[1] || b[3] > jn[3]);
    const F = [];
    for (const r of regs.values()) {
      if (!r.alvo) { const [x, y] = cReg(r, k), z = zReg(r); circ(x, y, z); if (saiu(r, k)) poe(r.X * k - 7, r.Y * k - 7, r.X * k + 7, r.Y * k + 7, 2); F.push({ o: r, x, y, z, reg: true }); continue; }
      for (const l of r.lugs) {
        const [x, y] = centro(l, k, l.alvo);
        if (l.alvo) { for (const q of l.gente) { const [a, b, d] = q.vn, lh = LH(); poe(x + a + (d > 0 ? -8 : -q.wn - 14), y + b - lh / 2, x + a + (d > 0 ? q.wn + 14 : 8), y + b + lh / 2); } l.pos = [l.tit[0], l.tit[1]]; poe(x + l.tit[0] - 2, y + l.tit[1] - 2, x + l.tit[0] + l.lt + 4, y + l.tit[1] + 26); l.ver = 1; l.fioR = null; }
        else { const z = rL(l, k); circ(x, y, z); F.push({ o: l, x, y, z }); }
      }
    }
    // as grandes viagens também pesam, mas pouco: um nome pode encostar nelas se não houver outro jeito
    const linhas = viagens.filter(v => (v.grande || est.tudo) && v.pts && visivel(v.de) && visivel(v.para)).map(v => v.pts), lado = (ax, ay, bx, by, x, y) => (bx - ax) * (y - ay) - (by - ay) * (x - ax);
    const cruza = b => { let n = 0; for (const p of linhas) for (let i = 1; i < p.length; i++) { const [ax, ay] = p[i - 1], [bx, by] = p[i]; if (Math.max(ax, bx) < b[0] || Math.min(ax, bx) > b[2] || Math.max(ay, by) < b[1] || Math.min(ay, by) > b[3]) continue; const s = [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]].map(c => lado(ax, ay, bx, by, ...c) > 0); if (s.some(Boolean) && !s.every(Boolean)) { n++; break; } } return n; };
    F.sort((a, b) => !!b.reg - !!a.reg || (b.o.n || 0) - (a.o.n || 0));
    for (const f of F) {
      const { o, x, y, z } = f, w = o.w, h = o.h, g = 5, C = [];
      for (const d of f.reg ? [0, 16] : cel ? [0, 10, 22, 36, 54] : [0, 12, 26, 44]) { const e = z + g + d, i = z * .72 + 3 + d; C.push([e, -h / 2, d], [-e - w, -h / 2, d], [-w / 2, -e - h + 2, d], [-w / 2, e - 2, d], [i, -i - h + 6, d], [i, i - 6, d], [-i - w, -i - h + 6, d], [-i - w, i - 6, d]); }
      let m = null, mn = 1e9; C.forEach((c, i) => { const b = [x + c[0] - 3, y + c[1] - 2, x + c[0] + w + 3, y + c[1] + h + 2], s = soma(b) + cruza(b) * 70 + (foraJ(b, x, y) ? 260 : 0) + i * .4 + c[2] * .6 - (o.ci === i ? 5 : 0); if (s < mn) { mn = s; m = c; m.i = i; } });
      o.ci = m.i; o.pos = [m[0], m[1]]; o.ver = f.reg || mn < 200 || mn < 420 && foraJ([x + m[0], y + m[1], x + m[0] + w, y + m[1] + h], x, y) ? 1 : 0; o.fioR = m[2] > 10 ? [z, m] : null;
      if (o.ver) poe(x + m[0] - 3, y + m[1] - 2, x + m[0] + w + 3, y + m[1] + h + 2);
    }
    const escritos = []; for (const v of viagens) if (v.grande) {
      v.mostraL = 0; v.mostraT = 0; if (!v.meio || !v.pode) continue;
      const s = v.t1 + (v.t2 ? ', ' + v.t2 : ''), fn = `italic ${cel ? 13 : 15}px Charter, "Bitstream Charter", Georgia, serif`, wt = larg(s, fn);
      const s2 = v.fim && `${primeiro(v.pos).split(' ')[0]}, ${v.ini ? 'até' : 'antes de'} ${v.fim}`, cabe1 = v.comp > wt * 1.16;
      if (cabe1 || (s2 && v.comp > larg(s2, fn) * 1.12 && v.comp < 400)) { v.mostraT = 1; v.tp.textContent = cabe1 ? s : s2;
        const wq = (cabe1 ? wt : larg(s2, fn)) / v.comp / 2, N = v.pts.length - 1, r0 = v.pts[0][0] > v.pts[N][0], outros = [...linhas.filter(l => l !== v.pts).flat(), ...[...regs.values()].filter(r => !r.alvo && saiu(r, k)).map(r => [r.X * k, r.Y * k])]; let mo = .5, mn = 1e9, pior = 0;
        for (const o of [.5, .43, .57, .36, .64, .29, .71, .22, .78]) { // o pedaço do caminho em que o nome bate menos nos outros nomes e traços
          if (o - wq < .02 || o + wq > .98) continue; let c = Math.abs(o - .5) * 3, t = 0;
          for (let i = Math.ceil((o - wq) * N); i <= (o + wq) * N; i++) { const [x, y] = v.pts[r0 ? N - i : i]; if (soma([x - 7, y - 12, x + 7, y + 5]) > 12 || escritos.some(([a, b]) => Math.hypot(a - x, b - y) < 19)) t++; for (const [a, b] of outros) if (Math.hypot(a - x, b - y) < 13) { c += .3; break; } }
          if (c + t * 2 < mn) { mn = c + t * 2; mo = o; pior = t; }
        }
        if (mn > 1e8 || pior > 1) { v.mostraT = 0; continue; } // sem lugar limpo, o nome fica só na dica do mouse
        for (let i = Math.ceil((mo - wq) * N); i <= (mo + wq) * N; i++) { const [x, y] = v.pts[r0 ? N - i : i]; escritos.push([x, y]); poe(x - 10, y - 14, x + 10, y + 6); }
        v.tp.setAttribute('startOffset', `${n1(mo * 100)}%`); v.bate = mn; v.vira = 0; const L = r0 ? [...v.pts].reverse() : v.pts;
        for (const r of regs.values()) if (!r.alvo && saiu(r, k)) for (let i = 0; i < N; i++) { const [x, y] = L[i], [u, z] = L[i + 1], D = Math.hypot(u - x, z - y) || 1; if (Math.hypot(r.X * k - x - (z - y) / D * 12, r.Y * k - y + (u - x) / D * 12) < 13) v.vira = 1; }
        continue; }
      const a = curto(v.pos), w = Math.max(larg(a, fn), larg(v.t2, fn)), h = 34, [mx, my1, nx, ny] = v.meio; let m = null, mn = 42;
      for (const d of [8, 16, 28]) for (const u of [0, -14, 14, -28, 28]) { const cx = mx + nx * d - ny * u, cy = my1 + ny * d + nx * u, x = nx > 0 ? cx : cx - w, y = cy - h / 2, q = [x - 2, y, x + w + 2, y + h], t = soma(q) + cruza(q) * 45 + (foraJ(q, mx, my1) ? 80 : 0) + d * .3 + Math.abs(u) * .2; if (t < mn) { mn = t; m = [x, y]; } }
      if (m) { v.mostraL = 1; v.lp = [m[0], m[1], nx > 0 ? 'start' : 'end', w]; v.lado.children[0].textContent = a; v.lado.children[1].textContent = v.t2; poe(m[0] - 3, m[1], m[0] + w + 3, m[1] + h); }
    }
    obs = soma; const lados = new Set();
    for (const v of viagens) if (v.pos === est.foco) {
      let m = 1, mn = 1e9; const ch = [v.de.lug.slug, v.para.lug.slug], par = [...ch].sort().join(), or = ch[0] < ch[1] ? 1 : -1;
      for (const sg of v.grande ? [1] : [1, -1]) { v.pts = null; traca(v, k, true, sg); if (!v.pts) break; let s = lados.has(par + sg * or) ? 40 : 0; v.pts.forEach(([x, y], i) => { if (i > 1 && i < v.pts.length - 2 && soma([x - 3, y - 3, x + 3, y + 3]) > 4) s++; }); if (s < mn) { mn = s; m = sg; } }
      v.sg = m; lados.add(par + m * or);
    }
    geoV = [];
    for (const [t, c, k0, k1, z0, giro] of GEONOMES) {
      if (k < k0 || k > k1 || (regs.has(t) && !regs.get(t).alvo)) continue; const z = cel ? Math.max(12.5, z0 * .82) : z0, ls = (cel && k < 40 ? t.replace('Oceano ', 'Oceano|') : t).split('|'), esp = z > 18 ? 2 : .4, w = Math.max(...ls.map(s => larg(s, fGeo(z)) + s.length * esp)), h = ls.length * z * 1.15;
      for (const [lo, la] of c) { const x = lo * k, y = my(la) * k, b = giro ? [x - w * .48, y - w * .36, x + w * .48, y + w * .36] : [x - w / 2 - 4, y - h / 2, x + w / 2 + 4, y + h / 2]; if (soma(b) > 4 || (!giro && cruza(b)) || (k < 14 && foraJ(b, (b[0] + b[2]) / 2, (b[1] + b[3]) / 2))) continue; geoV.push({ ls, x: lo, y: my(la), z, giro, esp, a: lim(0, 1, Math.min(Math.log2(k / k0) * 3, Math.log2(k1 / k) * 3) + .15) }); poe(...b); break; }
    }
  }

  /* ---------- Um quadro ---------- */
  let raf = 0, sujo = true, q0 = null, k0 = 0, arcoEm = null, flor = 1, florT = 0;
  let focar = null;
  const pede = () => { if (!raf) raf = requestAnimationFrame(quadro); };
  const DUR = 430;
  function anda(o, alvo, agora) { // abre ou fecha no tempo, não no zoom: parado, nada fica pela metade
    if (o.alvo !== alvo) { o.de = o.v; o.alvo = alvo; o.t0 = agora; o.mudou = true; }
    if (o.v !== o.alvo) { const t = calmo() || !o.t0 ? 1 : lim(0, 1, (agora - o.t0) / DUR); o.v = t >= 1 ? o.alvo : lerp(o.de, o.alvo, suave(t)); return true; }
    return false;
  }
  function quadro(agora = performance.now()) {
    raf = 0; if (!G || !W) return;
    const { x, y, k } = V; let vivo = false, abriu = false;
    for (const r of regs.values()) { const h = r.alvo ? .94 : 1, a = k >= r.kAbre * h ? 1 : 0; if (r.alvo !== a) abriu = true; if (anda(r, a, agora)) vivo = true; for (const l of r.lugs) { const b = a && k >= l.kNome * (l.alvo ? .95 : 1) ? 1 : 0; if (l.alvo !== b) abriu = true; if (anda(l, b, agora)) vivo = true; } }
    if (florT) { flor = lim(0, 1, (agora - florT) / 800); if (flor >= 1) florT = 0; vivo = true; }
    const q = Math.round(Math.log2(k) * 7);
    if (k !== k0 || vivo || sujo || abriu) {
      if (q !== q0 || sujo || abriu) { const kb = Math.pow(2, q / 7); if (abriu) for (const o of [...regs.values(), ...lugs.values()]) o.ci = null; viagens.forEach(v => { v.pts = null; if (v.grande || est.tudo) traca(v, kb, true); }); resolve(kb); q0 = q; }
      coloca(k); k0 = k; sujo = false;
    } else if (arcoEm && (Math.abs(arcoEm[0] - x) > W * .8 || Math.abs(arcoEm[1] - y) > H * .8)) arcos(k);
    G.setAttribute('transform', `translate(${n2(x)} ${n2(y)})`);
    pinta(x, y, k);
    if (vivo) pede(); else if (focar && focar.alvo && !V.raf) { const l = [...focar.lugs].sort((a, b) => b.n - a.n)[0]; focar = null; l.rot.focus({ preventScroll: true }); }
  }
  const tr = (e, x, y, s) => e.setAttribute('transform', `translate(${n1(x)} ${n1(y)})${s != null && s !== 1 ? ` scale(${n2(s)})` : ''}`), op = (e, o) => { o = n2(o); if (e._o !== o) { e._o = o; e.style.opacity = o; e.style.display = o ? '' : 'none'; } };
  const elast = t => t >= 1 ? 1 : 1 - Math.pow(1 - t, 3) * Math.cos(t * 2.2);
  function coloca(k) {
    const eR = espR(), foco = est.foco;
    for (const r of regs.values()) {
      const [rx, ry] = cReg(r, k), eL = espL(r, k), z = r.gente.length ? r.raio * eR + 6 : 0, some = 1 - r.v;
      const px = r.X * k, py = r.Y * k, D = Math.hypot(rx - px, ry - py), so = z && D > z + 2; op(r.pino, so ? some : 0); op(r.fio, so ? some : 0);
      if (so) { tr(r.pino, px, py); r.fio.setAttribute('d', `M${n1(px)} ${n1(py)}L${n1(rx - (rx - px) / D * z)} ${n1(ry - (ry - py) / D * z)}`); }
      r.halo.setAttribute('r', n1(Math.max(.1, z * (florT ? elast(flor) : 1)))); tr(r.halo, rx, ry); op(r.halo, z ? some * (r.vazio ? .4 : 1) : 0); if (r.quad) { tr(r.quad, rx, ry); op(r.quad, some); }
      poeRot(r, rx, ry, r.alvo ? 0 : 1);
      for (const l of r.lugs) {
        const [cx, cy] = centro(l, k, l.v), z2 = rL(l, k), v = l.v, x = lerp(rx, cx, r.v), y = lerp(ry, cy, r.v); l.at = [x, y]; l.zr = lerp(lerp(z, z2, r.v), 9, v);
        const zz = l.gente.length ? lerp(z2, l.fr ? l.fr[1] - 6 : z2 * .8, v) : 9; l.halo.setAttribute('r', n1(zz)); tr(l.halo, x, y); op(l.halo, l.quad ? 0 : r.v * (1 - v) * (l.vazio ? .4 : 1)); if (l.quad) { tr(l.quad, x, y); op(l.quad, r.v * (l.vazio ? .4 : 1)); }
        const px = l.X * k, py = l.Y * k; let d = ''; // fio até o ponto certo do mapa, com uma bolinha, quando o lugar foi para o lado
        if (r.v && !l.alvo) { const dx = px - x, dy = py - y, D = Math.hypot(dx, dy) || 1; if (D > z2 + 4) d += `M${n1(x + dx / D * z2)} ${n1(y + dy / D * z2)}L${n1(px)} ${n1(py)}m-1.6 0a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0`; }
        if (l.fioR && !l.alvo) { const [zr, m] = l.fioR, tx = lim(m[0], m[0] + l.w, 0), ty = lim(m[1] + 3, m[1] + l.h - 3, 0), D = Math.hypot(tx, ty) || 1; d += `M${n1(x + tx / D * zr)} ${n1(y + ty / D * zr)}L${n1(x + tx)} ${n1(y + ty)}`; }
        l.fio.setAttribute('d', d); op(l.fio, r.v);
        poeRot(l, x, y, r.alvo ? 1 : 0);
        for (const q of l.gente) {
          const a = q.vr, b = q.vl, f = florT ? elast(lim(0, 1, flor * 1.7 - Math.hypot(a[0], a[1]) / 9)) : 1;
          let qx = lerp(rx + a[0] * eR * f, cx + b[0] * eL, r.v), qy = lerp(ry + a[1] * eR * f, cy + b[1] * eL, r.v); if (v) { qx = lerp(qx, cx + q.vn[0], v); qy = lerp(qy, cy + q.vn[1], v); }
          let z3 = lerp(lerp(eR, eL, r.v) * .43, cel ? 6 : 6.2, v); if (!q.pres && !(r.v < .5 && porPos.get(q.pos).some(o => o.reg === r && o.pres))) z3 *= .56;
          q.x = qx; q.y = qy; q.z = z3; const ve = visivel(q); q.ap = ve && (q.dono || r.v > .02);
          tr(q.el, qx, qy); q.c.setAttribute('r', n2(z3 * f)); q.fd.setAttribute('r', n2(z3 * f + 1.6)); if (q.tz) { q.tz.setAttribute('r', n2(z3 + 3.4)); op(q.tz, r.v); }
          op(q.el, !ve ? 0 : (q.dono ? 1 : r.v) * (foco && foco !== q.pos ? .16 : 1));
          if (q.ng) { tr(q.ng, qx, qy); op(q.ng, ve ? lim(0, 1, v * 2.2 - 1.2) * (foco && foco !== q.pos ? .25 : 1) : 0); }
        }
      }
    }
    arcos(k);
  }
  function poeRot(o, x, y, ve) {
    const p = o.pos || [0, 0], ch = `${o.alvo}|${o.ci}|${ve}|${o.ver}`, aberto = !o.lugs && o.alvo;
    if (o.ch !== ch) { o.ch = ch; if (!calmo() && !sujo) { o.rot.classList.remove('surge'); void o.rot.getBBox; o.rot.classList.add('surge'); } vesteRot(o, aberto); }
    const X = V.x + x, Y = V.y + y, la = aberto || X > -8 && X < W + 8 && Y > -8 && Y < H + 8; tr(o.rot, x + p[0], y + p[1]); op(o.rot, ve && o.ver && la ? (o.vazio ? .5 : 1) * (est.foco && !porPos.get(est.foco)?.some(q => q.lug === o || q.reg === o) ? .35 : 1) : 0);
  }
  function vesteRot(o, aberto) {
    const T0 = o.txt, al = o.rot.firstChild, m = cel ? 8 : 4; let w = o.w, h = o.h;
    if (o.lugs) { // região: fica alinhada pelo lado que encosta no buquê
      const d = o.pos && o.pos[0] < -o.w * .6, x = d ? o.w : 0, an = d ? 'end' : 'start', l = cel ? 16 : 19, b = LR() * .84;
      T0.forEach((t, i) => { t.setAttribute('text-anchor', an); t.setAttribute('x', x); t.setAttribute('y', i ? b + l * i + 1 : b); });
    } else { o.rot.classList.toggle('aberto', !!aberto); const du = !aberto && o.ln[1], y0 = cel ? 13.5 : 14.5, dr = o.pos && o.pos[0] < -o.w * .7 ? o.w : 0, cw = o.cont ? 6 + larg(o.cont, FN.num()) : 0; T0[0].textContent = aberto ? o.nome : o.ln[0]; T0[2].textContent = du || ''; T0[0].setAttribute('y', aberto ? (cel ? 17 : 20) : y0); T0[2].setAttribute('y', y0 + 15); T0[0].setAttribute('x', du && dr ? dr : 0); T0[0].setAttribute('text-anchor', du && dr ? 'end' : 'start'); T0[2].setAttribute('x', dr ? dr - cw : 0); T0[2].setAttribute('text-anchor', dr ? 'end' : 'start'); T0[1].setAttribute('y', aberto ? 36 : du ? y0 + 15 : y0); T0[1].setAttribute('x', aberto ? o.lt / 2 : dr ? o.w - cw + 6 : o.w1 + 6); T0[1].setAttribute('text-anchor', aberto ? 'middle' : 'start'); if (aberto) { w = o.lt; h = 26; T0[1].style.display = o.fr && o.tit[1] === -24 ? '' : 'none'; T0[1].textContent = quantos(o.n); } else { T0[1].style.display = ''; T0[1].textContent = o.cont; } }
    const hh = cel ? Math.max(40, h + 2 * m) : h + 2 * m; al.setAttribute('x', -m); al.setAttribute('y', (h - hh) / 2); al.setAttribute('width', w + 2 * m); al.setAttribute('height', hh);
  }

  /* ---------- Caminhos: um traço de caneta que engrossa para onde a pessoa foi ---------- */
  const ligada = v => est.foco ? est.foco === v.pos : (v.grande || est.tudo) && visivel(v.de) && visivel(v.para) && (est.ano == null || (v.fim && v.fim <= est.ano));
  function ponta(q, k, fim) { // meio e raio de onde o traço sai ou chega
    const r = q.reg, [rx, ry] = cReg(r, k), eR = espR(), v = fim ? q.lug.alvo : q.lug.v, rv = fim ? r.alvo : r.v, [cx, cy] = centro(q.lug, k, v), f = est.foco ? 1 : 0;
    const a = [rx + q.vr[0] * eR * f, ry + q.vr[1] * eR * f, f ? 8 : r.raio * eR + 9], eL = espL(r, k), b = [cx + q.vl[0] * eL * f, cy + q.vl[1] * eL * f, f ? 8 : rL(q.lug, k) + 3], c = [cx + (q.vn ? q.vn[0] : 0), cy + (q.vn ? q.vn[1] : 0), 9];
    return [0, 1, 2].map(i => lerp(lerp(a[i], b[i], rv), c[i], v));
  }
  function traca(v, k, so, sg = v.sg || 1) { // so: só a linha, para os rótulos desviarem
    const A = ponta(v.de, k, so), B = ponta(v.para, k, so); for (const [P, Q, q] of [[A, B, v.de], [B, A, v.para]]) { const ab = so ? q.lug.alvo : q.lug.v; if (!ab || !q.vn) continue; const l = q.lug; if (l.fr && !est.foco) { const [cx, cy] = centro(l, k, ab), d = Q[0] > cx; P[0] = lerp(P[0], cx + (d ? l.cx[2] + 4 : l.cx[0] - 4), ab); P[1] = lerp(P[1], cy, ab); P[2] = lerp(P[2], 5, ab); } else if (Math.sign(Q[0] - P[0]) === q.vn[2]) P[0] += q.vn[2] * (q.wn + 10) * ab; }
    const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy); v.pode = L > A[2] + B[2] + 14; if (!v.pode) { v.pts = null; return null; }
    const nx = -dy / L * sg, ny = dx / L * sg, c = L * ((v.grande ? L < 320 ? .2 : .17 : .24) + .08 * Math.min(4, v.rep || 0)), cx = (A[0] + B[0]) / 2 + nx * c * 2 * .92, cy = (A[1] + B[1]) / 2 + ny * c * 2 * .92, em = t => { const u = 1 - t; return [u * u * A[0] + 2 * u * t * cx + t * t * B[0], u * u * A[1] + 2 * u * t * cy + t * t * B[1]]; };
    let t0 = 0, t1 = 1; const acha = (P, r, a, b) => { for (let i = 0; i < 26; i++) { const m = (a + b) / 2, [x, y] = em(m); Math.hypot(x - P[0], y - P[1]) < r ? a = m : b = m; } return b; }; t0 = acha(A, A[2], 0, .5); t1 = acha(B, B[2] + 1, 1, .5);
    const corta = (q, t) => { // com os nomes abertos, o traço para na beira da lista, sem passar por cima dela
      const l = q.lug, ab = so ? l.alvo : l.v; if (!ab || !q.vn || l.fr) return t; const [x0, y0] = centro(l, k, ab), dentro = m => { const [x, y] = em(m); return x > x0 + l.cx[0] - 5 && x < x0 + l.cx[2] + 5 && y > y0 + l.cx[1] - 5 && y < y0 + l.cx[3] + 5; };
      if (!dentro(t)) return t; let a = t, b = .5; if (dentro(b)) return NaN; for (let i = 0; i < 26; i++) { const m = (a + b) / 2; dentro(m) ? a = m : b = m; } return lerp(t, b, ab); };
    t0 = corta(v.de, t0); t1 = corta(v.para, t1); if (!(t1 - t0 > .04)) { v.pode = 0; v.pts = null; return null; }
    if (so) { v.pts = []; const n = Math.min(60, Math.ceil(L / 14)); for (let i = 0; i <= n; i++) v.pts.push(em(lerp(t0, t1, i / n))); const [mx, m2] = em((t0 + t1) / 2); v.meio = [mx, m2, nx, ny]; v.comp = 0; for (let i = 1; i <= n; i++) v.comp += Math.hypot(v.pts[i][0] - v.pts[i - 1][0], v.pts[i][1] - v.pts[i - 1][1]); }
    return { em, t0, t1, L, dx };
  }
  function arcos(k) {
    arcoEm = [V.x, V.y]; const bx = [-V.x - W * 1.2, -V.y - H * 1.2, -V.x + W * 2.2, -V.y + H * 2.2], anosV = G.cam.anosV, anosP = []; anosV.replaceChildren();
    for (const v of viagens) {
      const on = ligada(v), g = on && traca(v, k); if (v.lt) op(v.lt, 0); if (!g) { op(v.el, 0); continue; }
      if (k > 1300 && !est.foco && !est.tudo) { const l = livre(), ve = q => { const [x, y] = q.lug.at; return V.x + x > l.l - 40 && V.x + x < l.r + 40 && V.y + y > l.t - 40 && V.y + y < l.b; }; if (!ve(v.de) && !ve(v.para)) { op(v.el, 0); continue; } } op(v.el, 1);
      let { em, t0, t1 } = g, a = t0, b = t1; const n = 120, vi = t => { const [x, y] = em(t); return x > bx[0] && y > bx[1] && x < bx[2] && y < bx[3]; };
      if (g.L > 5000) { let i = 0, j = n; while (i < n && !vi(lerp(t0, t1, i / n))) i++; if (i === n && !vi(t1)) { op(v.el, 0); continue; } while (j > i && !vi(lerp(t0, t1, j / n))) j--; a = lerp(t0, t1, Math.max(0, i - 1) / n); b = lerp(t0, t1, Math.min(n, j + 1) / n); }
      const forte = est.foco === v.pos, w0 = forte ? 1.2 : .8, w1 = forte ? 4 : 3, N = 44, P = []; for (let i = 0; i <= N; i++) P.push(em(lerp(a, b, i / N)));
      const fim = b === t1, [ex, ey] = P[N], [qx, qy] = em(Math.max(t0, t1 - 13 / g.L)), al = Math.hypot(ex - qx, ey - qy) || 1, ux = (ex - qx) / al, uy = (ey - qy) / al, tam = Math.min(forte ? 13 : 11, g.L * .3), as = forte ? 6 : 5;
      const fecha = fim ? [ex - ux * tam * .8, ey - uy * tam * .8] : [ex, ey], esq = [], dir = [];
      for (let i = 0; i < N; i++) { const [x, y] = P[i], [u, z] = P[i + 1]; if (fim && Math.hypot(ex - x, ey - y) < tam * .8) break; const d = Math.hypot(u - x, z - y) || 1, w = lerp(w0, w1, (lerp(a, b, i / N) - t0) / (t1 - t0)) / 2, nx = -(z - y) / d * w, ny = (u - x) / d * w; esq.push([x + nx, y + ny]); dir.push([x - nx, y - ny]); }
      const s = l => l.map(p => n1(p[0]) + ' ' + n1(p[1])).join('L'), seta = fim ? `M${n1(ex)} ${n1(ey)}L${n1(ex - ux * tam - uy * as)} ${n1(ey - uy * tam + ux * as)}L${n1(fecha[0])} ${n1(fecha[1])}L${n1(ex - ux * tam + uy * as)} ${n1(ey - uy * tam - ux * as)}Z` : '', linha = 'M' + s(P.slice(0, -1).filter(p => !fim || Math.hypot(ex - p[0], ey - p[1]) > tam * .7).concat([fecha]));
      v.al.setAttribute('d', linha); v.b.setAttribute('d', linha + seta);
      if (v.talvez) { v.f.setAttribute('d', linha); v.f.style.strokeWidth = forte ? 3 : 2.2; if (!v.sf) { v.sf = S('path', { class: 'setaA' }); v.el.insertBefore(v.sf, v.f.nextSibling); } v.sf.setAttribute('d', seta || 'M0 0'); }
      else v.f.setAttribute('d', `M${s(esq)}L${n1(fecha[0])} ${n1(fecha[1])}L${s(dir.reverse())}Z${seta}`);
      if (v.grande) {
        op(v.lt, 1); op(v.tx, v.mostraT && !v.de.reg.alvo | 0 ? 1 : v.mostraT ? 1 : 0); op(v.lado, v.mostraL ? 1 : 0);
        if (v.mostraT) { const l = []; for (let i = 0; i <= 30; i++) l.push(em(lerp(t0, t1, i / 30))); if (g.dx < 0) l.reverse(); v.trilho.setAttribute('d', 'M' + s(l.slice(0, -1).map(([x, y], i) => { const [u, z] = l[i + 1], D = Math.hypot(u - x, z - y) || 1, a = v.vira ? (cel ? -15 : -17) : 7; return [x + (z - y) / D * a, y - (u - x) / D * a]; }))); }
        if (v.mostraL) { const [lx, ly, an, w] = v.lp, f = k / Math.pow(2, q0 / 7), [t, u] = v.lado.children, X = an === 'end' ? w : 0; tr(v.lado, lx * f, ly * f); for (const e of [t, u]) { e.setAttribute('x', X); e.setAttribute('text-anchor', an); } t.setAttribute('y', 14); u.setAttribute('y', 30); }
      }
      if (forte && v.fim) { // ano da chegada, junto da ponta
        let m = null, mn = 1e9; for (const d of [22, 40, 62, 90]) for (const s of [1, -1]) { if (d > g.L * .7) continue; const [ax, ay] = em(Math.max(t0, t1 - d / g.L)), x = ax + uy * 26 * s, y = ay - ux * 16 * s, ek = Math.pow(2, q0 / 7) / k, c = [x * ek - 21, y * ek - 11, x * ek + 21, y * ek + 11], z = obs(c) + anosP.reduce((a, o) => a + (Math.abs(o[0] - x) < 38 && Math.abs(o[1] - y) < 19 ? 400 : 0), 0) + d * .3; if (z < mn) { mn = z; m = [x, y]; } }
        if (m) { anosP.push(m); const t = S('text', { x: n1(m[0]), y: n1(m[1] + 6), 'text-anchor': 'middle' }); t.textContent = v.fim; anosV.append(t); }
      }
    }
  }

  /* ---------- O papel do mapa: canvas ---------- */
  const COR = { agua: '#f0f5fc', pauta: '#d3e0f2', terra: '#fff', costa: '#5676b8', onda: '#c4d4ee', div: '#a9b9d8', uf: '#c3cfe6', geo: '#7f95c4' };
  function pinta(x, y, k) {
    const d = Math.min(2, devicePixelRatio || 1); ctx.setTransform(d, 0, 0, d, 0, 0); ctx.globalAlpha = 1; ctx.setLineDash([]);
    ctx.fillStyle = COR.agua; ctx.fillRect(0, 0, W, H);
    // a pauta é do mapa, não da tela: anda junto e ganha linhas novas no meio quando se chega perto
    const e = Math.floor(Math.log2(k / 9.5)), px = k * Math.pow(2, -e), fr = Math.log2(k / 9.5) - e;
    const linhas = (p, o) => { ctx.beginPath(); for (let i = Math.ceil((-y - o) / p); i * p + o + y < H; i++) { const v = Math.round(i * p + o + y) + .5; ctx.moveTo(0, v); ctx.lineTo(W, v); } ctx.stroke(); };
    ctx.lineWidth = 1; ctx.strokeStyle = COR.pauta; linhas(px, 0); ctx.globalAlpha = lim(0, 1, fr * 1.6 - .5); if (ctx.globalAlpha > .02) linhas(px, px / 2); ctx.globalAlpha = 1;
    if (k < 120) { ctx.strokeStyle = '#d5304b'; ctx.globalAlpha = .5 * lim(0, 1, Math.log2(120 / k)); ctx.beginPath(); ctx.moveTo(0, Math.round(y) + .5); ctx.lineTo(W, Math.round(y) + .5); ctx.stroke(); ctx.globalAlpha = 1; } // Equador
    let P = geo.longe, D1 = geo.divL, D2 = geo.ufL;
    if (k > 26) {
      const c = geo.perto, a = [-x / k, -y / k, (W - x) / k, (H - y) / k];
      if (!c || c.b[0] > a[0] || c.b[1] > a[1] || c.b[2] < a[2] || c.b[3] < a[3] || k > c.k * 3 || k < c.k / 3) { const w = a[2] - a[0], h = a[3] - a[1], b = [a[0] - w * .9, a[1] - h * .9, a[2] + w * .9, a[3] + h * .9]; geo.perto = { b, k, P: perto(b), D1: pertoL(geo.div, b), D2: pertoL(geo.ufs, b) }; }
      ({ P, D1, D2 } = geo.perto);
    }
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    // ondinhas ao longo da costa, como em mapa gravado
    const passa = (cor, w) => { ctx.strokeStyle = cor; ctx.lineWidth = w / k; ctx.stroke(P); };
    passa(COR.onda, 17); passa(COR.agua, 15); passa(COR.onda, 9); passa(COR.agua, 7);
    ctx.fillStyle = COR.terra; ctx.fill(P, 'evenodd');
    ctx.strokeStyle = COR.div; ctx.lineWidth = 1.1 / k; ctx.setLineDash([5 / k, 3.5 / k]); ctx.stroke(D1);
    ctx.globalAlpha = lim(0, 1, Math.log2(k / 7)); if (ctx.globalAlpha > .02) { ctx.strokeStyle = COR.uf; ctx.lineWidth = 1 / k; ctx.setLineDash([2.5 / k, 3 / k]); ctx.stroke(D2); }
    ctx.setLineDash([]); ctx.globalAlpha = 1;
    passa(COR.costa, k > 160 ? 1.5 : 1.05);
    ctx.restore();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = COR.geo;
    for (const g of geoV) { const X = g.x * k + x, Y = g.y * k + y; if (X < -200 || X > W + 200 || Y < -60 || Y > H + 60) continue; ctx.save(); ctx.translate(X, Y); if (g.giro) ctx.rotate(-g.giro * RAD * -1); ctx.globalAlpha = g.a; ctx.font = fGeo(g.z); if ('letterSpacing' in ctx) ctx.letterSpacing = g.esp + 'px'; g.ls.forEach((s, i) => ctx.fillText(s, 0, (i - (g.ls.length - 1) / 2) * g.z * 1.12)); ctx.restore(); }
  }

  /* ---------- Margem: viajar ---------- */
  function margem() {
    const it = [['', 'Mundo', quantos(new Set(pares.filter(q => q.pres && visivel(q)).map(q => q.pos)).size)], ...ordem.map(r => { const n = r.nome; return [n, cel ? NOME_REG[n] || n : n, r.n ? quantos(r.n) : r.nc ? `${r.nc} só citad${r.nc > 1 ? 'as' : 'a'}` : est.ramo || est.ano != null ? 'ninguém' : `só ${quantos(r.papeis, 'papel', 'papéis')}`]; })];
    const pq = $$('.mVai small', marg); if (pq.length === it.length) { it.forEach((x, i) => { pq[i].textContent = x[2]; }); $('.mFora b', marg).textContent = fora.length; $('.mFora', marg).hidden = !fora.length; ondeEstou(); return; }
    marg.innerHTML = `<div class="mVai">${it.map(([k, t, s]) => `<button type="button" data-vai="${esc(k)}"><b>${esc(t)}</b><small>${esc(s)}</small></button>`).join('')}</div><button type="button" class="chave mCam" role="switch" aria-checked="${est.tudo}" data-cam><i aria-hidden="true"></i><span>Todos os caminhos</span></button><button type="button" class="mFora" data-fora${fora.length ? '' : ' hidden'}><b>${fora.length}</b> <span>sem lugar<em> nos papéis</em></span></button><p>Quem está vivo não aparece no mapa.</p>`;
    ondeEstou();
  }
  function ondeEstou() { const { w, h } = V.tamanho(), l = areaLivre(w, h), cx = ((l.l + l.r) / 2 - V.x) / V.k, cy = ((l.t + l.b) / 2 - V.y) / V.k; let q = ''; if (V.k > 26) { let m = 1e9; for (const r of regs.values()) { const d = Math.hypot(r.X - cx, r.Y - cy); if (d < m && (d < 4 || d * V.k < Math.max(w, h) * .75)) { m = d; q = r.nome; } } } if (V.k > 26 && V.k < 58) q = '-'; if (V.k <= 26 || q) $$('[data-vai]', marg).forEach(b => b.toggleAttribute('data-aqui', b.dataset.vai === q)); }
  marg.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.fora !== undefined) abreFora(); else if (b.dataset.cam !== undefined) { est.tudo = !est.tudo; b.setAttribute('aria-checked', est.tudo); sujo = true; pede(); avisa(est.tudo ? `Todos os ${viagens.length} caminhos.` : 'Só as grandes viagens.'); } else viaja(b.dataset.vai); });
  function viaja(n, ms) { limpa(); const r = regs.get(n); if (!r) { obj.cabe(ms); return; } const a = quadroDe(r); V.tocado = true; V.vai(a.x, a.y, a.k, ms); }

  /* ---------- Fichas no painel ---------- */
  const bola = (n, r) => { const id = 'mb' + (++nAm); return `<svg class="amostra bolaM t${r}" viewBox="0 0 18 18" aria-hidden="true">${n === 'pista' ? `<defs><pattern id="${id}" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="#fff"/><rect width="2" height="5" class="t${r} lista"/></pattern></defs>` : ''}<circle cx="9" cy="9" r="6.6" class="casa n-${n}"${n === 'pista' ? ` style="fill:url(#${id})"` : ''}/></svg>`; };
  const linhaP = (pos, txt) => `<li><button type="button" class="t${ramo(pos)}" data-abre="${pos}">${bola(nivel(pos), ramo(pos))}<span>${T(nome(pos))}<small>${T(txt)}</small></span></button></li>`;
  function htmlLugar(l) {
    const ev = eventos().filter(e => e.lugar === l.slug), pres = l.gente.filter(q => q.pres), cit = new Map(l.gente.filter(q => !q.pres).map(q => [q.pos, relacao(q, '').replace(/^Só é citad/, 'Citad')]));
    for (const e of ev) if (e.doc) for (const x of e.doc.papeis || []) if (x.pos && PES.has(x.pos) && !VIVOS.has(x.pos) && (estado.pistas || !ePista(x.pos)) && !pres.some(q => q.pos === x.pos) && !cit.has(x.pos)) cit.set(x.pos, `${maiuscula(x.papel || 'citada')}, em ${e.ano}`);
    const so = [...cit].sort((a, b) => a[0] - b[0]);
    return `<section class="fLug"><header class="pcab t0"><h2 tabindex="-1">${T(l.nome)}</h2><p class="par">${T(l.l.regiao || '')}</p></header>
      ${l.l.nota ? `<p class="fNota">${l.aprox ? '<i class="apx" aria-hidden="true"></i>' : ''}${T(l.l.nota)}</p>` : ''}
      ${pres.length ? `<h3>${pres.length > 1 ? pres.length + ' pessoas que nasceram, viveram ou morreram aqui' : 'Uma pessoa que nasceu, viveu ou morreu aqui'}</h3><ul class="gLug">${[...pres].sort((a, b) => a.pos - b.pos).map(q => linhaP(q.pos, relacao(q, ''))).join('')}</ul>` : '<p class="nota">Nenhum fato da vida de alguém da árvore foi achado aqui. Só papéis.</p>'}
      ${so.length ? `<h3>Só citados em papéis daqui</h3><p class="nota">O papel é deste lugar, mas não prova que a pessoa esteve nele.</p><ul class="gLug so">${so.map(([p, t]) => linhaP(p, t)).join('')}</ul>` : ''}
      ${ev.length ? `<h3>Papéis e fatos, ano a ano</h3><ul class="lista">${ev.map(e => `<li><button type="button" ${e.doc ? `data-doc="${esc(e.doc.slug)}"` : `data-abre="${e.gente[0]}"`}><b>${e.ano}</b><span>${T(e.titulo)}${e.doc ? '' : `<small>${T(e.gente.map(nome).join(', '))}. Sem papel aqui.</small>`}</span></button></li>`).join('')}</ul>` : ''}</section>`;
  }
  function abreFora() {
    estado.sel = null; estado.irm = null; est.lugar = []; const soCit = [...porPos].filter(([, l]) => !l.some(q => q.pres)).map(([p]) => p);
    abrePainel(`<div data-fora-mapa><header class="pcab t0"><h2 tabindex="-1">Fora do mapa</h2></header><p>${!fora.length ? 'Todo mundo que já morreu tem algum lugar nos papéis.' : fora.length > 1 ? `Estas ${fora.length} pessoas estão na árvore, mas nenhum papel que lemos diz um lugar da vida delas.` : 'Esta pessoa está na árvore, mas nenhum papel que lemos diz um lugar da vida dela.'}</p><ul class="gLug">${fora.map(p => linhaP(p, [maiuscula(grau(p)), anos(PES.get(p))].filter(Boolean).join(', '))).join('')}</ul>${soCit.length ? `<h3>No mapa, mas só citadas</h3><p class="nota">O nome delas está em papéis de um lugar. Nada prova que estiveram nele.</p><ul class="gLug so">${soCit.map(p => linhaP(p, porPos.get(p).map(q => relacao(q, emLugar(q.lug)).replace(/^Só é/, 'É')).join('. '))).join('')}</ul>` : ''}<p class="nota">Quem está vivo não aparece no mapa, por escolha.</p></div>`);
    obj.acende(0);
  }
  const fichaAberta = () => !painel.hidden && $('.fLug', painel);

  /* ---------- Dica ---------- */
  const artigo = n => /^(Ilha|Vila|Fazenda|Freguesia|Aldeia|Colônia|Província|Comarca) /.test(n) ? 'a' : /^(Rio de Janeiro|Porto$|Sítio |Arraial |Engenho |Povoado |Distrito )/.test(n) ? 'o' : '';
  const emLugar = l => `${{ a: 'na', o: 'no' }[artigo(l.nome)] || 'em'} ${l.nome}`;
  function htmlPonto(q) {
    const c = porPos.get(q.pos).cam, longe = q.reg.v < .5, on = longe ? porPos.get(q.pos).filter(o => o.reg === q.reg) : [q];
    const rel = on.sort((a, b) => b.pres - a.pres).slice(0, 3).map(o => relacao(o, emLugar(o.lug)) + '.');
    return `<b>${T(nome(q.pos))}</b><span>${T([maiuscula(grau(q.pos)), anos(PES.get(q.pos))].filter(Boolean).join(', '))}</span><span class="dn">${bola(nivel(q.pos), ramo(q.pos))}${NIVEIS[nivel(q.pos)].rot}</span><span class="dr">${rel.map(T).join('<br>')}</span>${c.length > 1 ? `<span class="dr">Caminho: ${T(c.map(s => s.q.lug.nome + (s.ini ? ' ' + s.ini : '')).join(', '))}</span>` : ''}`;
  }
  const htmlArco = v => { const n = q => q.lug.nome, l = viagens.filter(x => x.pos === v.pos); return `<b>${T(nome(v.pos))}</b><span>${T(`D${artigo(n(v.de)) || 'e'} ${n(v.de)} para ${n(v.para)}${v.t2 || quando(v) ? ', ' + (v.t2 || quando(v)) : ''}`)}</span>${v.talvez ? '<span>É provável, não é certo.</span>' : ''}${l.length > 1 ? `<span>${l.length} mudanças de lugar nos papéis.</span>` : ''}`; };

  /* ---------- Mouse, toque e teclado ---------- */
  let sobre = 0, ult = null;
  function dicaPara(q, x, y) { // fora do buquê; com os nomes abertos, embaixo do nome
    const r = jan.getBoundingClientRect(), html = htmlPonto(q);
    if (q.lug.v > .5) { mostraDica(html, x, y); const h = dica.offsetHeight, t = r.top + V.y + q.y + 16; if (t + h < innerHeight - 70) dica.style.top = t + 'px'; return; }
    const lg = q.reg.v < .5, c = lg ? cReg(q.reg, V.k) : q.lug.at, z = lg ? q.reg.raio * espR() + 6 : rL(q.lug, V.k); dicaLado(html, r.left + V.x + c[0] + z - 14, y);
  }
  function dicaLado(html, x, y) { mostraDica(html, x, y); const w = dica.offsetWidth, h = dica.offsetHeight, r = areaLivre(innerWidth, innerHeight).r; dica.style.left = (x + 26 + w < r ? x + 26 : Math.max(8, x - 26 - w)) + 'px'; dica.style.top = lim(8, innerHeight - h - 60, y - h * .35) + 'px'; }
  function perto1(e, raio) { const r = jan.getBoundingClientRect(), x = e.clientX - r.left - V.x, y = e.clientY - r.top - V.y; let m = null, md = 1e9; for (const q of pares) { if (!q.ap) continue; const d = Math.hypot(q.x - x, q.y - y); if (d < md) { md = d; m = q; } } return m && md <= Math.max(raio, m.z + 3) ? m : null; }
  const doNome = e => { const g = e.target.closest?.('.nm'); return g ? porPos.get(+g.dataset.pos)?.find(q => q.lug.slug === g.dataset.l) : null; };
  function dicaEm(q) { const r = jan.getBoundingClientRect(); dicaPara(q, r.left + V.x + q.x, r.top + V.y + q.y); }
  jan.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch' || V.arrastou || V.dedos.size) return;
    const q = doNome(e) || perto1(e, 9);
    if (q) { jan.classList.add('mao'); if (sobre !== q.pos || ult !== q) { sobre = q.pos; ult = q; obj.acende(q.pos); dicaPara(q, e.clientX, e.clientY); } return; }
    const a = e.target.closest?.('[data-arco]'), v = a && viagens.find(x => x.el === a || x.lt === a);
    if (v) { jan.classList.add('mao'); sobre = v.pos; ult = null; if (est.foco !== v.pos) obj.acende(v.pos); dicaLado(htmlArco(v), e.clientX, e.clientY); return; }
    const l = e.target.closest?.('[data-l],[data-r]'); jan.classList.toggle('mao', !!l); obj.apaga();
  });
  jan.addEventListener('pointerleave', () => obj.apaga());
  const abreAlvo = (t) => { if (t.dataset.r) viaja(t.dataset.r); else if (t.dataset.l) obj.abreLugar(t.dataset.l); };
  jan.addEventListener('click', e => {
    const toque = e.pointerType === 'touch', nm = doNome(e); escondeDica();
    if (nm) { abrePessoa(nm.pos); return; }
    const q = perto1(e, toque ? 21 : 7);
    if (q && !(toque && !q.lug.alvo)) { abrePessoa(q.pos); return; }
    const t = e.target.closest?.('[data-l],[data-r]'); if (t && !t.classList.contains('cel')) { abreAlvo(t); return; }
    if (q) { q.reg.alvo ? obj.abreLugar(q.lug.slug) : viaja(q.reg.nome); return; } // no dedo: primeiro chega perto
    const a = e.target.closest?.('[data-arco]'); if (a) { abrePessoa(+a.dataset.arco); return; }
    if (toque) { // dedo perto de um buquê ou de um quadradinho
      const r = jan.getBoundingClientRect(), x = e.clientX - r.left - V.x, y = e.clientY - r.top - V.y; let m = null, md = 26;
      for (const g of regs.values()) if (!g.alvo) { const [gx, gy] = cReg(g, V.k), d = Math.hypot(gx - x, gy - y) - (g.gente.length ? g.raio * espR() - 6 : 0); if (d < md) { md = d; m = g.rot; } } else for (const l of g.lugs) { const d = Math.hypot(l.at[0] - x, l.at[1] - y) - (l.alvo ? 0 : rL(l, V.k) - 8); if (d < md) { md = d; m = l.rot; } }
      if (m) abreAlvo(m);
    }
  });
  jan.addEventListener('dblclick', e => { if (e.target.closest?.('[data-l],[data-r],[data-pos]')) return; const r = jan.getBoundingClientRect(), k = Math.min(V.max, V.k * 2.4), g = k / V.k, x = e.clientX - r.left, y = e.clientY - r.top; V.tocado = true; V.vai(x - (x - V.x) * g, y - (y - V.y) * g, k, 320); });
  /* Setas: vai para o vizinho mais perto naquela direção, seja lugar ou pessoa */
  const andaveis = () => { const l = []; for (const r of regs.values()) if (!r.alvo) l.push({ e: r.rot, x: cReg(r, V.k)[0], y: cReg(r, V.k)[1] }); else for (const g of r.lugs) { if (!g.alvo) l.push({ e: g.rot, x: g.at[0], y: g.at[1] }); else { l.push({ e: g.rot, x: g.at[0] + g.tit[0] + g.lt / 2, y: g.at[1] + g.tit[1] + 10 }); for (const q of g.gente) if (q.ap) l.push({ e: q.el, x: q.x, y: q.y }); } } for (const q of pares) if (q.ap && !q.lug.alvo) l.push({ e: q.el, x: q.x, y: q.y, p: 1 }); return l; };
  jan.addEventListener('keydown', e => {
    const at = e.target.closest?.('.mRot,.cel'); if (!at) return;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (at.classList.contains('cel')) abrePessoa(+at.dataset.pos); else { focar = at.dataset.r ? regs.get(at.dataset.r) : null; abreAlvo(at); } return; }
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return; e.preventDefault();
    const l = andaveis(), a = l.find(o => o.e === at); if (!a) return; let m = null, mn = 1e12;
    for (const o of l) { if (o === a) continue; const x = o.x - a.x, y = o.y - a.y, f = x * d[0] + y * d[1], z = Math.abs(x * d[1]) + Math.abs(y * d[0]); if (f < 2 || z > f * 2.6) continue; const s = f + z * 1.7; if (s < mn) { mn = s; m = o; } }
    if (m) foca(m.e, m.x, m.y);
  });
  function foca(e, x, y) { $$('.cel[tabindex="0"]', svg).forEach(c => c.setAttribute('tabindex', -1)); e.setAttribute('tabindex', 0); e.focus({ preventScroll: true }); const l = areaLivre(W, H), px = V.x + x, py = V.y + y, f = 70, nx = lim(l.l + f, l.r - f, px), ny = lim(l.t + f, l.b - f - 60, py); if (nx !== px || ny !== py) { V.tocado = true; escondeDica(); V.vai(V.x + nx - px, V.y + ny - py, V.k, 260); setTimeout(() => { const q = pares.find(o => o.el === e); if (q && document.activeElement === e) dicaEm(q); }, 290); } }
  jan.addEventListener('focusin', e => {
    const c = e.target.closest('.cel'), r = e.target.closest('.mRot'); if (!e.target.matches(':focus-visible')) return;
    if (c) { const q = pares.find(o => o.el === c); obj.acende(q.pos); dicaEm(q); return; }
    escondeDica(); obj.acende(0); if (r) { const o = regs.get(r.dataset.r) || lugs.get(r.dataset.l), x = o.lugs ? cReg(o, V.k)[0] : o.at[0], y = o.lugs ? cReg(o, V.k)[1] : o.at[1], l = areaLivre(W, H); if (V.x + x < l.l || V.x + x > l.r || V.y + y < l.t || V.y + y > l.b - 60) foca(r, x, y); }
  });
  jan.addEventListener('focusout', () => { if (!sobre) { escondeDica(); obj.acende(0); } });

  /* ---------- Ano ---------- */
  let toca = 0, fatosAno = null;
  function montaTempo() {
    temp.innerHTML = `<button type="button" class="mPlay" aria-label="Tocar os anos"><svg viewBox="0 0 20 20" aria-hidden="true"><path class="a" d="M6 3.5v13l10.5-6.5z"/><path class="b" d="M5 4h3.4v12H5zM11.6 4H15v12h-3.4z"/></svg><span>Ver a família se espalhar</span></button><div class="mTrilho"><svg aria-hidden="true"></svg><input type="range" step="1" aria-label="Mostrar até o ano"></div><output></output><div class="mFala" hidden><b></b><p></p></div>`;
    const r = $('input', temp); r.addEventListener('input', () => { paraTempo(); poeAno(+r.value > anoMax ? null : +r.value); });
    $('.mPlay', temp).addEventListener('click', () => toca ? paraTempo() : comecaTempo());
    let lw = 0; new ResizeObserver(() => { const w = $('.mTrilho', temp).clientWidth; if (w && w !== lw && porPos) { lw = w; ajustaTempo(); } }).observe($('.mTrilho', temp));
    $('#legenda').addEventListener('toggle', () => { if (estado.modo === 'mapa' && estado.aba === 'arvore' && obj.entrou && !V.tocado) obj.cabe(); });
  }
  function ajustaTempo() {
    temp.hidden = anoMin > anoMax; if (temp.hidden) return; // sem lugar com ano, não há o que tocar
    const r = $('input', temp), s = $('.mTrilho svg', temp), w = $('.mTrilho', temp).clientWidth || 600, a = anoMin - 1, b = anoMax + 1, X = y => 9 + (y - a) / (b - a) * (w - 18); r.min = a; r.max = b; r.value = est.ano ?? b;
    const c = new Map(); fatosAno = []; for (const p of PES.values()) { if (VIVOS.has(p.pos) || !porPos.has(p.pos)) continue; for (const f of p.fatos || []) if (f.ano && f.lugar && lugs.has(f.lugar)) { const q = porPos.get(p.pos).find(o => o.lug.slug === f.lugar); if (q) { fatosAno.push({ ano: f.ano, n: f.data ? dataNum(f.data) : f.ano * 1e4, pos: p.pos, f, q, vi: q.viveu.some(x => x.f === f) }); c.set(f.ano, (c.get(f.ano) || 0) + 1); } } for (const [k, v] of [['nasc', 'nasceu'], ['morte', 'morreu']]) { const z = p[k], q = z?.ano && z.lugar && porPos.get(p.pos).find(o => o.lug.slug === z.lugar); if (q) { fatosAno.push({ ano: z.ano, n: z.ano * 1e4 + 9e3, pos: p.pos, f: { texto: k === 'nasc' ? (/^batizad/.test(z.texto) ? 'É batizado.' : 'Nasce.') : 'Morre.' }, q, vi: true }); c.set(z.ano, (c.get(z.ano) || 0) + 1); } } }
    fatosAno.sort((x, y) => x.n - y.n);
    s.setAttribute('viewBox', `0 0 ${w} 44`); s.innerHTML = [...c].map(([y, n]) => `<path d="M${n1(X(y))} 17v${-Math.min(13, 3 + n * 2)}"/>`).join('') + Array.from({ length: 60 }, (_, i) => 1000 + i * (b - a > 120 ? 50 : 20)).filter(y => y >= a && y <= b).map(y => `<path class="g" d="M${n1(X(y))} 17v7"/><text x="${n1(X(y))}" y="39" text-anchor="middle">${y}</text>`).join('');
    falaTempo();
  }
  function falaTempo() {
    const o = $('output', temp), f = $('.mFala', temp), n = new Set(pares.filter(q => q.pres && visivel(q)).map(q => q.pos)).size; o.textContent = est.ano == null ? 'Todos os anos' : `Até ${est.ano}`; $('input', temp).setAttribute('aria-valuetext', o.textContent); $('input', temp).style.setProperty('--p', `${(+$('input', temp).value - $('input', temp).min) / ($('input', temp).max - $('input', temp).min) * 100}%`);
    f.hidden = est.ano == null; if (est.ano == null) return;
    let u = null; for (const x of fatosAno) { if (x.ano > est.ano) break; if (visivel(x.q) && (x.vi || !u || u.ano < x.ano && !u.vi)) u = x; }
    f.firstChild.textContent = est.ano; f.lastChild.innerHTML = u ? `<span>${quantos(n)} até aqui.</span> ${u.ano === est.ano ? '' : `Em ${u.ano}, `}${T(nome(u.pos))}, ${T(emLugar(u.q.lug))}: ${T(u.f.texto.charAt(0).toLowerCase() + u.f.texto.slice(1))}` : 'Ninguém ainda.';
  }
  function poeAno(a) { if (a === est.ano) return; document.body.classList.toggle('com-ano', a != null); const antes = new Set(pares.filter(visivel)); est.ano = a; $('input', temp).value = a ?? anoMax + 1; contagem(); for (const q of pares) if (visivel(q) && !antes.has(q) && a != null && !calmo()) { q.c.classList.remove('nova'); void q.c.getBBox(); q.c.classList.add('nova'); } for (const o of [...regs.values(), ...lugs.values()]) o.ch = null; sujo = true; falaTempo(); pede(); }
  const limpa = () => { sobre = 0; ult = null; escondeDica(); if (!estado.sel && est.foco) obj.acende(0); };
  function comecaTempo() { fechaPainel(); limpa(); const bt = $('.mPlay', temp); bt.style.width = bt.offsetWidth + 'px'; $('span', bt).textContent = 'Parar'; if (est.ano == null || est.ano >= anoMax) poeAno(anoMin - 1); temp.classList.add('tocando'); $('.mPlay', temp).setAttribute('aria-label', 'Parar'); const passo = () => { const a = (est.ano ?? anoMin) + 1; if (a > anoMax) { paraTempo(); poeAno(null); return; } poeAno(a); const ch = viagens.some(v => v.grande && v.fim === a && ligada(v)), n = fatosAno.some(x => x.ano === a && visivel(x.q)); toca = setTimeout(passo, ch ? 1100 : n ? 210 : 55); }; toca = setTimeout(passo, 350); }
  function paraTempo() { if (!toca) return; clearTimeout(toca); toca = 0; temp.classList.remove('tocando'); const bt = $('.mPlay', temp); bt.style.width = ''; $('span', bt).textContent = 'Ver a família se espalhar'; bt.setAttribute('aria-label', 'Tocar os anos'); }

  /* ---------- Controles: ramo ---------- */
  function controles() {
    const c = $('#ctlMapa'), ops = [[0, 'Todos', 'Todos os ramos'], ...RAMOS_SIM.map(r => [r, RAMOS[r].nome.split(/[ ,]/)[0], RAMOS[r].nome])];
    c.innerHTML = `<div class="seg mRamos" role="group" aria-label="Filtrar por ramo">${ops.map(([r, a, b]) => `<button type="button" class="t${r}" data-mr="${r}" aria-pressed="${est.ramo === r}" title="${esc(b)}" aria-label="${esc(b)}">${r ? '<i></i>' : ''}${esc(a)}</button>`).join('')}</div><label class="mSel"><span class="so-fala">Filtrar por ramo</span><select>${ops.map(([r, , b]) => `<option value="${r}"${est.ramo === r ? ' selected' : ''}>${esc(b)}</option>`).join('')}</select></label>`;
    c.onclick = e => { const b = e.target.closest('[data-mr]'); if (b) poeRamo(+b.dataset.mr); }; $('select', c).onchange = e => poeRamo(+e.target.value);
  }
  function poeRamo(r) { est.ramo = r; $$('[data-mr]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.mr === r)); $('.mSel select').value = r; contagem(); for (const o of [...regs.values(), ...lugs.values()]) o.ch = null; falaTempo(); sujo = true; pede(); avisa(r ? `Só o ramo ${RAMOS[r].nome}.` : 'Todos os ramos.'); }

  /* ---------- O jeito de ver ---------- */
  const obj = {
    palco, svg, C: new Map(), entrou: false, vista: null,
    monta() { V = this.vista = new VistaMapa(jan, () => { pede(); clearTimeout(this.tq); this.tq = setTimeout(ondeEstou, 90); }, { min: 3, max: 5000 }); montaTempo(); controles(); },
    mede() { const { w, h } = V.tamanho(); if (!w) return; cel = celular(); W = w; H = h; U = cel ? .68 : lim(.86, 1.32, Math.min(w / 1310, h / 740)); const d = Math.min(2, devicePixelRatio || 1); if (tela.width !== Math.round(w * d) || tela.height !== Math.round(h * d)) { tela.width = Math.round(w * d); tela.height = Math.round(h * d); } V.min = Math.max(w / 360, h / (CX.y1 - CX.y0)); svg.classList.toggle('cel-m', cel); },
    desenha(j) { this.mede(); if (!W) return; constroi(); if (!marg.firstChild) margem(); ajustaTempo(); if (j === 'sobe' && !calmo()) { florT = performance.now(); flor = 0; } this.C = new Map([...porPos.keys()].map(pos => [pos, { pos, tipo: 'pessoa' }])); sujo = true; q0 = null; est.foco = estado.sel && porPos.has(estado.sel) ? estado.sel : 0; pede(); },
    inicio(ms) { this.cabe(ms); }, cabe(ms) { if (!W) return; const a = mundo(); V.tocado = false; V.vai(a.x, a.y, a.k, ms); },
    redimensiona() { const t = V.tocado, cx = (W / 2 - V.x) / V.k, cy = (H / 2 - V.y) / V.k; this.desenha(); if (!t) this.cabe(0); else { V.x = W / 2 - cx * V.k; V.y = H / 2 - cy * V.k; V.poe(); } },
    refaz() { if (!G) return; feito = ''; const f = fichaAberta(); if (f && est.lugar.length) { const y = $('.rolo', painel).scrollTop; $('.rolo', painel).innerHTML = est.lugar.map(s => htmlLugar(lugs.get(s))).join(''); $('.rolo', painel).scrollTop = y; } },
    sai() { paraTempo(); if (!painel.hidden && $('.fLug,[data-fora-mapa]', painel)) fechaPainel(); },
    mostra(pos) { let m = false; if (est.ramo && ramo(pos) !== est.ramo) { poeRamo(0); m = true; } if (est.ano != null) { paraTempo(); poeAno(null); m = true; } return m && false; },
    onde(pos) { const q = porPos.get(pos)?.[0]; return q ? { x: q.x / V.k, y: q.y / V.k, minK: 1 } : null; },
    vizinho() { return 0; }, marcaCaminho() {},
    apaga() { if (!sobre) return; sobre = 0; ult = null; escondeDica(); this.acende(0); },
    acende(pos) {
      const p = pos || sobre || estado.sel || 0, f = p && porPos && porPos.has(p) ? p : 0; if (!G) return;
      const l = fichaAberta() ? est.lugar : []; if (!l.length) { const u = est.lugar[0]; est.lugar = []; if (u && painel.hidden && estado.modo === 'mapa') setTimeout(() => { const a = document.activeElement; if (a === document.body || painel.contains(a)) lugs.get(u).rot.focus({ preventScroll: true }); }, 40); if (u && cel && painel.hidden && estado.modo === 'mapa') setTimeout(() => vaiLug(lugs.get(u)), 0); }
      for (const g of lugs.values()) { const s = l.includes(g.slug); g.halo.classList.toggle('sel', s); g.rot.classList.toggle('sel', s); }
      $$('.aceso', svg).forEach(e => e.classList.remove('aceso')); if (f) for (const q of porPos.get(f)) { q.el.classList.add('aceso'); q.ng?.classList.add('aceso'); if (!q.el.parentNode.contains(document.activeElement)) q.el.parentNode.append(q.el); }
      svg.classList.toggle('foco', !!f); est.foco = f; sujo = true; pede();
    },
    traz(pos, chega) {
      const l = pos && porPos?.get(pos); if (!pos) return; if (!l) { avisa(`${nome(pos)} não tem lugar nos papéis.`); return; }
      const ps = l.some(q => q.pres) ? l.filter(q => q.pres) : l, us = [...new Set(ps.map(q => q.lug))], liv = areaLivre(W, H), f = folga();
      const cabeJa = ps.every(q => { const x = V.x + q.x, y = V.y + q.y; return q.reg.alvo === 1 && x > liv.l + 40 && x < liv.r - 40 && y > liv.t + 30 && y < liv.b - 90; });
      if (cabeJa && !chega) return;
      V.tocado = true;
      if (us.length === 1) { vaiLug(us[0]); return; }
      if (cel && !painel.hidden) { vaiLug([...ps].sort((a, b) => b.viveu.length - a.viveu.length)[0].lug); return; }
      const rs = new Set(us.map(o => o.reg)), um = rs.size === 1, a = encaixaLug(us, cel ? { t: 14, r: 14, b: painel.hidden ? 70 : 8, l: 14 } : { t: f.t, r: f.r, b: f.b - 14, l: f.l }, um ? Math.max(...us.map(o => o.kNome < 1e8 ? o.kNome : 0)) * 1.05 : 400, um ? us[0].reg.kAbre * 1.05 : 3); V.vai(a.x, a.y, a.k);
    },
    abreLugar(slugs) {
      const ss = String(slugs || '').split(',').filter(s => lugs?.has(s)); if (!ss.length) return;
      estado.sel = null; estado.irm = null; sobre = 0; est.lugar = ss; paraTempo(); escondeDica();
      abrePainel(ss.map(s => htmlLugar(lugs.get(s))).join('')); this.acende(0); V.tocado = true;
      const l = ss.map(s => lugs.get(s)); if (l.length === 1 || l.every(o => o === l[0] || o.par === l[0] || l[0].par === o)) vaiLug(l[0]); else { const a = encaixaLug(l, folga(), 1600); V.vai(a.x, a.y, a.k); }
    }
  };
  function vaiLug(l) { // chega até os nomes se abrirem, com a roda inteira na parte livre da tela
    if (cel && !painel.hidden) { const v = areaLivre(W, H), k = Math.min(l.kNome * .93, l.reg.kAbre * 1.5), [x, y] = centro(l, k, 0); V.vai((v.l + v.r) / 2 - x, (v.t + v.b) / 2 - y, k); return; } // painel por cima: só mostra onde fica
    const liv = areaLivre(W, H), k = l.gente.length ? Math.max(l.kNome * 1.04, l.reg.kAbre * 1.05) : Math.max(l.reg.kAbre * 1.3, quadroDe(l.reg).k * 1.7), [x, y] = centro(l, k, l.gente.length ? 1 : 0), c = l.cx, aw = liv.r - liv.l, ah = liv.b - liv.t - (cel ? 104 : 78);
    V.vai(liv.l + aw / 2 - x - (c[0] + c[2]) / 2, liv.t + ah / 2 - y - (c[1] + c[3]) / 2 + 6, k);
  }
  obj.legenda = () => `<ul class="mLeg">${['provado', 'certo', 'provavel', 'familia', 'pista'].filter(n => n !== 'pista' || estado.pistas).map(n => `<li>${bola(n, 0)}${NIVEIS[n].rot}</li>`).join('')}</ul>
    <ul class="mLeg mL2"><li><svg class="amostra bolaM t0" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="6.6" class="casa n-provado"/></svg>Nasceu, morreu, viveu ou apareceu aqui</li>
    <li><svg class="amostra bolaM t0 tzL" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="4.6" class="casa n-provado"/><circle cx="9" cy="9" r="7.8" class="orb"/></svg>Talvez tenha passado por aqui</li>
    <li><svg class="amostra bolaM t0" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="3.4" class="casa n-provado"/></svg>Só é citada em papel daqui</li>
    <li><svg class="amostra bolaM" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="7.4" class="mHalo aprox"/></svg>Lugar com ponto aproximado</li>
    <li><svg class="amostra bolaM" viewBox="0 0 18 18" aria-hidden="true"><rect x="5" y="5" width="8" height="8" class="mPapel"/></svg>Lugar que só tem papel</li>
    <li><svg class="amostra bolaM t0" viewBox="0 0 30 18" aria-hidden="true"><path d="M2 14Q12 2 24 7L22.600 8.500Q12 4 2 14z" class="fitaL"/><path d="M29 9.500 20.500 10l2.600-6.200z" class="fitaL"/></svg>Caminho, na ordem dos papéis</li></ul>
    ${innerWidth >= 1440 ? '' : `<ul class="tint">${RAMOS_SIM.map(r => `<li class="t${r}"><i></i>${esc(RAMOS[r].nome)}</li>`).join('')}</ul>`}<p class="mFonte">${celular() ? 'Quem está vivo não aparece no mapa. ' : ''}Contorno: Natural Earth.</p>`;
  obj._ = { est, get pares() { return pares; }, get lugs() { return lugs; }, get regs() { return regs; }, get viagens() { return viagens; }, get fora() { return fora; }, porPos: p => porPos.get(p), relacao, viaja, poeAno, comecaTempo };
  return obj;
})();
