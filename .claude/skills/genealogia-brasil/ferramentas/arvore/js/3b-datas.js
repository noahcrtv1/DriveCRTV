/* Datas: a vida de cada pessoa é uma linha deitada sobre uma régua de anos.
   Regra de ouro: só é "vivo com certeza" o trecho entre duas provas de vida. Citação não prova vida, e depois da morte
   não conta. O que falta fica com cara de falta. */
const datas = (() => {
  const HOJE = new Date().getFullYear(), A1 = HOJE + 1, FOLGA = 25;
  // a régua começa um pouco antes da data mais antiga dos dados; o primeiro ano marcado é a Abolição, se a família já aparece antes dela
  const MAIS_VELHO = Math.min(HOJE - 60, ...[...D.pessoas.flatMap(p => [p.nasc?.ano, p.morte?.ano, ...(p.fatos || []).map(f => f.ano)]), ...D.documentos.map(d => d.ano)].filter(a => a > 1000));
  const A0 = Math.floor((MAIS_VELHO - FOLGA) / 10) * 10, ANO_INICIAL = MAIS_VELHO < 1880 ? 1888 : Math.min(HOJE, MAIS_VELHO + 40);
  const NS_MES = new Map(MESES.map((m, i) => [m, i + 1]));

  /* ---------- 1. Ler as datas ---------- */
  /* "27/05/1952", "maio de 1980" e "1831" viram ano com fração. Sem dia e mês, fica no meio do ano. */
  const fracao = (a, m, d) => m ? a + (m - 1) / 12 + ((d || 15) - 1) / 366 : a + .5;
  const datasNo = s => [...String(s || '').matchAll(/(?:(\d{1,2})\/)?(\d{1,2})\/(\d{4})|(?:(\p{L}+) de )?(\d{4})/gu)].map(m => m[3] ? fracao(+m[3], +m[2], +m[1]) : fracao(+m[5], NS_MES.get((m[4] || '').toLowerCase())));
  const quando = (data, ano) => datasNo(data).find(t => Math.floor(t) === ano) ?? ano + .5;
  const piso = Math.floor;

  /* ---------- 2. O que cada fato e cada papel prova ----------
     vida: a pessoa estava viva naquele dia. morte: morreu naquele dia. cita: só fala dela. post: fala dela depois da morte.
     duvida: pode ser outra pessoa. cduvida: citação que pode ser de outra pessoa. outro: não é sobre ela. Texto que a regra não conhece vira "cita", que não prova nada. */
  const RX = {
    outro: /^Uma? (\p{Lu}\p{L}+)/u,
    post: /já (?:era|eram|tinha|tinham) (?:falecid|morrido)|já falecid|pela morte del[ea]/i,
    paisDele: /os pais del[ea] já tinham morrido/i,
    duvida: /é provável que seja|falta confirmar|\bdeve ser (?:o|a|el[ea]|filh[oa])\b|(?<!que )\bpode ser\b|, se for el[ea]|mas o registro não cita/i,
    morte: /^morre\b(?! (?:o|a) (?:filh|mãe|pai|sogr|mulher|marido))/i,
    cita: /\bé citad|como av[ôó]\b|^o papel\b|^[oa] filh[oa] |^casa [oa] filh|^morre [oa] |^já é chamad|^tem um inventário/i,
    vida: /^(?:nasce|é (?:batizad|padrinho|madrinha|testemunha|nomead|pres[oa]|reformad|suspens|juiz)|casa\b|batizam?\b|fica viúv|está |já (?:serve|mora)|vai |volta |escreve|mora |tem |faz |pede |viúva, pede|recebe |doa |perde |o pai doa|ele e |representa |passa |dirige |aposenta|deixa |agradece|abre |sai o edital|aparece (?:no inventário|como (?:mãe|pai) no registro|na lista)|no registro d|uma filha del[ea] é registrad|um registro .*foi el[ea] quem|uma? \S+, casad[oa] com \S+, batiza)/i
  };
  function classeFato(s, p) {
    const o = RX.outro.exec(s), meus = [p.nome, ...(p.outros_nomes || [])].map(n => chato(n).split(' ')[0]);
    if (o && !meus.includes(chato(o[1]))) return 'outro';
    if (RX.post.test(s) && !RX.paisDele.test(s)) return 'post';
    if (RX.duvida.test(s)) return RX.morte.test(s) ? 'mduvida' : 'duvida';
    if (RX.morte.test(s)) return 'morte';
    if (RX.cita.test(s)) return 'cita';
    return RX.vida.test(s) ? 'vida' : 'cita';
  }
  function classePapel(x, d) {
    const s = x.papel || '';
    if (/não aparece|não é el[ea]\b|não se sabe/i.test(s)) return 'outro';
    if (/já falecid/i.test(s)) return 'post';
    const morto = d.tipo === 'óbito' && /^(?:[oa] )?falecid/i.test(s);
    if (/pode ser|provável|se for|deve ser|sem prova/i.test(s)) return morto ? 'mduvida' : /\bav[ôó](?!\p{L})|(?:pai|mãe) d[oa] noiv|\bfilh[oa]|irmã/iu.test(s) ? 'cduvida' : /batizad|registrad/i.test(s) && !/d[oa] (?:batizad|registrad)/i.test(s) ? 'nduvida' : 'duvida';
    if (morto) return 'morte';
    if (/^(?:[oa] )?(?:batizad|registrad|noiv|padrinho|madrinha|testemunha|candidat|profess|quem |nomead|juiz|don[oa]\b|oficial|mestre|funcion|aposentad|trabalhador|um dos|parte )/i.test(s)) return 'vida';
    // pai e mãe provam vida no registro de um bebê, não no de um adulto
    if (['batismo', 'nascimento', 'certidão'].includes(d.tipo) && /^(?:[oa] )?(?:pai|mãe)(?: d[oa]s? (?:batizad|registrad|criança|dois).*)?$/i.test(s)) {
      const f = (d.papeis || []).find(y => y.pos && /^(?:[oa] )?(?:batizad|registrad)/i.test(y.papel || '')), n = f && PES.get(f.pos)?.nasc?.ano;
      return n && d.ano - n > 2 ? 'cita' : 'vida';
    }
    return 'cita';
  }

  /* ---------- 3. A vida de uma pessoa ----------
     de, ate: trecho provado. t0, t1: até onde pode ter vivido. abre0, abre1: a ponta não tem data nem limite. */
  const memoV = new Map();
  function vidaDe(pos) { if (!memoV.has(pos)) memoV.set(pos, VIVOS.has(pos) ? { vivo: true, it: [] } : monta1(PES.get(pos))); return memoV.get(pos); }
  const nascFirme = p => p && !VIVOS.has(p.pos) && p.nasc?.ano && !/^(?:por volta|cerca)|sem fonte/i.test(p.nasc.texto || '') ? quando(p.nasc.texto, p.nasc.ano) : null;
  function monta1(p) {
    const it = [], usados = new Set(), fatos = (p.fatos || []).filter(f => f.ano);
    for (const f of fatos) {
      const docs = (f.docs || []).filter(k => DOCS.has(k)); docs.forEach(k => usados.add(k));
      it.push({ t: quando(f.data, f.ano), ano: f.ano, data: f.data, texto: f.texto, docs, cl: classeFato(f.texto, p) });
    }
    for (const d of DOCS.values()) {
      const x = d.ano && !usados.has(d.slug) && (d.papeis || []).find(y => y.pos === p.pos);
      if (x) it.push({ t: quando(d.data, d.ano), ano: d.ano, data: d.data, texto: d.titulo, papel: x.papel, docs: [d.slug], cl: classePapel(x, d) });
    }
    return fecha(p, it, fatos.length > 0);
  }
  function fecha(p, it, temFato) {
    const nt = p.nasc?.texto || '', mt = p.morte?.texto || '', an = p.anos || '', v = { it: [] };
    // nascimento
    const semFonte = /sem fonte/i.test(nt), cerca = /^(?:por volta|cerca)/i.test(nt), nasc = p.nasc?.ano ? quando(nt, p.nasc.ano) : null;
    if (nasc != null) { v.nasc = nasc; v.nascTipo = semFonte ? 'fraco' : cerca ? 'cerca' : 'firme'; v.margem = cerca ? (/de \p{L}+ de \d{4}/iu.test(nt) ? 1 : 5) : 0; }
    // morte: com data, ou só um limite
    if (p.morte?.ano) v.morte = quando(mt, p.morte.ano);
    else {
      const l = datasNo(mt); if (/^entre/i.test(mt) && l.length > 1) { v.baixo = l[0]; v.alto = l[1]; } else if (/^antes/i.test(mt) && l.length) v.alto = l[0];
      const m = /já falecid[oa] em (\d{4})|morreu antes de (\d{4})/i.exec(an); if (v.alto == null && m) v.alto = +(m[1] || m[2]);
    }
    // depois da morte, tudo é citação. Papel que só tem o ano é comparado só pelo ano
    const depois = (x, t) => /\/| de /.test(x.data || '') ? x.t > t : x.ano > piso(t);
    for (const x of it) if (!['outro', 'morte'].includes(x.cl) && ((v.morte != null && depois(x, v.morte + .003)) || (v.alto != null && depois(x, v.alto - .003)))) x.cl = 'post';
    it = it.filter(x => x.cl !== 'outro');
    const add = (t, texto, cl, extra) => it.push({ t, ano: piso(t), texto, docs: [], cl, ...extra });
    const temNo = (a, r) => it.some(x => x.ano === a && r.test(x.texto + ' ' + (x.papel || '')) && x.cl !== 'cita');
    if (nasc != null && !cerca && !temNo(piso(nasc), /nasc|batizad|registrad/i)) add(nasc, `Nasceu: ${nt}.`, semFonte ? 'nduvida' : 'vida');
    if (v.morte != null && !temNo(piso(v.morte), /^morre|falecid/i)) add(v.morte, `Morreu: ${mt}.`, 'morte');
    // o resumo da pesquisa ("vivia em 1803") também vale, menos onde o fato do mesmo ano é duvidoso
    for (const m of an.matchAll(/(?:vivia|casou|casad[oa]|viúv[oa]) em (\d{4})/gi)) {
      const a = +m[1], l = it.filter(x => x.ano === a);
      if (l.some(x => x.cl === 'duvida' || x.cl === 'vida')) continue;
      if (l.length) l.forEach(x => { if (x.cl === 'cita') x.cl = 'vida'; }); else add(a + .5, `${maiuscula(m[0])}.`, 'vida');
    }
    for (const m of an.matchAll(/perto de (\d{4})/gi)) add(+m[1] + .5, `${maiuscula(an)}. O ano não é exato.`, 'duvida');
    for (const m of an.matchAll(/citad[oa] de (\d{4}) a (\d{4})/gi)) for (const a of [+m[1], +m[2]]) if (!it.some(x => x.ano === a)) add(a + .5, `${maiuscula(eMulher(p.pos) ? 'citada' : 'citado')} em ${a}.`, 'cita');

    // provas de vida
    const L = it.filter(x => x.cl === 'vida' || x.cl === 'morte').map(x => x.t);
    if (v.nascTipo === 'firme') L.push(nasc); if (v.morte != null) L.push(v.morte); if (v.baixo != null) L.push(v.baixo);
    // a mãe estava viva quando o filho nasceu; o pai, nove meses antes
    const f = p.pos >> 1, nf = p.pos > 1 && p.nivel !== 'pista' && !p.solto ? nascFirme(PES.get(f)) : null;
    if (nf != null) {
      const t = p.pos % 2 ? nf : (nf % 1 === .5 ? piso(nf) : nf) - .75; L.push(t);
      if (!it.some(x => x.cl === 'vida' || x.cl === 'morte')) add(nf, `Nasce ${eMulher(f) ? 'a filha' : 'o filho'}, ${nomeCru(f)}.`, 'vida', { filho: true });
    }
    if (L.length) {
      v.de = Math.min(...L); v.ate = Math.max(...L);
      // citado antes de uma prova de vida: já era nascido, então vivia
      for (const x of it) if (x.cl === 'cita' && x.t < v.de) v.de = x.t;
      if (v.nascTipo === 'cerca' && v.ate > nasc + v.margem) v.de = Math.min(v.de, nasc + v.margem);
    }
    const du = it.filter(x => /^[mn]?duvida$/.test(x.cl)).map(x => x.t); if (nasc != null) du.push(nasc);
    const a = Math.min(v.de ?? Infinity, ...du), b = Math.max(v.ate ?? -Infinity, ...du);
    const nd = it.find(x => x.cl === 'nduvida'), md = it.find(x => x.cl === 'mduvida');
    if (a < Infinity) {
      if (v.nascTipo === 'firme') v.t0 = nasc; else if (nasc != null) v.t0 = Math.min(nasc - v.margem, a); else if (nd) v.t0 = a; else { v.t0 = a - FOLGA; v.abre0 = a; }
      if (v.morte != null) v.t1 = v.morte; else if (v.alto != null) v.t1 = v.alto; else if (md) v.t1 = b; else { v.t1 = Math.min(HOJE + .99, b + FOLGA); v.abre1 = b; }
    } else if (v.alto != null) { v.t0 = v.alto - FOLGA; v.t1 = v.alto; v.abre0 = v.alto - .01; }
    // sem data própria: nem fato, nem resumo, nem filho com data
    v.semData = v.de == null && !temFato && !an;
    v.soCita = !v.semData && v.t0 == null;
    v.it = it.sort((x, y) => x.t - y.t); return v;
  }
  /* Irmãos: só há o texto dos anos */
  const memoI = new Map();
  function vidaIrm(x) {
    const k = `${x.pos}:${x.i}`; if (memoI.has(k)) return memoI.get(k);
    if (x.vivo) { const v = { vivo: true, it: [] }; memoI.set(k, v); return v; }
    const s = x.anos || '', p = { pos: x.pos, solto: true, nivel: x.nivel, anos: s }; let m;
    if ((m = /^(cerca de )?(\d{4}) a (\d{4})$/i.exec(s))) { p.nasc = { ano: +m[2], texto: (m[1] || '') + m[2] }; p.morte = { ano: +m[3], texto: m[3] }; }
    else if ((m = /^(\d{4}), morreu bebê$/i.exec(s))) { p.nasc = { ano: +m[1], texto: m[1] }; p.morte = { texto: `antes de ${+m[1] + 2}` }; }
    else if ((m = /^(?:nasceu em |cerca de )(\d{4})$/i.exec(s))) p.nasc = { ano: +m[1], texto: /cerca/.test(s) ? s : m[1] };
    else if ((m = /^morreu em (\d{4})$/i.exec(s))) p.morte = { ano: +m[1], texto: m[1] };
    const it = []; if ((m = /^batizad[oa] em (\d{4})$/i.exec(s))) it.push({ t: +m[1] + .5, ano: +m[1], texto: maiuscula(s) + '.', docs: [], cl: 'vida' });
    if ((m = /^citad[oa] em (\d{4})$/i.exec(s))) it.push({ t: +m[1] + .5, ano: +m[1], texto: maiuscula(s) + '.', docs: [], cl: 'cita' });
    const v = fecha(p, it, it.length > 0); memoI.set(k, v); return v;
  }

  /* 'certo', 'talvez' ou '' naquele ano */
  const noAno = (v, a) => v.vivo ? (a >= HOJE ? 'certo' : '') : v.de != null && a >= piso(v.de) && a <= piso(v.ate) ? 'certo' : v.t0 != null && a >= piso(v.t0) && a <= piso(v.t1 - .001) ? 'talvez' : '';
  function frase(v, m) {
    if (v.vivo) return '';
    if (v.semData) return 'Não temos nenhuma data.';
    const o = m ? 'a' : 'o';
    if (v.soCita) return `Só é citad${o} em ${[...new Set(v.it.map(x => x.ano))].join(', ')}. Nenhum papel mostra que ainda vivia.`;
    if (v.de == null) return 'Não há prova certa de vida.' + (v.alto != null ? ` Em ${piso(v.alto)} já tinha morrido.` : '');
    const F = piso(v.de), U = piso(v.ate), nf = v.nascTipo === 'firme'; if (nf && v.morte != null) return '';
    if (v.nascTipo === 'cerca') return `Nasceu por volta de ${piso(v.nasc)}.` + (v.morte != null ? '' : ` Certeza até ${U}. Depois disso, não há data.`);
    if (v.nascTipo === 'fraco') return `O ano de nascimento não tem fonte. Certeza de ${F} a ${U}.`;
    return (F === U ? `Só há certeza em ${F}.` : nf ? `Certeza até ${U}.` : v.morte != null ? `Certeza a partir de ${F}.` : `Certeza de ${F} a ${U}.`)
      + (v.alto != null ? ` Em ${piso(v.alto)} já tinha morrido.` : nf ? ' Depois disso, não há data.' : v.morte != null ? ' Antes disso, não há data.' : ' Antes e depois, não há data.');
  }

  /* ---------- 4. As linhas, em ordem ----------
     Cada casal fica junto, e logo abaixo vêm os pais dele e depois os pais dela: quem desce a página volta no tempo. */
  const op = { ramo: 0, irmaos: false };
  const usa = q => PES.has(q) && !FORA.has(q) && (estado.pistas || !ePista(q));
  function casais(r) {
    if (!r) return [[1], [2, 3].filter(usa)].filter(c => c.length);
    const l = [[r].filter(usa)], anda = a => { const c = [2 * a, 2 * a + 1].filter(usa); if (c.length) { l.push(c); c.forEach(anda); } };
    anda(r); return l;
  }
  const IMPERIO = 1822 + 8 / 12, REPUBLICA = 1889 + 10.5 / 12, ABOLICAO = 1888 + 4.4 / 12;
  const EPOCAS = [[A0, IMPERIO, 'Brasil colônia'], [IMPERIO, REPUBLICA, 'Império'], [REPUBLICA, A1, 'República']].filter(e => e[1] > A0).map(([a, b, n]) => [Math.max(a, A0), b, n]);
  const VIRADAS = [IMPERIO, REPUBLICA].filter(a => a > A0);
  const tempo = a => a === 1822 ? 'Em 7 de setembro, o Brasil fica independente.' : a === 1888 ? 'Tempo do Império. Em 13 de maio, a Lei Áurea acaba com a escravidão.' : a === 1889 ? 'Em 15 de novembro, começa a República.' : a < 1822 ? 'Tempo do Brasil colônia.' : a < 1889 ? 'Tempo do Império.' : 'Tempo da República.';

  /* ---------- 5. Desenho ---------- */
  const palco = $('#palcoDatas'), cel = () => innerWidth < 760;
  let area, svg, gFundo, gFilas, gFios, gRot, gPauta, gVida, faixaAno, trilho, regua, reguaG, pega, html, lei, anel, linhas = [], grupos = [], numeros = [], larguraFeita = 0, meiaPega = 0, H = 0, ano = ANO_INICIAL, evs = null, aceso = 0, sobre = null;
  const G = { W: 0, H: 0, T: 48, R: 0, B: 0, l: 26, r: 30 };
  const X = t => (t - A0) * V.k, tela = t => V.x + X(t), anoEm = x => (x - V.x) / V.k + A0;
  const lim = (x, a, b) => Math.max(a, Math.min(b, x));

  const V = {
    x: 0, y: 0, k: 1, min: 1, max: 46, tocado: false, arrastou: false, raf: 0,
    tamanho() { return { w: palco.clientWidth, h: palco.clientHeight }; },
    para() { cancelAnimationFrame(V.raf); V.raf = 0; },
    prende(o) {
      o.k = lim(o.k, V.min, V.max);
      o.x = lim(o.x, G.R - G.r - (A1 - A0) * o.k, G.l); if ((A1 - A0) * o.k <= G.R - G.l - G.r + .5) o.x = G.l;
      o.y = lim(o.y, Math.min(0, G.B - G.T - H), 0); return o;
    },
    poe() { V.prende(V); pinta(); },
    zoom(f, cx, cy) { const x = cx == null ? ancora() : cx, k = lim(V.k * f, V.min, V.max); V.x = x - (x - V.x) * k / V.k; V.k = k; V.poe(); },
    /* os botões + e - mandam x, y e k prontos; aqui só o k interessa, porque o zoom é só no tempo e fica preso no ano marcado */
    vai(x, y, k, ms) { if (Math.abs(k - V.k) < 1e-9) return; const a = ancora(); V.leva({ k, x: a - (a - V.x) * k / V.k }, ms); },
    leva(p, ms = 420) {
      V.para(); const a = { x: V.x, y: V.y, k: V.k }, b = V.prende({ ...a, ...p });
      if (calmo() || !ms) { Object.assign(V, b); V.poe(); return; }
      const t0 = performance.now(), muda = Math.abs(b.k - a.k) > 1e-6, c = muda ? (b.x * a.k - a.x * b.k) / (a.k - b.k) : 0;
      const q = t => {
        const s = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - s, 3);
        V.k = muda ? a.k * Math.pow(b.k / a.k, e) : b.k; V.x = muda ? c - (c - a.x) * V.k / a.k : a.x + (b.x - a.x) * e; V.y = a.y + (b.y - a.y) * e;
        if (s >= 1) Object.assign(V, b); pinta(); V.raf = s < 1 ? requestAnimationFrame(q) : 0;
      };
      V.raf = requestAnimationFrame(q);
    }
  };
  const ancora = () => { const x = tela(ano + .5); return x > G.l && x < G.R - G.r ? x : (G.l + G.R) / 2; };

  function mede() {
    const w = palco.clientWidth, h = palco.clientHeight; if (!w) return false;
    const e = area.offsetLeft, livre = areaLivre(w, h), pe = cel() ? lei.offsetHeight : 0;
    Object.assign(G, { W: w - e, H: h, R: livre.r - e, B: cel() ? Math.min(h - pe, livre.b) : h, T: regua.offsetHeight, l: cel() ? 14 : 26, r: cel() ? 16 : 30 });
    V.min = (G.R - G.l - G.r) / (A1 - A0); svg.setAttribute('width', G.W); svg.setAttribute('height', G.H); return true;
  }

  /* Monta as linhas do zero: muda a ordem, os irmãos, as pistas ou a largura */
  function arruma() {
    if (!mede()) return; larguraFeita = G.R; meiaPega = 0;
    const quais = op.ramo ? [op.ramo] : [0, ...RAMOS_SIM], LIR = cel() ? 34 : 25, CAB = cel() ? 38 : 42; let y = cel() ? 2 : 6;
    // um ramo sozinho: as linhas se abrem para ocupar a folha
    const cs = quais.flatMap(casais), n = cs.flat().filter(q => !vidaDe(q).semData).length, sobra = op.irmaos ? 0 : (G.B - G.T - 90 - CAB * quais.length - 8 * cs.length) / n;
    const LIN = cel() ? 41 : lim(piso(sobra), 32, 44);
    linhas = []; grupos = []; gFilas.replaceChildren(); gRot.replaceChildren(); html.replaceChildren(); datas.C.clear(); const pautas = [];
    for (const r of quais) {
      const g = { r, y, h: CAB }, sem = [], semI = []; y += CAB;
      const cab = document.createElement('div'); cab.className = `dt-cab t${r}`;
      cab.innerHTML = r ? `<h3>${esc(RAMOS[r].nome)}</h3><span>${maiuscula(RAMOS[r].de)}</span>` : `<h3>${semRaiz() ? 'O começo da árvore' : `${esc(primeiro(1))} e os pais`}</h3>`;
      g.el = cab;
      for (const c of casais(r)) {
        const aqui = c.filter(q => { datas.C.set(q, { pos: q, tipo: 'pessoa' }); if (!vidaDe(q).semData) return true; sem.push(q); return false; });
        for (const q of aqui) { const h = VIVOS.has(q) ? (cel() ? 33 : 27) : LIN; linhas.push(fila({ pos: q, v: vidaDe(q), y, h, ly: h - 9 })); pautas.push(y + h - 9); y += h; }
        if (op.irmaos) for (const q of c) for (const x of irmaosDe(q)) {
          const v = vidaIrm(x); if (v.semData) { semI.push(x); continue; }
          linhas.push(fila({ pos: q, irm: x, v, y, h: LIR, ly: LIR - 6 })); pautas.push(y + LIR - 6); y += LIR;
        }
        if (aqui.length && r) y += 8;
      }
      if (sem.length || semI.length) {
        const s = document.createElement('div'); s.className = `dt-sem t${r}`; s.style.cssText = `top:${y + 6}px;width:${G.R}px`;
        const filho = q => `${q % 2 ? 'mãe' : 'pai'} de ${T(nome(q >> 1))}`;
        s.innerHTML = `${sem.length ? `<p class="tt">Sem data certa</p><ul>${sem.map(q => `<li><button type="button" class="cel" data-pos="${q}" data-abre="${q}" tabindex="-1">${ePista(q) ? amostra('pista', r) : ''}<b>${T(nome(q))}</b></button><small>${filho(q)}${ePista(q) ? ', só pista' : ''}</small></li>`).join('')}</ul>` : ''}${semI.length ? `<p class="tt">Irmãos sem data</p><ul class="mi">${semI.map(x => `<li><button type="button" data-irm="${x.pos}:${x.i}">${T(nomeIrm(x))}</button></li>`).join('')}</ul>` : ''}`;
        html.append(s); y += s.offsetHeight + 14;
      }
      g.fim = y; y += cel() ? 12 : 20; grupos.push(g);
    }
    for (const g of grupos) html.append(g.el);
    H = y + (cel() ? 26 : 58);
    gPauta.setAttribute('d', pautas.map(p => `M0 ${p}H${G.W}`).join(''));
    const c1 = $('.cel', gRot); if (c1) c1.setAttribute('tabindex', 0);
    // a trilha na beira: um pedaço por ramo, na cor dele, e onde a tela está
    const lg = $('#legenda'), pe = cel() || !lg.open ? 0 : lg.offsetHeight; G.tr = G.B - G.T - pe - 12;
    trilho.style.cssText = `left:${G.R - (cel() ? 7 : 13)}px;top:${G.T + 6}px;height:${G.tr}px`; trilho.hidden = H <= G.B - G.T;
    trilho.innerHTML = grupos.map(g => `<i class="t${g.r}" title="${g.r ? esc(RAMOS[g.r].nome) : ''}" style="top:${n1(g.y / H * G.tr)}px;height:${n1((g.fim - g.y) / H * G.tr)}px"></i>`).join('') + '<b></b>';
    V.kFeito = null; marcaAno(true); acendeJa();
  }

  /* Uma linha: o desenho da vida e, à parte, o nome */
  function fila(r) {
    const { pos, irm, v } = r, p = PES.get(pos), pista = irm ? irm.nivel === 'pista' : ePista(pos), t = `t${ramo(pos)}`;
    r.g = S('g', { class: `fl ${t}${irm ? ' irmao' : ''}${pista ? ' pista' : ''}`, transform: `translate(0 ${r.y + r.ly})` });
    r.p = {}; for (const c of ['solta', 'talvez', 'firme', 'tique', 'm-cita', 'm-citaP', 'm-duvida', 'm-fato', 'm-papel']) r.p[c] = S('path', { class: c });
    if (pista) r.p.firme.style.fill = r.p.solta.style.fill = `url(#dth${ramo(pos)})`;
    r.g.append(...Object.values(r.p));
    if (v.vivo) r.g.append(r.viva = S('path', { class: 'viva', d: `M0 -5A5 5 0 0 0 0 5Z` }));
    const fn = irm ? (cel() ? 12.5 : 12) : cel() ? 14 : 14, fa = irm ? (cel() ? 12 : 11.5) : 12.5, nm = irm ? nomeIrm(irm) : nome(pos);
    let an = irm ? [relIrm({ ...irm, nivel: null }) + ' de ' + primeiro(pos), anosIrm(irm)].filter(Boolean).join(', ') : anos(p) || semAnos(pos, v);
    if (pista) an = [an, 'só pista'].filter(Boolean).join(', ');
    const wn = largura(nm, !irm && !pista) * fn; let wa = an ? largura(an) * fa + 7 : 0;
    if (wn + wa > G.R - 20 && an) { an = ''; wa = 0; }
    r.wn = wn; r.w = wn + wa; r.base = r.h - (irm ? 13 : 19) - (cel() ? 3 : 0);
    r.rot = S('g', { class: `rotD ${irm ? '' : 'cel '}${t}${irm ? ' irmao' : ''}${pista ? ' pista' : ''}`, ...(irm ? {} : { 'data-pos': pos, tabindex: -1, role: 'button', 'aria-label': troca(`${rotuloFala(pos)}. ${frase(v, eMulher(pos))}`) }) },
      S('path', { class: 'grifo', d: `M-4 ${r.base - 12}L${n1(wn + 5)} ${r.base - 13}L${n1(wn + 3)} ${r.base + 4}L-6 ${r.base + 5}Z` }), S('path', { class: 'meio', d: `M-3 ${r.base + 3.4}L${n1(wn + 3)} ${r.base + 2.4}` }),
      r.seta = S('path', { class: 'setaD' }), S('text', { x: 0, y: r.base, 'font-size': fn, class: 'nm' }, nm), an ? S('text', { x: n1(wn + 7), y: r.base, 'font-size': fa, class: 'an' }, troca(an)) : null);
    gFilas.append(r.g); gRot.append(r.rot); return r;
  }
  function semAnos(pos, v) {
    const m = eMulher(pos), f = pos >> 1, x = v.it.find(y => y.filho); if (x) return `${m ? 'mãe' : 'pai'} de ${primeiro(f)}, que nasceu em ${x.ano}`;
    const c = v.it.find(y => y.cl === 'cita') || v.it.find(y => y.cl === 'post'); return c ? `citad${m ? 'a' : 'o'} em ${c.ano}` : v.it.length ? `talvez em ${v.it[0].ano}` : '';
  }

  /* Formas */
  const ret = (a, b, h) => b - a < .05 ? '' : `M${n1(a)} ${-h / 2}H${n1(b)}V${h / 2}H${n1(a)}Z`;
  const cap = (a, b, r) => `M${n1(a)} ${-r}H${n1(b)}A${r} ${r} 0 0 1 ${n1(b)} ${r}H${n1(a)}A${r} ${r} 0 0 1 ${n1(a)} ${-r}Z`;
  const los = (a, b, r) => `M${n1(a - r)} 0L${n1(a)} ${-r}H${n1(b)}L${n1(b + r)} 0L${n1(b)} ${r}H${n1(a)}Z`;
  /* A ponta sem data: a linha se parte em pedaços cada vez menores, até sumir */
  const PEDACOS = [[.03, .2], [.27, .4], [.48, .58], [.67, .74], [.83, .875], [.955, .98]];
  const solta = (de, ate, h) => PEDACOS.map(([p, q]) => { const a = de + (ate - de) * p, b = de + (ate - de) * q; return ret(Math.min(a, b), Math.max(a, b), h); }).join('');
  const TIPO = x => ['cita', 'post', 'cduvida'].includes(x.cl) ? (x.docs.length ? 'm-citaP' : 'm-cita') : /duvida$/.test(x.cl) ? 'm-duvida' : x.docs.length ? 'm-papel' : 'm-fato';

  function pintaFila(r) {
    const { v, irm } = r, h = irm ? 4 : 7, R = irm ? 3.2 : cel() ? 5 : 4.6, P = r.p; r.k = V.k;
    if (v.vivo) { r.viva.setAttribute('transform', `translate(${n1(X(A1))} 0)`); return; }
    let sol = '', tal = '', tiq = '';
    const a = v.de != null ? X(v.de) : null, b = v.ate != null ? Math.max(X(v.ate), a + 5) : null;
    if (v.t0 != null) {
      const i0 = v.abre0 ?? v.t0, i1 = v.abre1 ?? v.t1;
      if (v.abre0 != null) sol += solta(X(v.abre0), X(v.t0), h); if (v.abre1 != null) sol += solta(Math.max(X(v.abre1), b ?? 0), X(v.t1), h);
      if (a == null) tal = ret(X(i0), Math.max(X(i1), X(i0)), h); else tal = ret(X(i0), a, h) + ret(b, X(i1), h);
      if (v.alto != null) tiq = `M${n1(X(v.alto))} -7V7`;
    }
    P.firme.setAttribute('d', a == null ? '' : ret(a, b, h)); P.talvez.setAttribute('d', tal); P.solta.setAttribute('d', sol); P.tique.setAttribute('d', tiq);
    // marcas da mesma classe que se encostam viram uma só, comprida; de perto elas se separam
    const por = {}; for (const x of v.it) (por[TIPO(x)] ||= []).push(X(x.t));
    for (const c of ['m-cita', 'm-citaP', 'm-duvida', 'm-fato', 'm-papel']) {
      let d = '', i = null, f = 0; const forma = c.startsWith('m-cita') ? los : cap, q = c.startsWith('m-cita') ? R + .8 : c === 'm-fato' ? R - .3 : R;
      for (const x of por[c] || []) { if (i != null && x - f < 2 * R + 1) f = x; else { if (i != null) d += forma(i, f, q); i = f = x; } }
      P[c].setAttribute('d', i != null ? d + forma(i, f, q) : '');
    }
  }
  /* O começo do desenho da pessoa: é ali que o nome quer ficar */
  const comeco = r => r.v.vivo ? A1 : Math.min(r.v.t0 != null ? (r.v.abre0 != null ? Math.max(r.v.t0, r.v.abre0 - 8) : r.v.t0) : Infinity, r.v.it[0]?.t ?? Infinity);

  let pedido = 0;
  const pinta = () => { pedido ||= requestAnimationFrame(() => { pedido = 0; pintaJa(); }); };
  function pintaJa() {
    if (!linhas.length) return;
    const topo = G.T + V.y, focado = document.activeElement, vis = r => (r.y + r.h + topo > G.T - 10 && r.y + topo < G.H) || r.rot === focado;
    if (V.kFeito !== V.k) { pintaRegua(); V.kFeito = V.k; }
    const tr = `translate(${n2(V.x)} ${n2(topo)})`; gFilas.setAttribute('transform', tr); gFios.setAttribute('transform', tr); gRot.setAttribute('transform', `translate(0 ${n2(topo)})`);
    gPauta.setAttribute('transform', `translate(0 ${n2(topo)})`); gFundo.setAttribute('transform', `translate(${n2(V.x)} 0)`); reguaG.setAttribute('transform', `translate(${n2(V.x)} 0)`); html.style.transform = `translateY(${n2(topo)}px)`;
    for (const r of linhas) {
      const v = vis(r); if (v !== r.vis) { r.vis = v; r.g.style.display = r.rot.style.display = v ? '' : 'none'; } if (!v) continue;
      if (r.k !== V.k) pintaFila(r);
      const c = tela(comeco(r)), x = r.v.vivo ? tela(A1) - 14 - r.w : c; r.x = lim(x, cel() ? 10 : 12, Math.max(12, G.R - r.w - (r.v.vivo ? 14 + G.r : cel() ? 10 : 19)));
      // a vida toda ficou para um lado da tela: uma setinha diz para qual
      const fim = r.v.vivo ? A1 : Math.max(r.v.t1 ?? -Infinity, r.v.it[r.v.it.length - 1]?.t ?? -Infinity), s = tela(fim) < 4 ? -1 : (r.v.vivo ? tela(A1) - 6 : c) > G.R ? 1 : 0;
      if (s) r.x += s < 0 ? 11 : -11; if (s !== r.s) { r.s = s; r.seta.setAttribute('d', !s ? '' : s < 0 ? `M-6 ${r.base - 9}l-5 4.5 5 4.5` : `M${n1(r.w + 5)} ${r.base - 9}l5 4.5-5 4.5`); }
      r.rot.setAttribute('transform', `translate(${n1(r.x)} ${r.y})`);
    }
    for (const g of grupos) { g.el.style.transform = `translateY(${n1(lim(-V.y, g.y, Math.max(g.y, g.fim - g.h)))}px)`; g.el.classList.toggle('presa', -V.y > g.y + 1); }
    if (!trilho.hidden) { const b = trilho.lastChild, h = Math.max(18, (G.B - G.T) / H * G.tr); b.style.height = n1(h) + 'px'; b.style.transform = `translateY(${n1(lim(-V.y / Math.max(1, H - G.B + G.T), 0, 1) * (G.tr - h))}px)`; }
    poeAnoNaTela(); if (aceso) pintaFios();
  }

  function pintaRegua() {
    const k = V.k, passo = [1, 2, 5, 10, 20, 50].find(s => s * k >= (cel() ? 46 : 50)) || 50, fino = [1, 5, 10].find(s => s * k >= 3.6) || 10;
    const T0 = G.T; let tk = '', gr = ''; const tx = [];
    for (let a = A0; a <= HOJE; a += fino) { const g = a % 10 === 0 ? 11 : a % 5 === 0 ? 8 : 4.5; tk += `M${n1(X(a))} ${T0}v${-g}`; }
    for (let a = Math.ceil(A0 / passo) * passo; a <= HOJE; a += passo) { gr += `M${n1(X(a))} 0V${G.H}`; if (X(HOJE + 1) - X(a) > 44 || a === HOJE) tx.push(S('text', { x: n1(X(a)), y: T0 - 15, class: 'num' }, a)); }
    if (passo > 1) tx.push(S('text', { x: n1(X(A1)), y: T0 - 15, class: 'num hoje' }, 'hoje'));
    const ep = EPOCAS.map(([a, b, n]) => { const w = X(b) - X(a), l = largura(n) * 12.5; return w > l + 10 ? S('text', { x: n1(X(a) + 6), y: 13, class: 'ep' }, n) : null; }).filter(Boolean);
    const la = 'Abolição, 13 de maio de 1888', lb = 'Abolição', livre = X(ABOLICAO) - X(Math.max(A0, IMPERIO)) - 62, ab = [la, lb].find(s => largura(s) * 12.5 < livre);
    reguaG.replaceChildren(S('path', { class: 'tk', d: tk }), S('path', { class: 'dv', d: VIRADAS.map(a => `M${n1(X(a))} 2V${T0}`).join('') }), S('path', { class: 'abo', d: ABOLICAO > A0 ? `M${n1(X(ABOLICAO))} 2V${T0}` : '' }), ...ep, ...(ab ? [S('text', { x: n1(X(ABOLICAO) - 5), y: 13, class: 'ep abo', 'text-anchor': 'end' }, ab)] : []), ...tx);
    numeros = tx.map(el => { const h = el.classList.contains('hoje'), w = h ? 30 : 17; return { el, x: +el.getAttribute('x') - (h ? 15 : 0), w: h ? 15 : w }; });
    gFundo.replaceChildren(S('rect', { class: 'imperio', x: n1(X(Math.max(A0, IMPERIO))), y: 0, width: n1(Math.max(0, X(REPUBLICA) - X(Math.max(A0, IMPERIO)))), height: G.H }), S('path', { class: 'gr', d: gr }), S('path', { class: 'dv', d: VIRADAS.map(a => `M${n1(X(a))} 0V${G.H}`).join('') }), S('path', { class: 'abo', d: ABOLICAO > A0 ? `M${n1(X(ABOLICAO))} 0V${G.H}` : '' }), S('path', { class: 'fimH', d: `M${n1(X(A1))} 0V${G.H}` }));
  }

  /* ---------- 6. O ano marcado ---------- */
  const larg = () => Math.max(cel() ? 12 : 14, V.k);
  function poeAnoNaTela() {
    const x = tela(ano + .5), w = larg(); faixaAno.setAttribute('x', n1(x - w / 2)); faixaAno.setAttribute('width', n1(w)); faixaAno.setAttribute('height', G.H);
    const m = (meiaPega ||= pega.offsetWidth / 2), px = lim(x, m + 2, G.R - m - 2); pega.style.transform = `translateX(${n1(px - m)}px)`; pega.classList.toggle('fora', Math.abs(px - x) > m);
    for (const t of numeros) t.el.style.display = Math.abs(t.x + V.x - px) < m + t.w ? 'none' : '';
  }
  const eventosD = () => evs ||= eventos();
  const doRamo = q => !op.ramo || ramo(q) === op.ramo || (ger(q) < 3 && !op.ramo);
  function conta(a) {
    const c = [], t = [], s = [];
    for (const q of [...PES.keys()]) { if (!doRamo(q) || !usa(q)) continue; const v = vidaDe(q); if (v.semData) continue; const e = noAno(v, a); if (e) (ePista(q) ? s : e === 'certo' ? c : t).push(q); }
    const o = new Map(linhas.filter(r => !r.irm).map((r, i) => [r.pos, i])), ord = (x, y) => (o.get(x) ?? 0) - (o.get(y) ?? 0);
    return { c: c.sort(ord), t: t.sort(ord), s: s.sort(ord) };
  }
  const contagemH = n => contagem(n).split(', ').map((s, i, l) => `<span>${s}${i < l.length - 1 ? ',' : ''}</span>`).join(' ');
  const contagem = n => `${n.c.length ? `${n.c.length} ${n.c.length > 1 ? 'vivos' : 'vivo'} com certeza` : 'Ninguém vivo com certeza'}${n.t.length ? `, ${n.t.length} talvez` : ''}`;
  function idade(q, a) {
    const v = vidaDe(q); if (v.vivo || v.nasc == null || v.nascTipo === 'fraco') return '';
    const n = a - piso(v.nasc), m = v.morte != null && piso(v.morte) === a; if (n === 0) return m ? '' : 'nasce neste ano';
    const an = `${v.margem > 0 ? (n < 2 ? 'perto de ' : 'uns ') : ''}${n} ${n === 1 ? 'ano' : 'anos'}`; return m ? 'morre neste ano' : an;
  }
  let feito = null;
  function marcaAno(forca) {
    const chave = `${ano}|${op.ramo}|${estado.pistas}|${estado.esconder}`; if (!forca && feito === chave) return; feito = chave;
    const n = conta(ano), ct = contagem(n), a = ano, hoje = a >= HOJE;
    for (const r of linhas) { const e = r.irm && r.v.vivo ? '' : noAno(r.v, a); if (r.e !== e) { r.e = e; r.rot.classList.toggle('certo', e === 'certo'); r.rot.classList.toggle('talv', e === 'talvez'); } }
    $('b', pega).textContent = a; pega.setAttribute('aria-valuenow', a); pega.setAttribute('aria-valuetext', `Em ${a}: ${ct}`);
    const bom = e => (!op.ramo || e.gente.some(q => ramo(q) === op.ramo)) && (estado.pistas || !e.gente.length || e.gente.some(q => !ePista(q)));
    const ev = eventosD().filter(bom), aqui = ev.filter(e => e.ano === a), ante = ev.filter(e => e.ano < a).pop(), dep = ev.find(e => e.ano > a);
    const le = (e, longe) => `<li><button type="button" ${e.doc ? `data-doc="${esc(e.doc.slug)}"` : `data-abre="${e.gente[0]}"`}><i class="${e.doc ? 'ch' : ''} t${ramo(e.gente[0] || 0)}"></i><span>${longe ? `<b>${e.ano}.</b> ` : diaMes(e.data) ? `<b>${esc(diaMes(e.data))}.</b> ` : ''}${T(e.titulo)}</span></button></li>`;
    const lp = (l, cls) => `<ul class="${cls}">${l.map(q => `<li><button type="button" class="t${ramo(q)}" data-abre="${q}"><i></i><span><em>${T(nome(q))}</em></span>${cls === 'ct' && idade(q, a) ? `<small>${idade(q, a)}</small>` : ''}</button></li>`).join('')}</ul>`;
    const lista = aqui.length ? aqui.slice(0, 30).map(e => le(e)).join('') : [ante, dep].filter(Boolean).map(e => le(e, true)).join('');
    $('.dt-num', lei).textContent = a;
    $('.dt-ct', lei).innerHTML = `${contagemH(n)}<small>${op.ramo ? `Só no ramo ${esc(RAMOS[op.ramo].nome)}. ` : ''}${tempo(a)}</small>`;
    $('.dt-1', lei).innerHTML = aqui.length ? `${T(aqui[0].titulo)}${aqui.length > 1 ? `, e mais ${aqui.length - 1}` : ''}` : 'Nada anotado neste ano.';
    const rolo = $('.dt-rolo', lei); rolo.scrollTop = 0;
    rolo.innerHTML = `<section><h4>${aqui.length ? 'Neste ano' : 'Nada anotado neste ano. O mais perto:'}</h4><ul class="ev">${lista}</ul></section>
      ${n.c.length ? `<section><h4>Vivos com certeza</h4>${lp(n.c, 'ct')}</section>` : ''}
      ${n.t.length ? `<section><h4>Talvez vivos</h4>${lp(n.t, 'tv')}<p class="nota">Há notícia da pessoa antes ou depois, mas nada prova que vivia neste ano. Sem outra data, a folga é de ${FOLGA} anos.</p></section>` : ''}
      ${n.s.length ? `<section><h4>Só pista</h4>${lp(n.s, 'tv')}<p class="nota">Pista não entra na conta.</p></section>` : ''}
      ${hoje ? '' : `<p class="nota">Quem está vivo hoje não entra na conta: a página não mostra as datas deles.</p>`}`;
  }
  let rafAno = 0;
  function poeAno(a, ms = 0) {
    cancelAnimationFrame(rafAno); a = lim(Math.round(a), A0, HOJE);
    if (!ms || calmo() || a === ano) { ano = a; marcaAno(); pinta(); return; }
    const i = ano, t0 = performance.now(), q = t => { const s = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - s, 3); ano = Math.round(i + (a - i) * e); marcaAno(); pinta(); if (s < 1) rafAno = requestAnimationFrame(q); };
    rafAno = requestAnimationFrame(q);
  }

  /* ---------- 7. Acender a pessoa, os pais, os filhos e o caminho ---------- */
  function acendeJa() {
    const pos = aceso; palco.classList.toggle('foco', !!pos); if (!pos) { gFios.replaceChildren(); gVida.replaceChildren(); return; }
    const s = new Set([...caminho(pos), 1, 2 * pos, 2 * pos + 1]);
    for (const r of linhas) { const on = !r.irm ? s.has(r.pos) : r.pos === pos; r.g.classList.toggle('aceso', on); r.rot.classList.toggle('aceso', on); r.rot.classList.toggle('alvo', !r.irm && r.pos === pos); r.g.classList.toggle('alvo', !r.irm && r.pos === pos); }
    $$('.cel', html).forEach(e => e.classList.toggle('aceso', s.has(+e.dataset.pos))); pintaFios();
  }
  /* Fio fino: do nascimento do filho até a linha do pai e da mãe. Só onde o nascimento tem data. */
  function pintaFios() {
    const pos = aceso, L = new Map(linhas.filter(r => !r.irm).map(r => [r.pos, r])), f = [], y = q => L.get(q).y + L.get(q).ly;
    const liga = c => {
      const v = L.has(c) && vidaDe(c); if (!v || v.nasc == null) return; const x = n1(X(v.nasc));
      for (const q of [2 * c, 2 * c + 1]) if (L.has(q) && (c === pos || q === pos || caminho(pos).includes(q))) f.push(S('path', { class: `fioD t${ramo(q)}${ePista(q) || v.nascTipo !== 'firme' ? ' fraco' : ''}`, d: `M${x} ${y(c)}V${y(q)}` }), S('circle', { class: `noD t${ramo(q)}`, cx: x, cy: y(q), r: 3.4 }));
    };
    liga(pos); caminho(pos).slice(1).forEach(liga); gFios.replaceChildren(...f);
    const r = L.get(pos), v = r?.v; gVida.setAttribute('transform', gFundo.getAttribute('transform') || '');
    if (v && v.de != null && v.ate - v.de >= 1) gVida.replaceChildren(S('rect', { class: `t${ramo(pos)}`, x: n1(X(v.de)), y: 0, width: n1(X(v.ate) - X(v.de)), height: G.H })); else gVida.replaceChildren();
  }

  /* ---------- 8. Mouse, dedo e teclado ---------- */
  function alvo(e) {
    const b = area.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; if (y < G.T || y > G.B) return null;
    const yy = y - G.T - V.y, r = linhas.find(q => yy >= q.y && yy < q.y + q.h); if (!r) return null;
    const ly = yy - r.y, perto = Math.abs(ly - r.ly) <= (cel() ? 14 : 10);
    if (perto && r.v.it.length) {
      let m = null, dm = cel() ? 16 : 11; for (const it of r.v.it) { const d = Math.abs(tela(it.t) - x) - (it.docs.length ? .5 : 0); if (d < dm) { dm = d; m = it; } }
      if (m) return { r, it: m, junto: r.v.it.filter(q => Math.abs(q.t - m.t) * V.k < 1.2) };
    }
    if (x >= r.x - 6 && x <= r.x + r.w + 6 && ly <= r.base + 7) return { r };
    if (perto) { const v = r.v, a = v.vivo ? tela(A1) - 14 : v.t0 != null ? tela(v.t0) : Infinity, z = v.vivo ? tela(A1) + 14 : v.t1 != null ? tela(v.t1) : -Infinity; if (x >= a && x <= z) return { r }; }
    return null;
  }
  const PROVA = { cita: 'Só é citado aqui. Não prova que vivia.', post: 'É uma citação depois da morte.', cduvida: 'Só é citado aqui, e pode ser outra pessoa.', duvida: 'Pode ser outra pessoa.', nduvida: 'Não é certo.', mduvida: 'Pode ser outra pessoa.' };
  function dicaMarca(m) {
    const quem = m.r.irm ? nomeIrm(m.r.irm) : nome(m.r.pos), mu = m.r.irm ? m.r.irm.sexo === 'F' : eMulher(m.r.pos), l = m.junto.slice(0, 4);
    return `<b>${esc(quem)}</b>${l.map(x => `<span class="dt-l"><em>${esc(dataBonita(x.data) || x.ano)}</em>${T(x.texto)}${x.papel ? ` ${T(maiuscula(x.papel))}.` : ''}</span>${PROVA[x.cl] ? `<span class="dt-p">${(mu ? PROVA[x.cl].replace('é citado', 'é citada') : PROVA[x.cl])}</span>` : ''}`).join('')}${m.junto.length > 4 ? `<span class="dt-p">E mais ${m.junto.length - 4}.</span>` : ''}${m.it.docs.length ? '<span class="dt-a">Clique para ver o papel</span>' : ''}`;
  }
  function dicaPessoa(r) { if (r.irm) return htmlDicaIrm(r.irm); const f = frase(r.v, eMulher(r.pos)); return htmlDica({ pos: r.pos, tipo: 'pessoa' }) + (f ? `<span class="dt-p">${esc(f)}</span>` : ''); }
  function passa(e) {
    if (e.pointerType === 'touch' || V.arrastou || pegando) return;
    const lista = e.target.closest?.('.dt-lei [data-abre]'); if (lista) { poeSobre(+lista.dataset.abre); return; }
    const c = e.target.closest?.('.dt-sem [data-abre]'); if (c) { poeSobre(+c.dataset.abre); return; }
    const m = e.target.closest('.dt-area') && !e.target.closest('button,.dt-regua,.dt-trilho') ? alvo(e) : null; area.classList.toggle('mira', !!m); poeAnel(m);
    if (!m) { datas.apaga(); return; }
    poeSobre(m.r.irm ? 0 : m.r.pos); sobre = m; mostraDica(m.it ? dicaMarca(m) : dicaPessoa(m.r), e.clientX, e.clientY);
    // embaixo do mouse: o caminho até a posição 1 sobe, e a dica não pode tapar
    if (e.clientY + 24 + dica.offsetHeight < innerHeight - 60) dica.style.top = e.clientY + 24 + 'px';
  }
  function poeSobre(pos) { if (sobre?.pos === pos) return; sobre = { pos }; datas.acende(pos || estado.sel || 0); }
  function poeAnel(m) { if (!m?.it) { anel.style.display = 'none'; return; } anel.style.display = ''; anel.setAttribute('cx', n1(tela(m.it.t))); anel.setAttribute('cy', n1(m.r.y + m.r.ly + G.T + V.y)); }

  let pegando = false, painelAntes = true;
  function foca(q) { // a linha pode estar fora da tela, e o que não aparece não recebe foco
    const r = linhas.find(x => !x.irm && x.pos === q), e = r ? r.rot : $(`.dt-sem [data-pos="${q}"]`, html); if (!e) return;
    if (r) { r.vis = true; r.g.style.display = r.rot.style.display = ''; } $$('.cel[tabindex="0"]', palco).forEach(x => x.setAttribute('tabindex', -1)); e.setAttribute('tabindex', 0); e.focus({ preventScroll: true }); datas.traz(q);
  }
  function ligaMouse() {
    const dedos = new Map(); let ini = null, rastro = [];
    const xArea = e => e.clientX - area.getBoundingClientRect().left;
    palco.addEventListener('wheel', e => {
      if (e.target.closest('.dt-lei')) return; e.preventDefault(); V.para(); poeAnel(null); datas.apaga();
      const p = e.deltaMode === 1 ? 18 : 1, dx = e.deltaX * p, dy = e.deltaY * p;
      // na régua, ou com Ctrl e com a pinça do touchpad, a roda aproxima; em cima das pessoas, ela anda por elas
      if (e.ctrlKey || e.metaKey || e.target.closest('.dt-regua')) { V.tocado = true; V.zoom(Math.exp(-lim(dy, -60, 60) * (e.ctrlKey ? .012 : .0036)), xArea(e)); return; }
      if (e.shiftKey && !dx) { V.x -= dy; V.tocado = true; } else { V.y -= dy; if (Math.abs(dx) > Math.abs(dy) * .6) { V.x -= dx; V.tocado = true; } } V.poe();
    }, { passive: false });
    regua.addEventListener('pointerdown', e => {
      if (e.button > 0 || dedos.size) return; e.stopPropagation(); V.para(); cancelAnimationFrame(rafAno); escondeDica(); pegando = true; pega.classList.add('pegando');
      try { regua.setPointerCapture(e.pointerId); } catch { /* o ponteiro já saiu */ }
      if (!e.target.closest('.dt-pega')) poeAno(anoEm(xArea(e)) - .5, 160);
    });
    regua.addEventListener('pointermove', e => { if (pegando) poeAno(piso(anoEm(lim(xArea(e), G.l, G.R - G.r)))); });
    const larga = () => { if (!pegando) return; pegando = false; pega.classList.remove('pegando'); };
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) regua.addEventListener(t, larga);

    let rolando = false; const rola = e => { const b = trilho.getBoundingClientRect(); V.para(); V.y = -lim((e.clientY - b.top) / b.height, 0, 1) * H + (G.B - G.T) / 2; V.poe(); };
    trilho.addEventListener('pointerdown', e => { e.stopPropagation(); rolando = true; try { trilho.setPointerCapture(e.pointerId); } catch { /* o ponteiro já saiu */ } rola(e); });
    trilho.addEventListener('pointermove', e => { if (rolando) rola(e); }); for (const t of ['pointerup', 'pointercancel']) trilho.addEventListener(t, () => { rolando = false; });

    area.addEventListener('pointerdown', e => {
      if (e.button > 0 || e.target.closest('.dt-regua')) return; V.para(); dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (dedos.size === 1) { ini = { x: e.clientX, y: e.clientY }; V.arrastou = false; rastro = []; }
    });
    area.addEventListener('pointermove', e => {
      const d = dedos.get(e.pointerId); if (!d) return; const antes = [...dedos.values()].map(p => ({ ...p })), dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (dedos.size === 1 && !V.arrastou) { if (Math.hypot(e.clientX - ini.x, e.clientY - ini.y) < 5) return; V.arrastou = true; try { area.setPointerCapture(e.pointerId); } catch { /* o ponteiro já saiu */ } area.classList.add('arrastando'); escondeDica(); poeAnel(null); }
      d.x = e.clientX; d.y = e.clientY;
      if (dedos.size >= 2) {
        V.arrastou = V.tocado = true; const ag = [...dedos.values()], q = a => Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) || 1, mx = a => (a[0].x + a[1].x) / 2 - area.getBoundingClientRect().left;
        V.x += mx(ag) - mx(antes); V.zoom(q(ag) / q(antes), mx(ag));
      } else { V.x += dx; V.y += dy; if (Math.abs(dx) > 1 && V.k > V.min * 1.01) V.tocado = true; rastro.push([performance.now(), dx, dy]); V.poe(); }
    });
    const solta = e => {
      if (!dedos.delete(e.pointerId) || dedos.size) return; area.classList.remove('arrastando'); setTimeout(() => { V.arrastou = false; }, 0);
      // a folha continua um pouco depois que o dedo sai
      const t = performance.now(), l = rastro.filter(r => t - r[0] < 90); if (!V.arrastou || l.length < 2 || calmo()) return;
      const ms = Math.max(16, t - l[0][0]); let vx = l.reduce((a, r) => a + r[1], 0) / ms, vy = l.reduce((a, r) => a + r[2], 0) / ms, u = t; if (Math.hypot(vx, vy) < .15) return; vx = lim(vx, -3, 3); vy = lim(vy, -3, 3);
      const anda = n => { const dt = Math.min(34, n - u); u = n; V.x += vx * dt; V.y += vy * dt; const f = Math.pow(.996, dt); vx *= f; vy *= f; V.prende(V); pinta(); V.raf = Math.hypot(vx, vy) > .02 ? requestAnimationFrame(anda) : 0; }; V.raf = requestAnimationFrame(anda);
    };
    for (const t of ['pointerup', 'pointercancel']) area.addEventListener(t, solta); addEventListener('pointerup', solta);
    palco.addEventListener('click', e => { if (V.arrastou) { e.stopPropagation(); e.preventDefault(); } }, true);
    palco.addEventListener('click', e => {
      const b = e.target.closest('button'); if (b) { if (b.dataset.passo) poeAno(ano + +b.dataset.passo); else if (b.dataset.abre && lei.contains(b)) abreLei(false); else if (b.classList.contains('dt-mais')) abreLei(); else if (b.classList.contains('dt-tudo')) { let k = piso(ano / 10) * 10; aba('tempo'); while (k > A0 && !$('#dec-' + k)) k -= 10; $('#dec-' + k)?.scrollIntoView({ block: 'start' }); } return; }
      if (!e.target.closest('.dt-area') || e.target.closest('.dt-regua,.dt-trilho')) return;
      const m = alvo(e); escondeDica(); poeAnel(null);
      if (m?.it?.docs.length) { const f = [...new Set(m.r.v.it.flatMap(x => x.docs))]; vaiDoc(m.it.docs[0], f); }
      else if (m?.r.irm) abreIrmao(`${m.r.irm.pos}:${m.r.irm.i}`);
      else if (m) abrePessoa(m.r.pos);
      else { const b = area.getBoundingClientRect(), y = e.clientY - b.top; if (y > G.T) poeAno(anoEm(e.clientX - b.left) - .5, 260); }
    });
    palco.addEventListener('pointermove', passa); palco.addEventListener('pointerleave', () => { poeAnel(null); datas.apaga(); });
    pega.addEventListener('keydown', e => {
      const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -10, PageUp: 10 }[e.key]; if (d) poeAno(ano + d); else if (e.key === 'Home') poeAno(A0); else if (e.key === 'End') poeAno(HOJE); else return; e.preventDefault(); mostraAno();
    });
    palco.addEventListener('keydown', e => {
      const c = e.target.closest('.cel'); if (!c) return; const pos = +c.dataset.pos; let q = 0;
      if (e.key === 'ArrowDown') q = datas.vizinho(pos, 1); else if (e.key === 'ArrowUp') q = datas.vizinho(pos, -1); else if (e.key === 'ArrowLeft') q = [2 * pos, 2 * pos + 1].find(x => datas.C.has(x)); else if (e.key === 'ArrowRight') q = datas.C.has(pos >> 1) ? pos >> 1 : 0;
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrePessoa(pos); return; } else return;
      e.preventDefault(); if (q) foca(q);
    });
    palco.addEventListener('focusin', e => { const c = e.target.closest('.cel'); if (c && c.matches(':focus-visible')) { datas.acende(+c.dataset.pos); datas.traz(+c.dataset.pos); } });
    palco.addEventListener('focusout', () => { if (!sobre) datas.acende(estado.sel || 0); });
  }
  const mostraAno = () => { const x = tela(ano + .5); if (x < G.l || x > G.R - G.r) V.leva({ x: V.x + (G.l + G.R) / 2 - x }, 200); };
  function abreLei(sim = !lei.classList.contains('aberta')) { lei.classList.toggle('aberta', sim); const b = $('.dt-mais', lei); b.textContent = sim ? 'Fechar' : 'Ver quem'; b.setAttribute('aria-expanded', sim); document.body.classList.toggle('dt-aberta', sim); }

  return {
    palco, svg: palco, C: new Map(), vista: V, entrou: false,
    monta() {
      palco.innerHTML = `<div class="dt-lei"><div class="dt-cima"><div class="dt-anoG"><button type="button" data-passo="-1" aria-label="Um ano antes"><svg viewBox="0 0 12 20" aria-hidden="true"><path d="M9 3 3 10l6 7"/></svg></button><b class="dt-num"></b><button type="button" data-passo="1" aria-label="Um ano depois"><svg viewBox="0 0 12 20" aria-hidden="true"><path d="M3 3l6 7-6 7"/></svg></button></div><p class="dt-ct"></p><p class="dt-1"></p><button type="button" class="dt-mais" aria-expanded="false">Ver quem</button></div><div class="dt-rolo"></div><button type="button" class="lk dt-tudo">Ver tudo, ano a ano</button></div><div class="dt-area"></div>`;
      lei = $('.dt-lei', palco); area = $('.dt-area', palco);
      svg = S('svg', { class: 'dt-svg', 'aria-label': 'Linhas da vida', role: 'group' }); const defs = defsPadroes('dt');
      gFundo = S('g', { class: 'fundoD' }); gVida = S('g', { class: 'vidaD' }); faixaAno = S('rect', { class: 'anoD', y: 0 }); gPauta = S('path', { class: 'pautaD' }); gFilas = S('g'); gFios = S('g'); gRot = S('g'); anel = S('circle', { class: 'anelD', r: 9 }); anel.style.display = 'none';
      svg.append(defs, gFundo, gVida, gPauta, faixaAno, gFios, gFilas, anel, gRot);
      html = document.createElement('div'); html.className = 'dt-html';
      regua = document.createElement('div'); regua.className = 'dt-regua'; reguaG = S('g'); regua.append(S('svg', { 'aria-hidden': 'true' }, reguaG));
      pega = document.createElement('div'); pega.className = 'dt-pega'; pega.innerHTML = '<b></b>'; for (const [k, x] of Object.entries({ role: 'slider', tabindex: 0, 'aria-label': 'Ano marcado. Use as setas para mudar.', 'aria-valuemin': A0, 'aria-valuemax': HOJE })) pega.setAttribute(k, x);
      regua.append(pega); trilho = document.createElement('div'); trilho.className = 'dt-trilho'; trilho.setAttribute('aria-hidden', 'true');
      area.append(svg, html, trilho, regua); ligaMouse(); $('#legenda').addEventListener('toggle', () => { if (estado.modo === 'datas' && estado.aba === 'arvore' && this.entrou) this.redimensiona(); });
      $('#ctlDatas').innerHTML = `<label class="dt-ramo"><span>Ramo</span><select id="dRamo"><option value="0">Todos os ramos</option>${RAMOS_SIM.map(r => `<option value="${r}">${esc(RAMOS[r].nome)}</option>`).join('')}</select></label><button type="button" class="chave" id="dIrmaos" role="switch" aria-checked="false"><i aria-hidden="true"></i><span>Irmãos</span></button>`;
      $('#dRamo').addEventListener('change', e => { op.ramo = +e.target.value; V.y = 0; this.desenha('muda'); });
      $('#dIrmaos').addEventListener('click', e => { op.irmaos = !op.irmaos; e.currentTarget.setAttribute('aria-checked', op.irmaos); this.fixa(() => this.desenha('muda')); avisa(op.irmaos ? 'Os irmãos estão à mostra.' : 'Os irmãos foram escondidos.'); });
    },
    /* refaz as linhas sem tirar da tela a pessoa que estava em cima */
    fixa(f) { const r = linhas.find(q => !q.irm && q.y + V.y >= -4), p = r?.pos, y = r && r.y + V.y; f(); const n = linhas.find(q => q.pos === p && !q.irm); if (n) { V.y = y - n.y; V.poe(); } },
    desenha(jeito) { aceso = estado.sel || 0; arruma(); if (!V.tocado) V.k = V.min; V.poe(); if (jeito === 'sobe' && !calmo()) { ano = A0 + FOLGA; marcaAno(); poeAno(ANO_INICIAL, 1500); } },
    inicio() { mede(); V.y = 0; this.cabe(0); },
    /* o painel abriu ou fechou: a folha mudou de largura */
    ajusta() { if (!mede()) return false; if (larguraFeita !== G.R) this.fixa(arruma); return true; },
    cabe(ms = 420) { if (!this.ajusta()) return; V.tocado = false; V.leva({ k: V.min, x: G.l }, ms); },
    mostra(pos) { if (op.ramo && ramo(pos) !== op.ramo) { op.ramo = 0; $('#dRamo').value = 0; return true; } return false; },
    traz(pos) {
      if (!this.ajusta()) return; const r = linhas.find(q => q.pos === pos && !q.irm), s = r ? null : $(`.dt-sem [data-pos="${pos}"]`, html), y = r ? r.y : s ? s.closest('.dt-sem').offsetTop : null; if (y == null) return;
      const alt = G.B - G.T, h = r ? r.h : 40, o = {}, cab = 46, ty = y + V.y; if (ty < cab || ty + h > alt - 24) o.y = lim(-(y - alt * .42), Math.min(0, alt - H), 0);
      if (!V.tocado) { o.k = V.min; o.x = G.l; }
      else if (r) { const c = r.v.vivo ? A1 : (r.v.de ?? r.v.t0 ?? r.v.it[0].t), x = tela(c); if (x < G.l || x > G.R - 60) o.x = V.x + (G.l + (G.R - G.l) * .3) - x; }
      V.leva(o, 380);
    },
    acende(pos) { if (pos && !this.C.has(pos)) pos = 0; if (painelAntes !== painel.hidden) { painelAntes = painel.hidden; if (painelAntes && V.tocado) { this.ajusta(); V.poe(); } } if (pos === aceso) return; aceso = pos; acendeJa(); },
    marcaCaminho() {}, onde() { return null; },
    apaga() { area.classList.remove('mira'); if (!sobre) return; sobre = null; escondeDica(); this.acende(estado.sel || 0); },
    vizinho(pos, d) { const l = [...this.C.keys()], o = linhas.filter(r => !r.irm).map(r => r.pos), i = o.indexOf(pos); return i < 0 ? l[l.indexOf(pos) + d] || 0 : o[i + d] || 0; },
    sai() { abreLei(false); V.para(); cancelAnimationFrame(rafAno); escondeDica(); },
    refaz() { feito = null; },
    redimensiona() { if (!mede()) return; this.fixa(() => arruma()); if (!V.tocado) this.cabe(0); else V.poe(); },
    legenda() {
      const a = d => `<svg class="amL t0" viewBox="0 0 46 18" aria-hidden="true">${d}</svg>`, h = `<g transform="translate(0 9)">`;
      const l = [[`${h}<path class="firme" d="${ret(2, 44, 7)}"/></g>`, 'Vida com data'], [`${h}<path class="firme" d="${ret(2, 14, 7)}"/><path class="solta" d="${solta(14, 46, 7)}"/></g>`, 'Ponta sem data'], [`${h}<path class="talvez" d="${ret(2, 38, 7)}"/><path class="tique" d="M38 -7V7"/></g>`, 'Pode ter vivido neste trecho'],
        [`${h}<path class="m-papel" d="${cap(23, 23, 4.8)}"/></g>`, 'Tem papel'], [`${h}<path class="m-fato" d="${cap(23, 23, 4.5)}"/></g>`, 'Fato sem papel'], [`${h}<path class="m-duvida" d="${cap(23, 23, 4.8)}"/></g>`, 'Pode ser outra pessoa'], [`${h}<path class="m-citaP" d="${los(23, 23, 5.4)}"/></g>`, 'Só citado, sem prova de vida'],
        [`${h}<path class="firme pistaL" style="fill:url(#dth0)" d="${ret(2, 44, 7)}"/></g>`, 'Pista']];
      return `<ul class="dt-leg">${l.map(([d, t]) => `<li>${a(d)}${t}</li>`).join('')}</ul>`;
    },
    confere: () => ({ vidaDe, conta, noAno, vidaIrm })
  };
})();
