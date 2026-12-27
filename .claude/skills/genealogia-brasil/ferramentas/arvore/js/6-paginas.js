/* Dúvidas, Documentos, Ano a ano e Resumo */
const cabeca = (t, s) => `<div class="cap"><h2>${t}</h2>${s ? `<p>${s}</p>` : ''}</div>`;
const filtro = { ramo: 0, tipo: '', tramo: 0, pessoa: 0, dec: 0 };
const ordemDocs = () => [...DOCS.values()].sort((a, b) => (a.ano || 9999) - (b.ano || 9999) || dataNum(a.data) - dataNum(b.data));
const dataNum = s => { const m = /^(?:(\d{1,2})\/)?(\d{1,2})\/(\d{4})$/.exec(s || ''); return m ? +m[3] * 10000 + +m[2] * 100 + +(m[1] || 0) : (parseInt(s, 10) || 9999) * 10000; };
const chipsRamo = (at, qual) => `<div class="chips" role="group" aria-label="Filtrar por ramo"><button type="button" data-fr="0" data-q="${qual}" aria-pressed="${!at}">Todos os ramos</button>${RAMOS_SIM.map(r => `<button type="button" class="t${r}" data-fr="${r}" data-q="${qual}" aria-pressed="${at === r}"><i></i>${esc(RAMOS[r].nome)}</button>`).join('')}</div>`;

/* ---------- Dúvidas ---------- */
function listaDuvidas() {
  const it = [];
  for (const [f] of PES) {
    if (ePista(f)) continue;
    const ps = [2 * f, 2 * f + 1].filter(q => PES.has(q) && !VIVOS.has(q) && !firme(q));
    if (!ps.length) continue;
    const pista = ps.some(ePista), dep = ps.filter(q => !ePista(q)).reduce((a, q) => a + 1 + pendurados(q), 0);
    it.push({ f, ps, pista, dep, peso: pista ? 4.5 : VIVOS.has(f) ? dep / 20 : dep });
  }
  return it.sort((a, b) => b.peso - a.peso || ger(a.f) - ger(b.f) || a.f - b.f);
}
const doc1 = (slug, txt) => DOCS.has(slug) ? `<a href="#" class="lk" data-doc="${slug}">${txt}</a>` : txt;
const semTitulo = q => { const t = PES.get(q)?.titulo, n = nome(q); return t && n.startsWith(t + ' ') ? n.slice(t.length + 1) : n; };
const tituloDuv = x => x.pista ? `Quem ${x.ps.length > 1 ? 'são os pais' : x.ps[0] % 2 ? 'é a mãe' : 'é o pai'} de ${T(semTitulo(x.f))}?` : `${x.ps.length > 1 ? 'Os pais' : x.ps[0] % 2 ? 'A mãe' : 'O pai'} de ${T(semTitulo(x.f))}`;
function htmlGuardar() {
  const l = [...PES.keys()].filter(q => !VIVOS.has(q) && nivel(q) === 'certo' && passoDe(q).falta).sort((a, b) => a - b), g = new Map();
  for (const q of l) { const k = passoDe(q).falta; if (!g.has(k)) g.set(k, []); g.get(k).push(q); }
  return l.length ? `<section class="ln extra"><b class="mg">Papéis</b><article><h3>Certos para a família, sem a foto do papel</h3><p>Aqui não há dúvida de parentesco. O papel serve para guardar e para abrir a geração de cima.</p>${[...g].map(([k, qs]) => `<div class="guardar"><p class="quem">${qs.map(q => chipPessoa(q)).join('')}</p><p>${T(k)}</p></div>`).join('')}</article></section>` : '';
}
function pagDuvidas() {
  const it = listaDuvidas(), igual = (a, b, k) => (passoDe(a)[k] || '') === (passoDe(b)[k] || '');
  const parte = (ps, k, t) => {
    const l = ps.filter(q => passoDe(q)[k]); if (!l.length) return '';
    if (l.length === 2 && igual(l[0], l[1], k)) return `<h4>${t}</h4><p>${T(passoDe(l[0])[k])}</p>`;
    return `<h4>${t}</h4>${l.map(q => `<p>${l.length > 1 ? `<b>${T(primeiro(q))}.</b> ` : ''}${T(passoDe(q)[k])}</p>`).join('')}`;
  };
  $('#aba-duvidas').innerHTML = `<div class="folha">${cabeca('Dúvidas', 'O que ainda não está firme na árvore, em ordem do que mais vale resolver. Primeiro, os passos que seguram mais gente. No fim, quem a família já conhece e só falta guardar a foto do papel.')}
  ${it.length ? `<details class="guia guiaD"${largo.matches ? ' open' : ''}><summary>${it.length > 1 ? `A lista das ${it.length} dúvidas` : 'A lista de dúvidas'}</summary><ol>${it.map((x, i) => `<li><b>${i + 1}</b><a href="#" class="lk" data-duvida="${x.f}">${tituloDuv(x)}</a></li>`).join('')}</ol></details>` : '<p class="vazio">Nenhum passo em aberto por enquanto.</p>'}
  <ol class="duvidas">${it.map((x, i) => `<li class="ln" id="duv-${x.f}"><b class="mg">${i + 1}</b><article>
    <h3>${tituloDuv(x)}</h3>
    <p class="quem">${x.ps.map(q => chipPessoa(q, NIVEIS[nivel(q)].rot)).join('')}</p>
    <div class="dtx"><div>${parte(x.ps, 'por_que', 'O que se sabe')}</div><div>${parte(x.ps, 'contra', 'O que pesa contra')}</div><div>${parte(x.ps, 'falta', 'O que falta e onde procurar')}</div></div>
    <p class="dep">${x.pista ? 'É pista: ainda não entra na conta.' : x.dep > x.ps.length ? `${x.dep} pessoas da árvore dependem deste passo, contando ${x.ps.length > 1 ? 'os dois' : 'esta'}.` : 'Ninguém mais depende deste passo.'}</p></article></li>`).join('')}</ol>${htmlGuardar()}</div>`;
}

/* ---------- Documentos ---------- */
/* Largura dividida pela altura, lida do começo do arquivo: a galeria nasce no lugar certo e não pula quando a foto carrega */
const props = new Map();
function proporcao(d) {
  if (props.has(d.foto)) return props.get(d.foto);
  const s = foto(d), i0 = s.indexOf(',') + 1, b = atob(s.slice(i0, i0 + 80000)), c = i => b.charCodeAt(i), be = i => c(i) * 256 + c(i + 1), le = i => c(i) + c(i + 1) * 256;
  let w = 3, h = 2;
  if (b.startsWith('RIFF')) {
    const t = b.slice(12, 16);
    if (t === 'VP8X') { w = le(24) + c(26) * 65536 + 1; h = le(27) + c(29) * 65536 + 1; }
    else if (t === 'VP8L') { const v = le(21) + le(23) * 65536; w = v % 16384 + 1; h = Math.floor(v / 16384) % 16384 + 1; }
    else { w = le(26) % 16384; h = le(28) % 16384; }
  } else if (b.slice(1, 4) === 'PNG') { w = be(18); h = be(22); }
  else for (let i = 2; i < b.length - 9 && c(i) === 255; i += 2 + be(i + 2)) { const m = c(i + 1); if (m >= 192 && m < 208 && m !== 196 && m !== 200 && m !== 204) { h = be(i + 5); w = be(i + 7); break; } }
  const r = w > 0 && h > 0 ? w / h : 1.5; props.set(d.foto, r); return r;
}
/* Miniatura cortada mostra o pedaço com mais escrita, e não o canto vazio do papel */
const lupa = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), cortes = new Map();
function enquadra(img) {
  const bw = img.clientWidth, bh = img.clientHeight, p = img.naturalWidth / img.naturalHeight; if (!bw || !bh || !p) return;
  const q = bw / bh, k = (img.closest('[data-doc]')?.dataset.doc || '') + '|' + q.toFixed(1);
  if (Math.abs(p - q) < .04) return;
  if (!cortes.has(k)) {
    const W = 140, H = Math.max(10, Math.min(420, Math.round(W / p))), deitado = p > q, n = deitado ? W : H, soma = new Float64Array(n + 1);
    lupa.canvas.width = W; lupa.canvas.height = H; lupa.drawImage(img, 0, 0, W, H);
    const d = lupa.getImageData(0, 0, W, H).data, g = (x, y) => d[(y * W + x) * 4 + 1];
    for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) soma[(deitado ? x : y) + 1] += Math.min(50, Math.abs(g(x, y) - g(x + 1, y)) + Math.abs(g(x, y) - g(x, y + 1)));
    for (let i = 1; i <= n; i++) soma[i] += soma[i - 1];
    const jan = Math.min(n - 1, Math.round(deitado ? W * q / p : H * p / q)); let m = -1, at = 0;
    for (let i = 0; i + jan <= n; i++) { const v = (soma[i + jan] - soma[i]) * (1 - .12 * i / n); if (v > m) { m = v; at = i; } }
    const pc = Math.round(at / (n - jan) * 100); cortes.set(k, deitado ? `${pc}% 50%` : `50% ${pc}%`);
  }
  img.style.objectPosition = cortes.get(k);
}
document.addEventListener('load', e => { if (e.target.matches?.('.ft img,.selo img,.mini img,.papeisH img')) enquadra(e.target); }, true);

const plu = (n, um, mais) => `${n} ${n === 1 ? um : mais}`;
const decada = a => Math.floor(a / 10) * 10;
const comPapel = [...PES.keys()].filter(q => docsDe(q).length);
function pagDocumentos() {
  if (filtro.pessoa && filtro.ramo && ramo(filtro.pessoa) !== filtro.ramo) filtro.pessoa = 0;
  const dela = filtro.pessoa ? new Set(docsDe(filtro.pessoa).map(d => d.slug)) : null, todos = ordemDocs();
  const teste = { ramo: d => !filtro.ramo || ramosDoDoc(d).includes(filtro.ramo), pessoa: d => !dela || dela.has(d.slug), tipo: d => !filtro.tipo || d.tipo === filtro.tipo, dec: d => !filtro.dec || decada(d.ano) === filtro.dec };
  const passa = (d, menos) => Object.keys(teste).every(k => k === menos || teste[k](d));
  const l = todos.filter(d => passa(d)), com = l.filter(foto), sem = l.filter(d => !foto(d));
  const conta = (k, de) => { const m = new Map(todos.filter(d => de(d)).map(d => [de(d), 0])); for (const d of todos) if (m.has(de(d)) && passa(d, k)) m.set(de(d), m.get(de(d)) + 1); return [...m]; };
  const op = (v, t, n, at) => `<option value="${esc(v)}"${at ? ' selected' : ''}${n || at ? '' : ' disabled'}>${t}${at ? '' : ` (${n})`}</option>`;
  const gente = RAMOS_SIM.map(r => { const q = comPapel.filter(x => ramo(x) === r && (estado.pistas || !ePista(x))).sort((a, b) => nome(a).localeCompare(nome(b), 'pt')); return q.length ? `<optgroup label="${esc(RAMOS[r].nome)}">${q.map(x => op(x, T(nome(x)) + (ePista(x) ? ', pista' : ''), docsDe(x).length, filtro.pessoa === x)).join('')}</optgroup>` : ''; }).join('');
  const marca = d => `<span class="tintas">${ramosDoDoc(d).map(r => `<i class="t${r}"></i>`).join('')}</span>`;
  const ep = new Map(); for (const d of com) { const k = d.ano ? Math.floor(d.ano / 50) * 50 : 0; if (!ep.has(k)) ep.set(k, []); ep.get(k).push(d); }
  const ligado = filtro.ramo || filtro.pessoa || filtro.tipo || filtro.dec;
  $('#aba-documentos').innerHTML = `<div class="folha">${cabeca('Documentos', !DOCS.size ? 'Nenhum papel anotado ainda.' : `${DOCS.size > 1 ? `São ${DOCS.size} papéis` : 'É um papel'}: ${[...new Set(todos.map(d => tipoNome(d.tipo).toLowerCase()))].slice(0, 5).join(', ')}${new Set(todos.map(d => d.tipo)).size > 5 ? ' e outros' : ''}. ${todos.some(foto) ? `Temos aqui a foto de ${todos.filter(foto).length}.` : 'Ainda sem fotos aqui.'}`)}
    <div class="filtros">${chipsRamo(filtro.ramo, 'ramo')}<div class="escolhas"><label>Pessoa <select id="fPessoa"><option value="">Todas</option>${gente}</select></label><label>Década <select id="fDec"><option value="">Todas</option>${conta('dec', d => d.ano && decada(d.ano)).map(([k, n]) => op(k, `${k} a ${k + 9}`, n, filtro.dec === k)).join('')}</select></label><label>Tipo <select id="fTipo"><option value="">Todos</option>${conta('tipo', d => d.tipo).sort((a, b) => b[1] - a[1]).map(([t, n]) => op(t, esc(tipoNome(t)), n, filtro.tipo === t)).join('')}</select></label></div></div>
    ${ligado ? `<p class="achou">${l.length ? plu(l.length, 'papel', 'papéis') + (!com.length ? ', sem foto aqui' : sem.length ? `, ${com.length} com foto` : l.length > 1 ? ', todos com foto' : ', com foto') : 'Nenhum papel com esse filtro'}. <button type="button" class="lk" data-limpa>Ver todos</button></p>` : ''}
    ${[...ep].map(([k, v]) => `<section class="epoca"><div class="mgA"><h3>${k ? `${k}<small>a ${k + 49}</small>` : 'Sem data'}</h3></div><div class="galeria">${v.map(d => `<button type="button" class="papel" data-doc="${esc(d.slug)}" style="--p:${n2(Math.max(1.55, Math.min(4.2, proporcao(d))))}"><span class="ft"><img src="${foto(d)}" alt="" loading="lazy" decoding="async"></span><span class="lg"><b>${esc(d.ano ?? '')}</b><span>${T(d.titulo)}</span>${marca(d)}</span></button>`).join('')}</div></section>`).join('')}
    ${sem.length ? `<h3 class="sub">Papéis sem foto aqui</h3><p class="subp">O que cada um diz está na página. ${sem.some(d => d.link) ? 'O original abre no site de origem.' : ''}</p><ul class="lista">${sem.map(d => `<li><button type="button" data-doc="${esc(d.slug)}"><b>${esc(d.ano ?? '')}</b><span>${T(d.titulo)}<small>${T([tipoNome(d.tipo), lugarNome(d.lugar)].filter(Boolean).join(', '))}</small></span>${marca(d)}</button></li>`).join('')}</ul>` : ''}</div>`;
}
document.addEventListener('change', e => {
  const k = { fPessoa: 'pessoa', fDec: 'dec' }[e.target.id]; if (!k) return;
  filtro[k] = +e.target.value || 0; if (k === 'pessoa' && filtro.pessoa) filtro.ramo = 0;
  pagDocumentos(); $('#' + e.target.id).focus(); avisa($('#aba-documentos .achou')?.firstChild.textContent || 'Todos os papéis.');
});

/* ---------- Ano a ano ---------- */
function eventos() {
  const ev = [];
  for (const d of DOCS.values()) if (d.ano) ev.push({ ano: d.ano, data: d.data, doc: d, titulo: d.titulo, gente: [...new Set((d.papeis || []).map(x => x.pos))].filter(q => PES.has(q) && !FORA.has(q)), lugar: d.lugar });
  const vistos = new Map();
  for (const p of D.pessoas) {
    if (VIVOS.has(p.pos)) continue;
    const temDoc = (ano, r) => [...DOCS.values()].some(d => d.ano === ano && (d.papeis || []).some(x => x.pos === p.pos && r.test(x.papel)));
    for (const f of p.fatos || []) if (f.ano && !(f.docs || []).some(k => DOCS.has(k))) {
      const k = f.ano + '|' + f.texto; if (vistos.has(k)) { vistos.get(k).gente.push(p.pos); continue; }
      const e = { ano: f.ano, data: f.data, titulo: f.texto, gente: [p.pos], lugar: f.lugar, fato: true }; vistos.set(k, e); ev.push(e);
    }
    const tem = (ano, r) => (p.fatos || []).some(f => f.ano === ano && r.test(f.texto));
    for (const [c, v, r1, r2] of [['nasc', 'Nasce', /nasc/i, /registrad/], ['morte', 'Morre', /morr|óbito|falec/i, /falecid/]]) {
      const z = p[c]; if (!z || !z.ano || tem(z.ano, r1) || temDoc(z.ano, r2)) continue;
      if (c === 'nasc' && /^batizad/i.test(z.texto || '') && (tem(z.ano, /batizad/i) || temDoc(z.ano, /batizad/i))) continue; // só se sabe o batismo, e ele já está na lista
      ev.push({ ano: z.ano, data: (/\d{2}\/\d{2}\/\d{4}/.exec(z.texto) || [''])[0], titulo: `${v} ${nomeCru(p.pos)}`, gente: [p.pos], lugar: z.lugar, obs: /cerca|por volta|provável|segundo|\?/.test(z.texto || '') ? z.texto : '' });
    }
  }
  return ev.sort((a, b) => a.ano - b.ano || dataNum(a.data) - dataNum(b.data));
}
function pagTempo() {
  const todos = eventos(); if (!todos.length) { $('#aba-tempo').innerHTML = `<div class="folha">${cabeca('Ano a ano', 'Nenhum fato com ano anotado ainda.')}</div>`; return; }
  const ev = todos.filter(e => !filtro.tramo || e.gente.some(q => ramo(q) === filtro.tramo));
  const dec = new Map(), ano = new Map(), por = (m, k, e) => { if (!m.has(k)) m.set(k, []); m.get(k).push(e); };
  for (const e of ev) { por(dec, decada(e.ano), e); por(ano, e.ano, e); }
  const d0 = decada(todos[0].ano), d1 = decada(todos[todos.length - 1].ano), alto = Math.max(...[...dec.values()].map(l => l.length));
  let regua = '';
  for (let k = d0; k <= d1; k += 10) {
    const l = dec.get(k) || [];
    regua += `<button type="button" data-dec="${k}" ${l.length ? '' : 'disabled'} aria-label="Década de ${k}, ${plu(l.length, 'fato', 'fatos')}"><span class="pilha">${l.map(e => `<i class="t${filtro.tramo || ramo(e.gente[0] || 0)}${e.doc ? '' : ' oco'}"></i>`).join('')}</span><em${k % 50 ? ' class="meio"' : ''}>${k}</em></button>`;
  }
  let antD = 0;
  const fato = e => {
    const f = e.doc && foto(e.doc), dm = diaMes(e.data);
    return `<li>${dm ? `<small class="dia">${esc(dm)}</small>` : ''}<div class="ev">${f ? `<button type="button" class="selo" data-doc="${esc(e.doc.slug)}" tabindex="-1" aria-hidden="true"><img src="${f}" alt="" loading="lazy" decoding="async"></button>` : ''}
      ${e.doc ? `<button type="button" class="tit" data-doc="${esc(e.doc.slug)}">${T(e.titulo)}</button>` : `<p class="tit">${T(e.titulo)}</p>`}${e.obs ? `<p class="obs">${T(maiuscula(e.obs))}</p>` : ''}
      <p class="quem">${e.gente.map(q => `<button type="button" class="nomezinho t${ramo(q)}" data-abre="${q}"><i></i>${T(nome(q))}</button>`).join('')}${e.lugar && LUG.has(e.lugar) ? `<button type="button" class="nomezinho lug" data-lugar="${esc(e.lugar)}">${T(lugarNome(e.lugar))}</button>` : ''}</p></div></li>`;
  };
  $('#aba-tempo').innerHTML = `<div class="folha tempoF">${cabeca('Ano a ano', `De ${todos[0].ano} a ${todos[todos.length - 1].ano}. Cada tracinho é um fato: o cheio tem papel, o vazado ainda não. Para ver uma vida ao lado da outra, <a href="#" class="lk" data-ir="datas">abra as Datas</a>.`)}
    <div class="filtros">${chipsRamo(filtro.tramo, 'tramo')}</div>
    <div class="reguaC" style="--alto:${alto}"><div class="regua" role="group" aria-label="Ir para uma década">${regua}</div></div>
    <ol class="tempo">${[...ano].map(([a, l]) => { const k = decada(a), id = k !== antD ? ` id="dec-${k}"` : ''; antD = k; return `<li class="anoG"${id}><div class="mgA"><b>${a}</b></div><ol>${l.map(fato).join('')}</ol></li>`; }).join('')}</ol></div>`;
  segue($('#aba-tempo'), '[id^=dec-]', e => { const l = $$('.regua button', $('#aba-tempo')), k = e ? +e.id.slice(4) : 0; marcaUm(l, b => +b.dataset.dec === k); for (const b of l) b.dataset.longe = k ? Math.min(5, Math.abs(b.dataset.dec - k) / 10) : 5; });
}
/* Diz em que parte da página a pessoa está enquanto rola */
function segue(sec, alvos, marca) {
  let t = 0; const l = $$(alvos, sec);
  const ve = () => { const y = sec.getBoundingClientRect().top + 160; let at = null; if (l.length && sec.scrollTop > 40 && sec.scrollTop + sec.clientHeight >= sec.scrollHeight - 4) at = l[l.length - 1]; else for (const e of l) { if (e.getBoundingClientRect().top > y) break; at = e; } marca(at); };
  sec.onscroll = () => { cancelAnimationFrame(t); t = requestAnimationFrame(ve); }; ve();
}
const marcaUm = (l, qual) => { for (const b of l) qual(b) ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'); };
/* No celular cada década tem poucos milímetros: o dedo corre pela régua e a lista vai junto */
$('#aba-tempo').addEventListener('pointermove', e => {
  const r = e.buttons && e.target.closest('.regua'); if (!r) return;
  const c = r.getBoundingClientRect(), b = document.elementFromPoint(e.clientX, getComputedStyle(r).flexDirection === 'column' ? e.clientY : c.bottom - 6)?.closest('[data-dec]:not(:disabled)');
  if (b && !b.hasAttribute('aria-current')) $('#dec-' + b.dataset.dec)?.scrollIntoView({ block: 'start' });
});

/* ---------- Resumo ---------- */
function pagResumo() {
  const gente = [...PES.keys()].filter(q => !ePista(q)), pistas = [...PES.keys()].filter(ePista), passos = gente.filter(q => q > 1 && !VIVOS.has(q));
  const nv = ['provado', 'certo', 'provavel', 'familia'].map(n => [n, passos.filter(q => nivel(q) === n).length]), firmes = nv[0][1] + nv[1][1];
  const anoDe = q => { const p = PES.get(q), l = [p.nasc?.ano, p.morte?.ano, ...(p.fatos || []).map(f => f.ano)].filter(Boolean); return l.length ? Math.min(...l) : null; };
  const longe = r => { const l = gente.filter(q => ramo(q) === r), g = Math.max(...l.map(ger)); return { g, q: l.filter(x => ger(x) === g), n: l.length }; };
  const antigo = s => { const l = gente.filter(q => ger(q) > 2 && (q >> (ger(q) - 2)) === s).map(q => [anoDe(q), q]).filter(x => x[0]).sort((a, b) => a[0] - b[0]); if (!l.length) return null; const a = l[0][0]; return [a, l.filter(x => x[0] === a).map(x => x[1])]; };
  const ap = antigo(2), am = antigo(3), ev = eventos(), oq = (a, qs) => ev.find(e => e.ano === a && qs.some(q => e.gente.includes(q)))?.titulo || '';
  const cs = [...casas(MAXG, false).values()].filter(c => c.tipo !== 'vazia'), pontas = gente.filter(q => [2 * q, 2 * q + 1].some(x => !FORA.has(x) && (!PES.has(x) || ePista(x)))).length;
  const fila = g => { const l = cs.filter(c => ger(c.pos) === g).sort((a, b) => a.pos - b.pos), sim = l.filter(c => c.tipo === 'pessoa'), nao = l.filter(c => c.tipo === 'falta'), rot = g === 1 ? (semRaiz() ? ESCONDIDO : esc(primeiro(1))) : maiuscula(GRUPO[g - 1] || `${g - 1} gerações acima`);
    return `<li class="ln"><span class="mg">${rot}</span><div class="casasR" role="img" aria-label="${rot}: ${plu(sim.length, 'pessoa', 'pessoas')}${nao.length ? `, ${plu(nao.length, 'lugar', 'lugares')} por descobrir` : ''}">${sim.map(c => `<span class="cs" data-abre="${c.pos}" data-t="pessoa" data-p="${c.pos}">${amostra(c.pos === 1 ? 'raiz' : nivel(c.pos), ramo(c.pos))}</span>`).join('')}${nao.map(c => `<span class="cs" data-abre="${c.pos >> 1}" data-t="falta" data-p="${c.pos}">${amostra('falta')}</span>`).join('')}</div></li>`; };
  const duv = listaDuvidas(), chave = (n, k) => `<li>${amostra(n)}<div><b class="nu">${k}</b><h4>${NIVEIS[n].rot}</h4><p>${NIVEIS[n].diz}</p></div></li>`;
  $('#aba-resumo').innerHTML = `<div class="folha">${cabeca(`${plu(gente.length, 'pessoa', 'pessoas')} em ${plu(MAXG, 'geração', 'gerações')}`, `${semRaiz() ? 'Uma pessoa e os antepassados dela' : `${esc(primeiro(1))} e os antepassados ${eMulher(1) ? 'dela' : 'dele'}`}${ev.length ? `. O fato mais antigo é de ${ev[0].ano}` : ''}.${pistas.length ? ` Fora essas, ${pistas.length > 1 ? `${pistas.length} pessoas são` : 'uma pessoa é'} só pista.` : ''}`)}
    <ol class="tamanho">${Array.from({ length: MAXG }, (_, i) => fila(i + 1)).join('')}</ol>
    <ul class="tint tintR">${RAMOS_SIM.map(r => `<li class="t${r}"><i></i>${esc(RAMOS[r].nome)}</li>`).join('')}<li>${amostra('falta')}Falta descobrir</li></ul>
    <section class="ln"><b class="mg">Firmeza</b><div><h3>${passos.length ? `${firmes} de ${passos.length} passos ${firmes === 1 ? 'está firme' : 'estão firmes'}` : 'Ainda não há passos para contar'}</h3><p>Um passo é a ligação entre um filho e o pai ou a mãe, sem contar os de quem está vivo. Firme é o que tem registro lido ou é certeza da família.</p>
      <div class="firme t0" aria-hidden="true">${nv.map(([n, k]) => `<i class="n-${n}" style="flex-grow:${k}"></i>`).join('')}</div>
      <ul class="chaves">${nv.map(([n, k]) => chave(n, k)).join('')}${chave('pista', pistas.length)}</ul></div></section>
    <section class="ln"><b class="mg">Falta</b><div><h3>O que falta descobrir</h3><p>${pontas === 1 ? 'Em uma ponta' : `Em ${pontas} pontas`} da árvore ainda não sabemos quem vem acima. ${duv.length ? `E há ${plu(duv.length, 'dúvida aberta', 'dúvidas abertas')}. ${duv.length > 3 ? 'As que mais valem resolver:' : 'São estas:'}` : 'Não há outra dúvida aberta.'}</p>
      ${duv.length ? `<ol class="tresD">${duv.slice(0, 3).map(x => `<li><a href="#" class="lk" data-duvida="${x.f}">${tituloDuv(x)}</a></li>`).join('')}</ol><p><button type="button" class="bt" data-ir="duvidas">${duv.length > 1 ? `Ver as ${duv.length} dúvidas` : 'Ver a dúvida'}</button></p>` : ''}</div></section>
    ${RAMOS_SIM.some(r => longe(r).n) ? `<section class="ln"><b class="mg">Ramos</b><div><h3>Até onde cada ramo chegou</h3><div class="ramos">${RAMOS_SIM.filter(r => longe(r).n).map(r => { const x = longe(r); return `<section class="t${r}"><h4><i></i>${esc(RAMOS[r].nome)}</h4><p>${maiuscula(RAMOS[r].de)}. ${plu(x.n, 'pessoa', 'pessoas')}, até os ${GRUPO[x.g - 1] || 'mais antigos'}.</p><p class="quem">${x.q.map(q => chipPessoa(q)).join('')}</p></section>`; }).join('')}</div></div></section>` : ''}
    ${ap || am ? `<section class="ln"><b class="mg">Mais antigos</b><div><h3>O registro mais antigo de cada lado</h3><div class="lados">${[['Lado do pai', ap], ['Lado da mãe', am]].map(([t, x]) => x ? `<div class="antigo"><b>${x[0]}</b><div><h4>${t}</h4><p>${T(oq(x[0], x[1]))}</p><p class="quem">${x[1].map(q => chipPessoa(q)).join('')}</p></div></div>` : '').join('')}</div></div></section>` : ''}
    <section class="ln"><b class="mg">De onde vem</b><div><h3>De onde saiu tudo isto</h3><p>${DOCS.size ? `De <a href="#" class="lk" data-ir="documentos">${plu(DOCS.size, 'papel', 'papéis')}, ${ordemDocs().some(foto) ? `${ordemDocs().filter(foto).length} com foto aqui` : 'ainda sem foto aqui'}</a>, e da memória da família.` : 'Por enquanto, só da memória da família.'}${FAM.feita ? ` Página montada em ${esc(FAM.feita)}.` : ''}</p></div></section>
    ${D.descartados?.length ? `<section class="ln"><b class="mg">Fora</b><div><h3>Quem saiu da conta, e por quê</h3><p>Estes nomes não aparecem na árvore.</p><div class="saiu">${D.descartados.map(d => `<div class="desc"><h4>${T(d.nome)}</h4>${d.papel ? `<p class="reg">${/^m[ãa]e/i.test(d.papel) ? 'Foi pensada' : 'Foi pensado'} como ${T(d.papel)}.${d.situacao ? ' ' + T(maiuscula(d.situacao)) + '.' : ''}</p>` : ''}<p>${T(d.motivo || d.por_que || '')}</p>${(d.docs || []).filter(k => DOCS.has(k)).map(k => `<a href="#" class="lk" data-doc="${esc(k)}">${T(DOCS.get(k).titulo)}</a>`).join('<br>')}</div>`).join('')}</div></div></section>` : ''}</div>`;
}
$('#aba-resumo').addEventListener('mousemove', e => { const c = e.target.closest('.cs'); c ? mostraDica(htmlDica({ pos: +c.dataset.p, tipo: c.dataset.t }), e.clientX, e.clientY) : escondeDica(); });
$('#aba-resumo').addEventListener('mouseleave', escondeDica);

const PAGINAS = { duvidas: pagDuvidas, documentos: pagDocumentos, tempo: pagTempo, resumo: pagResumo };

/* Atalhos entre as páginas */
$$('.pagina').forEach(s => { s.tabIndex = -1; });
document.addEventListener('click', e => {
  const b = e.target.closest('[data-ir],[data-duvida],[data-limpa]'); if (!b) return;
  if (b.matches('a')) e.preventDefault();
  if (b.dataset.limpa !== undefined) { Object.assign(filtro, { ramo: 0, pessoa: 0, tipo: '', dec: 0 }); pagDocumentos(); $('#fPessoa').focus({ preventScroll: true }); }
  else if (b.dataset.duvida) { aba('duvidas'); const d = $('#duv-' + b.dataset.duvida); d.scrollIntoView({ block: 'start' }); $('h3', d).tabIndex = -1; $('h3', d).focus({ preventScroll: true }); }
  else if (b.dataset.ir === 'datas') { if (estado.aba !== 'arvore') aba('arvore'); modo('datas'); }
  else { aba(b.dataset.ir); $('#aba-' + b.dataset.ir).focus({ preventScroll: true }); }
});
/* A aba leva o foco para a página, e as teclas de rolar funcionam na hora. Tocar de novo na aba aberta volta ao começo. */
$('#abas').addEventListener('click', e => {
  const b = e.target.closest('[data-aba]'), s = b && b.dataset.aba !== 'arvore' && $('#aba-' + b.dataset.aba); if (!s) return;
  const ja = b.hasAttribute('aria-current');
  setTimeout(() => { s.focus({ preventScroll: true }); if (ja) s.scrollTo({ top: 0, behavior: calmo() ? 'auto' : 'smooth' }); });
});
/* Guias de página: abertas na tela larga, recolhidas no celular */
const largo = matchMedia('(min-width:1000px)');
largo.addEventListener('change', () => $$('details.guia').forEach(d => { d.open = largo.matches; }));
