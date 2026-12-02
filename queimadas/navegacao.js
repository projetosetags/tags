(() => {
  const toggle = document.querySelector('.navQueimadasToggle');
  const menu = document.getElementById('menuQueimadas');
  const label = document.getElementById('navQueimadasAtual');
  if (!toggle || !menu || !label) return;
  const isMobile = window.matchMedia('(max-width: 768px)');
  const buttons = [...menu.querySelectorAll('button[id^="btnAba"]')];
  const setOpen = expanded => toggle.setAttribute('aria-expanded', String(expanded));
  function updateCurrent() {
    const active = buttons.find(button => button.classList.contains('btnAbaAtiva'));
    for (const button of buttons) {
      if (button === active) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    }
    label.textContent = active?.textContent.trim() || 'Escolher seção';
  }
  function syncSize() {
    toggle.hidden = !isMobile.matches;
    setOpen(false);
  }
  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', event => {
    if (!isMobile.matches || !event.target.closest('button[id^="btnAba"]')) return;
    setOpen(false);
    toggle.focus({preventScroll:true});
  });
  toggle.parentElement.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || toggle.getAttribute('aria-expanded') !== 'true') return;
    setOpen(false);
    toggle.focus({preventScroll:true});
  });
  new MutationObserver(updateCurrent).observe(menu, {
    subtree:true, attributes:true, attributeFilter:['class'],
  });
  isMobile.addEventListener('change', syncSize);
  updateCurrent();
  syncSize();
})();
