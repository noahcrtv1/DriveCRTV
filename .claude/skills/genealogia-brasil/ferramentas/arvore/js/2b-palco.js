/* O que os quatro jeitos de ver têm em comum: mouse, toque, teclado, acender o caminho e trazer a pessoa para a tela. */
const rotuloFala = pos => [nome(pos), pos > 1 ? grau(pos) : '', anos(PES.get(pos)), pos > 1 && !VIVOS.has(pos) ? NIVEIS[nivel(pos)].rot : ''].filter(Boolean).join(', ');

/* Mouse, toque e teclado dos jeitos desenhados em SVG (leque e árvore) */
function ligaPalco(v) {
  const s = v.svg;
  const cela = e => e.target.closest && e.target.closest('[data-pos]');
  s.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch' || v.vista.arrastou) return;
    const irm = e.target.closest?.('[data-irm]'), xi = irm && doIrm(irm.dataset.irm);
    if (xi) { v.apaga(); mostraDica(htmlDicaIrm(xi), e.clientX, e.clientY); v.dicaIrm = true; return; }
    if (v.dicaIrm) { v.dicaIrm = false; escondeDica(); }
    const c = cela(e), pos = c ? +c.dataset.pos : 0, info = pos && v.C.get(pos);
    if (!info || info.tipo === 'vazia') { v.apaga(); return; }
    if (v.sobre !== pos) { v.sobre = pos; acende(v, info.tipo === 'falta' ? pos >> 1 : pos); }
    mostraDica(htmlDica({ ...info, dois: c.dataset.dois }), e.clientX, e.clientY);
  });
  v.apaga = () => { if (!v.sobre) return; v.sobre = 0; escondeDica(); acende(v, 0); };
  s.addEventListener('pointerleave', () => { v.apaga(); if (v.dicaIrm) { v.dicaIrm = false; escondeDica(); } });
  s.addEventListener('click', e => {
    const seta = e.target.closest('[data-seta]');
    if (seta) { v.alterna(+seta.dataset.seta); return; }
    const pil = e.target.closest('[data-pilula]'); if (pil) { alternaIrm(+pil.dataset.pilula); return; }
    const irm = e.target.closest('[data-irm]'); if (irm) { e.stopPropagation(); escondeDica(); abreIrmao(irm.dataset.irm); return; }
    const c = cela(e); if (!c) return;
    const pos = +c.dataset.pos, info = v.C.get(pos);
    if (info.tipo === 'vazia') return;
    escondeDica();
    if (info.tipo === 'falta') abreFalta(pos, !!c.dataset.dois); else abrePessoa(pos);
  });
  s.addEventListener('keydown', e => {
    const c = cela(e); if (!c) return;
    const pos = +c.dataset.pos; let q = 0;
    if (e.key === 'ArrowUp') q = [2 * pos, 2 * pos + 1].find(x => v.C.get(x)?.tipo === 'pessoa');
    else if (e.key === 'ArrowDown') q = pos >> 1;
    else if (e.key === 'ArrowLeft') q = v.vizinho(pos, -1);
    else if (e.key === 'ArrowRight') q = v.vizinho(pos, 1);
    else if (e.key === 'Enter') { e.preventDefault(); abrePessoa(pos); return; }
    else if (e.key === ' ') { e.preventDefault(); if (v.alterna) v.alterna(pos); else abrePessoa(pos); return; }
    else return;
    e.preventDefault(); if (q) focaCasa(v, q);
  });
  s.addEventListener('focusin', e => { const c = cela(e); if (c && c.matches(':focus-visible')) { acende(v, +c.dataset.pos); } });
  s.addEventListener('focusout', () => { if (!v.sobre) acende(v, 0); });
}
function focaCasa(v, pos) {
  const e = $(`.cel[data-pos="${pos}"]`, v.svg); if (!e) return;
  $$('.cel[tabindex="0"]', v.svg).forEach(x => x.setAttribute('tabindex', -1));
  e.setAttribute('tabindex', 0); e.focus({ preventScroll: true }); traz(v, pos, false);
}
/* Acende o caminho até a pessoa da posição 1 e apaga o resto um pouco */
function acende(v, pos) {
  if (v.acende) { v.acende(pos || estado.sel || 0); return; }
  v.svg.classList.toggle('foco', !!pos);
  $$('.aceso', v.svg).forEach(e => e.classList.remove('aceso'));
  if (pos) for (const q of [...caminho(pos), 1]) $$(`[data-pos="${q}"], [data-rot="${q}"], [data-fio="${q}"]${q > 1 ? `, [data-tronco="${q >> 1}"]` : ''}`, v.svg).forEach(e => e.classList.add('aceso'));
  v.marcaCaminho(pos || estado.sel);
}
/* Leva a vista até a pessoa, se ela estiver fora do pedaço livre da tela */
function traz(v, pos, perto) {
  if (v.traz) { v.traz(pos, perto); return; }
  const o = v.onde(pos); if (!o) return;
  const V = v.vista, { w, h } = V.tamanho(), livre = areaLivre(w, h);
  let k = V.k; if (perto) k = Math.max(k, Math.min(o.minK, 1.6));
  const px = V.x + o.x * V.k, py = V.y + o.y * V.k, f = 50;
  if (k === V.k && px > livre.l + f && px < livre.r - f && py > livre.t + f && py < livre.b - f * .6) return;
  const cx = (livre.l + livre.r) / 2, cy = (livre.t + livre.b) / 2;
  if (k !== V.k) { V.vai(cx - o.x * k, cy - o.y * k, k); return; }
  // só o quanto precisa
  const nx = Math.max(livre.l + f * 1.6, Math.min(livre.r - f * 1.6, px)), ny = Math.max(livre.t + f * 1.4, Math.min(livre.b - f * 1.2, py));
  V.vai(V.x + nx - px, V.y + ny - py, k);
}
function areaLivre(w, h) {
  const p = $('#painel'), aberto = !p.hidden;
  if (celular()) return { l: 0, r: w, t: 0, b: aberto ? Math.max(120, h - p.offsetHeight) : h };
  return { l: 0, r: aberto ? w - p.offsetWidth : w, t: 0, b: h };
}
