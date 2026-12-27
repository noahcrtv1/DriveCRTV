/* Painel da pessoa e documento aberto */
const painel = $('#painel');
let voltaFoco = null;

const chipPessoa = (pos, extra = '') => `<button type="button" class="pessoa t${ramo(pos)}" data-abre="${pos}">${pos > 1 && !VIVOS.has(pos) ? amostra(nivel(pos), ramo(pos)) : ''}<span>${T(nome(pos))}</span>${extra ? `<small>${extra}</small>` : ''}</button>`;
const miniDoc = d => `<button type="button" class="mini" data-doc="${esc(d.slug)}">${foto(d) ? `<img src="${foto(d)}" alt="" loading="lazy" decoding="async">` : '<i class="semfoto" aria-hidden="true"></i>'}<span>${T(d.titulo)}<small>${T([dataBonita(d.data), foto(d) ? '' : 'sem foto aqui'].filter(Boolean).join(', '))}</small></span></button>`;
const bloco = (tit, corpo, cls = '') => corpo ? `<section class="bl ${cls}"><h3>${tit}</h3>${corpo}</section>` : '';
const paras = l => (l || []).filter(Boolean).map(x => `<p>${T(x)}</p>`).join('');
const passoFala = pos => `${T(nome(pos))}, ${pos % 2 ? 'mãe' : 'pai'} de ${T(nome(pos >> 1))}`;

function htmlCaminho(pos) {
  const e = eloFraco(pos), c = caminho(pos); if (c.filter(q => !VIVOS.has(q)).length < 2) return ''; // um passo só: a caixa do nível já diz
  let s = '';
  if (!e) s = '<p>Este caminho está firme: cada passo tem registro lido ou é certeza da família.</p>';
  else {
    const n = nivel(e.pos), proprio = e.pos === pos;
    s = `<p class="fraco">${firme(pos) ? `O passo ${eMulher(pos) ? 'dela' : 'dele'} até ${eMulher(pos >> 1) ? 'a filha' : 'o filho'} está firme, mas o caminho todo não está. ` : ''}O elo mais fraco daqui até ${T(ateRaiz())} é ${proprio ? 'este mesmo' : `<a href="#" class="lk" data-abre="${e.pos}">${passoFala(e.pos)}</a>`}. Nível: ${NIVEIS[n].rot.toLowerCase()}.${e.todos.length > 1 ? ` No caminho há ${e.todos.length} passos por provar.` : ''}</p>`;
  }
  const li = q => `<li><button type="button" data-abre="${q}"${q === pos ? ' aria-current="true"' : ''}>${VIVOS.has(q) ? '<i class="ponto"></i>' : amostra(nivel(q), ramo(q))}<span>${T(nome(q))}<small>${esc(grau(q))}${VIVOS.has(q) ? '' : ', ' + NIVEIS[nivel(q)].rot.toLowerCase()}</small></span></button></li>`;
  return bloco(`Caminho até ${T(ateRaiz())}`, `${s}<details><summary>Ver os ${c.length} passos</summary><ol class="caminho">${c.map(li).join('')}</ol></details>`);
}

function htmlFamilia(pos) {
  const p = PES.get(pos), r = [], usa = q => PES.has(q) && !FORA.has(q) && (estado.pistas || !ePista(q));
  const pai = 2 * pos, mae = pai + 1, lin = [];
  if (usa(pai)) lin.push(['Pai', chipPessoa(pai)]); if (usa(mae)) lin.push(['Mãe', chipPessoa(mae)]);
  if (pos > 1) {
    const f = pos >> 1, par = pos ^ 1;
    lin.push([eMulher(f) ? 'Filha' : 'Filho', chipPessoa(f)]);
    if (usa(par)) lin.push([eMulher(f) ? 'Teve a filha com' : 'Teve o filho com', chipPessoa(par)]);
  }
  const op = paresDe(pos); if (op.length) lin.push(['Também teve filhos com', op.map(x => botaoIrm(x, NIVEIS[x.nivel].rot)).join('')]);
  if (!VIVOS.has(pos)) {
    const fv = filhosVivos(pos); if (fv.length) lin.push([fv.length > 1 ? 'Outros filhos' : fv[0].sexo === 'F' ? 'Outra filha' : 'Outro filho', fv.map(x => botaoIrm(x)).join('')]);
    const li = irmaosDe(pos); if (li.length) lin.push([li.length > 1 ? 'Irmãos' : li[0].sexo === 'F' ? 'Irmã' : 'Irmão', listaIrm(pos)]);
    const g = new Map();
    for (const x of p.irmaos_e_filhos || []) { const k = maiuscula(x.relacao || 'parente'); if (!g.has(k)) g.set(k, []); g.get(k).push(x); }
    for (const [k, l] of g) lin.push([esc(l.length > 1 ? plural(k) : k), l.map(x => `<p class="parente">${T(x.nome)}${x.nota ? `<small>${T(x.nota)}</small>` : ''}</p>`).join('')]);
  }
  return lin.length ? bloco('Família', `<dl class="fam">${lin.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`) : '';
}
const plural = k => k.replace(/^Filho(?=,|$)/, 'Filhos').replace(/^Filha(?=,|$)/, 'Filhas').replace(/^Irmão(?=,|$| )/, 'Irmãos').replace(/^Irmã(?=,|$| )/, 'Irmãs').replace(/provável$/, 'prováveis');

/* Atalhos no alto da ficha: as mais compridas passam de dez telas */
const atalhosP = html => { const l = [...html.matchAll(/<section class="bl[^"]*"><h3>([^<]+)<\/h3>/g)].map(m => m[1]).filter(t => !/^Caminho/.test(t)); return l.length > 2 ? `<nav class="irP" aria-label="Partes desta ficha">${l.map(t => `<button type="button" class="lk" data-secao="${t}">${t === 'Fatos por data' ? 'Fatos' : t}</button>`).join('')}</nav>` : ''; };
function htmlPessoa(pos) {
  const p = PES.get(pos), vivo = VIVOS.has(pos), n = nivel(pos), ps = passoDe(pos), tr = ramo(pos);
  const cab = `<header class="pcab t${tr}">
    ${p.titulo && !vivo ? `<p class="titulo">${T(p.titulo)}</p>` : ''}
    <h2 tabindex="-1">${T(vivo && estado.esconder ? ESCONDIDO : p.nome)}</h2>
    ${vivo ? `<p class="anosP">${eMulher(pos) ? 'Viva' : 'Vivo'}</p>` : p.anos ? `<p class="anosP">${T(maiuscula(p.anos))}</p>` : ''}
    <p class="par">${esc(parentesco(pos))}.</p></header>`;
  if (vivo) return cab + `<div class="corpo"><p class="nota">De quem está vivo a página só mostra o nome.</p>${htmlFamilia(pos)}</div>`;
  const nivelBox = `<div class="nivel">${amostra(n, tr)}<div><h3>${NIVEIS[n].rot}</h3>
      <p>${T(ps.por_que || NIVEIS[n].diz)}</p>
      ${ps.contra ? `<h4>O que pesa contra</h4><p>${T(ps.contra)}</p>` : ''}${ps.falta ? `<h4>${n === 'certo' ? 'Papel para guardar' : 'O que falta'}</h4><p>${T(ps.falta)}</p>` : ''}
      <p class="passo">Isto vale para o passo entre ${T(primeiro(pos))} e ${eMulher(pos >> 1) ? 'a filha' : 'o filho'}, ${T(nome(pos >> 1))}.</p></div></div>`;
  const nasc = [['Nasceu', p.nasc], ['Morreu', p.morte]].filter(x => x[1] && x[1].texto).map(([a, b]) => `<div><dt>${a}</dt><dd>${T(b.texto)}</dd></div>`).join('');
  const outros = (p.outros_nomes || []).length ? `<div><dt>Também aparece como</dt><dd>${p.outros_nomes.map(T).join('<br>')}</dd></div>` : '';
  const fatos = [...(p.fatos || [])].sort((a, b) => (a.ano || 9999) - (b.ano || 9999)).map(f => {
    const ds = (f.docs || []).map(k => DOCS.get(k)).filter(Boolean), fd = ds.find(foto);
    return `<li><b>${f.ano ?? '?'}${diaMes(f.data) ? `<small>${esc(diaMes(f.data))}</small>` : ''}</b><div>${fd ? `<button type="button" class="selo" data-doc="${esc(fd.slug)}" aria-label="Abrir o papel: ${T(fd.titulo)}"><img src="${foto(fd)}" alt="" loading="lazy"></button>` : ''}<p>${T(f.texto)}</p>${f.lugar && LUG.has(f.lugar) ? `<a href="#" class="lk lug" data-lugar="${esc(f.lugar)}">${T(lugarNome(f.lugar))}</a>` : ''}${ds.map(d => `<a href="#" class="lk" data-doc="${esc(d.slug)}">Ver o papel</a>`).join('')}</div></li>`;
  }).join('');
  const docs = docsDe(pos);
  const corpo = `<div class="corpo">${nivelBox}
    ${p.alerta ? `<p class="alerta">${T(p.alerta)}</p>` : ''}
    ${htmlCaminho(pos)}
    ${bloco('História', paras(p.historia) + histDe(pos).map(h => `<p><a href="#" class="lk" data-hist="${esc(h.slug)}">Ler a história inteira: ${T(h.titulo)}</a></p>`).join(''))}
    ${nasc || outros ? `<dl class="fam curtas">${nasc}${outros}</dl>` : ''}
    ${bloco('Fatos por data', fatos ? `<ol class="fatos">${fatos}</ol>` : '')}
    ${htmlFamilia(pos)}
    ${bloco('Documentos', docs.map(miniDoc).join(''), 'docs')}
    ${bloco('Dúvidas', (p.duvidas || []).length ? `<ul>${p.duvidas.map(x => `<li>${T(x)}</li>`).join('')}</ul>` : '')}
    <p class="ficha">${p.id ? `<a href="https://www.familysearch.org/pt/tree/person/details/${encodeURIComponent(p.id)}" target="_blank" rel="noopener noreferrer">Abrir a ficha no FamilySearch</a>` : 'Sem ficha do FamilySearch anotada.'}</p></div>`;
  return cab + atalhosP(corpo) + corpo;
}

function abrePainel(html, pos) {
  painel.setAttribute('aria-label', pos ? 'Pessoa' : 'Lugar');
  const abria = painel.hidden;
  if (abria) voltaFoco = document.activeElement;
  painel.innerHTML = `<div class="ptopo"><button type="button" class="pnome" data-alto tabindex="-1" title="Voltar ao começo da ficha"></button><button type="button" class="fecha" data-fecha>Fechar</button></div><div class="rolo">${html}</div>`;
  painel.hidden = false; document.body.classList.add('com-painel');
  const rolo = $('.rolo', painel); rolo.scrollTop = 0; painel.classList.remove('rolou');
  // rolou para baixo do nome: ele passa para o alto da folha, e o botão Fechar deixa de tapar o texto
  rolo.addEventListener('scroll', () => { const h = $('h2', rolo); if (!h) return; painel.classList.toggle('rolou', rolo.scrollTop > 12); const some = h.getBoundingClientRect().bottom < rolo.getBoundingClientRect().top + 40; $('.pnome', painel).textContent = some ? h.textContent : ''; }, { passive: true });
  requestAnimationFrame(() => $('h2', painel)?.focus({ preventScroll: true }));
}
function abrePessoa(pos, { traga = true, perto = false } = {}) {
  if (!PES.has(pos) || FORA.has(pos)) return;
  estado.sel = pos; estado.irm = null; abrePainel(htmlPessoa(pos), pos);
  if (estado.aba === 'arvore') {
    const v = atual(); let muda = false;
    if (ePista(pos) && !estado.pistas) { estado.pistas = true; botoes(); muda = true; }
    if (v.mostra(pos)) muda = true;
    if (muda) { v.desenha('muda'); botoes(); v.cabe(0); setTimeout(() => traz(v, pos, perto), 30); }
    else { acende(v, 0); if (traga) traz(v, pos, perto); }
  }
}
function abreFalta(pos, dois) {
  const f = pos >> 1, p = PES.get(f), t = dois ? `Os pais de ${nome(f)}` : `${pos % 2 ? 'A mãe' : 'O pai'} de ${nome(f)}`;
  estado.sel = f; estado.irm = null;
  abrePainel(`<header class="pcab t${ramo(f)}"><h2 tabindex="-1">${T(t)}</h2><p class="par">Falta descobrir.</p></header><div class="corpo">
    <div class="nivel">${amostra('falta')}<div><h3>Ninguém sabe ainda</h3><p>Nenhum papel que lemos até agora resolve isso.${[2 * f, 2 * f + 1].some(q => PES.has(q) && ePista(q)) && !estado.pistas ? ' Mas há uma pista: ligue “Mostrar pistas” para ver.' : ''}</p></div></div>
    ${bloco('O que se anotou', (p.duvidas || []).length ? `<ul>${p.duvidas.map(x => `<li>${T(x)}</li>`).join('')}</ul>` : '')}
    ${bloco('De onde partir', chipPessoa(f))}</div>`, f);
  acende(atual(), 0); traz(atual(), f, false);
}
function fechaPainel() {
  if (painel.hidden) return;
  const dentro = painel.contains(document.activeElement);
  painel.hidden = true; document.body.classList.remove('com-painel'); $('.rolo', painel).replaceChildren();
  const s = estado.sel; estado.sel = null; estado.irm = null;
  if (estado.aba === 'arvore') { const v = atual(); acende(v, 0); if (!v.vista.tocado) v.cabe(); if (s && (dentro || document.activeElement === document.body)) { const e = $(`.cel[data-pos="${s}"]`, v.svg); if (e) e.focus({ preventScroll: true }); } }
  else voltaFoco?.isConnected && voltaFoco.focus({ preventScroll: true });
}

painel.addEventListener('click', e => {
  const b = e.target.closest('[data-secao],[data-alto]'); if (!b) return;
  const rolo = $('.rolo', painel), s = b.dataset.secao && $$('.bl', rolo).find(x => $('h3', x).textContent === b.dataset.secao);
  rolo.scrollTo({ top: s ? s.offsetTop - 62 : 0, behavior: calmo() ? 'auto' : 'smooth' });
});

/* Documento aberto */
const visor = $('#visor');
let vfoto = null, filaDocs = [];
const LIDO = { foto: 'Lemos a foto do original.', resumo: 'Só lemos o resumo do site. A foto está bloqueada ou não foi aberta.', transcricao: 'Só lemos a transcrição do site.', jornal: 'Recorte de jornal da época.' };
const TIPOS = { batismo: 'Batismo', jornal: 'Jornal', casamento: 'Casamento', 'óbito': 'Óbito', nascimento: 'Nascimento', 'inventário': 'Inventário', 'relatório': 'Relatório do governo', carta: 'Carta', foto: 'Fotografia', passaporte: 'Passaporte', 'imigração': 'Lista de chegada', testamento: 'Testamento', 'catálogo': 'Catálogo de arquivo', livro: 'Livro de terras', escritura: 'Escritura', 'certidão': 'Certidão', processo: 'Processo', ata: 'Ata' };
const tipoNome = t => TIPOS[t] || maiuscula(String(t || 'papel'));

function abreDoc(slug, fila) {
  const d = DOCS.get(slug); if (!d) return;
  if (fila) filaDocs = fila; else if (!visor.open || !filaDocs.includes(slug)) filaDocs = ordemDocs().map(x => x.slug);
  const i = filaDocs.indexOf(slug), src = foto(d);
  const papeis = (d.papeis || []).filter(x => x.nome || (PES.has(x.pos) && !FORA.has(x.pos)));
  const trans = d.transcricao ? `<section class="trans"><h3>O que está escrito</h3><div class="pautado">${T(d.transcricao).split(/\n+/).map(x => `<p>${x}</p>`).join('')}</div></section>` : '';
  visor.innerHTML = `<div class="vcab"><div><h2 tabindex="-1">${T(d.titulo)}</h2><p>${T([tipoNome(d.tipo), dataBonita(d.data), lugarNome(d.lugar)].filter(Boolean).join(', '))}</p></div>
      <div class="vbt"><button type="button" data-vai="-1" ${i > 0 ? '' : 'disabled'}>Anterior</button><button type="button" data-vai="1" ${i < filaDocs.length - 1 ? '' : 'disabled'}>Próximo</button><button type="button" data-vfecha>Fechar</button></div></div>
    <div class="vcorpo${src ? '' : ' semf'}${trans ? '' : ' semt'}">
      ${src ? `<div class="vfoto"><div class="palco" id="palcoFoto"><img id="imgFoto" src="${src}" alt="Foto do papel: ${T(d.titulo)}" draggable="false"></div><div class="zoomF" role="group" aria-label="Zoom da foto"><button type="button" data-z="-1" aria-label="Diminuir">&minus;</button><button type="button" data-z="1" aria-label="Aumentar">+</button><button type="button" data-z="0">Tudo</button></div></div>` : ''}
      <div class="vtexto">${trans}
        <section class="expl"><h3>O que quer dizer</h3>${d.explicacao ? T(d.explicacao).split(/\n+/).map(x => `<p>${x}</p>`).join('') : '<p>Sem explicação ainda.</p>'}
        ${papeis.length ? `<h3>Quem é quem</h3><ul class="papeis">${papeis.map(x => `<li>${x.pos ? chipPessoa(x.pos) : `<span class="pessoa solta">${T(x.nome)}</span>`}<span class="qual">${T(x.papel)}</span></li>`).join('')}</ul>` : ''}
        <p class="fonte">${esc(LIDO[d.lido] || '')}${src ? '' : ' Não temos a imagem aqui.'}${d.link ? ` <a href="${esc(d.link)}" target="_blank" rel="noopener noreferrer">Abrir o original na internet</a>` : ''}</p></section></div></div>`;
  if (!visor.open) visor.showModal();
  $('h2', visor).focus({ preventScroll: true });
  vfoto = null;
  if (src) {
    const img = $('#imgFoto'), pal = $('#palcoFoto');
    const arma = () => {
      // tira comprida (quase todo registro): a foto vai em cima, na largura toda, e os textos lado a lado embaixo
      const corpo = $('.vcorpo', visor), prop = img.naturalWidth / img.naturalHeight, tira = prop >= 1.9;
      corpo.classList.toggle('deitada', tira);
      if (tira) corpo.style.setProperty('--alt', Math.round(celular() ? innerHeight * .3 : Math.min(corpo.clientHeight * .56, (corpo.clientWidth - 36) / prop + 36, img.naturalHeight * 2 + 36)) + 'px');
      vfoto = new Vista(pal, (x, y, k) => { img.style.transform = `translate(${x}px,${y}px) scale(${k})`; }, { min: .05, max: 8 });
      vfoto.caixa = { x0: 0, y0: 0, x1: img.naturalWidth, y1: img.naturalHeight }; vfoto.margem = { t: 18, r: 18, b: 18, l: 18 }; vfoto.kCabe = 2.2;
      const a = vfoto.alvo(vfoto.caixa, vfoto.margem, 2.2), { w, h } = vfoto.tamanho();
      // papel muito comprido abre na largura, no começo do texto
      const kl = Math.min(2.2, (w - 36) / img.naturalWidth);
      if (tira && celular()) { vfoto.vai(12, 18, Math.min(1.2, (h - 36) / img.naturalHeight), 0); vfoto.tocado = true; }
      else if (a.k < kl * .45) { vfoto.vai(18, 18, kl, 0); vfoto.tocado = true; } else vfoto.cabe(0);
    };
    img.complete && img.naturalWidth ? arma() : img.addEventListener('load', arma, { once: true });
  }
}
visor.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.vfecha !== undefined) visor.close();
  else if (b.dataset.vai) { const i = filaDocs.indexOf(filaDocs.find(s => DOCS.get(s) && visor.dataset.slug === s)) + +b.dataset.vai; if (filaDocs[i]) vaiDoc(filaDocs[i]); }
  else if (b.dataset.z !== undefined && vfoto) +b.dataset.z ? (vfoto.tocado = true, vfoto.zoom(+b.dataset.z > 0 ? 1.5 : 1 / 1.5)) : vfoto.cabe();
});
const vaiDoc = (slug, fila) => { visor.dataset.slug = slug; abreDoc(slug, fila); };
visor.addEventListener('close', () => { if (visor.open) return; visor.replaceChildren(); vfoto = null; });
visor.addEventListener('keydown', e => {
  if (e.target.closest('input')) return;
  const d = e.key === 'ArrowRight' ? '1' : e.key === 'ArrowLeft' ? '-1' : ''; if (d) { e.preventDefault(); $(`[data-vai="${d}"]:not(:disabled)`, visor)?.click(); }
});
