/* Research figures: a click opens the figure with its title; click, buttons or keys zoom, drag pans.
   Without JavaScript the link opens the large image directly. */
(() => {
  const links = document.querySelectorAll('[data-figure-viewer]');
  if (!links.length || typeof HTMLDialogElement !== 'function') return;
  const dialog = document.createElement('dialog');
  dialog.className = 'figure-viewer';
  dialog.innerHTML = '<div class="figure-viewer-head"><h2 id="figure-viewer-title"></h2><div class="figure-viewer-tools"><button type="button" data-zoom="out">−</button><button type="button" data-zoom="in">+</button><button type="button" data-close autofocus>×</button></div></div><div class="figure-viewer-stage"><img alt="" draggable="false"></div><p class="figure-viewer-caption"></p>';
  dialog.setAttribute('aria-labelledby', 'figure-viewer-title');
  document.body.append(dialog);
  const [title, stage, image, caption, zoomOut, zoomIn, close] =
    ['h2', '.figure-viewer-stage', 'img', '.figure-viewer-caption', '[data-zoom="out"]', '[data-zoom="in"]', '[data-close]'].map(s => dialog.querySelector(s));
  const label = text => (window.SITE_I18N ? window.SITE_I18N.text(text) : text);
  const MAX = 4;
  let scale = 1, ratio = 1, drag = null, moved = false;

  // Width at which the whole figure is visible, leaving room for title, caption and padding.
  const fitWidth = () => {
    const room = Math.floor(window.innerHeight * .95 - title.parentElement.offsetHeight - caption.offsetHeight - 60);
    stage.style.maxHeight = `${room}px`;
    return Math.floor(Math.min(stage.offsetWidth, (room - 1) * ratio));
  };
  // Resize the image, keeping the given viewport point (default: stage centre) in place.
  const zoom = (next, x, y) => {
    const box = stage.getBoundingClientRect(), before = image.getBoundingClientRect();
    x ??= box.left + box.width / 2; y ??= box.top + box.height / 2;
    const u = (x - before.left) / before.width, v = (y - before.top) / before.height;
    scale = Math.min(MAX, Math.max(1, next));
    image.style.width = `${fitWidth() * scale}px`;
    const after = image.getBoundingClientRect();
    stage.scrollLeft += after.left + u * after.width - x;
    stage.scrollTop += after.top + v * after.height - y;
    stage.classList.toggle('is-zoomed', scale > 1);
    zoomOut.disabled = scale === 1;
    zoomIn.disabled = scale === MAX;
  };

  zoomIn.addEventListener('click', () => zoom(scale * 1.5));
  zoomOut.addEventListener('click', () => zoom(scale / 1.5));
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => { if (!dialog.open) image.removeAttribute('src'); });
  dialog.addEventListener('keydown', event => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === '+' || event.key === '=') zoom(scale * 1.5);
    else if (event.key === '-') zoom(scale / 1.5);
  });
  window.addEventListener('resize', () => { if (dialog.open) zoom(scale); });

  // Touch keeps native scrolling; the mouse drags.
  stage.addEventListener('pointerdown', event => {
    moved = false;
    if (event.pointerType !== 'mouse' || event.button || scale === 1) return;
    drag = { x: event.clientX, y: event.clientY, left: stage.scrollLeft, top: stage.scrollTop };
  });
  window.addEventListener('pointermove', event => {
    if (!drag) return;
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 4) moved = true;
    stage.scrollLeft = drag.left - dx;
    stage.scrollTop = drag.top - dy;
  });
  window.addEventListener('pointerup', () => { drag = null; });
  image.addEventListener('click', event => { if (!moved) zoom(scale > 1 ? 1 : 2.5, event.clientX, event.clientY); });

  links.forEach(link => link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const thumb = link.querySelector('img');
    const text = link.closest('figure').querySelector('figcaption').cloneNode(true);
    // Title: the figure number, if any, and the first sentence of the caption.
    const number = text.querySelector('.figure-number');
    text.querySelectorAll('.figure-number, a').forEach(node => node.remove());
    const full = text.textContent.replace(/\s+/g, ' ').trim();
    const lead = text.querySelector('strong')?.textContent.trim() || full.split(/(?<=\.) /)[0];
    title.textContent = (number ? `${number.textContent.trim()}. ` : '') + lead.replace(/\.$/, '');
    caption.textContent = full.slice(lead.length).trim();
    ratio = thumb.getAttribute('width') / thumb.getAttribute('height');
    image.style.aspectRatio = ratio;
    image.alt = thumb.alt;
    image.removeAttribute('src');   // never show the previous figure while this one loads
    image.src = link.href;
    zoomIn.setAttribute('aria-label', label('Zoom in'));
    zoomOut.setAttribute('aria-label', label('Zoom out'));
    close.setAttribute('aria-label', label('Close image'));
    dialog.showModal();
    zoom(1);
  }));
})();
