// Auto-scale fixed-size .canvas to fit the viewport. Skipped if ?export=1.
(function () {
  const params = new URLSearchParams(location.search);
  if (params.has('export')) {
    document.body.classList.add('export');
    document.documentElement.style.background = 'transparent';
    return;
  }
  const canvas = document.querySelector('.canvas');
  if (!canvas) return;
  function fit() {
    const w = canvas.offsetWidth;
    const h = canvas.offsetHeight;
    const pad = 48;
    const sx = (window.innerWidth - pad) / w;
    const sy = (window.innerHeight - pad) / h;
    const s = Math.min(sx, sy, 1);
    canvas.style.transform = 'translate(-50%, -50%) scale(' + s + ')';
  }
  fit();
  window.addEventListener('resize', fit);
})();
