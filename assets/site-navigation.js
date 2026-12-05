/* Progressive enhancement only: all navigation links are already in the HTML. */
(() => {
  const header = document.getElementById('site-header');
  if (!header) return;
  const toggle = header.querySelector('.site-menu-toggle');
  const menu = document.getElementById('site-main-navigation');
  const mobile = window.matchMedia('(max-width: 760px)');
  function setMenu(open) {
    menu.hidden = mobile.matches && !open;
    toggle.setAttribute('aria-expanded', String(mobile.matches && open));
    header.dataset.menuOpen = String(mobile.matches && open);
  }
  function resize() {
    toggle.hidden = !mobile.matches;
    setMenu(false);
  }
  header.dataset.enhanced = 'true';
  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  header.addEventListener('keydown', event => {
    if (event.key === 'Escape' && mobile.matches && toggle.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      toggle.focus();
    }
  });
  menu.addEventListener('click', event => { if (event.target.closest('a') && mobile.matches) setMenu(false); });
  document.addEventListener('click', event => { if (mobile.matches && !header.contains(event.target)) setMenu(false); });
  if (mobile.addEventListener) mobile.addEventListener('change', resize);
  else mobile.addListener(resize);
  const updateHeaderSize = () => document.documentElement.style.setProperty('--site-header-height', header.getBoundingClientRect().height + 'px');
  if (window.ResizeObserver) new ResizeObserver(updateHeaderSize).observe(header);
  else window.addEventListener('resize', updateHeaderSize);
  document.querySelectorAll('[data-site-year]').forEach(node => { node.textContent = new Date().getFullYear(); });
  resize();
  updateHeaderSize();
})();
