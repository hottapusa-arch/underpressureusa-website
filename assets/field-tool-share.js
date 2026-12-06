'use strict';

for (const menu of document.querySelectorAll('.upusa-share')) {
  const nativeShare = menu.querySelector('[data-share-native]');
  const copy = menu.querySelector('[data-share-copy]');
  const urlField = menu.querySelector('[data-share-url]');
  const status = menu.querySelector('[data-share-status]');
  const page = { title: menu.dataset.shareTitle, url: urlField.value };

  function showLink(message) {
    urlField.hidden = false;
    urlField.focus();
    urlField.select();
    status.textContent = message;
  }

  nativeShare.hidden = typeof navigator.share !== 'function';
  nativeShare.addEventListener('click', async () => {
    try {
      await navigator.share(page);
    } catch (error) {
      if (error.name !== 'AbortError') {
        status.textContent = 'Device sharing is unavailable. Use Text, Email, or Copy link.';
      }
    }
  });

  copy.hidden = false;
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(page.url);
      urlField.hidden = true;
      status.textContent = 'Link copied.';
    } catch {
      showLink('Copy the selected link.');
    }
  });
}
