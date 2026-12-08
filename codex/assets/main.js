'use strict';

const local = ['localhost', '127.0.0.1'].includes(location.hostname) || location.protocol === 'file:';
if (!local) document.querySelectorAll('[data-preview-note]').forEach(note => { note.hidden = true; });

const menu = document.querySelector('[data-menu]');
if (menu) {
  const tabs = [...menu.querySelectorAll('.tabs a')];
  const panels = tabs.map(tab => document.getElementById(tab.hash.slice(1)));
  function select(index, focus = false) {
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
      panels[i].hidden = i !== index;
    });
    if (focus) tabs[index].focus();
  }
  menu.querySelector('.tabs').setAttribute('role', 'tablist');
  tabs.forEach((tab, i) => {
    tab.setAttribute('role', 'tab');
    tab.id = 'tab-' + panels[i].id;
    tab.setAttribute('aria-controls', panels[i].id);
    panels[i].setAttribute('role', 'tabpanel');
    panels[i].setAttribute('aria-labelledby', tab.id);
    tab.addEventListener('click', event => {
      event.preventDefault();
      select(i);
      if (location.hash !== tab.hash) history.replaceState(null, '', tab.hash);
    });
    tab.addEventListener('keydown', event => {
      const next = { ArrowRight: (i + 1) % tabs.length, ArrowLeft: (i + tabs.length - 1) % tabs.length, Home: 0, End: tabs.length - 1 };
      if (!(event.key in next)) return;
      event.preventDefault();
      tabs[next[event.key]].click();
      tabs[next[event.key]].focus();
    });
  });
  const fromHash = () => {
    const index = tabs.findIndex(tab => tab.hash === location.hash);
    if (index >= 0) select(index);
  };
  select(0);
  fromHash();
  addEventListener('hashchange', fromHash);
}

for (const button of document.querySelectorAll('[data-share]')) {
  button.addEventListener('click', async () => {
    const status = document.querySelector('.share-status');
    const url = local ? document.body.dataset.url : location.href;
    const label = local ? 'Скопирован будущий публичный адрес. Он заработает после публикации.' : 'Ссылка скопирована.';
    try {
      if (!local && navigator.share) {
        try {
          await navigator.share({ title: document.title, url });
          return;
        } catch (error) {
          if (error.name === 'AbortError') return;
        }
      }
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(url);
      status.textContent = label;
    } catch {
      const field = Object.assign(document.createElement('input'), { type: 'url', readOnly: true, value: url });
      field.setAttribute('aria-label', 'Адрес страницы для копирования');
      status.replaceChildren(document.createTextNode(local ? 'Публичный адрес после публикации: ' : 'Скопируйте ссылку: '), field);
      field.focus();
      field.select();
    }
  });
}
