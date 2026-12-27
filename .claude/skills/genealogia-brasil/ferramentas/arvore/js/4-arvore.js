/* Árvore em caixas: a pessoa da posição 1 embaixo, os casais lado a lado, unidos por um traço. Do meio do casal desce a linha dos filhos.
   VAO: espaço entre marido e mulher. BARRA: altura da linha dos filhos. DEGRAU: quanto sobe a linha de cada outro casamento. */
const CX = 100, CY = 88, CF = 38, VAO = 22, ENTRE = 34, SOBE = 86, BARRA = 32, DEGRAU = 11;

const arvore = {
  svg: $('#svgArvore'), geo: new Map(), C: new Map(), aperto: new Set(), entrou: false,

  monta() {
    const s = this.svg;
    s.append(defsPadroes('a'));
    this.g = S('g', { class: 'mundo' });
    for (const k of ['pauta', 'marca', 'finos', 'fios', 'irmaos', 'cartoes', 'setas']) this.g.append(this[k] = S('g', { class: k }));
    s.append(this.g);
    this.vista = new Vista(s, (x, y, k) => this.g.setAttribute('transform', `translate(${n2(x)} ${n2(y)}) scale(${k.toFixed(4)})`), { min: .1, max: 5, aoMudar: () => this.mapaVista() });
    ligaPalco(this); this.ligaMapa();
  },

  temPais(pos) { return [2 * pos, 2 * pos + 1].some(q => this.C.get(q)?.tipo === 'pessoa'); },
  aberto(pos) { return !estado.fechados.has(pos); },

  /* Cada casal fica em cima do meio dos filhos, e os ramos vizinhos não se tocam.
     As medidas contam a partir do meio do casal. `cont` guarda até onde vai cada linha de cartões e cada faixa de fios, de baixo para cima. */
  ramoDe(n) {
    if (!this.temPais(n) || !this.aberto(n)) return null;
    const [e, d] = [2 * n, 2 * n + 1].sort((a, b) => ladoDe(a) - ladoDe(b)), lg = q => this.C.get(q).tipo === 'pessoa' ? CX : CF;
    const we = lg(e), wd = lg(d), xe = -(VAO + we) / 2, xd = (VAO + wd) / 2, ie = largLado(e, we), id = largLado(d, wd);
    const re = this.C.get(e).tipo === 'pessoa' ? this.ramoDe(e) : null, rd = this.C.get(d).tipo === 'pessoa' ? this.ramoDe(d) : null;
    let Xe = xe + centroFilhos(e, we), Xd = xd + centroFilhos(d, wd);
    if (re && rd) {
      let f = 0; for (let i = 0; i < Math.min(re.cont.length, rd.cont.length); i++) f = Math.max(f, re.cont[i][1] + Xe - (rd.cont[i][0] + Xd) + ENTRE);
      Xe -= f / 2; Xd += f / 2;
    }
    const cont = [[xe - we / 2 - ie, xd + wd / 2 + id]];
    if (re || rd) cont.push([Math.min(re ? Xe + re.unioes[0] : 0, cont[0][0]), Math.max(rd ? Xd + rd.unioes[1] : 0, cont[0][1])]);
    for (let i = 0; i < Math.max(re?.cont.length || 0, rd?.cont.length || 0); i++) {
      const l = []; if (re?.cont[i]) l.push([re.cont[i][0] + Xe, re.cont[i][1] + Xe]); if (rd?.cont[i]) l.push([rd.cont[i][0] + Xd, rd.cont[i][1] + Xd]);
      cont.push([Math.min(...l.map(z => z[0])), Math.max(...l.map(z => z[1]))]);
    }
    const u = [0, xe, xd, ...(lugaresPar(e, we)?.r || []).map(q => xe + q.mx), ...(lugaresPar(d, wd)?.r || []).map(q => xd + q.mx)];
    return { n, e, d, we, wd, ie, id, xe, xd, Xe, Xd, re, rd, cont, unioes: [Math.min(...u), Math.max(...u)] };
  },
  /* A pessoa da posição 1, os pais e os quatro avós ficam juntos no meio. Os quatro ramos dos avós abrem daí para cima, cada um no seu lugar. */
  arruma() {
    const out = new Map(), y = g => -(g - 1) * (CY + SOBE), fam = this.fam = new Map(), pessoa = q => this.C.get(q)?.tipo === 'pessoa';
    out.set(1, { x: 0, y: 0, w: CX + 24 });
    const casal = (r, cx, g) => { out.set(r.e, { x: cx + r.xe, y: y(g), w: r.we, ie: r.ie, id: 0 }); out.set(r.d, { x: cx + r.xd, y: y(g), w: r.wd, ie: 0, id: r.id }); fam.set(r.n, r); };
    const poe = (r, cx, g) => { if (!r) return; casal(r, cx, g); poe(r.re, cx + r.Xe, g + 1); poe(r.rd, cx + r.Xd, g + 1); };
    const junta = (l, sep) => { // posições mais perto do ideal que respeitam as distâncias, da esquerda para a direita
      const p = []; l.forEach((a, i) => { p[i] = 0; for (let k = 0; k < i; k++) p[i] = Math.max(p[i], p[k] + sep(l[k], a)); });
      const b = []; l.forEach((a, i) => { b.push({ v: a.x - p[i], n: 1 }); while (b.length > 1 && b[b.length - 2].v > b[b.length - 1].v) { const z = b.pop(), q = b.pop(); b.push({ v: (z.v * z.n + q.v * q.n) / (z.n + q.n), n: z.n + q.n }); } });
      let i = 0; for (const q of b) for (let k = 0; k < q.n; k++, i++) l[i].x = q.v + p[i];
      return l;
    };
    const r1 = this.ramoDe(1); if (!r1) return out;
    casal(r1, 0, 2);
    const pais = [r1.e, r1.d].filter(pessoa).map(q => ({ r: this.ramoDe(q), x: out.get(q).x + centroFilhos(q, CX) })).filter(a => a.r);
    junta(pais, (a, b) => a.r.cont[0][1] - b.r.cont[0][0] + ENTRE).forEach(a => casal(a.r, a.x, 3));
    const avos = pais.flatMap(a => [[a.r.e, a.r.re], [a.r.d, a.r.rd]]).filter(a => a[1]).map(([q, r]) => ({ r, x: out.get(q).x + centroFilhos(q, CX) }));
    junta(avos, (a, b) => { let f = 0; for (let i = 0; i < Math.min(a.r.cont.length, b.r.cont.length); i++) f = Math.max(f, a.r.cont[i][1] - b.r.cont[i][0] + ENTRE); return f; }).forEach(a => poe(a.r, a.x, 4));
    return out;
  },
  calcula() {
    this.C = casas(MAXG, estado.pistas); this.aperto = new Set();
    let out = this.arruma();
    for (let i = 0; i < 5; i++) { const s = sobrinhosApertados(out); if (!s.size) break; s.forEach(k => this.aperto.add(k)); out = this.arruma(); }
    this.degraus = alturas(out, this.fam);
    return out;
  },
  altura(n, chave = 'casal') { return BARRA + (this.degraus.get(n + '|' + chave) || 0) * DEGRAU; },
  /* Meio do casal que são os pais de n */
  meio(n, P) { const f = this.fam.get(n), a = P.get(f.e), b = P.get(f.d); return { x: (a.x + f.we / 2 + b.x - f.wd / 2) / 2, y: a.y - CY / 2 }; },

  cartao(pos, z) {
    const c = this.C.get(pos), w = z.w, tr = ramo(pos);
    const e = S('g', { class: 'cel', 'data-pos': pos });
    const caixa = S('rect', { x: -w / 2 + .75, y: -CY + .75, width: w - 1.5, height: CY - 1.5, rx: 3, class: `casa t${tr} n-${c.tipo === 'pessoa' ? c.nivel : c.tipo}` });
    if (c.nivel === 'pista') caixa.style.fill = `url(#ah${tr})`;
    e.append(caixa);
    if (c.tipo === 'falta') { e.append(S('text', { class: 'duvida', x: 0, y: -CY / 2 + 6, 'font-size': 17, 'text-anchor': 'middle' }, '?')); e.setAttribute('aria-hidden', 'true'); return e; }
    if (c.tipo === 'vazia') { e.setAttribute('aria-hidden', 'true'); return e; }
    e.setAttribute('role', 'button'); e.setAttribute('aria-label', rotuloFala(pos)); e.setAttribute('tabindex', pos === (estado.sel && this.geo.has(estado.sel) ? estado.sel : 1) ? 0 : -1);
    const nm = nome(pos), an = partes(anos(PES.get(pos))); let q, f = 13.5, n = 1;
    acha: for (; f >= 8; f -= .5) for (n = 1; n <= 5; n++) { q = quebra(nm, n); if (q && q.w * f <= w - 11 && n * f * LH + an.length * f * FA * 1.15 <= CY - 12) break acha; }
    q = q || quebra(nm, 1);
    const fa = Math.min(f * .86, ...an.map(x => (w - 8) / largura(x, false))), H = q.l.length * f * LH + an.length * fa * 1.15 + (an.length ? 2 : 0), t = S('g', { class: `rot t${tr} n-${c.nivel}` });
    q.l.forEach((l, i) => t.append(S('text', { x: 0, y: n2(-CY / 2 - H / 2 + i * f * LH + f * .86), 'font-size': f, 'text-anchor': 'middle' }, l)));
    an.forEach((x, i) => t.append(S('text', { x: 0, y: n2(-CY / 2 + H / 2 - fa * .2 - (an.length - 1 - i) * fa * 1.15), 'font-size': n2(fa), 'text-anchor': 'middle', class: 'an' }, x)));
    e.append(t); return e;
  },

  meioFio(pos, P) { // do cartão do pai ou da mãe até o meio do casal
    const f = this.fam.get(pos >> 1), a = P.get(pos); if (!f || !a) return '';
    const m = this.meio(pos >> 1, P);
    return `M${n2(a.x + (pos === f.e ? f.we : -f.wd) / 2)} ${n2(m.y)}H${n2(m.x)}`;
  },
  tronco(n, P) { // do meio do casal até o alto do cartão do filho
    const m = this.meio(n, P), b = P.get(n); return `M${n2(m.x)} ${n2(m.y)}V${n2(b.y - CY - this.altura(n))}H${n2(b.x)}V${n2(b.y - CY)}`;
  },
  fio(pos, P) { const a = this.meioFio(pos, P); return a && a + this.tronco(pos >> 1, P).replace(/^M\S+ \S+?V/, 'V'); },

  desenha(jeito, fixo) {
    if (calmo()) jeito = null;
    const novo = this.calcula(), velho = this.geo; this.geo = novo;
    const tinhaFoco = document.activeElement?.closest?.('#svgArvore [data-pos]')?.dataset.pos;
    for (const k of ['finos', 'fios', 'irmaos', 'cartoes', 'setas', 'marca']) this[k].replaceChildren();
    const fios = [], cart = [];
    for (const [pos, z] of [...novo].sort((a, b) => a[0] - b[0])) {
      const c = this.C.get(pos), tr = ramo(pos);
      if (pos > 1 && c.tipo !== 'vazia') {
        const n = c.tipo === 'falta' ? 'falta' : c.nivel, g = S('g', { class: `fio t${tr} f-${n}`, 'data-fio': pos }, S('path', { class: 'a' }));
        if (n === 'familia') g.append(S('path', { class: 'b' }));
        this.fios.append(g); fios.push({ g, d: P => this.meioFio(pos, P), g0: ger(pos) });
      }
      const fam = this.fam.get(pos);
      if (fam) { // o tronco leva a cor do laço mais forte; o traço de cada um, a do próprio
        const n = [fam.e, fam.d].map(q => this.C.get(q)).filter(q => q.tipo === 'pessoa').map(q => q.nivel).sort((a, b) => FORCA[b] - FORCA[a])[0], g = S('g', { class: `fio t${ramo(fam.e)} f-${n}`, 'data-tronco': pos }, S('path', { class: 'a' }));
        if (n === 'familia') g.append(S('path', { class: 'b' }));
        this.fios.append(g); fios.push({ g, d: P => this.tronco(pos, P), g0: ger(pos) + 1 });
      }
      if (fam || !this.temPais(pos)) for (const l of linhasFamilia(pos, fam)) {
        const g = S('g', { class: `fino t${fam ? ramo(fam.e) : tr}`, 'data-fino': pos }, S('path', { class: 'trave' + l.cls })); this.finos.append(g); fios.push({ g, d: l.d, g0: ger(pos) + 1 });
      }
      const e = this.cartao(pos, z); this.cartoes.append(e);
      let s = null, m = null;
      if (c.tipo === 'pessoa') {
        m = desenhaIrm(pos, z); if (m) this.irmaos.append(m);
        if (this.temPais(pos)) {
          const ab = this.aberto(pos), escond = ab ? 0 : [...this.C.values()].filter(q => q.tipo === 'pessoa' && q.pos > pos && (q.pos >> (ger(q.pos) - ger(pos))) === pos).length;
          s = S('g', { class: 'seta t' + tr + (ab ? '' : ' fechada'), 'data-seta': pos, 'data-rot': pos });
          s.append(S('title', {}, `${ab ? 'Fechar' : 'Abrir'} os antepassados de ${nome(pos)}`), S('circle', { class: 'alvo', cx: 0, cy: -CY - 12, r: 18 }));
          if (ab) s.append(S('circle', { class: 'bola', cx: 0, cy: -CY - 12, r: 9.5 }), S('path', { class: 'v', d: `M-4 ${-CY - 14}l4 4 4-4` }));
          else s.append(S('rect', { class: 'bola', x: -26, y: -CY - 23, width: 52, height: 20, rx: 10 }), S('path', { class: 'v', d: `M-18 ${-CY - 11}l4-4 4 4` }), S('text', { x: 7, y: -CY - 8.5, 'text-anchor': 'middle', 'font-size': 12 }, '+' + escond));
        } else if (c.nivel !== 'pista' && [2 * pos, 2 * pos + 1].some(q => this.C.get(q)?.tipo === 'falta')) {
          s = S('g', { class: 'broto', 'data-pos': 2 * pos, 'data-dois': 1 }, S('path', { d: `M0 ${-CY}v-7` }), S('circle', { cx: 0, cy: -CY - 16, r: 8.5 }), S('text', { x: 0, y: -CY - 12.2, 'text-anchor': 'middle', 'font-size': 11 }, '?'));
        }
        if (s) this.setas.append(s);
      }
      const pai = novo.get(pos >> 1), o = velho.get(pos), pv = velho.get(pos >> 1) || pai;
      cart.push({ pos, e, s, m, z, g: ger(pos), de: jeito === 'muda' ? (o || { x: pv ? pv.x : z.x, y: pv ? pv.y - 30 : z.y, some: 1 }) : z });
    }
    this.pautaDesenha(); this.caixaCalcula(); this.mapaDesenha();
    const poe = P => {
      for (const c of cart) { const q = P.get(c.pos), t = `translate(${n2(q.x)} ${n2(q.y)})`; c.e.setAttribute('transform', t); c.s && c.s.setAttribute('transform', t); c.m && c.m.setAttribute('transform', t); }
      for (const f of fios) { const d = f.d(P); f.g.querySelectorAll('path').forEach(x => x.setAttribute('d', d)); }
    };
    if (tinhaFoco) $(`.cel[data-pos="${tinhaFoco}"]`, this.svg)?.focus({ preventScroll: true });
    this.svg.classList.remove('foco'); this.sobre = 0; this.marcaCaminho(estado.sel);
    cancelAnimationFrame(this.raf);
    const V = this.vista, v0 = { x: V.x, y: V.y }, de = fixo && velho.get(fixo), pa = fixo && novo.get(fixo);
    const alvoX = de && pa ? v0.x + (de.x - pa.x) * V.k : v0.x;
    if (jeito !== 'muda') { poe(novo); if (de && pa) { V.x = alvoX; V.poe(); } }
    if (jeito === 'sobe') {
      const at = g => (g - 1) * 135;
      for (const c of cart) { c.e.classList.add('entra'); c.e.style.setProperty('--at', at(c.g) + 'ms'); if (c.s) { c.s.classList.add('entra'); c.s.style.setProperty('--at', at(c.g) + 200 + 'ms'); } if (c.m) { c.m.classList.add('entra'); c.m.style.setProperty('--at', at(c.g) + 260 + 'ms'); } }
      for (const f of fios) { f.g.classList.add('entra'); f.g.style.setProperty('--at', at(f.g0) - 60 + 'ms'); }
      setTimeout(() => $$('.entra', this.svg).forEach(x => x.classList.remove('entra')), at(MAXG) + 900);
    }
    if (jeito === 'muda') {
      const t0 = performance.now(), dur = 380;
      this.marca.style.opacity = 0;
      const q = t => {
        const p = Math.max(0, Math.min(1, (t - t0) / dur)), e = 1 - Math.pow(1 - p, 3), P = new Map();
        for (const c of cart) { P.set(c.pos, { x: c.de.x + (c.z.x - c.de.x) * e, y: c.de.y + (c.z.y - c.de.y) * e }); if (c.de.some) { c.e.style.opacity = p < 1 ? e : ''; if (c.s) c.s.style.opacity = p < 1 ? e : ''; if (c.m) c.m.style.opacity = p < 1 ? e : ''; } }
        poe(P);
        if (de && pa) { V.x = v0.x + (alvoX - v0.x) * e; V.aplica(V.x, V.y, V.k); this.mapaVista(); }
        if (p < 1) this.raf = requestAnimationFrame(q); else { this.marca.style.opacity = ''; }
      };
      this.raf = requestAnimationFrame(q);
    }
  },

  pautaDesenha() {
    const e = this.pauta; e.replaceChildren();
    const xs = [...this.geo.values()], x0 = Math.min(...xs.map(z => z.x - z.w / 2 - (z.ie || 0))), x1 = Math.max(...xs.map(z => z.x + z.w / 2 + (z.id || 0))), G = Math.max(...[...this.geo.keys()].map(ger));
    const m = Math.min(x0 - 30, -150);
    for (let g = 1; g <= G; g++) {
      const y = -(g - 1) * (CY + SOBE);
      e.append(S('path', { class: 'linha', d: `M${m - 104} ${y + 1}H${Math.max(x1 + 30, 150)}` }));
      if (g > 1) e.append(S('text', { class: 'geraA', x: m - 12, y: y - 7, 'text-anchor': 'end' }, GRUPO[g - 1]));
    }
    e.append(S('path', { class: 'eixo', d: `M${m} 14V${-(G - 1) * (CY + SOBE) - CY - 34}` }));
    this.lim = { x0: m - 104, x1: Math.max(x1 + 30, 150), y0: -(G - 1) * (CY + SOBE) - CY - 34, y1: 14 };
  },
  caixaCalcula() { this.vista.caixa = { ...this.lim }; },
  margens() { // a legenda aberta fica no canto de baixo, à direita: a árvore cabe ao lado dela
    const lg = $('#legenda'); this.vista.margem = celular() ? { t: 16, r: 8, b: 66, l: 8 } : { t: 2, r: lg.open && painel.hidden ? lg.offsetWidth + 30 : 16, b: 14, l: 16 }; this.vista.kCabe = 1.5; },
  cabe(ms) { this.margens(); this.vista.cabe(ms); },
  /* Em tela pequena tudo aberto fica miúdo demais: começa perto da posição 1 */
  inicio(ms) {
    this.margens(); const a = this.vista.alvo(this.vista.caixa, this.vista.margem, 1.5);
    if (a.k >= .4) { this.cabe(ms); return; }
    const { w, h } = this.vista.tamanho(), k = Math.max(.6, Math.min(.84, (w / 2 - 6) / 245)); // cabem os quatro avós
    this.vista.tocado = true; this.vista.vai(w / 2, h - 92, k, ms);
  },

  alterna(pos) {
    if (!this.temPais(pos)) return;
    if (estado.fechados.has(pos)) estado.fechados.delete(pos); else estado.fechados.add(pos);
    this.desenha('muda', pos); avisa(estado.fechados.has(pos) ? `Ramo de ${nome(pos)} fechado` : `Ramo de ${nome(pos)} aberto`);
  },
  tudo(abrir) {
    estado.fechados.clear();
    if (!abrir) for (const c of this.C.values()) if (c.pos > 1 && c.tipo === 'pessoa' && this.temPais(c.pos)) estado.fechados.add(c.pos);
    this.desenha('muda'); this.cabe();
  },
  mostra(pos) { let m = false; for (const q of caminho(pos).slice(1).concat(1)) if (estado.fechados.delete(q)) m = true; return m; },
  marcaCaminho(pos) {
    this.marca.replaceChildren(); if (!pos || !this.geo.has(pos)) return;
    const c = [...caminho(pos), 1].filter(q => this.geo.has(q));
    for (const q of c) if (q > 1) this.marca.append(S('path', { class: 'mf', d: this.fio(q, this.geo) }));
    for (const q of c) { const z = this.geo.get(q); this.marca.append(S('rect', { class: 'mc' + (q === pos ? ' alvo' : ''), x: n2(z.x - z.w / 2 - 3.5), y: z.y - CY - 3.5, width: z.w + 7, height: CY + 7, rx: 6 })); }
    const q = estado.irm && pos === estado.sel && achaLugar(estado.irm, this.geo.get(pos).w);
    if (q) { const z = this.geo.get(pos); this.marca.append(S('rect', { class: 'mc alvo', x: n2(z.x + q.cx - (q.w || IL) / 2 - 3.5), y: z.y + q.y - 3.5, width: (q.w || IL) + 7, height: q.h + 7, rx: 6 })); }
  },
  onde(pos) {
    if (typeof pos === 'string') { const p = +pos.split(':')[0], z = this.geo.get(p), q = z && achaLugar(pos, z.w); return q ? { x: z.x + q.cx, y: z.y + q.y + q.h / 2, w: q.w || IL, minK: 1 } : this.onde(p); }
    const z = this.geo.get(pos); return z && { x: z.x, y: z.y - CY / 2, w: z.w, minK: .9 }; },
  vizinho(pos, d) { const l = [...this.geo].filter(([p]) => this.C.get(p).tipo === 'pessoa' && ger(p) === ger(pos)).sort((a, b) => a[1].x - b[1].x).map(a => a[0]); return l[l.indexOf(pos) + d]; },

  /* Mapinha */
  mapaMede() { const c = this.vista.caixa, w = celular() ? 112 : 214, r = (c.y1 - c.y0) / (c.x1 - c.x0), h = Math.min(celular() ? 84 : 146, Math.max(50, w * r)); return { w, h, k: Math.min((w - 12) / (c.x1 - c.x0), (h - 12) / (c.y1 - c.y0)), c }; },
  mapaDesenha() {
    const s = $('#svgMapinha'), m = this.mapa = this.mapaMede();
    m.ox = (m.w - (m.c.x1 - m.c.x0) * m.k) / 2 - m.c.x0 * m.k; m.oy = (m.h - (m.c.y1 - m.c.y0) * m.k) / 2 - m.c.y0 * m.k;
    s.setAttribute('width', m.w); s.setAttribute('height', m.h); s.replaceChildren();
    for (const [pos, z] of this.geo) {
      const c = this.C.get(pos); if (c.tipo !== 'pessoa') continue;
      if (z.ie || z.id) s.append(S('rect', { class: `mp mi t${ramo(pos)}`, x: n1((z.id ? z.x + z.w / 2 + IVAO : z.x - z.w / 2 - z.ie) * m.k + m.ox), y: n1((z.y - CY) * m.k + m.oy), width: n1(((z.ie || z.id) - IVAO) * m.k), height: n1(CY * m.k * .8) }));
      s.append(S('rect', { class: `mp t${ramo(pos)} n-${c.nivel}`, x: n1((z.x - z.w / 2 + 6) * m.k + m.ox), y: n1((z.y - CY) * m.k + m.oy), width: n1(Math.max(2.5, (z.w - 12) * m.k)), height: n1(CY * m.k * .8) }));
    }
    s.append(this.jan = S('rect', { class: 'janela' })); this.mapaVista();
  },
  mapaVista() {
    const m = this.mapa; if (!m || !this.jan) return;
    const V = this.vista, { w, h } = V.tamanho(); if (!w) return;
    const x = -V.x / V.k * m.k + m.ox, y = -V.y / V.k * m.k + m.oy, ww = w / V.k * m.k, hh = h / V.k * m.k;
    const x0 = Math.max(1, x), y0 = Math.max(1, y);
    const toda = ww >= m.w - 8 && hh >= m.h - 8; this.jan.classList.toggle('toda', toda);
    const c = m.c, cabe = V.x + c.x0 * V.k > -6 && V.x + c.x1 * V.k < w + 6 && V.y + c.y0 * V.k > -6 && V.y + c.y1 * V.k < h + 6;
    $('#mapinha').classList.toggle('sobra', cabe); // com a árvore toda à vista, o mapinha só taparia os cartões
    this.jan.setAttribute('x', n1(x0)); this.jan.setAttribute('y', n1(y0));
    this.jan.setAttribute('width', n1(Math.max(4, Math.min(m.w - 1, x + ww) - x0))); this.jan.setAttribute('height', n1(Math.max(4, Math.min(m.h - 1, y + hh) - y0)));
  },
  ligaMapa() {
    const s = $('#svgMapinha'); let on = false;
    const pula = (e, ms) => { const r = s.getBoundingClientRect(), m = this.mapa, V = this.vista, { w, h } = V.tamanho(); const px = (e.clientX - r.left - m.ox) / m.k, py = (e.clientY - r.top - m.oy) / m.k; V.tocado = true; V.vai(w / 2 - px * V.k, h / 2 - py * V.k, V.k, ms); };
    s.addEventListener('pointerdown', e => { on = true; s.setPointerCapture(e.pointerId); pula(e, 260); });
    s.addEventListener('pointermove', e => on && pula(e, 0));
    s.addEventListener('pointerup', () => { on = false; });
  }
};
