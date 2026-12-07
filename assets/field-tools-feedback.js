'use strict';

(() => {
  const email = document.getElementById('feedback-email');
  const address = document.getElementById('feedback-address');
  const status = document.getElementById('feedback-status');
  const native = window.UPUSANative;
  const recipient = 'info@underpressureusa.us';
  const subject = 'UPUSA Field Tools Feedback';

  function prepareDraft(versionLine = '') {
    const prompt = 'What went wrong, or what would make this more useful on the job?';
    const body = [prompt, '', '', versionLine].join('\r\n');
    email.href = 'mailto:' + recipient + '?subject=' + encodeURIComponent(subject)
      + '&body=' + encodeURIComponent(body);
  }

  address.textContent = recipient;
  prepareDraft();
  if (native?.appInfo) {
    native.appInfo().then(({ version, build }) => {
      if (version) prepareDraft('App version: ' + version + (build ? ' (build ' + build + ')' : ''));
    }).catch(() => { /* The email draft is available without version information. */ });
  }

  document.getElementById('feedback-copy').addEventListener('click', async () => {
    try {
      if (native) await native.copy(recipient);
      else await navigator.clipboard.writeText(recipient);
      status.textContent = 'Email address copied.';
    } catch {
      status.textContent = 'Copy ' + recipient + ' into your email app.';
    }
  });
})();
