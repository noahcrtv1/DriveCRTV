/* Irmãos e outros casamentos.
   Cada casal tem a própria linha de filhos: ela sai do meio do casal e desce para os filhos daquele casal.
   Filho de um só dos pais desce de baixo do cartão dele. Filho de outro casamento desce do meio do outro casamento. */
const IL = 86, IH = 42, IC = 8, IVAO = 16, GVAO = 18;

const nomeIrm = x => estado.esconder && x.vivo ? ESCONDIDO : aspas(x.nome);
const anosIrm = x => x.vivo ? (x.sexo === 'F' ? 'viva' : 'vivo') : x.anos || '';
const irmaosDe = pos => VIVOS.has(pos) ? [] : (PES.get(pos)?.irmaos || []).map((x, i) => ({ ...x, i, pos })).filter(x => x.nivel !== 'pista' || estado.pistas);
/* Irmão só aparece com os pais à mostra: a linha sai do casal */
const irmAberto = pos => estado.irmaos !== estado.irmX.has(pos) && !estado.fechados.has(pos);
/* Pares: outras pessoas com quem o antepassado teve filhos. A chave é "12:p0". O irmão com `par` igual ao nome desce dessa pessoa. */
const paresDe = pos => VIVOS.has(pos) ? [] : (PES.get(pos)?.pares || []).map((x, i) => ({ ...x, i: 'p' + i, pos, epar: true })).filter(x => x.nivel !== 'pista' || estado.pistas);
const doIrm = k => { const [p, i = ''] = String(k).split(':'); return (i[0] === 'p' ? paresDe(+p) : irmaosDe(+p)).find(x => String(x.i) === i); };
const filhosPar = x => irmaosDe(x.pos >> 1).filter(y => y.par === x.nome);
function relIrm(x, plural) {
  let s = x.rel || (x.sexo === 'F' ? 'irmã' : 'irmão');
  if (x.lado) s += x.lado === 'pai' ? ' por parte de pai' : ' por parte de mãe';
  if (x.nivel === 'provavel') s += ', provável'; else if (x.nivel === 'familia' && !x.rel) s += ', segundo a família'; else if (x.nivel === 'pista') s += ', só possível';
  return s;
}
const tioDe = x => { const g = ger(x.pos), t = x.sexo === 'F' ? 'tia' : 'tio'; return g < 3 ? t : t + '-' + (GRAU[g - 1] || ['', ''])[x.sexo === 'F' ? 1 : 0]; };

/* De que lado do casal a pessoa fica: -1 esquerda, 1 direita. O homem fica à esquerda, menos quando é ele (ou ela) que
   tem outro casamento e os filhos estão do outro lado: aí o casal troca de lugar, para as linhas não se cruzarem. */
const memoLado = new Map([[1, 1]]);
const temMeio = (pos, l) => !VIVOS.has(pos) && (PES.get(pos)?.irmaos || []).some(x => x.lado === l);
function ladoDe(pos) {
  if (!memoLado.has(pos)) {
    const f = pos >> 1, s = ladoDe(f), troca = temMeio(f, s > 0 ? 'pai' : 'mae');
    memoLado.set(pos, (pos % 2 === 1) !== troca ? 1 : -1);
  }
  return memoLado.get(pos);
}

/* Os filhos em grupos, um por casal: primeiro os do mesmo pai e da mesma mãe, depois os de um só, depois os de cada par */
function gruposIrm(pos) {
  const l = irmaosDe(pos); if (!l.length || !irmAberto(pos) || arvore.C.get(pos)?.tipo !== 'pessoa') return [];
  if (!arvore.temPais(pos)) return [{ tipo: 'casal', filhos: l }];
  const g = [{ tipo: 'casal', filhos: l.filter(x => !x.lado) }], s = ladoDe(pos);
  for (const dono of [2 * pos, 2 * pos + 1].sort((a, b) => s * (ladoDe(b) - ladoDe(a)))) {
    const meus = l.filter(x => x.lado === (dono % 2 ? 'mae' : 'pai')), ps = paresDe(dono);
    g.push({ tipo: 'so', dono, filhos: meus.filter(x => !ps.some(p => p.nome === x.par)) });
    ps.forEach((p, k) => g.push({ tipo: 'par', dono, k, p, filhos: meus.filter(x => x.par === p.nome) }));
  }
  return g.filter(x => x.filhos.length).map(x => ({ ...x, chave: x.tipo === 'casal' ? 'casal' : x.tipo + x.dono + (x.k ?? '') }));
}
/* Onde fica cada irmão, medido a partir do meio da pessoa. Sempre para o lado de fora do casal. */
function lugaresIrm(pos, w) {
  const gs = gruposIrm(pos); if (!gs.length) return null;
  const d = ladoDe(pos), r = []; let c = w / 2 + (lugaresPar(pos, w)?.W || 0) + IVAO; const c0 = c;
  for (const g of gs) {
    const l = d < 0 ? [...g.filhos].reverse() : g.filhos; g.xs = [];
    for (const x of l) {
      const n = x.filhos?.length || 0, perto = n && arvore.aperto.has(`${pos}:${x.i}`), L = perto ? Math.max(IL + 30, n * (IL + 4) - 4) : IL;
      g.xs.push(d * (c + L / 2)); r.push({ x, g, cx: d * (c + L / 2), y: -CY, h: perto ? IH + 4 : CY, w: L, perto }); c += L + IC;
    }
    c += GVAO - IC;
  }
  return { d, W: c - GVAO - c0 + IVAO, r, gs };
}
/* Os pares ficam do lado de fora do casal e aparecem junto com os irmãos do filho */
function lugaresPar(pos, w) {
  const l = paresDe(pos); if (!l.length || !irmAberto(pos >> 1) || arvore.C.get(pos)?.tipo !== 'pessoa') return null;
  const d = ladoDe(pos);
  return { d, W: l.length * (CX + VAO), r: l.map((x, n) => { const cx = d * (w / 2 + (n + 1) * VAO + n * CX + CX / 2); return { x, cx, mx: cx - d * (CX + VAO) / 2, y: -CY, h: CY, w: CX }; }) };
}
const largLado = (pos, w) => (lugaresIrm(pos, w)?.W || 0) + (lugaresPar(pos, w)?.W || 0);
const achaLugar = (k, w) => { const p = +String(k).split(':')[0]; return [...(lugaresIrm(p, w)?.r || []), ...(lugaresPar(p, w)?.r || [])].find(r => `${p}:${r.x.i}` === k); };
/* Meio da fila dos filhos do casal: é em cima dele que o casal quer ficar */
const centroFilhos = (pos, w) => { const g = lugaresIrm(pos, w)?.gs[0]; return g?.tipo === 'casal' ? g.xs[g.xs.length - 1] / 2 : 0; };

function textoCaixa(nm, an, w, h, teto) {
  let q, f = teto, n = 1;
  acha: for (; f >= 6.5; f -= .5) for (n = 1; n <= 5; n++) { q = quebra(nm, n); if (q && q.w * f <= w - 8 && n * f * LH + (an ? f * .95 : 0) <= h - 6) break acha; }
  q = q || quebra(nm, 1);
  const la = !an ? [] : largura(an, false) * f * .86 > w - 6 ? quebraAnos(an) : [an], fa = la.length ? Math.min(f * .86, ...la.map(s => (w - 6) / largura(s, false))) : 0;
  const H = q.l.length * f * LH + la.length * fa * 1.15, t = S('g', { class: 'rotI' });
  q.l.forEach((s, i) => t.append(S('text', { x: 0, y: n2(h / 2 - H / 2 + i * f * LH + f * .86), 'font-size': f, 'text-anchor': 'middle' }, s)));
  la.forEach((s, i) => t.append(S('text', { x: 0, y: n2(h / 2 + H / 2 - fa * .2 - (la.length - 1 - i) * fa * 1.15), 'font-size': n2(fa), 'text-anchor': 'middle', class: 'an' }, s)));
  return t;
}
const quebraAnos = s => { const p = s.split(' '), k = Math.ceil(p.length / 2); return p.length < 3 ? [s] : [p.slice(0, k).join(' '), p.slice(k).join(' ')]; };
const caixaIrm = (x, cx, y, h, chave, cls = '', L = IL) => {
  const g = S('g', { class: `irm i-${x.nivel || 'certo'} ${cls}`, 'data-irm': chave, transform: `translate(${n2(cx)} ${y})` }, S('rect', { x: -L / 2 + .6, y: .6, width: L - 1.2, height: h - 1.2, rx: 3 }));
  g.append(textoCaixa(nomeIrm(x), anosIrm(x), L, h, h > IH + 8 ? 12 : 10.5)); return g;
};

/* Sobrinhos: descem para a linha de baixo quando há lugar. Se não há, ficam logo embaixo do pai ou da mãe, dentro da mesma linha. */
const largFilhos = n => n * (IL + IC) - IC;
function sobrinhosApertados(geo) {
  const novo = new Set(), postos = [];
  for (const [pos, z] of geo) for (const q of lugaresIrm(pos, z.w)?.r || []) {
    const n = q.x.filhos?.length || 0; if (!n || q.perto) continue;
    const m = largFilhos(n) / 2 + IC, a = z.x + q.cx - m, b = z.x + q.cx + m, g = ger(pos) - 1;
    const bate = [...geo].some(([p, y]) => ger(p) === g && b > y.x - y.w / 2 - (y.ie || 0) && a < y.x + y.w / 2 + (y.id || 0)) || postos.some(o => o.g === g && b > o.a && a < o.b);
    if (bate) novo.add(`${pos}:${q.x.i}`); else postos.push({ g, a, b });
  }
  return novo;
}

/* A altura de cada linha de filhos. Quando duas linhas do mesmo andar passam uma pela outra, a que desce no meio do caminho
   da outra fica mais alta: assim ela vira para o lado antes, e as duas não se cruzam. */
function alturas(geo, fam) {
  const andar = new Map(), r = new Map();
  for (const [n, f] of fam) {
    const z = geo.get(n), m = z && (geo.get(f.e).x + f.we / 2 + geo.get(f.d).x - f.wd / 2) / 2; if (!z) continue;
    const l = andar.get(ger(n)) || andar.set(ger(n), []).get(ger(n)), gs = lugaresIrm(n, z.w)?.gs || [];
    if (!gs.some(g => g.tipo === 'casal')) l.push({ k: n + '|casal', o: m, a: z.x, b: z.x });
    for (const g of gs) {
      const xs = g.xs.map(x => z.x + x); if (g.tipo === 'casal') xs.push(z.x);
      const q = g.dono && geo.get(g.dono), o = !q ? m : q.x + (g.tipo === 'par' ? lugaresPar(g.dono, q.w).r.find(y => y.x.i === g.p.i).mx : 0);
      l.push({ k: n + '|' + g.chave, o, a: Math.min(...xs), b: Math.max(...xs) });
    }
  }
  for (const l of andar.values()) {
    l.sort((p, q) => p.a - q.a); const acima = l.map(() => []), F = 8;
    l.forEach((p, i) => l.slice(i + 1).forEach((q, k) => { const j = i + 1 + k; if (p.b > q.o - F) acima[j].push(i); else if (p.o > q.a - F) acima[i].push(j); else if (p.o > q.o - F) acima[j].push(i); }));
    const v = l.map(() => 0);
    for (let n = 0; n < l.length; n++) acima.forEach((c, i) => { for (const j of c) v[i] = Math.max(v[i], Math.min(4, v[j] + 1)); });
    l.forEach((p, i) => r.set(p.k, v[i]));
  }
  return r;
}

/* Linhas finas de uma família: a barra dos filhos do casal e as dos outros casamentos. Cada uma é { cls, d(P) }. */
function linhasFamilia(pos, fam) {
  const w = arvore.geo.get(pos).w, L = lugaresIrm(pos, w), r = [], pistas = g => g.filhos.every(x => x.nivel === 'pista');
  const pente = (P, x0, y0, g) => { const z = P.get(pos), a = z.y - CY, y = a - arvore.altura(pos, g.chave), xs = g.xs.map(x => z.x + x); if (g.tipo === 'casal') xs.push(z.x); return `M${n2(x0)} ${n2(y0)}V${n2(y)}M${n2(Math.min(x0, ...xs))} ${n2(y)}H${n2(Math.max(x0, ...xs))}` + xs.map(x => `M${n2(x)} ${n2(y)}V${n2(a)}`).join(''); };
  for (const g of L?.gs || []) {
    const cls = pistas(g) || g.p?.nivel === 'pista' ? ' pista' : '';
    if (g.tipo === 'casal') r.push({ cls, d: P => { const z = P.get(pos), m = fam ? arvore.meio(pos, P) : { x: z.x, y: z.y - CY - BARRA }; return pente(P, m.x, m.y, g); } });
    else if (g.tipo === 'so') r.push({ cls, d: P => { const q = P.get(g.dono); return pente(P, q.x, q.y, g); } });
    else r.push({ cls, d: P => { const q = P.get(g.dono), l = lugaresPar(g.dono, arvore.geo.get(g.dono).w).r.find(y => y.x.i === g.p.i); return pente(P, q.x + l.mx, q.y - CY / 2, g); } });
  }
  if (fam) for (const dono of [fam.e, fam.d]) {
    const z = arvore.geo.get(dono), l = lugaresPar(dono, z.w); if (!l) continue;
    // o primeiro par se liga pelo lado; os outros, por cima do cartão que está no meio
    l.r.forEach((q, n) => r.push({ cls: ' uniao' + (q.x.nivel === 'provado' || q.x.nivel === 'certo' ? '' : ' pista'), d: P => {
      const p = P.get(dono), y = p.y - CY / 2, b = p.x + q.cx - l.d * CX / 2, a = p.x + l.d * z.w / 2;
      return n ? `M${n2(a - l.d * 12)} ${n2(p.y - CY)}V${n2(p.y - CY - 9)}H${n2(p.x + q.mx)}V${n2(y)}H${n2(b)}` : `M${n2(a)} ${n2(y)}H${n2(b)}`;
    } }));
  }
  return r;
}
/* Cartões que vão junto com a pessoa: os irmãos, os pares dela e o botão */
function desenhaIrm(pos, z) {
  const n = irmaosDe(pos).length, pr = lugaresPar(pos, z.w); if (!n && !pr) return null;
  const g = S('g', { class: `irmaos t${ramo(pos)}`, 'data-irmaos': pos }), L = lugaresIrm(pos, z.w), d = ladoDe(pos);
  for (const q of pr?.r || []) g.append(caixaIrm(q.x, q.cx, q.y, q.h, `${pos}:${q.x.i}`, 'par', CX));
  if (!n) return g;
  for (const q of L?.r || []) {
    const k = `${pos}:${q.x.i}`, f = q.x.filhos || []; g.append(caixaIrm(q.x, q.cx, q.y, q.h, k, '', q.w)); if (!f.length) continue;
    const l = q.perto ? (q.w - (f.length - 1) * 4) / f.length : IL, passo = l + (q.perto ? 4 : IC), y0 = q.perto ? -CY + q.h : 0, y1 = q.perto ? y0 + 6 : SOBE, ym = q.perto ? y0 + 3 : SOBE - BARRA;
    const xs = f.map((_, i) => q.cx + (i - (f.length - 1) / 2) * passo);
    g.append(S('path', { class: 'trave', d: `M${n2(q.cx)} ${y0}V${ym}M${n2(Math.min(q.cx, ...xs))} ${ym}H${n2(Math.max(q.cx, ...xs))}` + xs.map(x => `M${n2(x)} ${ym}V${y1}`).join('') }));
    f.forEach((x, i) => g.append(caixaIrm(x, xs[i], y1, q.perto ? -y1 : CY, k, 'filho', l)));
  }
  const p = S('g', { class: 'pilula', 'data-pilula': pos }, S('title', {}, `${L ? 'Fechar' : 'Mostrar'} os irmãos de ${nome(pos)}`));
  if (L) {
    const g0 = L.gs[0]; let bx = d * (z.w / 2 + IVAO / 2);
    if (g0.tipo !== 'casal') { const q = arvore.geo.get(g0.dono), m = q.x - z.x + (g0.tipo === 'par' ? lugaresPar(g0.dono, q.w).r.find(y => y.x.i === g0.p.i).mx : 0); bx = (m + g0.xs[0]) / 2; }
    p.setAttribute('transform', `translate(${n2(bx)} ${-CY - arvore.altura(pos, g0.chave)})`); p.append(S('circle', { class: 'alvo', r: 15 }), S('circle', { class: 'fundo', r: 7.5 }), S('path', { class: 'menos', d: 'M-3.6 0h7.2' }));
  } else {
    const tx = n === 1 ? `+1 ${irmaosDe(pos)[0].sexo === 'F' ? 'irmã' : 'irmão'}` : `+${n} irmãos`, f = 10.5, w = largura(tx, true) * f + 14;
    p.setAttribute('transform', `translate(${n2(d * Math.max(8 + w / 2, z.w / 2 - w / 2 + 6))} 12)`);
    p.append(S('rect', { class: 'alvo', x: -w / 2 - 5, y: -14, width: w + 10, height: 28 }), S('rect', { class: 'fundo', x: n2(-w / 2), y: -8.5, width: n2(w), height: 17, rx: 8.5 }), S('text', { x: 0, y: 3.6, 'text-anchor': 'middle', 'font-size': f }, tx));
  }
  g.append(p); return g;
}

function mostraIrm(pos) { // devolve se precisou mudar alguma coisa
  if (irmAberto(pos)) return false;
  estado.fechados.delete(pos);
  if (!irmAberto(pos) && !estado.irmX.delete(pos)) estado.irmX.add(pos);
  return true;
}
function alternaIrm(pos) {
  if (!mostraIrm(pos) && !estado.irmX.delete(pos)) estado.irmX.add(pos);
  arvore.desenha('muda', pos); avisa(`Irmãos de ${nome(pos)} ${irmAberto(pos) ? 'abertos' : 'fechados'}`);
}
function htmlDicaIrm(x) { return x.epar ? `<b>${esc(nomeIrm(x))}</b><span>${T(`Teve filhos com ${nome(x.pos)}${x.nivel === 'provado' ? '' : ', ' + NIVEIS[x.nivel].rot.toLowerCase()}`)}</span>` : `<b>${esc(nomeIrm(x))}</b><span>${T(maiuscula(relIrm(x)))} de ${T(nome(x.pos))}${anosIrm(x) ? ', ' + esc(anosIrm(x)) : ''}</span>`; }

const botaoIrm = (x, sub = '') => `<p class="parente"><button type="button" class="lk" data-irm="${x.pos}:${x.i}">${esc(nomeIrm(x))}</button>${sub ? `<small>${sub}</small>` : ''}</p>`;
const listaIrm = pos => irmaosDe(pos).map(x => botaoIrm(x, T([x.lado || x.nivel !== 'certo' || x.rel ? maiuscula(relIrm(x)) : '', anosIrm(x)].filter(Boolean).join('. ')))).join('');
/* Irmãos do filho desta pessoa: também são filhos dela */
const filhosVivos = pos => pos < 2 ? [] : irmaosDe(pos >> 1).filter(x => x.vivo && (!x.lado || (x.lado === 'mae') === !!(pos % 2)));

function htmlPar(x) {
  const N = NIVEIS[x.nivel], fs = filhosPar(x), lin = [['Teve filhos com', chipPessoa(x.pos)]];
  if (fs.length) lin.push([fs.length > 1 ? 'Filhos' : fs[0].sexo === 'F' ? 'Filha' : 'Filho', fs.map(y => botaoIrm(y, esc(anosIrm(y)))).join('')]);
  for (const y of x.irmaos || []) lin.push([maiuscula(y.rel || 'irmão'), `<p class="parente">${T(y.nome)}${y.nota ? `<small>${T(maiuscula(y.nota))}</small>` : ''}</p>`]);
  if (x.outros_nomes?.length) lin.push(['Também aparece como', x.outros_nomes.map(T).join('<br>')]);
  const ds = (x.docs || []).map(k => DOCS.get(k)).filter(Boolean), hs = HIST.filter(h => (x.hist || []).includes(h.slug));
  return `<header class="pcab t${ramo(x.pos)}"><h2 tabindex="-1">${esc(nomeIrm(x))}</h2>${x.anos ? `<p class="anosP">${T(maiuscula(x.anos))}</p>` : ''}
    <p class="par">${T(`Teve filhos com ${nome(x.pos)}`)}. Não é antepassado direto.</p></header><div class="corpo">
    <div class="nivel">${amostra(x.nivel, ramo(x.pos))}<div><h3>${N.rot}</h3><p>${T(x.por_que || N.diz)}</p>${x.contra ? `<h4>O que pesa contra</h4><p>${T(x.contra)}</p>` : ''}${x.por_que_nao ? `<h4>${T(`Por que não está como ${x.sexo === 'F' ? 'mãe' : 'pai'} de ${nome(x.pos >> 1)}`)}</h4><p>${T(x.por_que_nao)}</p>` : ''}${x.falta ? `<h4>O que falta</h4><p>${T(x.falta)}</p>` : ''}</div></div>
    ${bloco('História', paras(x.historia) + hs.map(h => `<p><a href="#" class="lk" data-hist="${esc(h.slug)}">Ler a história inteira: ${T(h.titulo)}</a></p>`).join(''))}
    ${bloco('Família', `<dl class="fam">${lin.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`)}
    ${bloco('Documentos', ds.map(miniDoc).join(''), 'docs')}
    ${bloco('Dúvidas', x.duvidas?.length ? `<ul>${x.duvidas.map(y => `<li>${T(y)}</li>`).join('')}</ul>` : '')}
    <p class="ficha">${x.id ? `<a href="https://www.familysearch.org/pt/tree/person/details/${encodeURIComponent(x.id)}" target="_blank" rel="noopener noreferrer">Abrir a ficha no FamilySearch</a>` : 'Sem ficha do FamilySearch anotada.'}</p></div>`;
}
function htmlIrmao(x) {
  if (x.epar) return htmlPar(x);
  const p = PES.get(x.pos), usa = q => PES.has(q) && !FORA.has(q) && (estado.pistas || !ePista(q)), lin = [];
  const par = x.par && [2 * x.pos, 2 * x.pos + 1].flatMap(paresDe).find(p => p.nome === x.par);
  if (par) lin.push([par.sexo === 'F' ? 'Mãe' : 'Pai', botaoIrm(par, par.nivel === 'provado' ? '' : NIVEIS[par.nivel].rot)]);
  if (x.lado !== 'mae' && usa(2 * x.pos)) lin.push(['Pai', chipPessoa(2 * x.pos)]);
  if (x.lado !== 'pai' && usa(2 * x.pos + 1)) lin.push(['Mãe', chipPessoa(2 * x.pos + 1)]);
  lin.push([maiuscula(x.rel || (x.sexo === 'F' ? 'irmã' : 'irmão')) + ' de', chipPessoa(x.pos)]);
  const ou = irmaosDe(x.pos).filter(y => y.i !== x.i);
  if (ou.length) lin.push([ou.length > 1 ? 'Outros irmãos' : ou[0].sexo === 'F' ? 'Outra irmã' : 'Outro irmão', ou.map(y => botaoIrm(y, esc(anosIrm(y)))).join('')]);
  if (x.filhos?.length) lin.push([x.filhos.length > 1 ? 'Filhos' : x.filhos[0].sexo === 'F' ? 'Filha' : 'Filho', x.filhos.map(f => `<p class="parente">${esc(nomeIrm(f))}</p>`).join('')]);
  const N = NIVEIS[x.nivel], dito = { provavel: 'Encaixa e nada desmente, mas falta um registro que diga com todas as letras.', familia: 'A família conta. Falta achar um papel.', pista: N.diz }[x.nivel];
  return `<header class="pcab t${ramo(x.pos)}"><h2 tabindex="-1">${esc(nomeIrm(x))}</h2>${anosIrm(x) ? `<p class="anosP">${esc(maiuscula(anosIrm(x)))}</p>` : ''}
    <p class="par">${T(maiuscula(relIrm({ ...x, nivel: null })))} de ${T(nome(x.pos))}. ${T(maiuscula(tioDe(x)) + daRaiz())}.</p></header><div class="corpo">
    ${x.vivo ? '<p class="nota">De quem está vivo a página só mostra o nome.</p>' : ''}
    ${dito ? `<div class="nivel">${amostra(x.nivel, ramo(x.pos))}<div><h3>${N.rot}</h3><p>${T(dito)}</p></div></div>` : ''}
    ${x.nota && !x.vivo ? bloco('O que se sabe', `<p>${T(maiuscula(x.nota.replace(/\.$/, '')))}.</p>`) : ''}
    ${bloco('Família', `<dl class="fam">${lin.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`)}</div>`;
}
function abreIrmao(k) {
  const x = doIrm(k); if (!x) return;
  estado.sel = x.pos; estado.irm = k; abrePainel(htmlIrmao(x), x.pos);
  if (estado.aba !== 'arvore') return;
  if (estado.modo !== 'arvore') { acende(atual(), 0); traz(atual(), x.pos, false); return; }
  let muda = arvore.mostra(x.pos);
  const dono = x.epar ? x.pos >> 1 : x.pos;
  if (mostraIrm(dono)) muda = true;
  if (muda) { arvore.desenha('muda', x.pos); setTimeout(() => traz(arvore, k, true), 420); } else { acende(arvore, 0); traz(arvore, k, false); }
}
