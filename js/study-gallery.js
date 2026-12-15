document.querySelectorAll('[data-study-gallery]').forEach((gallery) => {
  const slides = Array.from(gallery.querySelectorAll('.study-slide'));
  const controls = gallery.querySelector('.study-gallery-controls');
  const status = gallery.querySelector('.study-gallery-count');
  let currentIndex = 0;

  function showSlide(index) {
    currentIndex = (index + slides.length) % slides.length;
    slides.forEach((slide, position) => {
      slide.hidden = position !== currentIndex;
    });
    status.textContent = `${currentIndex + 1} / ${slides.length}`;
  }

  if (slides.length < 2) return;
  controls.hidden = false;
  for (const [selector, offset] of [['[data-previous]', -1], ['[data-next]', 1]]) {
    const button = controls.querySelector(selector);

    function prepareFigure() {
      if (navigator.connection?.saveData) return;
      const index = (currentIndex + offset + slides.length) % slides.length;
      const figure = slides[index].querySelector('img[loading="lazy"]');
      if (!figure?.srcset) return;
      figure.fetchPriority = 'low';
      figure.loading = 'eager';
    }

    button.addEventListener('pointerenter', prepareFigure);
    button.addEventListener('focus', prepareFigure);
    button.addEventListener('click', () => showSlide(currentIndex + offset));
  }
  gallery.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      showSlide(currentIndex + (event.key === 'ArrowLeft' ? -1 : 1));
    }
  });
  showSlide(0);
});
