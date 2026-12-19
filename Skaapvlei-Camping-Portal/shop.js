const form = document.querySelector('#order-form');
const contact = document.querySelector('#shop-email');
const status = document.querySelector('#order-status');
const draft = document.querySelector('#order-draft');
const message = document.querySelector('#order-message');
const quantities = [...form.querySelectorAll('input[data-unit]')];

form.addEventListener('submit', event => {
  event.preventDefault();
  const items = quantities
    .filter(input => input.valueAsNumber > 0)
    .map(input => {
      const label = input.labels[0].textContent;
      return label + ' — ' + input.valueAsNumber + ' ' + input.dataset.unit;
    });

  const name = form.elements.customerName.value.trim();
  if (!name || !items.length) {
    status.textContent = !name ? 'Enter your name.' : 'Enter a quantity for at least one item.';
    draft.hidden = true;
    (name ? quantities[0] : form.elements.customerName).focus();
    return;
  }

  const notes = form.elements.notes.value.trim();
  const lines = ['Hello Skaapvlei,', '', 'I would like to request:', ...items, '', 'Name: ' + name];
  if (notes) lines.push('', 'Notes: ' + notes);

  const body = lines.join('\r\n');
  message.value = body;
  draft.hidden = false;
  status.textContent = 'Send the draft from your email app. You can also copy the message below.';
  const subject = encodeURIComponent('Skaapvlei Skaapvleis order request');
  window.location.href = contact.getAttribute('href') + '?subject=' + subject + '&body=' + encodeURIComponent(body);
});

form.querySelector('button[type=submit]').disabled = false;
