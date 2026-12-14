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
  controls.querySelector('[data-previous]').addEventListener('click', () => showSlide(currentIndex - 1));
  controls.querySelector('[data-next]').addEventListener('click', () => showSlide(currentIndex + 1));
  gallery.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      showSlide(currentIndex + (event.key === 'ArrowLeft' ? -1 : 1));
    }
  });
  showSlide(0);
});
