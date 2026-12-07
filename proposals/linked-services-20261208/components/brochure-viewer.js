(function () {
  'use strict';
  var dialog = document.getElementById('brochure-dialog');
  var items = Array.prototype.slice.call(document.querySelectorAll('[data-brochure-src]'));
  if (!dialog || !items.length) return;
  var image = document.getElementById('brochure-dialog-image');
  var title = document.getElementById('brochure-dialog-title');
  var count = document.getElementById('brochure-dialog-count');
  var previous = dialog.querySelector('[data-brochure-previous]');
  var next = dialog.querySelector('[data-brochure-next]');
  var index = 0, opener = null, overflow = '';
  function display(value) {
    index = (value + items.length) % items.length;
    image.src = items[index].dataset.brochureSrc;
    image.alt = items[index].dataset.brochureAlt;
    title.textContent = items[index].dataset.brochureCaption;
    count.textContent = (index + 1) + ' / ' + items.length;
  }
  items.forEach(function (item, i) {
    item.addEventListener('click', function () {
      opener = item;
      display(i);
      if (!dialog.open) {
        overflow = document.body.style.overflow;
        dialog.showModal();
        document.body.style.overflow = 'hidden';
      }
    });
  });
  dialog.querySelector('[data-brochure-close]').addEventListener('click', function () { dialog.close(); });
  previous.addEventListener('click', function () { display(index - 1); });
  next.addEventListener('click', function () { display(index + 1); });
  dialog.addEventListener('keydown', function (event) {
    if (event.key === 'ArrowLeft') { event.preventDefault(); display(index - 1); }
    if (event.key === 'ArrowRight') { event.preventDefault(); display(index + 1); }
  });
  dialog.addEventListener('click', function (event) { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', function () {
    document.body.style.overflow = overflow;
    image.removeAttribute('src');
    if (opener) opener.focus();
  });
})();
