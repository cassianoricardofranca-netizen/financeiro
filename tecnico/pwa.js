// PWA: registra o service worker e oferece a instalação na tela inicial.
(function () {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
  const bar = document.getElementById('installBar');
  const btn = document.getElementById('installBtn');
  const dismiss = document.getElementById('installDismiss');
  const hint = document.getElementById('installHint');
  if (!bar || !btn) return;
  const standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
  if (standalone) return; // já instalado/aberto pelo ícone
  let deferred = null;
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferred = e;
    bar.hidden = false;
  });
  btn.addEventListener('click', async () => {
    if (!deferred) {
      if (hint) hint.textContent = 'No Chrome: menu ⋮ → “Instalar aplicativo” ou “Adicionar à tela inicial”.';
      return;
    }
    deferred.prompt();
    const choice = await deferred.userChoice.catch(() => null);
    deferred = null;
    if (choice && choice.outcome === 'accepted') bar.hidden = true;
  });
  if (dismiss) dismiss.addEventListener('click', () => { bar.hidden = true; });
  window.addEventListener('appinstalled', () => { bar.hidden = true; deferred = null; });
  // Sem evento (ex.: iPhone/Safari ou já dispensado): mostra a dica após alguns segundos.
  setTimeout(() => {
    if (!deferred && !bar.hidden) return;
    if (!deferred && /iPhone|iPad|iPod/.test(navigator.userAgent)) {
      if (hint) hint.textContent = 'iPhone: Compartilhar → “Adicionar à Tela de Início”.';
      bar.hidden = false;
    }
  }, 4000);
})();
