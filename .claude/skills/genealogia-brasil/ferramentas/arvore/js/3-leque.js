/* Árvore em leque. Quatro folhas de caderno, uma por ramo, abertas em volta de uma pessoa.
   O desenho é feito na medida da tela: com zoom 1, uma unidade é um ponto da tela. */
const RAD = Math.PI / 180;
const LH = 1.13, FA = .82;                              // altura de linha e tamanho dos anos (a árvore em caixas também usa)
const partes = s => !s ? [] : s.length > 19 && s.includes(', ') ? [s.slice(0, s.indexOf(', ') + 1), s.slice(s.indexOf(', ') + 2)] : s.length > 19 && s.includes(' a ') ? [s.slice(0, s.indexOf(' a ')), s.slice(s.indexOf(' a ') + 1)] : [s];

const LEQ = {
  vao: 2.6,                                             // respiro entre casas, igual em toda parte
  folha: 7.5, eixo: 11, eixoDeitado: 27,                  // respiro entre folhas e entre o lado do pai e o da mãe
  aba: 12,                                              // sobra de papel depois do último anel
  letras: [26, 23, 20, 18, 16, 14.5, 13.5, 12.5, 12, 11.5, 11] // os únicos tamanhos de letra
};
/* Segundo nome que faz parte do nome de batismo: "Maria Rosa", "João Baptista". O resto é sobrenome. */
const LEQ_COMUM = /^(Maria|José|João|Anna|Ana|Ant[oôó]ni[oa]|Joann?a|Manoel|Manuel|Francisc[oa]|Luiz|Pedro)$/;
const LEQ_SEGUNDO = /^(Maria|José|João|Ant[oôó]ni[oa]|Ann?a|Augusto|Batista|Baptista|Carlos|Eduardo|Emília|Fernand[oa]|Francisc[oa]|Henrique|Helena|I[sz]abel|Joaquim|Joaquina|Luiza?|Manoel|Manuel|Paul[oa]|Pedro|Rita|Rosa|Teresa|Tere[sz]inha|Vicente|da Conceição|da Natividade|das Dores|do Carmo|de Jesus|de Lourdes|do Amparo|do Rosário|Aparecida)$/;

/* "do Amor Divino" e "do Coração de Jesus" são um nome só */
const leqPedacos = s => pedacos(s).reduce((r, x) => { const j = r.length ? r[r.length - 1] + ' ' + x : ''; if (/^do (Amor Divino|Coração de Jesus|Espírito Santo|Sacramento)$/.test(j)) r[r.length - 1] = j; else r.push(x); return r; }, []);
/* Parte um texto em n linhas que caibam em "max" (medido em letras). Evita largar "de" ou "da" no fim da linha, e nunca os deixa sozinhos */
const LEQ_DE = /^(d[aeo]s?|e|em|a|entre)$/i;
function leqLinhas(s, n, negrito = true, max = 99) {
  max = Math.floor(max * 20) / 20; const k = 'L' + n + (negrito ? 'b' : 'n') + max + s; if (memoQ.has(k)) return memoQ.get(k);
  const p = s.split(/\s+/); let bom = null;
  const anda = (i, falta, l, pena) => {
    for (let j = falta === 1 ? p.length : i + 1; j <= p.length - falta + 1; j++) {
      const m = p.slice(i, j); if (m.length === 1 && LEQ_DE.test(m[0])) continue;
      const q = pena + (j < p.length && LEQ_DE.test(m[m.length - 1]) ? 1.5 : 0), t = [...l, m.join(' ')];
      if (falta > 1) { anda(j, falta - 1, t, q); continue; }
      const w = Math.max(...t.map(x => largura(x, negrito))), nota = w + q + (w > max ? 50 + w * 9 : 0);
      if (!bom || nota < bom.nota - 1e-6) bom = { l: t, w, nota };
    }
  };
  if (p.length >= n) anda(0, n, [], 0);
  memoQ.set(k, bom); return bom;
}

const leque = {
  svg: $('#svgLeque'), geo: new Map(), C: new Map(), entrou: false,
  raiz: 1, raizFeita: 1, quer: 0, kR: 1, aneis: [], R: 0, abre: 180, deitado: false,

  monta() {
    const s = this.svg, d = S('defs');
    for (const r of [0, 4, 5, 6, 7]) d.append(S('pattern', { id: 'lq' + r, width: 5, height: 5, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, S('rect', { width: 5, height: 5, fill: '#fff' }), S('rect', { width: 1.5, height: 5, class: `t${r} risca` })));
    s.append(d);
    s.setAttribute('aria-label', 'Árvore em leque. Use as setas para andar, Enter para abrir a pessoa e espaço para abrir o leque a partir dela.');
    this.g = S('g', { class: 'mundo' });
    for (const k of ['folhas', 'marca', 'celas', 'rotulos', 'letreiro', 'miolo']) this.g.append(this[k] = S('g', { class: k }));
    this.regua = S('g', { class: 'regua-l' });
    s.append(this.g, this.regua);
    this.vista = new Vista(s, (x, y, k) => { this.g.setAttribute('transform', `translate(${n2(x)} ${n2(y)}) scale(${k.toFixed(4)})`); this.segue(); }, { min: .5, max: 7 });
    const fora = (tag, id) => { const e = document.createElement(tag); e.id = id; e.className = 'lq-fora'; e.hidden = true; $('#quadro').append(e); return e; };
    this.bAbre = fora('button', 'lequeAbre'); this.bAbre.type = 'button'; this.bAbre.textContent = 'Abrir o leque daqui';
    this.bAbre.addEventListener('click', () => estado.sel && this.abreDe(estado.sel));
    this.volta = fora('nav', 'lequeVolta'); this.volta.setAttribute('aria-label', 'Caminho de volta');
    this.volta.addEventListener('click', e => { const b = e.target.closest('[data-raiz]'); if (b) this.abreDe(+b.dataset.raiz); });
    this.cartao = fora('div', 'lequeCartao'); this.cartao.setAttribute('role', 'group');
    this.cartao.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.mais) abrePessoa(+b.dataset.mais); else if (b.dataset.raiz) this.abreDe(+b.dataset.raiz); else this.solta();
    });
    // dois toques na mesma pessoa abrem o leque dela. No celular, um toque mostra o cartão e deixa o leque à vista
    s.addEventListener('click', e => {
      if (this.vista.arrastou) return;
      const c = e.target.closest('[data-pos]'), t = performance.now(), u = this.ult;
      if (u && t - u.t < 420 && Math.hypot(e.clientX - u.x, e.clientY - u.y) < 18) {
        this.ult = null; const q = u.pos === this.raiz ? u.pos >> 1 : u.pos;
        if (q && this.temPais(q)) { e.stopPropagation(); this.abreDe(q); return; }
      }
      this.ult = c ? { pos: +c.dataset.pos, t, x: e.clientX, y: e.clientY } : null;
      if (!celular()) return;
      if (!c) { this.solta(); return; }
      if (this.C.get(+c.dataset.pos)?.tipo === 'pessoa') { e.stopPropagation(); this.escolhe(+c.dataset.pos); }
    }, true);
    ligaPalco(this);
    document.addEventListener('keydown', e => {
      if (e.key !== 'Escape' || e.defaultPrevented || estado.aba !== 'arvore' || estado.modo !== 'leque' || this.raiz === 1 || busca.open || visor.open) return;
      e.preventDefault(); this.abreDe(this.raiz >> 1, true);
    });
  },

  /* ---- Medidas: em que posição o leque abre e a grossura de cada anel ---- */
  rel(pos) { return ger(pos) - ger(this.raiz) + 1; },
  dentro(pos, r = this.raiz) { return ger(pos) >= ger(r) && pos >> (ger(pos) - ger(r)) === r; },
  temPais: pos => [2 * pos, 2 * pos + 1].some(q => PES.has(q) && !FORA.has(q) && (estado.pistas || !ePista(q))),
  fundo(r) { let m = 1; for (const c of casas(MAXG, estado.pistas).values()) if (c.tipo === 'pessoa' && this.dentro(c.pos, r)) m = Math.max(m, ger(c.pos) - ger(r) + 1); return m; },

  medidas(G) {
    const { w, h } = this.vista.tamanho(), cel = celular();
    const deitado = this.deitado = h > w * 1.1;
    this.base = deitado ? 0 : 36; this.topo = deitado ? (this.raiz > 1 && cel ? 48 : 8) : 30;
    let R, A = 180;
    if (deitado) {
      R = w - (cel ? 15 : 60); const meia = (h - this.topo - 22) / 2;
      if (R > meia) { const q = Math.asin(Math.min(1, meia / R)) / RAD; A = Math.max(104, 2 * q); R = Math.min(R, meia / Math.sin(A / 2 * RAD)); }
    } else R = Math.min(w / 2 - 14, h - this.base - this.topo);
    const peso = deitado ? g => g === 1 ? 1.08 : 1 : G < 5 ? g => [0, 1.35, .9][g] || 1 : g => [0, 1.78, .6, .7, .8][g] || 1;
    let resto = 0, r = 0; for (let g = 2; g <= G; g++) resto += peso(g);
    // o miolo não encolhe demais com muitos anéis nem incha com poucos
    const c1 = Math.max(deitado ? 72 : 108, Math.min(deitado ? 96 : 196, (R - LEQ.aba) / (resto + peso(1)) * peso(1))), u = Math.min(deitado ? 120 : 150, (R - LEQ.aba - c1) / resto);
    this.risca2 = (deitado ? (u < 46 ? 12 : LEQ.eixoDeitado) : LEQ.eixo) / 2; // meio vão do risco vermelho
    this.aneis = [null];
    for (let g = 1; g <= G; g++) { const t = g === 1 ? c1 : u * peso(g); this.aneis[g] = [r, r + t]; r += t; }
    this.R = r + LEQ.aba; if (deitado) { const m = (h - this.topo - 22) / 2; A = this.R <= m ? 180 : Math.max(A, 2 * Math.asin(m / this.R) / RAD); } // leque raso abre mais
    this.abre = A; this.G = G;
  },

  /* Quanto cada casa precisa, em graus, para o nome curto caber */
  precisa(pos, m) {
    if (m.has(pos)) return m.get(pos);
    const c = this.C.get(pos), g = this.rel(pos), [r0, r1] = this.aneis[g], t = r1 - r0; let px;
    if (c.tipo === 'falta') px = this.C.get(pos ^ 1)?.tipo === 'falta' ? 4 : 5;
    else if (c.tipo === 'vazia') px = 13;
    else if (t < 45) px = 16; // anel fino: nenhum nome cabe, então todos ganham o mesmo
    else {
      const f = this.curva(g) ? this.corpo(g, t) : celular() ? 12 : 11, l = this.curtos.get(pos).l, W = (t - 7) / f;
      if (this.curva(g)) { const m = t > 46 ? 3 : 2; px = Math.min(...l.flatMap(s => [1, 2, m].map(n => leqLinhas(s, n)?.w || 99))) * f * .86 + 10; }
      else { let n = 6; for (const s of l) for (let i = 1; i < n; i++) { const q = leqLinhas(s, i, true, W); if (q && q.w <= W) { n = i; break; } } px = ((n > 4 ? 2 : Math.max(n, 2)) - 1) * f * 1.06 + f * .92 + 3.9; }
    }
    px += this.beirada(pos);
    let a = px / (r0 + t * (this.curva(g) ? .4 : .2)) / RAD;
    a = Math.max(a, [2 * pos, 2 * pos + 1].filter(q => this.C.has(q)).reduce((s, q) => s + this.precisa(q, m), 0));
    m.set(pos, a); return a;
  },

  /* Quanto os respiros maiores (entre folhas e no risco vermelho) tiram desta casa */
  beirada(pos) {
    const g = this.rel(pos), d = pos - (this.raiz << (g - 1)), ex = this.risca2 - LEQ.vao / 2, fo = (LEQ.folha - LEQ.vao) / 2; if (g < 2) return 0; if (g === 2) return ex;
    const f = d >> (g - 3), m = (1 << (g - 3)) - 1, r = d & m;
    return (r === 0 ? [0, fo, ex, fo][f] : 0) + (r === m ? [fo, ex, fo, 0][f] : 0);
  },

  calcula() {
    while (this.raiz > 1 && !this.temPais(this.raiz)) this.raiz >>= 1;
    const fundo = this.fundo(this.raiz);
    if (!this.quer || estado.geracoes !== this.mostradas) this.quer = estado.geracoes; // foi o usuário que mudou
    const G = estado.geracoes = this.mostradas = Math.min(this.quer, fundo); this.fundoR = fundo;
    this.C = new Map([...casas(ger(this.raiz) - 1 + G, estado.pistas)].filter(([p]) => this.dentro(p)));
    this.medidas(G); this.apelida();
    const m = new Map(), out = new Map(), A0 = 90 - this.abre / 2, A1 = 90 + this.abre / 2, r = this.raiz, tem = q => this.C.get(q)?.tipo === 'pessoa';
    const eixo = this.eixo = 90;
    const juntas = new Set();
    const poe = (pos, a0, a1) => {
      const [r0, r1] = this.aneis[this.rel(pos)]; out.set(pos, { a0, a1, r0, r1, e0: 0, e1: 0 });
      const f = [2 * pos, 2 * pos + 1].filter(q => this.C.has(q)); if (!f.length) return;
      if (pos === r) { poe(2 * r, eixo, A1); if (this.C.has(2 * r + 1)) poe(2 * r + 1, A0, eixo); return; }
      let p = this.precisa(f[0], m) / f.reduce((s, q) => s + this.precisa(q, m), 0);
      if (this.rel(pos) === 2 && f.every(tem)) p = Math.max(.34, Math.min(.66, p)); // nenhuma folha fica magra
      const am = f.length > 1 ? a1 - (a1 - a0) * p : a0;
      if (this.rel(pos) === 2) juntas.add(am);
      poe(f[0], am, a1); if (f.length > 1) poe(f[1], a0, am);
    };
    poe(r, 0, 180);
    for (const [q, c] of [...this.C]) if (c.tipo === 'falta' && !(q % 2) && this.C.get(q + 1)?.tipo === 'falta') { const a = out.get(q), b = out.get(q + 1); a.a0 = b.a0; c.dois = 1; this.C.delete(q + 1); out.delete(q + 1); }
    const perto = (a, b) => Math.abs(a - b) < 1e-6, ex = this.risca2;
    const beira = a => perto(a, eixo) ? ex : perto(a, A0) || perto(a, A1) ? 0 : [...juntas].some(j => perto(j, a)) ? LEQ.folha / 2 : LEQ.vao / 2;
    for (const [q, z] of out) if (q !== r) { z.e0 = beira(z.a0); z.e1 = beira(z.a1); }
    // as folhas: uma por avô, do anel dos avós até a beira do papel
    this.folhasZ = new Map();
    for (const p of [2 * r, 2 * r + 1]) {
      const z = out.get(p); if (!z) continue;
      if (!tem(p)) { this.folhasZ.set(p, { ...z, r1: this.R + LEQ.vao / 2 }); continue; } // lado ainda em branco
      const f = [2 * p, 2 * p + 1].filter(q => out.has(q) && this.C.get(q).tipo !== 'falta');
      if (f.length < 2) { this.folhasZ.set(p, { ...z, r0: z.r1, r1: this.R + LEQ.vao / 2 }); continue; }
      for (const q of f) { const y = out.get(q); this.folhasZ.set(q, { ...y, r1: this.R + LEQ.vao / 2 }); }
    }
    return out;
  },

  /* ---- Nomes curtos: primeiro nome e último sobrenome, sem deixar dois parentes iguais ---- */
  apelida() {
    // a última saída é só o nome de batismo, quando mais ninguém no leque tem o mesmo
    const c = this.curtos = new Map(), vistos = new Map();
    const conta = (s, pos) => { const k = chato(s); if (!vistos.has(k)) vistos.set(k, new Set()); vistos.get(k).add(pos); };
    for (const { pos, tipo } of this.C.values()) if (tipo === 'pessoa') {
      const cru = estado.esconder && VIVOS.has(pos) ? ESCONDIDO : PES.get(pos).nome, p = leqPedacos(cru), u = p.length - 1;
      const l = VIVOS.has(pos) && estado.esconder || p.length < 3 ? [cru] : LEQ_COMUM.test(p[0]) && LEQ_SEGUNDO.test(p[1]) ? [[p[0], p[1], p[u]].join(' '), p[0] + ' ' + p[u]] : [p[0] + ' ' + p[u]];
      const ult = p[u].replace(/^d[aeo]s? (?!(Amor Divino|Coração de Jesus|Espírito Santo|Jesus|Conceição|Carmo|Encarnação|Soledade|Natividade|Amparo|Nazareth|Paixão|Assunção)$)/, ''); if (ult !== p[u] && p.length > 2 && cru !== ESCONDIDO) l.push(p[0] + ' ' + ult); // último recurso: sem o "de"
      const p1 = LEQ_COMUM.test(p[0]) ? p[1] && LEQ_SEGUNDO.test(p[1]) && p.length > 2 ? p[0] + ' ' + p[1] : '' : p.length > 1 ? p[0] : '';
      c.set(pos, { l, cru, so: cru === ESCONDIDO ? '' : p1, fim: ult !== p[u] && p.length > 2 ? l[l.length - 1] : null }); if (FAM.nomes_curtos[pos] && cru !== ESCONDIDO) { l.splice(0, l.length, FAM.nomes_curtos[pos]); // o nome curto que a família escolheu
        Object.assign(c.get(pos), { so: '', fim: null }); } if (cru !== ESCONDIDO) new Set(l.map(chato)).forEach(s => conta(s, pos));
    }
    for (const [pos, x] of c) if (x.cru !== ESCONDIDO) {
      const outros = [...c].filter(([q, y]) => q !== pos && chato(y.cru) === chato(x.cru)).map(y => y[0]); // mesmo nome inteiro
      if (x.so && [...c].some(([q, y]) => q !== pos && y.so && chato(y.so) === chato(x.so))) x.so = '';
      x.gemeo = outros.length > 0;
      if (x.gemeo && outros.every(q => q < pos)) continue; // o mais antigo fica com o nome curto; o mais novo, com o inteiro e os anos
      const l = x.l.filter(s => vistos.get(chato(s)).size < 2); x.l = l.length ? l : [x.cru]; if (!x.l.includes(x.fim)) x.fim = null;
    }
  },

  /* ---- Formas ---- */
  pt(r, a) { const t = a * RAD; return this.deitado ? [r * Math.sin(t), r * Math.cos(t)] : [r * Math.cos(t), -r * Math.sin(t)]; },
  setor(z, { ins = 0, c = 4.5, ci = c } = {}) {
    let r0 = Math.max(.01, z.r0 + (z.r0 > 1 ? LEQ.vao / 2 : 0) + ins); const r1 = z.r1 - LEQ.vao / 2 - ins; if (r1 - r0 < .8) return '';
    const e0 = z.e0 + ins, e1 = z.e1 + ins, b0 = z.a0 * RAD, b1 = z.a1 * RAD;
    const A0 = r => b0 + Math.asin(Math.min(1, e0 / r)), A1 = r => b1 - Math.asin(Math.min(1, e1 / r)), larg = r => A1(r) - A0(r);
    if (larg(r1) * r1 < .6) return '';
    if (larg(r0) < 0) { let a = r0, b = r1; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (larg(m) < 0) a = m; else b = m; } r0 = b; }
    const c1 = Math.min(c, larg(r1) * r1 / 2.2, (r1 - r0) / 2.2), c0 = Math.min(ci, larg(r0) * r0 / 2.2, (r1 - r0) / 2.2);
    const p = (r, a) => { const [x, y] = this.pt(r, a / RAD); return n2(x) + ' ' + n2(y); };
    const g1 = larg(r1) - 2 * c1 / r1 > Math.PI ? 1 : 0, g0 = larg(r0) > Math.PI ? 1 : 0;
    return `M${p(r0, A1(r0) - c0 / r0)}Q${p(r0, A1(r0))} ${p(r0 + c0, A1(r0 + c0))}L${p(r1 - c1, A1(r1 - c1))}Q${p(r1, A1(r1))} ${p(r1, A1(r1) - c1 / r1)}A${n2(r1)} ${n2(r1)} 0 ${g1} 1 ${p(r1, A0(r1) + c1 / r1)}Q${p(r1, A0(r1))} ${p(r1 - c1, A0(r1 - c1))}L${p(r0 + c0, A0(r0 + c0))}Q${p(r0, A0(r0))} ${p(r0, A0(r0) + c0 / r0)}A${n2(r0)} ${n2(r0)} 0 ${g0} 0 ${p(r0, A1(r0) - c0 / r0)}Z`;
  },
  arco(r, z, sobra = 0) {
    const a0 = z.a0 + (Math.asin(Math.min(1, z.e0 / r)) + sobra / r) / RAD, a1 = z.a1 - (Math.asin(Math.min(1, z.e1 / r)) + sobra / r) / RAD; if (a1 <= a0) return '';
    const p = this.pt(r, a1), q = this.pt(r, a0); return `M${n2(p[0])} ${n2(p[1])}A${n2(r)} ${n2(r)} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${n2(q[0])} ${n2(q[1])}`;
  },
  pauta(z) { let d = ''; for (let g = 3; g <= this.G + 1; g++) { const r = g > this.G ? this.aneis[this.G][1] : this.aneis[g][0]; if (r > z.r0 + 2 && r < z.r1 - 4) d += this.arco(r, z, 5); } return d; },

  /* ---- Letra ---- */
  curva(g) { return !this.deitado && g < 5; },
  corpo(g, t) { // tamanho da letra do anel inteiro, conforme a grossura dele na tela
    const f = this.curva(g) ? (t < 48 ? 13.5 : t < 66 ? 14.5 : t < 84 ? 16 : t < 110 ? 18 : t < 170 ? 20 : t < 260 ? 23 : 26)
      : (t < 60 ? 11 : t < 66 ? 11.5 : t < 74 ? 12 : t < 86 ? 12.5 : t < 104 ? 13.5 : t < 126 ? 14.5 : t < 160 ? 16 : t < 210 ? 18 : t < 290 ? 20 : t < 400 ? 23 : 26);
    return celular() ? Math.max(12, f) : f;
  },
  /* O melhor texto que cabe na casa: primeiro o nome inteiro com os anos, por último só o nome curto */
  cabeTexto(pos, z, k) {
    const g = this.rel(pos), R0 = z.r0 * k, R1 = z.r1 * k, t = R1 - R0, rm = (R0 + R1) / 2, am = (z.a0 + z.a1) / 2, x = this.curtos.get(pos);
    const certo = this.C.get(pos).nivel === 'certo', e = (z.e0 + z.e1) * k, da = (z.a1 - z.a0) * RAD, min = celular() ? 12 : 11, f0 = this.corpo(g, t);
    const cheio = nome(pos), an = anos(PES.get(pos)), nomes = [...new Set([cheio, x.cru, ...x.l])];
    const op = []; for (const s of nomes) { if (an) op.push([s, an]); if (!x.gemeo || !an || s !== cheio) op.push([s, '']); }
    op.sort((a, b) => (nomes.indexOf(a[0]) > 1 ? 1 : 0) - (nomes.indexOf(b[0]) > 1 ? 1 : 0)); // nome inteiro sem anos vale mais que nome curto com anos
    const anL = (s, W, fa) => { if (!s) return []; for (let n = 1; n < (s.length > 24 ? 4 : 3); n++) { const q = leqLinhas(s, n, false, W / fa); if (q && q.w * fa <= W) return q.l; } return null; };
    // perto do alto, a letra deitada na curva lê melhor; nos lados, a letra que sai do miolo
    const alto = !this.deitado && Math.abs(am - 90) < 42 && da * rm > t * .8, modos = this.curva(g) ? ['curva'] : alto ? ['curva', 'raio'] : this.deitado ? ['raio'] : ['raio', 'curva'], tan = Math.tan(Math.min(1.4, da / 2)); let forte = true;
    const tenta = (modo, f, s, a, fa, lh, la, ap) => { // ap: folga extra em volta da letra
      const alt = (n, m) => (m ? n * lh + m * la - (la - fa * .9) : (n - 1) * lh + f * .92);
      if (modo === 'raio') {
        const W = t - 5.2 - ap, al = anL(a, W, fa); if (!al) return null;
        for (let n = 1; n < 6; n++) {
          const q = leqLinhas(s, n, forte, W / f); if (!q) continue; if (q.w * f > W) continue;
          const H = alt(n, al.length), wt = Math.max(q.w * f, ...al.map(y => largura(y, false) * fa));
          for (const cr of [rm, R1 - 2.6 - ap / 2 - wt / 2]) if (H <= 2 * (cr - wt / 2) * tan - e - .5 - ap * .45) return { modo, f, fa, l: q.l, al, H, lh, la, cr, leve: !forte };
          return null;
        }
        return null;
      }
      for (let n = 1; n < 5; n++) {
        const q = leqLinhas(s, n, true, (da * R0 - e - 10 - ap) / f); if (!q) continue;
        const al = anL(a, da * R0 - e - 10 - ap, fa); if (!al) return null;
        const H = alt(n, al.length); if (H > t - 7 - ap) return null;
        if (q.l.every((y, i) => largura(y, true) * f <= da * (rm + H / 2 - i * lh - f) - e - 10 - ap)) return { modo, f, fa, l: q.l, al, H, lh, la, cr: rm };
      }
      return null;
    };
    // primeiro com respiro; se não der, mais justo
    const bons = op.filter(o => o[0] !== x.fim || nomes.length < 2), ultimos = op.filter(o => !bons.includes(o)), so = x.so ? [[x.so, '']] : [];
    if (this.deitado && t < 45) return null;
    const curtosAntes = l => [...l.filter(o => o[0] !== cheio && o[0] !== x.cru), ...l.filter(o => o[0] === cheio || o[0] === x.cru)]; // sem respiro, o nome curto vale mais que o inteiro espremido
    const fs = LEQ.letras.filter(f => f <= f0 && f >= min), solto = certo ? [6, 3.5] : [4, 1.5];
    for (const [lista, aps] of [[bons, solto], [ultimos, solto], [bons, [0]], [ultimos, [0]], [so, [0, -1.9]]]) for (const modo of modos) for (let i = 0; i < fs.length; i += 2) for (const ap of aps) for (const f of fs.slice(i, i + 2)) {
      const fa = Math.max(min, Math.round(f * .86 * 2) / 2); forte = ap >= 0; // nome comprido que não coube nem sozinho: letra fina
      for (const [s, a] of ap > 2 ? lista : curtosAntes(lista)) { const b = tenta(modo, f, s, a, fa, f * (ap > 0 ? LH : 1.06), fa * 1.12, ap); if (b) return b; }
    }
    if (!this.deitado && x.cru !== ESCONDIDO) for (const s of [...new Set([...x.l, x.so, leqPedacos(x.cru)[0]])]) if (s) for (const f of [11, 10, 9]) for (const m of ['raio', 'curva']) for (const p of [true, false]) { forte = p; const b = tenta(m, f, s, '', f, f * 1.04, f, -1.9); if (b) return b; }
    return null;
  },
  escreve(pos, z, k) {
    const b = this.cabeTexto(pos, z, k), e = S('g', { class: `rot t${ramo(pos)} n-${this.C.get(pos).nivel}` }); if (!b) return e;
    const { modo, l, al } = b, f = b.f / k, fa = b.fa / k, lh = b.lh / k, la = b.la / k, H = b.H / k, am = (z.a0 + z.a1) / 2 + ((Math.asin(z.e0 / z.r1) - Math.asin(z.e1 / z.r1)) / 2) / RAD, rm = b.cr / k;
    e.dataset.txt = l.join('|') + al.join('|'); if (b.leve) e.classList.add('leve');
    if (modo === 'raio') {
      const [x, y] = this.pt(rm, am), rot = this.deitado ? 90 - am : am > 90 ? 180 - am : -am;
      e.setAttribute('transform', `translate(${n2(x)} ${n2(y)}) rotate(${n2(rot)})`);
      l.forEach((s, i) => e.append(S('text', { y: n2(-H / 2 + i * lh + f * .87), 'font-size': n2(f), 'text-anchor': 'middle' }, s)));
      al.forEach((s, i) => e.append(S('text', { y: n2(-H / 2 + l.length * lh + i * la + fa * .92), 'font-size': n2(fa), 'text-anchor': 'middle', class: 'an' }, s)));
    } else {
      const linha = (s, r, tam, id, cl) => {
        id = `lqc${pos}-${id}`; const v = Math.min(80, largura(s, !cl) * tam / r / RAD / 2 + 6);
        const p = this.pt(r, am + v), q = this.pt(r, am - v);
        e.append(S('path', { id, d: `M${n2(p[0])} ${n2(p[1])}A${n2(r)} ${n2(r)} 0 0 1 ${n2(q[0])} ${n2(q[1])}`, fill: 'none' }), S('text', { 'font-size': n2(tam), 'text-anchor': 'middle', class: cl }, S('textPath', { href: '#' + id, startOffset: '50%' }, s)));
      };
      l.forEach((s, i) => linha(s, rm + H / 2 - i * lh - f * .84, f, i));
      al.forEach((s, i) => linha(s, rm + H / 2 - l.length * lh - i * la - fa * .88, fa, 'a' + i, 'an'));
    }
    return e;
  },

  /* Escreve tudo de novo para o tamanho em que o desenho está na tela */
  letras(k = this.vista.k, some) {
    this.kR = k; const antes = new Map($$('.rot', this.rotulos).map(e => [e.dataset.de, e.dataset.txt]));
    this.rotulos.replaceChildren();
    for (const [pos, z] of this.geo) {
      const c = this.C.get(pos);
      if (c.tipo === 'pessoa' && pos !== this.raiz) {
        const e = this.escreve(pos, z, k); e.dataset.de = pos; if (this.acesas?.has(pos)) e.classList.add('aceso');
        if (!some && antes.get('' + pos) !== e.dataset.txt) e.classList.add('chega');
        this.rotulos.append(e);
      } else if (c.tipo === 'falta') this.broto(pos, z, k);
    }
    this.letreiros(k); this.mostrador();
  },
  /* O que falta descobrir: um botão fechado na ponta do galho. De perto, vira "?" */
  broto(pos, z, k) {
    const g = this.celas.querySelector(`[data-pos="${pos}"] .broto-l`); if (!g) return;
    const am = (z.a0 + z.a1) / 2, folga = Math.min((z.a1 - z.a0) * RAD * (z.r0 + 10), 40) * k, grande = folga > 15 && k > 1.45, r = grande ? 8.5 / k : (z.r1 - z.r0 < 45 ? 1.9 : 2.5) / Math.sqrt(k);
    const [x, y] = this.pt(z.r0 + (grande ? 13 : 8.5), am); g.replaceChildren(S('circle', { class: 'alvo', cx: n2(x), cy: n2(y), r: n2((celular() ? 20 : 11) / k) }), S('circle', { cx: n2(x), cy: n2(y), r: n2(r) })); g.classList.toggle('grande', grande);
    if (grande) g.append(S('text', { x: n2(x), y: n2(y), 'font-size': n2(12 / k), 'text-anchor': 'middle', dy: '.35em' }, '?'));
  },

  /* O nome de cada folha na beira do papel e os dois lados junto do risco vermelho */
  letreiros(k) {
    const e = this.letreiro, r = this.raiz, R = this.R; e.replaceChildren(); if (k < .8) return;
    const dele = r === 1 ? '' : eMulher(r) ? ' dela' : ' dele', tem = q => this.C.get(q)?.tipo !== 'vazia'; // a casa vazia não ganha letreiro
    const lados = ['Lado do pai' + dele, 'Lado da mãe' + dele];
    if (this.deitado) {
      const { h } = this.vista.tamanho(), f = n2(17 / k), y = (h - this.topo) / 2;
      lados.forEach((s, i) => tem(2 * r + i) && e.append(S('text', { class: 'ladoT', x: 4, y: n1(i ? y - 12 : -y + 24), 'font-size': f }, s)));
      return;
    }
    const f = n2(18 / k);
    lados.forEach((s, i) => tem(2 * r + i) && e.append(S('text', { class: 'ladoT', x: i ? 12 : -12, y: n1(-R - 10), 'font-size': f, 'text-anchor': i ? 'start' : 'end' }, s)));
    if (ger(r) > 2) return;
    const nomes = r === 1 ? [4, 5, 6, 7] : [2 * r, 2 * r + 1];
    for (const q of nomes) {
      const z = this.geo.get(q); if (!z || this.C.get(q)?.tipo !== 'pessoa') continue;
      const rr = R + 9, v = 24, txt = RAMOS[ramo(q)].nome, longe = (Math.asin(Math.min(1, (12 + largura(lados[0], true) * 18 / k + 18 / k) / rr)) + this.largT(txt) * 17 / k / 2 / rr) / RAD;
      let am = (z.a0 + z.a1) / 2; am = am > 90 ? Math.max(am, 90 + longe) : Math.min(am, 90 - longe); // não encosta em "Lado do pai"
      const p = this.pt(rr, am + v), s = this.pt(rr, am - v), id = 'lqf' + q;
      e.append(S('path', { id, d: `M${n2(p[0])} ${n2(p[1])}A${n2(rr)} ${n2(rr)} 0 0 1 ${n2(s[0])} ${n2(s[1])}`, fill: 'none' }), S('text', { class: `folhaT t${ramo(q)}`, 'font-size': n2(17 / k), 'text-anchor': 'middle' }, S('textPath', { href: '#' + id, startOffset: '50%' }, txt)));
    }
  },

  /* ---- O miolo: mostra quem está sob o mouse, no foco ou escolhido ---- */
  mostrador(pos = this.noMiolo || this.raiz) {
    const e = this.miolo, k = this.kR, r = this.aneis[1][1]; e.replaceChildren();
    const f = this.sobre && this.C.get(this.sobre)?.tipo === 'falta' && !this.deitado ? this.C.get(this.sobre) : null;
    if (this.deitado) pos = this.raiz;
    const cel = this.celas.querySelector(`[data-pos="${this.raiz}"] .casa`); if (cel) cel.setAttribute('class', `casa disco t${ramo(pos)}`);
    if (r * k < 46) return;
    if (this.deitado) {
      const x = this.curtos.get(pos), RD = r * k - 4; let ok = null;
      for (const s of [x.cru, ...x.l]) { for (const t of [14.5, 13.5, 12.5, 12]) for (let n = 1; n < 6 && !ok; n++) {
        const q = leqLinhas(s, n), H = n * t * LH; if (!q) continue;
        if (q.l.every((l, i) => { const y = Math.max(Math.abs(-H / 2 + i * t * LH), Math.abs(-H / 2 + (i + 1) * t * LH) - 2); return y < RD && largura(l, true) * t <= Math.sqrt(RD * RD - y * y) - 6; })) ok = { q, t, H };
      } if (ok) break; }
      if (ok) ok.q.l.forEach((l, i) => e.append(S('text', { x: n2(7 / k), y: n2((-ok.H / 2 + (i + .8) * ok.t * LH) / k), 'font-size': n2(ok.t / k), class: 'mn b' }, l)));
      return;
    }
    const RR = r * k - 6, lin = [], p = PES.get(pos), fl = RR > 180 ? 15.5 : RR > 145 ? 14 : RR > 111 ? 12.5 : 11.5; let tit = nome(pos);
    if (f) { tit = 'Falta descobrir'; const quem = nome(f.pos >> 1); lin.push([`${f.dois ? 'os pais' : f.pos % 2 ? 'a mãe' : 'o pai'} de`], ...leqLinhas(quem, largura(quem, false) * fl > RR * 1.6 ? 2 : 1, false).l.map(x => [x])); }
    else {
      if (anos(p) && pos > 1) lin.push([anos(p)]);
      if (pos > 1) lin.push([maiuscula(grau(pos)) + daRaiz() + (lado(pos) ? ', ' + lado(pos) : '')]);
      if (pos > 1 && !VIVOS.has(pos)) lin.push([NIVEIS[nivel(pos)].rot, nivel(pos)]);
      if (pos === 1) lin.push(['Clique em um nome', '', 'dc'], ['para saber mais', '', 'dc']);
    }
    const al = fl * 1.24, pe = RR > 145 ? 22 : 11; let bom = null, y0 = 0;
    for (const linhas of [lin.length, 0]) { // de longe, fica só o nome
      lin.length = linhas; y0 = pe + linhas * al + 3; // de baixo para cima
      for (const t of [28, 26, 23, 20, 18, 16.5, 15, 14, 13, 12]) {
        if (t > RR / 5.4) continue;
        for (let n = 1; n < 5; n++) { const sobe = Math.max(0, Math.min(RR * .16, (RR - y0 - n * t * 1.04) * .42)); for (const s of [sobe, sobe / 2, 0]) { const q = this.emArco(tit, n, t, y0 + s, RR - 5); if (q) { if (!bom || t - 2.4 * n > bom.t - 2.4 * bom.n) bom = { q, t, n, sobe: s }; break; } } }
        if (bom && t < bom.t - 5) break;
      }
      if (bom) break;
    }
    if (!bom) return;
    const sobe = bom.sobe;
    bom.q.forEach((l, i) => e.append(S('text', { class: 'mt', y: n2(-(sobe + y0 + (bom.n - 1 - i) * bom.t * 1.04 + bom.t * .2) / k), 'font-size': n2(bom.t / k), 'text-anchor': 'middle' }, l)));
    lin.forEach(([s, n, cl = ''], i) => {
      const y = -(sobe + pe + (lin.length - 1 - i) * al) / k, t = S('text', { class: 'mn ' + cl, y: n2(y), 'font-size': n2(fl / k), 'text-anchor': 'middle' }, s);
      if (n) { const L = largura(s, false) * fl, u = fl / 13, a = 22 * u, x = -(L + a + 7) / 2; t.setAttribute('x', n2((x + a + 7 + L / 2) / k)); e.append(this.selo(n, x / k, y - (fl * .34 + 5.5 * u) / k, u / k)); }
      e.append(t);
    });
  },
  largT(s) { const k = 'T' + s; if (!memo.has(k)) { medidor.font = '700 100px "Bodoni 72","Bodoni MT",Didot,"Playfair Display",Georgia,serif'; memo.set(k, medidor.measureText(s).width / 100); } return memo.get(k); },
  /* Parte o nome em n linhas que cabem embaixo da curva do miolo */
  emArco(s, n, t, y0, R) {
    const p = s.split(' '), lim = [...Array(n)].map((_, i) => { const y = y0 + (n - i) * t * 1.04 - t * .12; return y < R ? 2 * Math.sqrt(R * R - y * y) - 4 - t * .5 : 0; }); let bom = null;
    const anda = (i, l, nota) => {
      if (l.length === n) { if (i === p.length && (!bom || nota < bom.nota)) bom = { l, nota }; return; }
      for (let j = i + 1; j <= p.length; j++) { const x = p.slice(i, j).join(' '), w = this.largT(x) * t; if (w > lim[l.length]) break; if (j - i === 1 && LEQ_DE.test(x)) continue; anda(j, [...l, x], nota + (w / t) ** 2 + (LEQ_DE.test(p[j - 1]) ? 6 : 0)); }
    };
    anda(0, [], 0); return bom && bom.l;
  },
  /* Amostra do nível em branco, para o fundo escuro do miolo */
  selo(n, x, y, u) { const g = S('g', { class: 'selo-l s-' + n, transform: `translate(${n2(x)} ${n2(y)}) scale(${n2(u)})` }, S('rect', { width: 22, height: 11, rx: 2.5 })); if (n === 'certo') g.append(S('rect', { class: 'fil', x: 2, y: 2, width: 18, height: 7, rx: 1.2 })); if (n === 'pista') g.append(S('path', { d: 'M3 10 11 1M8 10 16 1M13 10 20.5 2' })); return g; },

  /* Na primeira vez, em janela baixa, começa com menos gerações para os nomes caberem. "Todas" mostra o resto */
  quantas() {
    if (this.quer || celular()) return;
    const max = estado.geracoes; for (let g = max; g >= 6; g--) {
      estado.geracoes = g; const m = this.calcula(), l = [...m].filter(([p]) => p !== this.raiz && this.C.get(p).tipo === 'pessoa');
      if (l.filter(([p, z]) => !this.cabeTexto(p, z, 1)).length <= l.length * .2) return;
    }
  },

  /* ---- Desenho. jeito: 'sobe' (o leque se abre), 'muda' (desliza do desenho antigo para o novo) ou nada ---- */
  desenha(jeito) {
    if (calmo()) jeito = null;
    this.quantas();
    const velho = this.geo, vF = this.folhasZ || new Map(), vR = this.raizFeita, vA = this.aneis, vG = this.G, vEixo = [90 - this.abre / 2, 90 + this.abre / 2];
    const novo = this.calcula(), r = this.raiz; this.geo = novo; this.raizFeita = r;
    this.celas.replaceChildren(); this.folhas.replaceChildren();
    const itens = [], jaTem = velho.size > 0, ponte = jeito === 'muda' && jaTem ? this.ponte(velho, novo, vR, r, vA, vG, vEixo) : null;
    const de = (pos, z, mapa) => jeito === 'sobe' ? { ...z, a0: 90, a1: 90, e0: 0, e1: 0 } : jeito === 'muda' ? mapa.get(pos) || ponte.chega(pos, z) : z;
    for (const [pos, z] of this.folhasZ) {
      const f = S('path', { class: `folha t${ramo(pos)}` }), l = S('path', { class: `pauta-l t${ramo(pos)}` }); this.folhas.append(f, l);
      itens.push({ z, de: de(pos, z, vF), poe: y => { f.setAttribute('d', this.setor(y, { c: 16, ci: 5 })); l.setAttribute('d', this.pauta(y)); } });
    }
    this.risco = S('path', { class: 'eixo' }); this.folhas.append(this.risco); this.riscoPoe(jeito ? 0 : 1);
    for (const [pos, z] of [...novo].sort((a, b) => (this.C.get(b[0]).tipo === 'falta') - (this.C.get(a[0]).tipo === 'falta') || ger(a[0]) - ger(b[0]) || b[1].a0 - a[1].a0)) {
      const c = this.C.get(pos), n = c.tipo === 'pessoa' ? c.nivel : c.tipo, e = S('g', { class: 'cel', 'data-pos': pos, 'data-dois': c.dois }), p = S('path', { class: pos === r ? `casa disco t${ramo(pos)}` : `casa t${ramo(pos)} n-${n}` }); e.append(p);
      const partesC = [[p, {}]];
      if (c.tipo === 'pessoa') {
        if (pos !== r && n === 'pista') p.style.fill = `url(#lq${ramo(pos)})`;
        if (n === 'certo' && pos !== r) { const x = S('path', { class: 'filete' }); e.append(x); partesC.push([x, { ins: 2.6, c: 2.5 }]); }
        e.setAttribute('role', 'button'); e.setAttribute('tabindex', pos === (novo.has(estado.sel) ? estado.sel : r) ? 0 : -1); e.setAttribute('aria-label', rotuloFala(pos));
        // a família continua para fora do papel
        if (this.rel(pos) === this.G && this.G < this.fundoR && this.temPais(pos)) { const x = S('path', { class: `segue t${ramo(pos)}` }), R = z.r1 + 4.5, m = (z.a0 + z.a1) / 2, v = Math.min((z.a1 - z.a0) * .32, 16 / R / RAD); e.append(x); partesC.push([x, null, () => this.arco(R, { a0: m - v, a1: m + v, e0: 0, e1: 0 })]); }
      } else { e.setAttribute('aria-hidden', 'true'); if (c.tipo === 'falta') e.append(S('g', { class: `broto-l t${ramo(pos >> 1)}` })); }
      this.celas.append(e);
      const zz = c.tipo === 'falta' ? { ...z, r1: Math.min(z.r1, z.r0 + 24) } : z;
      itens.push({ z: zz, de: jeito === 'sobe' && pos === r ? zz : { ...de(pos, z, velho) }, poe: (y, fim) => { for (const [x, o, fn] of partesC) x.setAttribute('d', fn ? (fim ? fn() : '') : this.setor(y, o)); } });
    }
    this.volta1(); this.botoesG(); this.caixaPoe(); if (estado.modo === 'leque') $('#legendaCorpo').innerHTML = this.legenda();
    document.body.classList.toggle('leque-corta', this.G < this.fundoR); document.body.classList.toggle('leque-sem-nomes', this.deitado || ger(r) > 2);
    if (jeito) { for (const g of [this.rotulos, this.letreiro, this.miolo, this.regua, this.folhas]) g.style.animation = 'none'; this.rotulos.getBoundingClientRect(); }
    this.letras(this.vista.k, true); this.acende(estado.sel || 0);
    cancelAnimationFrame(this.raf); this.svg.classList.remove('abrindo');
    const fim = () => { for (const i of itens) i.poe(i.z, true); this.riscoPoe(1); };
    if (!jeito) { for (const g of [this.rotulos, this.letreiro, this.miolo, this.regua, this.folhas]) g.style.animation = ''; fim(); return; }
    const dur = jeito === 'sobe' ? 900 : ponte.troca ? 620 : 420, sai = [];
    if (jeito === 'muda') for (const [pos, z] of velho) if (!novo.has(pos) && ponte.tipos.get(pos) === 'pessoa') { const p = S('path', { class: `casa sai t${ramo(pos)} n-${nivel(pos)}` }); this.celas.prepend(p); sai.push(p); itens.push({ z: ponte.vai(pos, z), de: z, poe: y => p.setAttribute('d', this.setor(y)) }); }
    this.svg.classList.add('abrindo');
    const troca = jeito === 'sobe' || ponte.troca;
    this.folhas.style.animation = troca && jeito !== 'sobe' ? `aparece ${dur}ms both` : '';
    for (const g of [this.rotulos, this.letreiro, this.miolo, this.regua]) g.style.animation = jeito === 'sobe' && g === this.miolo || !troca && g === this.regua ? '' : `aparece .3s ${dur - (jeito === 'sobe' ? 180 : 130)}ms both`;
    const t0 = performance.now(), campos = ['a0', 'a1', 'r0', 'r1', 'e0', 'e1'];
    const q = t => {
      const p = Math.min(1, Math.max(0, (t - t0) / dur)), e = jeito === 'sobe' ? 1 - Math.pow(1 - p, 3.4) : p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      if (p < 1) {
        for (const i of itens) { const y = {}; for (const c of campos) y[c] = i.de[c] + (i.z[c] - i.de[c]) * e; i.poe(y); }
        this.riscoPoe(troca ? e : 1); this.raf = requestAnimationFrame(q); return;
      }
      sai.forEach(x => x.remove()); this.svg.classList.remove('abrindo'); fim();
    };
    q(t0);
  },
  /* De onde vem quem chega e para onde vai quem sai, quando o centro muda de pessoa */
  ponte(velho, novo, a, b, vA, vG, vL) {
    const tipos = new Map([...velho.keys()].map(p => [p, PES.has(p) && !FORA.has(p) ? 'pessoa' : 'falta'])), L = [90 - this.abre / 2, 90 + this.abre / 2];
    const re = (x, [i, j], [m, n]) => m + (n - m) * Math.max(0, Math.min(1, (x - i) / (j - i || 1)));
    const anel = (g, An, Gn) => g < 1 ? [0, 0] : g > Gn ? [An[Gn][1], An[Gn][1]] : An[g];
    const some = z => ({ ...z, r1: z.r0 });
    if (a === b) return { troca: false, tipos, chega: (p, z) => some(z), vai: (p, z) => some(z) };
    const passa = (z, de, para, raios) => ({ a0: re(z.a0, de, para), a1: re(z.a1, de, para), r0: raios[0], r1: raios[1], e0: 0, e1: 0 });
    if (velho.has(b)) { const Z = velho.get(b), I = [Z.a0, Z.a1]; // para fora: a pessoa vira o centro
      return { troca: true, tipos, chega: (p, z) => passa(z, L, I, anel(ger(p) - ger(a) + 1, vA, vG)), vai: (p, z) => passa(z, I, L, anel(ger(p) - ger(b) + 1, this.aneis, this.G)) }; }
    if (novo.has(a)) { const Z = novo.get(a), I = [Z.a0, Z.a1]; // para dentro: o centro volta para o lugar dele no anel
      return { troca: true, tipos, chega: (p, z) => passa(z, I, vL, anel(ger(p) - ger(a) + 1, vA, vG)), vai: (p, z) => passa(z, vL, I, anel(ger(p) - ger(b) + 1, this.aneis, this.G)) }; }
    return { troca: true, tipos, chega: (p, z) => some(z), vai: (p, z) => some(z) };
  },
  riscoPoe(e) {
    const r0 = this.aneis[1][1] + 5, r1 = r0 + (this.R + (this.deitado ? 0 : 27) - r0) * e, p = this.pt(r0, this.eixo), q = this.pt(r1, this.eixo);
    this.risco.setAttribute('d', `M${n2(p[0])} ${n2(p[1])}L${n2(q[0])} ${n2(q[1])}`);
  },
  caixaPoe() { const R = this.R, s = Math.sin(this.abre / 2 * RAD) * R; this.vista.caixa = this.deitado ? { x0: 0, x1: R, y0: -s, y1: s } : { x0: -R, x1: R, y0: -R, y1: this.base }; },

  /* ---- Tela: onde o desenho fica, régua das gerações e botão junto do miolo ---- */
  cabe(ms) {
    const { w, h } = this.vista.tamanho(), a = areaLivre(w, h), l = this.trazendo ? { l: 0, r: w, t: 0, b: h } : a, V = this.vista;
    const W = l.r - l.l, H = l.b - l.t, R = this.R, s = Math.sin(this.abre / 2 * RAD) * R; let k, x, y;
    if (this.deitado) { k = Math.min(1, W / (R + 20), H / (2 * s + this.topo + 22)); x = l.l + Math.max(6, (W - R * k) / 2.4); y = this.topo + (H - this.topo - 14) / 2; }
    else { k = Math.min(1, W / (2 * R + 20), H / (R + this.base + this.topo)); x = (l.l + l.r) / 2; y = (H + (R + this.topo - this.base) * k) / 2; if (k < 1) y = Math.min(y, H - this.base); }
    V.tocado = false; V.vai(x, y, k, ms); this.botoesG();
  },
  inicio(ms) { this.cabe(ms); },
  sai() { if (!this.cartao.hidden) { this.fechaCartao(); estado.sel = null; } },
  redimensiona() { this.desenha(); if (!this.vista.tocado) this.cabe(0); else this.vista.poe(); },
  refaz() { if (this.entrou && estado.modo !== 'leque') this.geo = new Map(); if (!this.cartao.hidden && estado.sel) this.cartaoPoe(estado.sel); },

  segue() { // a cada movimento da tela
    const V = this.vista; if (!V || !this.aneis[1]) return;
    this.reguaPoe(); this.botaoPoe();
    const q = V.k / this.kR; clearTimeout(this.tR);
    if (q > 1.35 || q < .74) this.letras(V.k); else if (Math.abs(q - 1) > .004) this.tR = setTimeout(() => this.letras(V.k), 90);
    const { w, h } = V.tamanho(), rr = this.aneis[1][1] * V.k, l = areaLivre(w, h);
    this.mioloVe = !this.deitado && rr > 80 && V.x > l.l + rr * .8 && V.x < l.r - rr * .8 && V.y > l.t + rr && V.y < l.b + 14;
    document.body.classList.toggle('miolo-a-vista', this.mioloVe);
  },
  reguaPoe() {
    const V = this.vista, { w, h } = V.tamanho(), e = this.regua, k = V.k, G = this.G, L = this.deitado, fino = this.aneis[G][1] - this.aneis[G][0], fl = fino < 62 && !celular() ? 12 : 13;
    const chave = [G, this.raiz, L, w, h].join();
    if (this.reguaK !== chave) {
      this.reguaK = chave; e.replaceChildren(this.reguaF = S('rect', { class: 'faixa-l' }));
      this.reguaI = []; for (let g = 2; g <= G; g++) for (let i = 0; i < 2; i++) { if (L && i) continue; const s = GRUPO[ger(this.raiz) + g - 2] || '', t = S('text', { class: 'gera', 'text-anchor': 'middle', 'data-g': ger(this.raiz) + g - 1, style: `font-size:${fl}px` }, s); e.append(t); this.reguaI.push({ g, i, t, w: largura(s, false) * fl }); }
    }
    // a régua acompanha a tela: se a base do leque sai de vista, ela fica presa na borda
    const alvo = L ? V.y + 4.5 : V.y + 23, fixo = L ? Math.max(15 + (this.topo > 20 ? this.topo : 0), Math.min(h - 9, alvo)) : Math.min(h - 9, alvo), preso = Math.abs(fixo - alvo) > .5, dy = L ? (V.y + 4.5 - fixo) / k : preso ? (V.y - (h - 27)) / k : 0;
    this.reguaF.setAttribute('visibility', preso ? 'visible' : 'hidden'); if (preso) for (const [a, v] of [['x', 0], ['y', fixo - 18], ['width', w], ['height', 27]]) this.reguaF.setAttribute(a, v);
    const postas = [], vez = [...this.reguaI].sort((a, b) => b.t.classList.contains('ativa') - a.t.classList.contains('ativa') || b.g - a.g); // sem lugar para todas, vai uma sim, outra não
    for (const { g, i, t, w: lw } of vez) {
      const [r0, r1] = this.aneis[g], rm = (r0 + r1) / 2, c2 = rm * rm - dy * dy, x = c2 > 0 ? Math.sqrt(c2) * k : -1, X = V.x + (L || i ? x : -x);
      const ve = x >= 0 && (!L || fino * k > 46) && X > lw / 2 && X < w - lw / 2 + 2 && !postas.some(([a, b]) => Math.abs(a - X) < (b + lw) / 2 + 6) && !(g === 2 && x - lw / 2 < 4);
      t.setAttribute('visibility', ve ? 'visible' : 'hidden'); if (ve) { postas.push([X, lw]); t.setAttribute('x', n1(X)); t.setAttribute('y', n1(fixo)); }
    }
  },
  botaoPoe() {
    const b = this.bAbre, s = estado.sel, V = this.vista, ve = !celular() && s && !painel.hidden && s !== this.raiz && this.C.has(s) && this.temPais(s);
    b.hidden = !ve; if (!ve) return;
    const { w, h } = V.tamanho(), l = areaLivre(w, h), bw = b.offsetWidth || 170;
    b.style.transform = `translate(${n1(Math.max(l.l + 12, Math.min(l.r - bw - 12, V.x - bw / 2)))}px,${n1(Math.max(12, Math.min(h - 37, V.y + 5)))}px)`;
  },
  botoesG() { // o contador fala do leque que está aberto agora
    if (estado.modo !== 'leque') return;
    $('#gNum').textContent = `${this.G} ${this.G > 1 ? 'gerações' : 'geração'}`; $('#gMenos').disabled = this.G <= 3; $('#gMais').disabled = $('#gTodas').disabled = this.G >= this.fundoR;
  },

  /* ---- Acender a pessoa e o caminho dela ---- */
  acende(pos) {
    const tem = pos && this.C.get(pos)?.tipo === 'pessoa', r = this.raiz; this.noMiolo = tem ? pos : 0;
    const c = []; if (tem) for (let q = pos; q >= r && this.dentro(q); q >>= 1) c.push(q);
    this.acesas = new Set(c); this.svg.classList.toggle('foco', !!tem && pos !== r); this.svg.classList.toggle('fixo', pos === estado.sel && !this.sobre);
    $$('.aceso', this.svg).forEach(e => e.classList.remove('aceso'));
    for (const q of c) $$(`.cel[data-pos="${q}"], .rot[data-de="${q}"]`, this.g).forEach(e => e.classList.add('aceso'));
    if (this.sobre && this.C.get(this.sobre)?.tipo === 'falta') this.celas.querySelector(`[data-pos="${this.sobre}"]`)?.classList.add('aceso');
    $$('.gera', this.regua).forEach(e => e.classList.toggle('ativa', !!tem && pos !== r && +e.dataset.g === ger(pos)));
    this.marcaCaminho(tem && pos !== r ? pos : 0); this.mostrador(); this.reguaPoe(); this.botaoPoe();
  },
  marcaCaminho(pos) {
    this.marca.replaceChildren(); if (!pos || !this.geo.has(pos)) return; let i = 0;
    for (let q = pos; q >= this.raiz && this.geo.has(q); q >>= 1, i++) this.marca.append(S('path', { class: 'halo' + (q === pos ? ' alvo' : ''), style: `animation-delay:${i * 28}ms`, d: this.setor(this.geo.get(q)) }));
  },

  /* ---- Escolher no celular: um cartão embaixo, com o leque ainda à vista ---- */
  escolhe(pos) { estado.sel = pos; estado.irm = null; this.cartaoPoe(pos); acende(this, 0); this.traz(pos); avisa(rotuloFala(pos)); },
  cartaoPoe(pos) {
    const p = PES.get(pos), viv = VIVOS.has(pos);
    this.cartao.className = 'lq-fora t' + ramo(pos); this.cartao.setAttribute('aria-label', nome(pos));
    this.cartao.innerHTML = `<button type="button" class="x" aria-label="Fechar">Fechar</button><h2>${T(nome(pos))}</h2>
      <p>${[anos(p), pos > 1 ? maiuscula(grau(pos)) + daRaiz() + (lado(pos) ? ', ' + lado(pos) : '') : ''].filter(Boolean).map(esc).join('<br>')}</p>${pos > 1 && !viv ? `<p class="nv">${this.amostraL(nivel(pos), ramo(pos))}${NIVEIS[nivel(pos)].rot}</p>` : ''}
      <div class="ac"><button type="button" class="bt" data-mais="${pos}">Saber mais</button>${pos !== this.raiz && this.temPais(pos) ? `<button type="button" class="bt" data-raiz="${pos}">Abrir o leque daqui</button>` : ''}</div>`;
    this.cartao.hidden = false; document.body.classList.add('com-cartao');
  },
  fechaCartao() { this.cartao.hidden = true; document.body.classList.remove('com-cartao'); },
  solta() { if (this.cartao.hidden) return; this.fechaCartao(); estado.sel = null; acende(this, 0); if (!this.vista.tocado) this.cabe(300); },

  /* ---- Abrir o leque a partir de outra pessoa, e voltar ---- */
  alterna(pos) { if (pos !== this.raiz && this.temPais(pos)) this.abreDe(pos, true); },
  abreDe(pos, foco) {
    if (pos === this.raiz || !PES.has(pos) || !this.temPais(pos)) return;
    escondeDica(); this.sobre = 0; this.fechaCartao(); if (!painel.hidden) fechaPainel(); estado.sel = null;
    if (this.raiz === 1) this.quer1 = this.quer; // na volta, o primeiro leque abre com as mesmas gerações
    if (pos === 1 && this.quer1) this.quer = estado.geracoes = this.mostradas = this.quer1;
    this.raiz = pos; this.desenha('muda'); this.cabe(calmo() ? 0 : 620);
    avisa(`O leque agora abre em ${nome(pos)}.`);
    if (foco) this.celas.querySelector(`[data-pos="${pos}"]`)?.focus({ preventScroll: true });
  },
  volta1() {
    const r = this.raiz, e = this.volta; e.hidden = r === 1; document.body.classList.toggle('leque-longe', r > 1); if (r === 1) return;
    const c = [...caminho(r), 1].reverse(), curto = q => estado.esconder && VIVOS.has(q) ? ESCONDIDO : primeiro(q), diz = q => esc(curto(q) + (c.some(x => x !== q && curto(x) === curto(q)) && q > 1 ? ', ' + grau(q) : ''));
    e.innerHTML = `<button type="button" class="bt" data-raiz="1"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8 4 2.5 10 8 16M3 10h14.5"/></svg>${semRaiz() ? 'Voltar para o começo' : `Voltar para ${esc(primeiro(1))}`}</button><ol>${c.map(q => q === r ? `<li class="t${ramo(q)}" aria-current="true">${diz(q)}</li>` : `<li><button type="button" data-raiz="${q}" aria-label="Abrir o leque em ${esc(nome(q))}">${diz(q)}</button></li>`).join('')}</ol>`;
    requestAnimationFrame(() => { const o = $('ol', e); if (o) o.scrollLeft = 1e4; });
  },

  /* ---- Levar a tela até a pessoa ---- */
  onde(pos) { const z = this.geo.get(pos); if (!z) return null; const [x, y] = pos === this.raiz ? this.pt(z.r1 * .45, 90) : this.pt((z.r0 + z.r1) / 2, (z.a0 + z.a1) / 2); return { x, y, w: (z.r1 - z.r0) / 2, minK: 1 }; },
  traz(pos, perto) {
    this.trazendo = false; const o = this.onde(pos), V = this.vista; if (!o) return;
    const { w, h } = V.tamanho(), l = areaLivre(w, h), cart = !this.cartao.hidden; if (cart) l.b = Math.min(l.b, h - this.cartao.offsetHeight - 14); else if (celular() && this.topo > 20) l.t = this.topo;
    let k = V.k; if (perto) { k = Math.max(k, 1); while (k < 3 && pos !== this.raiz && this.curtos.has(pos) && !this.cabeTexto(pos, this.geo.get(pos), k)) k *= 1.2; if (Math.abs(k - V.k) < .02) k = V.k; }
    const f = Math.min((o.w + 24) * k, (l.r - l.l) / 2, (l.b - l.t) / 2), rc = this.aneis[1][1] * k + 10, aperta = (v, a, b) => a > b ? (a + b) / 2 : Math.max(a, Math.min(b, v));
    const mx = (l.l + l.r) / 2, my = (l.t + l.b) / 2, x0 = k === V.k ? V.x : mx - o.x * k, y0 = k === V.k ? V.y : my - o.y * k;
    const ax = l.l + f - o.x * k, bx = l.r - f - o.x * k, ay = l.t + f - o.y * k, by = l.b - f - o.y * k;
    let x = aperta(x0, ax, bx), y = aperta(y0, ay, by);
    if (!this.deitado) { // se der, o miolo também fica à vista, porque é ele que diz quem é
      const cx0 = Math.max(ax, l.l + rc), cx1 = Math.min(bx, l.r - rc), cy1 = Math.min(by, l.b - this.base);
      if (cx0 <= cx1) x = aperta(x0, cx0, cx1); if (ay <= cy1) y = aperta(y0, ay, Math.max(ay, cy1));
    }
    if (!this.deitado) { const chao = h - this.base, teto = l.t + 20 - V.caixa.y0 * k; y = Math.max(y, Math.min(chao, teto, by)); }
    if (Math.abs(x - V.x) + Math.abs(y - V.y) < 2 && k === V.k) return;
    V.vai(x, y, k);
  },
  mostra(pos) { // garante que a pessoa está no desenho
    this.fechaCartao();
    if (this.dentro(pos) && this.rel(pos) <= this.G) return false;
    this.trazendo = true;
    if (celular()) { this.quer = Math.max(3, this.quer || 5); this.raiz = ger(pos) <= this.quer ? 1 : pos >> 3; estado.geracoes = this.mostradas = this.quer; }
    else { if (!this.dentro(pos)) this.raiz = 1; this.quer = Math.max(this.quer, this.rel(pos)); estado.geracoes = this.mostradas = this.quer; }
    return true;
  },
  vizinho(pos, d) {
    const l = [...this.C.values()].filter(c => c.tipo === 'pessoa' && ger(c.pos) === ger(pos)).map(c => c.pos).sort((a, b) => a - b);
    return l[l.indexOf(pos) + d];
  },

  /* ---- Legenda ---- */
  amostraL(n, r = 0) {
    const id = 'aq' + (++nAm);
    return `<svg class="amostra-l t${r}" viewBox="0 0 30 18" aria-hidden="true">${n === 'pista' ? `<defs><pattern id="${id}" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="#fff"/><rect width="1.5" height="5" class="t${r} risca"/></pattern></defs>` : ''}${n === 'falta' ? '<rect x="1" y="1" width="28" height="16" rx="3" class="folha"/><g class="broto-l"><circle cx="15" cy="9" r="3"/></g>' : n === 'segue' ? '<path class="segue" d="M7 9h16"/>' : `<rect x="1" y="1" width="28" height="16" rx="3" class="casa n-${n}"${n === 'pista' ? ` style="fill:url(#${id})"` : ''}/>`}${n === 'certo' ? '<rect x="3.6" y="3.6" width="22.8" height="10.8" rx="1.6" class="filete"/>' : ''}</svg>`;
  },
  legenda() {
    const li = ['provado', 'certo', 'provavel', 'familia', ...(estado.pistas ? ['pista'] : []), 'falta'].map(n => `<li>${this.amostraL(n)}${NIVEIS[n].rot}</li>`).join('');
    return `<ul class="niv-l">${li}<li class="segue-li">${this.amostraL('segue')}A família continua</li></ul><ul class="tint tint-l">${(ger(this.raiz) < 3 ? RAMOS_SIM.filter(r => this.dentro(r)) : [ramo(this.raiz)]).map(r => `<li class="t${r}"><i></i>${esc(RAMOS[r].nome)}</li>`).join('')}</ul>`;
  }
};
