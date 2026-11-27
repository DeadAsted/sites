(() => {
  'use strict';
  const box = document.getElementById('lightbox');
  if (!box || typeof box.showModal !== 'function') return;
  const img = box.querySelector('img');
  document.querySelectorAll('.gallery-item').forEach((a) => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      img.src = a.dataset.full || a.href;
      img.alt = a.querySelector('img')?.alt || '';
      box.showModal();
    });
  });
  box.querySelector('button').addEventListener('click', () => box.close());
  box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
})();
