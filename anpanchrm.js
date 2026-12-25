(() => {
  const clamp = n => Math.max(0, Math.min(1, n));
  const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const mix = (a, b, t) => a + (b - a) * t;
  const fold = u => Math.sin(u * Math.PI * 9 + Math.sin(u * 7));

  function initBox(box) {
    if (!box || box.dataset.apBound) return;
    box.dataset.apBound = '1';

    const find = s => box.querySelector(s);
    const canvas = find('.cloth');
    const openBtn = find('.open');
    const postit = find('.postit');
    if (!canvas || !postit) return;

    const ctx = canvas.getContext('2d');
    const COLS = 48, ROWS = 28;
    let size = 0, start = null;

    const read = (name, fallback) => {
      const n = parseFloat(canvas.style.getPropertyValue(name));
      return Number.isFinite(n) ? n : fallback;
    };
    const dx = read('--x', 0) / 100, dy = read('--y', 0) / 100;
    const sw = read('--w', 100) / 100, sh = read('--h', 100) / 100;
    const hem = 0.05 + 0.77 * sh;
    const floor = read('--floor', 0) / 100;

    if (openBtn) {
      Object.assign(openBtn.style, {
        left: (0.5 + dx - 0.47 * sw) * 100 + '%',
        width: 94 * sw + '%',
        top: (dy - 0.06) * 100 + '%',
        height: (hem + 0.06) * 100 + '%'
      });
    }

    function resize() {
      size = canvas.clientWidth;
      if (!size || !ctx) return;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = canvas.height = size * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function point(u, v, p, time) {
      const t = ease(clamp(p * 1.25 - (1 - u) * 0.18 - 0.04 * Math.sin(u * Math.PI * 3)));
      const wave = Math.sin(Math.PI * t);
      const top = mix(0.05 - 0.11 * Math.sin(Math.PI * u), hem + 0.11 + floor + fold(u) * 0.015, t);
      const bottom = mix(hem + fold(u) * 0.018, hem + 0.19 + floor + fold(u) * 0.01, ease(clamp(p * 1.6)));
      const half = (0.36 + 0.11 * Math.sqrt(v) + 0.09 * t * v) * sw;
      const x = 0.5 + (u - 0.5) * 2 * half
        + fold(u) * 0.006 * v
        + Math.sin(v * 9 - p * 12 + u * 4) * 0.022 * wave
        + Math.sin(time + v * 3) * 0.002 * v;
      const y = mix(top, bottom, v) + Math.sin(v * Math.PI * 5 + u * 3 - p * 9) * 0.025 * wave * Math.sin(Math.PI * v);
      return [(x + dx + 0.2) * size / 1.4, (y + dy + 0.2) * size / 1.4];
    }

    function draw(now) {
      if (!ctx) return;
      if (canvas.clientWidth !== size) resize();
      if (!size) return;
      const time = now / 1200;
      const p = start === null ? 0 : clamp((now - start) / 2200);
      ctx.clearRect(0, 0, size, size);
      for (let j = 0; j < ROWS; j++) {
        for (let i = 0; i < COLS; i++) {
          const u = i / COLS, v = j / ROWS, du = 1 / COLS, dv = 1 / ROWS;
          const q = [point(u, v, p, time), point(u + du, v, p, time),
                     point(u + du, v + dv, p, time), point(u, v + dv, p, time)];
          const light = 91
            + Math.cos((u + du / 2) * Math.PI * 9 + Math.sin(u * 7)) * (2 + 4 * v)
            + Math.cos(v * Math.PI * 5 + u * 3 - p * 9) * 6 * Math.sin(Math.PI * p);
          ctx.fillStyle = ctx.strokeStyle = `hsl(220, 8%, ${light}%)`;
          ctx.beginPath();
          q.forEach(([x, y], k) => k ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }
      if (start !== null && p < 1) requestAnimationFrame(draw);
    }

    if (openBtn) {
      openBtn.onclick = () => {
        if (start !== null) return;
        start = performance.now();
        box.classList.add('opened');
        requestAnimationFrame(draw);
      };
    }

    postit.onclick = () => box.classList.add('reading');

    document.addEventListener('click', e => {
      if (!e.target.closest('.paper, .postit') || !box.contains(e.target) && !e.target.closest('.paper, .postit')) {
        if (!box.contains(e.target)) box.classList.remove('reading');
      }
    });

    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(() => { if (start === null) draw(0); }).observe(canvas);
    }
    if (start === null && canvas.offsetParent !== null) draw(0);
  }

  document.querySelectorAll('#ap, .ap, [data-ap]').forEach(initBox);
})();
