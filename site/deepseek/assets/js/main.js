/* «мама» — интерактив лендинга и визитки */
(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- reveal ---------- */
  const revealItems = $$('.reveal');
  if (revealItems.length) {
    if (!('IntersectionObserver' in window) || reduceMotion) {
      revealItems.forEach((el) => el.classList.add('is-in'));
    } else {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-in');
              io.unobserve(entry.target);
            }
          });
        },
        { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
      );
      revealItems.forEach((el) => io.observe(el));
    }
  }

  /* ---------- tabs ---------- */
  const tablist = $('[role="tablist"]');
  if (tablist) {
    const tabs = $$('[role="tab"]', tablist);
    const panels = tabs.map((tab) => document.getElementById(tab.getAttribute('aria-controls')));

    const selectTab = (index, focus = false) => {
      tabs.forEach((tab, i) => {
        const active = i === index;
        tab.setAttribute('aria-selected', String(active));
        tab.tabIndex = active ? 0 : -1;
        if (panels[i]) panels[i].hidden = !active;
      });
      if (focus && tabs[index]) tabs[index].focus();
    };

    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => selectTab(i));
      tab.addEventListener('keydown', (event) => {
        const key = event.key;
        let next = null;
        if (key === 'ArrowRight' || key === 'ArrowDown') next = (i + 1) % tabs.length;
        if (key === 'ArrowLeft' || key === 'ArrowUp') next = (i - 1 + tabs.length) % tabs.length;
        if (key === 'Home') next = 0;
        if (key === 'End') next = tabs.length - 1;
        if (next !== null) {
          event.preventDefault();
          selectTab(next, true);
        }
      });
    });

    selectTab(Math.max(0, tabs.findIndex((tab) => tab.getAttribute('aria-selected') === 'true')));
  }

  /* ---------- QR dialog ---------- */
  const dialog = $('#qrDialog');
  if (dialog && typeof dialog.showModal === 'function') {
    const dialogImg = $('#qrDialogImg', dialog);
    const dialogText = $('#qrDialogText', dialog);

    $$('[data-qr]').forEach((trigger) => {
      trigger.addEventListener('click', () => {
        const src = trigger.getAttribute('data-qr');
        const label = trigger.getAttribute('data-qr-label') || 'Наведите камеру телефона';
        if (dialogImg && src) {
          dialogImg.src = src;
          dialogImg.alt = label;
        }
        if (dialogText) dialogText.textContent = label;
        dialog.showModal();
      });
    });

    const close = $('[data-qr-close]', dialog);
    if (close) close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close();
    });
  }

  /* ---------- digital card ---------- */
  const biz = $('#biz');
  if (biz) {
    const front = $('.biz__front', biz);
    const back = $('.biz__back', biz);
    const toQr = $('#toQr');
    const toFront = $('#toFront');
    const toastEl = $('#toast');
    let toastTimer = null;

    const toast = (message) => {
      if (!toastEl) return;
      toastEl.textContent = message;
      toastEl.classList.add('is-on');
      window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => toastEl.classList.remove('is-on'), 3200);
    };

    const showSide = (isBack, focusTarget) => {
      biz.classList.toggle('is-back', isBack);
      if (front) {
        front.inert = isBack;
        front.setAttribute('aria-hidden', String(isBack));
      }
      if (back) {
        back.inert = !isBack;
        back.setAttribute('aria-hidden', String(!isBack));
      }
      if (focusTarget) focusTarget.focus({ preventScroll: true });
    };

    if (toQr) toQr.addEventListener('click', () => showSide(true, toFront));
    if (toFront) toFront.addEventListener('click', () => showSide(false, toQr));
    showSide(false, null);

    /* vCard */
    const CARD = {
      name: 'Марина',
      org: 'мама',
      role: 'Хозяйка гастрономического корнера «мама»',
      phone: '+79637621815',
      site: 'https://zznnaa-byte.github.io/mamma-pizza/deepseek/',
      card: 'https://zznnaa-byte.github.io/mamma-pizza/deepseek/marina/',
      telegram: 'https://t.me/marusik1492',
      street: 'Открытое шоссе, 4, строение 1',
      city: 'Москва',
      note: 'Пицца, паста и любовь. Корнер «мама» на третьем этаже «Места встречи Янтарь».'
    };

    const escapeText = (value) =>
      String(value).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');

    const fold = (line) => {
      const encoder = new TextEncoder();
      if (encoder.encode(line).length <= 75) return line;
      const out = [];
      let current = '';
      let bytes = 0;
      Array.from(line).forEach((char) => {
        const charBytes = encoder.encode(char).length;
        if (bytes + charBytes > 74) {
          out.push(current);
          current = char;
          bytes = charBytes + 1;
        } else {
          current += char;
          bytes += charBytes;
        }
      });
      out.push(current);
      return out.join('\r\n ');
    };

    const vcard = () =>
      [
        'BEGIN:VCARD',
        'VERSION:3.0',
        `N:;${escapeText(CARD.name)};;;`,
        `FN:${escapeText(CARD.name)}`,
        `ORG:${escapeText(CARD.org)}`,
        `TITLE:${escapeText(CARD.role)}`,
        `TEL;TYPE=CELL,VOICE:${CARD.phone}`,
        `URL;TYPE=WORK:${CARD.site}`,
        `URL;TYPE=WORK:${CARD.card}`,
        `X-SOCIALPROFILE;TYPE=telegram:${CARD.telegram}`,
        `ADR;TYPE=WORK:;;${escapeText(CARD.street)};${escapeText(CARD.city)};;;RU`,
        `NOTE:${escapeText(CARD.note)}`,
        'END:VCARD'
      ]
        .map(fold)
        .join('\r\n');

    const saveContact = $('#saveContact');
    if (saveContact) {
      saveContact.addEventListener('click', () => {
        try {
          const blob = new Blob([vcard()], { type: 'text/vcard;charset=utf-8' });
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = 'Marina-mama.vcf';
          document.body.appendChild(link);
          link.click();
          link.remove();
          window.setTimeout(() => URL.revokeObjectURL(url), 4000);
          toast('Контакт сохранён в файл Marina-mama.vcf');
        } catch (error) {
          toast('Не удалось сохранить контакт');
        }
      });
    }

    const shareBtn = $('#shareBtn');
    if (shareBtn) {
      shareBtn.addEventListener('click', async () => {
        const data = {
          title: 'Марина — хозяйка корнера «мама»',
          text: 'Цифровая визитка Марины',
          url: CARD.card
        };
        try {
          if (navigator.share) {
            await navigator.share(data);
            return;
          }
          await navigator.clipboard.writeText(CARD.card);
          toast('Ссылка на визитку скопирована');
        } catch (error) {
          if (error && error.name === 'AbortError') return;
          try {
            await navigator.clipboard.writeText(CARD.card);
            toast('Ссылка на визитку скопирована');
          } catch (copyError) {
            toast('Скопируйте адрес: ' + CARD.card);
          }
        }
      });
    }
  }
})();
