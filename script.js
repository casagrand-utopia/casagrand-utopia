const toggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('#nav');
toggle.addEventListener('click', () => {
  const open = toggle.getAttribute('aria-expanded') !== 'true';
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  nav.classList.toggle('open', open);
});
nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
  nav.classList.remove('open');
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-label', 'Open menu');
}));

const carousel = document.querySelector('.notice-carousel');
const slides = [...carousel.querySelectorAll('.notice-card')];
const slideList = carousel.querySelector('.notice-slides');
const noticeButtons = carousel.querySelectorAll('.notice-nav');
const position = carousel.querySelector('.notice-position');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let activeNotice = 0;
let heldPointer = null;
let rotation;

function showNotice(index) {
  activeNotice = (index + slides.length) % slides.length;
  slides.forEach((slide, i) => { slide.inert = i !== activeNotice; });
  position.textContent = `${activeNotice + 1} / ${slides.length}`;
}

function syncRotation() {
  clearInterval(rotation);
  if (heldPointer === null && !reducedMotion.matches && !document.hidden && !slideList.matches(':focus-within')) {
    rotation = setInterval(() => showNotice(activeNotice + 1), 7000);
  }
}

function releaseNotice(event) {
  if (event.pointerId !== heldPointer) return;
  heldPointer = null;
  syncRotation();
}

noticeButtons.forEach(button => {
  button.addEventListener('click', () => {
    showNotice(activeNotice + Number(button.dataset.noticeDirection));
    syncRotation();
  });
});
slideList.addEventListener('pointerdown', event => {
  if (event.button !== 0 || !event.isPrimary) return;
  heldPointer = event.pointerId;
  syncRotation();
});
window.addEventListener('pointerup', releaseNotice);
window.addEventListener('pointercancel', releaseNotice);
window.addEventListener('blur', () => {
  heldPointer = null;
  syncRotation();
});
slideList.addEventListener('focusin', syncRotation);
slideList.addEventListener('focusout', () => queueMicrotask(syncRotation));
document.addEventListener('visibilitychange', syncRotation);
reducedMotion.addEventListener('change', syncRotation);

showNotice(0);
slideList.classList.add('is-ready');
noticeButtons.forEach(button => { button.hidden = false; });
position.hidden = false;
syncRotation();

const mapLink = document.querySelector('#utopia-map-link');
const shareLocation = document.querySelector('#utopia-share');
const locationStatus = document.querySelector('#location-status');
const locationLinkField = document.querySelector('#location-link-field');

shareLocation.hidden = false;
shareLocation.addEventListener('click', async () => {
  locationStatus.textContent = '';
  locationLinkField.hidden = true;
  if (navigator.share) {
    try {
      await navigator.share({title: 'Casagrand Utopia, Manapakkam', url: mapLink.href});
      return;
    } catch (error) {
      if (error.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(mapLink.href);
    locationStatus.textContent = 'Google Maps link copied.';
  } catch {
    locationLinkField.value = mapLink.href;
    locationLinkField.hidden = false;
    locationLinkField.focus();
    locationLinkField.select();
    locationStatus.textContent = 'Copy the selected Google Maps link to share it.';
  }
});

const amenityTrack = document.querySelector('#amenity-gallery-track');
const galleryControls = document.querySelector('.amenity-gallery-controls');
const amenityCaption = galleryControls.querySelector('.amenity-caption');
const amenityBooking = document.querySelector('.amenity-booking');
const amenities = [...amenityTrack.querySelectorAll('.amenity-tile')];
let activeAmenity = 0;
let galleryVisible = false;
let galleryTimer;
let galleryDrag;

function showAmenity(index, announce = false) {
  activeAmenity = (index + amenities.length) % amenities.length;
  const previous = (activeAmenity + amenities.length - 1) % amenities.length;
  const next = (activeAmenity + 1) % amenities.length;
  amenities.forEach((tile, i) => {
    tile.dataset.position = i === activeAmenity ? 'current' : i === previous ? 'previous' : i === next ? 'next' : 'offstage';
    tile.setAttribute('aria-hidden', 'true');
  });
  amenityCaption.setAttribute('aria-live', announce ? 'polite' : 'off');
  const activeTile = amenities[activeAmenity];
  amenityCaption.textContent = activeTile.querySelector('span').textContent;
  const booking = activeTile.querySelector('.amenity-booking-details');
  amenityBooking.replaceChildren(...(booking ? [booking.content.cloneNode(true)] : []));
  amenityBooking.hidden = !booking;
}

function syncGalleryPlayback() {
  clearInterval(galleryTimer);
  if (reducedMotion.matches || !galleryVisible || document.hidden || galleryDrag ||
      amenityBooking.matches(':hover, :focus-within')) return;
  galleryTimer = setInterval(() => showAmenity(activeAmenity + 1), 5000);
}

amenityBooking.addEventListener('pointerenter', syncGalleryPlayback);
amenityBooking.addEventListener('pointerleave', syncGalleryPlayback);
amenityBooking.addEventListener('focusin', syncGalleryPlayback);
amenityBooking.addEventListener('focusout', () => queueMicrotask(syncGalleryPlayback));

galleryControls.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  showAmenity(activeAmenity + Number(button.dataset.galleryDirection), true);
  syncGalleryPlayback();
});
amenityTrack.addEventListener('keydown', event => {
  if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  showAmenity(activeAmenity + (event.key === 'ArrowRight' ? 1 : -1), true);
});

amenityTrack.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return;
  galleryDrag = {id: event.pointerId, x: event.clientX, y: event.clientY};
  amenityTrack.setPointerCapture(event.pointerId);
  amenityTrack.classList.add('is-dragging');
  syncGalleryPlayback();
});
amenityTrack.addEventListener('pointerup', event => {
  if (galleryDrag?.id !== event.pointerId) return;
  const x = event.clientX - galleryDrag.x;
  const y = event.clientY - galleryDrag.y;
  if (Math.abs(x) > 36 && Math.abs(x) > Math.abs(y)) {
    showAmenity(activeAmenity + (x < 0 ? 1 : -1), true);
  }
  if (event.pointerType === 'touch') amenityTrack.blur();
});
amenityTrack.addEventListener('lostpointercapture', () => {
  galleryDrag = null;
  amenityTrack.classList.remove('is-dragging');
  syncGalleryPlayback();
});
document.addEventListener('visibilitychange', syncGalleryPlayback);
reducedMotion.addEventListener('change', syncGalleryPlayback);
if ('IntersectionObserver' in window) {
  const galleryObserver = new IntersectionObserver(([entry]) => {
    galleryVisible = entry.isIntersecting;
    syncGalleryPlayback();
  });
  galleryObserver.observe(amenityTrack);
}
showAmenity(0);
amenityTrack.classList.add('is-layered');
galleryControls.hidden = false;
syncGalleryPlayback();
