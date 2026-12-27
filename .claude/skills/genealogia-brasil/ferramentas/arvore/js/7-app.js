/* Liga tudo */
const JEITOS = { leque, arvore, datas, mapa };
const atual = () => JEITOS[estado.modo];
const palcoDe = v => v.palco || v.svg;
const feitas = new Set();
const avisa = (() => { const e = document.createElement('div'); e.className = 'so-fala'; e.setAttribute('aria-live', 'polite'); document.body.append(e); return t => { e.textContent = t; }; })();

function legenda() {
  if (atual().legenda) { $('#legendaCorpo').innerHTML = atual().legenda(); return; }
  $('#legendaCorpo').innerHTML = `<ul>${['provado', 'certo', 'provavel', 'familia', 'pista', 'falta'].map(n => `<li>${amostra(n)}${NIVEIS[n].rot}</li>`).join('')}<li class="irmL"><svg class="amostra t0" viewBox="0 0 30 18" aria-hidden="true"><path class="casalL" d="M11 5.5h8M15 5.5V17"/><rect x="1.5" y="1.5" width="10" height="8" rx="1.5" class="casa n-provado"/><rect x="18.5" y="1.5" width="10" height="8" rx="1.5" class="casa n-provado"/></svg>Casal, com a linha dos filhos</li><li class="irmL"><svg class="amostra t0" viewBox="0 0 30 18" aria-hidden="true"><g class="irm"><rect x="4" y="3" width="22" height="12" rx="2"/></g></svg>Irmãos e outros casamentos</li></ul><ul class="tint">${RAMOS_SIM.map(r => `<li class="t${r}"><i></i>${esc(RAMOS[r].nome)}</li>`).join('')}</ul>`;
}
function botoes() {
  $$('[data-modo]').forEach(b => b.setAttribute('aria-pressed', b.dataset.modo === estado.modo));
  document.body.dataset.modo = estado.modo;
  $$('[data-ctl]').forEach(e => { e.hidden = e.dataset.ctl !== estado.modo; }); $('#mapinha').hidden = estado.modo !== 'arvore'; $('#legenda').classList.toggle('baixo', estado.modo === 'arvore');
  for (const [k, v] of Object.entries(JEITOS)) palcoDe(v).toggleAttribute('hidden', estado.modo !== k);
  $('#gNum').textContent = plu(estado.geracoes, 'geração', 'gerações'); $('#gMenos').disabled = estado.geracoes <= 3; $('#gMais').disabled = estado.geracoes >= MAXG; $('#gTodas').disabled = estado.geracoes >= MAXG;
  $('#bPistas').setAttribute('aria-checked', estado.pistas);
  $('#bIrmaos').hidden = estado.modo !== 'arvore'; $('#bIrmaos').setAttribute('aria-checked', estado.irmaos);
  $('#bVivos').setAttribute('aria-pressed', estado.esconder); $('#bVivos span').textContent = estado.esconder ? 'Mostrar vivos' : 'Esconder vivos';
}
function entra() { // primeira vez em cada jeito: a árvore sobe
  const v = atual();
  if (!v.entrou) { v.entrou = true; v.desenha(); v.inicio(0); v.desenha('sobe'); }
  else { v.desenha(); if (!v.vista.tocado) v.cabe(0); }
  if (estado.sel) { if (v.mostra(estado.sel)) { v.desenha(); botoes(); } setTimeout(() => traz(v, estado.sel, true), 30); }
}
function modo(m) { if (m === estado.modo) return; atual().sai?.(); estado.modo = m; guarda.poe('modo', m); escondeDica(); botoes(); legenda(); entra(); }
function aba(a) {
  if (a === estado.aba && a === 'arvore') return;
  if (a !== 'arvore' && estado.aba === 'arvore') { /* a pessoa escolhida continua aberta */ }
  estado.aba = a; escondeDica(); document.body.dataset.aba = a;
  $$('#abas button').forEach(b => b.dataset.aba === a ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  $$('main > section').forEach(s => { s.hidden = s.id !== 'aba-' + a; });
  $('#zoom').hidden = a !== 'arvore';
  if (a === 'arvore') entra(); else { if (!painel.hidden) fechaPainel(); if (!feitas.has(a)) { PAGINAS[a](); feitas.add(a); } }
  $(`#abas [data-aba="${a}"]`).scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
/* O que está fora da vista também perde os nomes. Cada parte se refaz inteira quando é aberta de novo. */
function limpaOcultos() {
  $$('.pagina[hidden]').forEach(s => s.replaceChildren()); escondeDica(); dica.replaceChildren(); if (!busca.open) { bLis.replaceChildren(); bTxt.value = ''; }
  const vistas = Object.entries(JEITOS).filter(([k]) => k !== estado.modo || estado.aba !== 'arvore').map(([, v]) => palcoDe(v));
  for (const x of [...vistas, ...$$('#quadro > .lq-fora').filter(e => e.hidden || vistas.includes(leque.svg))]) {
    const w = document.createTreeWalker(x, NodeFilter.SHOW_TEXT); while (w.nextNode()) w.currentNode.data = escondeVivos(w.currentNode.data);
    [x, ...$$('[aria-label],[title]', x)].forEach(e => ['aria-label', 'title'].forEach(a => e.hasAttribute(a) && e.setAttribute(a, escondeVivos(e.getAttribute(a)))));
  }
}
function refaz() { // quando muda o que se pode mostrar
  memo.clear(); memoQ.clear(); feitas.clear(); botoes(); legenda();
  for (const v of Object.values(JEITOS)) v.refaz?.();
  if (estado.aba === 'arvore') atual().desenha(); else { const s = $('#aba-' + estado.aba), y = s.scrollTop; PAGINAS[estado.aba](); feitas.add(estado.aba); s.scrollTop = y; }
  if (estado.esconder) limpaOcultos();
  if (!painel.hidden && estado.sel) { const y = $('.rolo', painel).scrollTop; painel.querySelector('.rolo').innerHTML = estado.irm && doIrm(estado.irm) ? htmlIrmao(doIrm(estado.irm)) : htmlPessoa(estado.sel); $('.rolo', painel).scrollTop = y; }
}

$('#abas').addEventListener('click', e => { const b = e.target.closest('[data-aba]'); if (b) aba(b.dataset.aba); });
$('#bInicio').addEventListener('click', () => { if (estado.aba !== 'arvore') aba('arvore'); fechaPainel(); atual().cabe(); });
$$('[data-modo]').forEach(b => b.addEventListener('click', () => modo(b.dataset.modo)));
const mudaG = g => { g = Math.max(3, Math.min(MAXG, g)); if (g === estado.geracoes) return; estado.geracoes = g; botoes(); leque.desenha('muda'); leque.cabe(); if (estado.sel && !leque.C.has(estado.sel)) fechaPainel(); };
$('#gMenos').addEventListener('click', () => mudaG(estado.geracoes - 1));
$('#gMais').addEventListener('click', () => mudaG(estado.geracoes + 1));
$('#gTodas').addEventListener('click', () => mudaG(MAXG));
$('#aAbrir').addEventListener('click', () => arvore.tudo(true));
$('#aFechar').addEventListener('click', () => arvore.tudo(false));
$('#bPistas').addEventListener('click', () => {
  estado.pistas = !estado.pistas; botoes(); if (!estado.pistas && ePista(estado.sel)) fechaPainel();
  const v = atual(), t = v.vista.tocado; v.desenha('muda', t && v === arvore ? (estado.sel || 1) : null); if (!t) { v.cabe(); if (estado.sel) setTimeout(() => traz(v, estado.sel, false), 480); }
});
$('#bIrmaos').addEventListener('click', () => {
  estado.irmaos = !estado.irmaos; estado.irmX.clear(); guarda.poe('irmaos', estado.irmaos ? 'sim' : 'nao'); botoes();
  const t = arvore.vista.tocado; arvore.desenha('muda', t ? estado.sel || 1 : null); if (!t) arvore.cabe();
  avisa(estado.irmaos ? 'Os irmãos estão à mostra.' : 'Os irmãos foram escondidos.');
});
$('#bVivos').addEventListener('click', () => { estado.esconder = !estado.esconder; refaz(); avisa(estado.esconder ? 'Os nomes de quem está vivo estão escondidos.' : 'Os nomes de quem está vivo voltaram.'); });
$('#zMais').addEventListener('click', () => { const V = atual().vista; V.tocado = true; zoomSuave(V, 1.45); });
$('#zMenos').addEventListener('click', () => { const V = atual().vista; V.tocado = true; zoomSuave(V, 1 / 1.45); });
$('#zTudo').addEventListener('click', () => atual().cabe());
function zoomSuave(V, f) { const { w, h } = V.tamanho(), k = Math.max(V.min, Math.min(V.max, V.k * f)), g = k / V.k, l = areaLivre(w, h), cx = (l.l + l.r) / 2, cy = (l.t + l.b) / 2; V.vai(cx - (cx - V.x) * g, cy - (cy - V.y) * g, k, 220); }
$('#zCheia').addEventListener('click', () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => { avisa('O navegador não deixou abrir em tela cheia.'); }); });
document.addEventListener('fullscreenchange', () => $('#zCheia').setAttribute('aria-label', document.fullscreenElement ? 'Sair da tela cheia' : 'Tela cheia'));

/* Abre um lugar no mapa, venha de onde vier */
function vaiLugar(slugs) { if (visor.open) visor.close(); if (estado.aba !== 'arvore') aba('arvore'); modo('mapa'); mapa.abreLugar(slugs); }

/* Cliques que valem na página inteira */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-abre],[data-irm],[data-doc],[data-lugar],[data-fecha],[data-fr],[data-dec]'); if (!b) return;
  if (b.matches('a')) e.preventDefault();
  if (b.dataset.abre) { if (visor.open) visor.close(); if (estado.aba !== 'arvore' && !b.closest('#painel')) aba('arvore'); else if (estado.aba !== 'arvore') aba('arvore'); abrePessoa(+b.dataset.abre, { perto: true }); }
  else if (b.dataset.irm) { if (visor.open) visor.close(); if (estado.aba !== 'arvore') aba('arvore'); abreIrmao(b.dataset.irm); }
  else if (b.dataset.doc) vaiDoc(b.dataset.doc, b.closest('#painel') && estado.sel ? docsDe(estado.sel).map(d => d.slug) : b.closest('#aba-documentos') ? $$('#aba-documentos [data-doc]').map(x => x.dataset.doc) : null);
  else if (b.dataset.lugar) vaiLugar(b.dataset.lugar);
  else if (b.dataset.fecha !== undefined) fechaPainel();
  else if (b.dataset.fr) { filtro[b.dataset.q] = +b.dataset.fr; (b.dataset.q === 'ramo' ? pagDocumentos : pagTempo)(); $(`#aba-${estado.aba} [data-fr="${b.dataset.fr}"]`)?.focus({ preventScroll: true }); }
  else if (b.dataset.dec) $('#dec-' + b.dataset.dec)?.scrollIntoView({ block: 'start', behavior: calmo() ? 'auto' : 'smooth' });
});
document.addEventListener('change', e => { if (e.target.id === 'fTipo') { filtro.tipo = e.target.value; pagDocumentos(); $('#fTipo').focus(); } });
document.addEventListener('keydown', e => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); busca.open ? busca.close() : abreBusca(); return; }
  if (e.key === 'Escape' && !busca.open && !visor.open && !painel.hidden) { e.preventDefault(); fechaPainel(); return; }
  if (estado.aba !== 'arvore' || busca.open || visor.open || e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input,select')) return;
  if (e.key === '+' || e.key === '=') $('#zMais').click(); else if (e.key === '-') $('#zMenos').click(); else if (e.key === '0') $('#zTudo').click();
});

/* Busca, com e sem acento */
const busca = $('#busca'), bTxt = $('#buscaTexto'), bLis = $('#buscaLista'); let bSel = 0;
$('#tecla').textContent = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? '⌘K' : 'Ctrl K';
function abreBusca() { if (visor.open) visor.close(); escondeDica(); busca.showModal(); bTxt.value = ''; achaTudo(); bTxt.focus(); }
function achaTudo() {
  const q = chato(bTxt.value.trim()), pal = q.split(/\s+/).filter(Boolean);
  const nota = nomes => { let m = 0; for (const n of nomes) { const c = chato(n); if (!pal.every(p => c.includes(p))) continue; m = Math.max(m, (c.startsWith(q) ? 4 : 1) + pal.filter(p => new RegExp('(^|\\s)' + p.replace(/[^a-z0-9]/g, '.')).test(c)).length); } return m; };
  const gente = [...PES.keys()].map(pos => ({ pos, n: pal.length ? nota([nome(pos), ...(VIVOS.has(pos) ? [] : PES.get(pos).outros_nomes || [])]) : 1 })).filter(x => x.n).sort((a, b) => b.n - a.n || a.pos - b.pos);
  const docs = pal.length ? ordemDocs().filter(d => nota([troca(d.titulo)])).slice(0, 12) : [];
  const op = (at, html) => `<div role="option" class="op" ${at}>${html}</div>`;
  const hists = pal.length ? HIST.filter(h => nota([h.titulo, h.resumo])) : [];
  const irms = !pal.length ? [] : [...PES.keys()].flatMap(irmaosDe).flatMap(x => [{ n: nomeIrm(x), s: [maiuscula(relIrm(x)) + ' de ' + nome(x.pos), anosIrm(x)], k: `${x.pos}:${x.i}` }, ...(x.filhos || []).map(f => ({ n: nomeIrm(f), s: [`${f.sexo === 'F' ? 'Filha' : 'Filho'} de ${nomeIrm(x)}`, anosIrm(f)], k: `${x.pos}:${x.i}` }))]).concat([...PES.keys()].flatMap(paresDe).flatMap(x => [{ n: nomeIrm(x), s: ['Teve filhos com ' + nome(x.pos), x.anos], k: `${x.pos}:${x.i}` }, ...(x.irmaos || []).map(y => ({ n: y.nome, s: [maiuscula(y.rel || 'irmão') + ' de ' + x.nome], k: `${x.pos}:${x.i}` }))])).filter(x => nota([x.n]));
  bLis.innerHTML = (gente.length ? gente.map(({ pos }) => { const p = PES.get(pos), ou = pal.length && !VIVOS.has(pos) ? (p.outros_nomes || []).find(o => nota([o]) && !nota([nome(pos)])) : ''; return op(`data-pos="${pos}"`, `${pos > 1 && !VIVOS.has(pos) ? amostra(nivel(pos), ramo(pos)) : '<i class="ponto"></i>'}<span>${T(nome(pos))}<small>${T([pos > 1 ? maiuscula(grau(pos)) : '', anos(p), ou ? 'também ' + ou : ''].filter(Boolean).join(', '))}</small></span>`); }).join('') : pal.length && !docs.length && !hists.length && !irms.length ? '<p class="vazio">Ninguém com esse nome. Tente só o primeiro nome ou só o sobrenome.</p>' : '')
    + (irms.length ? '<p class="gr">Irmãos e outros parentes</p>' + irms.map(x => op(`data-irmao="${x.k}"`, `<i class="ponto"></i><span>${esc(x.n)}<small>${T(x.s.filter(Boolean).join(', '))}</small></span>`)).join('') : '')
    + (hists.length ? '<p class="gr">Histórias</p>' + hists.map(h => op(`data-hist="${esc(h.slug)}"`, `<b>${esc(h.anos.split(' ')[0])}</b><span>${T(h.titulo)}</span>`)).join('') : '')
    + (docs.length ? '<p class="gr">Documentos</p>' + docs.map(d => op(`data-slug="${esc(d.slug)}"`, `<b>${esc(d.ano ?? '')}</b><span>${T(d.titulo)}</span>`)).join('') : '');
  bSel = 0; marcaOp();
}
function marcaOp() { const l = $$('.op', bLis); l.forEach((o, i) => { o.id = 'op' + i; o.setAttribute('aria-selected', i === bSel); }); l[bSel]?.scrollIntoView({ block: 'nearest' }); l[bSel] ? bTxt.setAttribute('aria-activedescendant', 'op' + bSel) : bTxt.removeAttribute('aria-activedescendant'); }
function escolhe(o) { if (!o) return; busca.close(); if (o.dataset.irmao) { if (estado.aba !== 'arvore') aba('arvore'); abreIrmao(o.dataset.irmao); return; } if (o.dataset.hist) { vaiHist(o.dataset.hist); return; } if (o.dataset.slug) { vaiDoc(o.dataset.slug); return; } if (estado.aba !== 'arvore') aba('arvore'); abrePessoa(+o.dataset.pos, { perto: true }); }
$('#bBuscar').addEventListener('click', abreBusca); $('#buscaFecha').addEventListener('click', () => busca.close());
bTxt.addEventListener('input', achaTudo);
bTxt.addEventListener('keydown', e => { const n = $$('.op', bLis).length; if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (n) { bSel = (bSel + (e.key === 'ArrowDown' ? 1 : -1) + n) % n; marcaOp(); } } else if (e.key === 'Enter') { e.preventDefault(); escolhe($$('.op', bLis)[bSel]); } });
bLis.addEventListener('click', e => escolhe(e.target.closest('.op')));
for (const d of [busca, visor]) d.addEventListener('click', e => { if (e.target === d) d.close(); });

/* O título é da família: a letra diminui até ele caber ao lado dos botões, e título comprido vai em duas linhas */
function ajustaTitulo() {
  const h = $('.topo h1'), b = $('#bInicio'), livre = innerWidth > 1180 ? 200 : innerWidth - $('.topo-acoes').offsetWidth - (celular() ? 34 : 60);
  h.style.fontSize = ''; h.classList.remove('duas'); const f = parseFloat(getComputedStyle(h).fontSize), w = b.scrollWidth;
  h.style.width = Math.min(livre, w + 1) + 'px'; if (w <= livre) return;
  const g = f * livre / w; h.classList.toggle('duas', g < 19); h.style.fontSize = Math.max(19, g) + 'px';
}
let rz = 0;
addEventListener('resize', () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { ajustaTitulo(); if (estado.aba === 'arvore') { const v = atual(); if (v.redimensiona) v.redimensiona(); else if (!v.vista.tocado) v.cabe(0); else v.vista.poe(); if (v === arvore) arvore.mapaDesenha(); } if (vfoto && visor.open && !vfoto.tocado) vfoto.cabe(0); }); });

document.body.dataset.aba = 'arvore';
if (!HIST.length) $('[data-aba=historias]').hidden = true; // sem histórias, a aba não aparece
if (FAM.sem_vivos) $('#bVivos').hidden = true; // nesta versão os nomes já não estão no arquivo
$('#legenda').addEventListener('toggle', () => { if (estado.aba === 'arvore' && atual() === leque && leque.entrou && !leque.vista.tocado && painel.hidden) leque.cabe(); if (estado.aba === 'arvore' && atual() === arvore && arvore.entrou && !arvore.vista.tocado) arvore.cabe(); });
if (celular()) estado.geracoes = 5;
if (innerWidth < 1300) $('#legenda').open = false; // aberta, ela tapa os cartões
for (const v of Object.values(JEITOS)) v.monta();
legenda(); botoes(); ajustaTitulo();
const comeca = () => entra();
document.fonts?.ready ? document.fonts.ready.then(() => { memo.clear(); memoQ.clear(); ajustaTitulo(); comeca(); }) : comeca();
