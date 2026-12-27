/* Arrastar, zoom com roda, com dois dedos e com botões. Serve para o leque, a árvore e as fotos. */
class Vista {
  constructor(palco, aplica, { min = .05, max = 12, aoMudar } = {}) {
    Object.assign(this, { palco, aplica, min, max, aoMudar, x: 0, y: 0, k: 1, tocado: false, caixa: null, margem: null });
    this.dedos = new Map(); this.arrastou = false;
    palco.addEventListener('wheel', e => {
      e.preventDefault();
      const passo = e.deltaMode === 1 ? 18 : 1;
      const f = Math.exp(-Math.max(-60, Math.min(60, e.deltaY * passo)) * (e.ctrlKey ? .012 : .0032));
      const r = palco.getBoundingClientRect();
      this.tocado = true; this.zoom(f, e.clientX - r.left, e.clientY - r.top);
    }, { passive: false });
    palco.addEventListener('pointerdown', e => {
      if (e.button > 0) return;
      this.para(); this.dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.dedos.size === 1) { this.ini = { x: e.clientX, y: e.clientY }; this.arrastou = false; }
    });
    const move = e => {
      const d = this.dedos.get(e.pointerId); if (!d) return;
      const antes = [...this.dedos.values()].map(p => ({ ...p }));
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (this.dedos.size === 1 && !this.arrastou) {
        if (Math.hypot(e.clientX - this.ini.x, e.clientY - this.ini.y) < 5) return;
        this.arrastou = true; try { palco.setPointerCapture(e.pointerId); } catch { /* o ponteiro já saiu */ } palco.classList.add('arrastando'); escondeDica();
      }
      d.x = e.clientX; d.y = e.clientY; this.tocado = true;
      if (this.dedos.size >= 2) {
        this.arrastou = true;
        const agora = [...this.dedos.values()], r = palco.getBoundingClientRect();
        const c = a => [(a[0].x + a[1].x) / 2 - r.left, (a[0].y + a[1].y) / 2 - r.top], q = a => Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) || 1;
        const [ax, ay] = c(antes), [bx, by] = c(agora);
        this.x += bx - ax; this.y += by - ay; this.zoom(q(agora) / q(antes), bx, by);
      } else { this.x += dx; this.y += dy; this.poe(); }
    };
    const solta = e => { if (!this.dedos.delete(e.pointerId)) return; if (!this.dedos.size) { palco.classList.remove('arrastando'); setTimeout(() => { this.arrastou = false; }, 0); } };
    palco.addEventListener('pointermove', move);
    palco.addEventListener('pointerup', solta); palco.addEventListener('pointercancel', solta);
    addEventListener('pointerup', solta);
    // um arrasto não pode virar clique
    palco.addEventListener('click', e => { if (this.arrastou) { e.stopPropagation(); e.preventDefault(); } }, true);
  }
  tamanho() { return { w: this.palco.clientWidth || this.palco.getBoundingClientRect().width, h: this.palco.clientHeight || this.palco.getBoundingClientRect().height }; }
  poe() {
    const { w, h } = this.tamanho(), c = this.caixa;
    if (c && w) { // sempre sobra um pedaço à vista
      const f = 90;
      this.x = Math.min(w - f - c.x0 * this.k, Math.max(f - c.x1 * this.k, this.x));
      this.y = Math.min(h - f - c.y0 * this.k, Math.max(f - c.y1 * this.k, this.y));
    }
    this.aplica(this.x, this.y, this.k); this.aoMudar && this.aoMudar(this);
  }
  zoom(f, cx, cy) {
    const { w, h } = this.tamanho(); cx ??= w / 2; cy ??= h / 2;
    const k = Math.max(this.min, Math.min(this.max, this.k * f)), g = k / this.k;
    this.x = cx - (cx - this.x) * g; this.y = cy - (cy - this.y) * g; this.k = k; this.poe();
  }
  para() { if (this.raf) cancelAnimationFrame(this.raf); this.raf = 0; }
  vai(x, y, k, ms = 420) {
    this.para();
    if (calmo() || !ms) { this.x = x; this.y = y; this.k = k; this.poe(); return; }
    const a = { x: this.x, y: this.y, k: this.k }, t0 = performance.now(), { w, h } = this.tamanho();
    // o meio da tela anda em linha reta enquanto o tamanho muda
    const m0 = [(w / 2 - a.x) / a.k, (h / 2 - a.y) / a.k], m1 = [(w / 2 - x) / k, (h / 2 - y) / k];
    const q = t => {
      const p = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - p, 3), kk = a.k * Math.pow(k / a.k, e);
      const mx = m0[0] + (m1[0] - m0[0]) * e, my = m0[1] + (m1[1] - m0[1]) * e;
      this.k = kk; this.x = w / 2 - mx * kk; this.y = h / 2 - my * kk; this.poe();
      if (p < 1) this.raf = requestAnimationFrame(q); else { this.raf = 0; this.x = x; this.y = y; this.k = k; this.poe(); }
    };
    this.raf = requestAnimationFrame(q);
  }
  /* Cabe tudo dentro da caixa, com margens */
  alvo(c, m, kmax = 4) {
    const { w, h } = this.tamanho(), lw = Math.max(40, w - m.l - m.r), lh = Math.max(40, h - m.t - m.b);
    const k = Math.min(kmax, lw / (c.x1 - c.x0), lh / (c.y1 - c.y0));
    return { k, x: m.l + (lw - (c.x1 - c.x0) * k) / 2 - c.x0 * k, y: m.t + (lh - (c.y1 - c.y0) * k) / 2 - c.y0 * k };
  }
  cabe(ms) { const a = this.alvo(this.caixa, this.margem || { t: 20, r: 20, b: 20, l: 20 }, this.kCabe); this.tocado = false; this.vai(a.x, a.y, a.k, ms); }
}
