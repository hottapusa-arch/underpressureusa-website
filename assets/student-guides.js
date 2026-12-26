(() => {
  const print = document.querySelector('.paper');
  print.hidden = false;
  print.addEventListener('click', () => window.print());

  const form = document.querySelector('.cost');
  if (!form) return;
  const result = form.querySelector('output');
  const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
  function update() {
    if (form.querySelector(':invalid')) {
      result.textContent = 'Enter amounts from $0 to $1,000,000 with up to two decimal places.';
      return;
    }
    result.textContent = ['A', 'B'].map(plan => {
      const inputs = [...form.querySelectorAll('input[type=number][id^="cost' + plan + '"]')];
      const count = inputs.filter(input => input.value !== '').length;
      if (!count) return 'Plan ' + plan + ' — no amounts entered';
      const cents = i => Math.round(Number(form.querySelector('#cost' + plan + i).value) * 100);
      const balance = cents(1) + cents(2) + cents(3) - cents(4);
      return 'Plan ' + plan + '  ' + usd.format(Math.max(0, balance) / 100) + (count < inputs.length ? ' (partial)' : '');
    }).join('  •  ');
  }
  form.querySelector('button').hidden = false;
  form.addEventListener('input', update);
  form.addEventListener('reset', () => setTimeout(update, 0));
  form.addEventListener('submit', event => event.preventDefault());
  update();
})();
