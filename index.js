// ---------- Gallery photo viewer (carousel) ----------
// Every <img class="gallery-img"> on the page is included automatically,
// so adding a photo only needs a new <img> line in index.html.
const lightbox = document.querySelector('.lightbox');
const lightboxImg = lightbox.querySelector('.lightbox-img');
const lightboxCount = lightbox.querySelector('.lightbox-count');
const closeButton = lightbox.querySelector('.lightbox-close');
const galleryImgs = [...document.querySelectorAll('.gallery-img')];
let currentIndex = 0;
let lastFocused = null;

// Show the photo at `index`, wrapping around at either end.
const showImage = (index) => {
    currentIndex = (index + galleryImgs.length) % galleryImgs.length;
    const img = galleryImgs[currentIndex];
    lightboxImg.src = img.currentSrc || img.src;
    lightboxImg.alt = img.alt;
    lightboxCount.textContent = `${currentIndex + 1} / ${galleryImgs.length}`;
};

const openLightbox = (index) => {
    lastFocused = document.activeElement;
    showImage(index);
    lightbox.hidden = false;
    document.body.style.overflow = 'hidden';
    closeButton.focus();
};

const closeLightbox = () => {
    lightbox.hidden = true;
    document.body.style.overflow = '';
    lastFocused?.focus();
};

galleryImgs.forEach((img, index) => {
    img.tabIndex = 0;
    img.setAttribute('role', 'button');
    img.addEventListener('click', () => openLightbox(index));
    img.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openLightbox(index);
        }
    });
});

lightbox.querySelector('.lightbox-prev').addEventListener('click', () => showImage(currentIndex - 1));
lightbox.querySelector('.lightbox-next').addEventListener('click', () => showImage(currentIndex + 1));
lightbox.querySelector('.lightbox-backdrop').addEventListener('click', closeLightbox);
closeButton.addEventListener('click', closeLightbox);

document.addEventListener('keydown', (e) => {
    if (lightbox.hidden) return;
    if (e.key === 'Escape') closeLightbox();
    else if (e.key === 'ArrowLeft') showImage(currentIndex - 1);
    else if (e.key === 'ArrowRight') showImage(currentIndex + 1);
});

// Swipe left/right on touch screens.
let touchStartX = null;
lightbox.addEventListener('touchstart', (e) => {
    touchStartX = e.changedTouches[0].clientX;
}, { passive: true });
lightbox.addEventListener('touchend', (e) => {
    if (touchStartX === null) return;
    const deltaX = e.changedTouches[0].clientX - touchStartX;
    touchStartX = null;
    if (Math.abs(deltaX) > 50) showImage(currentIndex + (deltaX < 0 ? 1 : -1));
});

// ---------- Contact form ----------
const MESSAGE_LIMIT = 200;
const form = document.getElementById('contactForm');
const submitButton = form.querySelector('button[type="submit"]');
const otherService = document.getElementById('other_service');
const messageInput = document.getElementById('message');
const messageHint = document.getElementById('messageHint');
const messageLimit = document.getElementById('messageLimit');
const formStatus = document.getElementById('formStatus');

// A message is required when "Other Service" is checked.
const syncMessageRequired = () => {
    messageInput.required = otherService.checked;
    messageHint.textContent = otherService.checked ? '(required)' : '(optional)';
};

const updateMessageCounter = () => {
    messageLimit.textContent = `${MESSAGE_LIMIT - messageInput.value.length}/${MESSAGE_LIMIT}`;
};

const setStatus = (text, type) => {
    formStatus.textContent = text;
    formStatus.className = `form-status${type ? ` is-${type}` : ''}`;
};

otherService.addEventListener('change', syncMessageRequired);
messageInput.addEventListener('input', updateMessageCounter);

form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const formData = new FormData(form);
    const data = Object.fromEntries(formData);
    data.type_of_service = formData.getAll('type_of_service');

    submitButton.disabled = true;
    setStatus('Sending…');
    try {
        const response = await fetch('/api/sendmail', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
        });
        if (!response.ok) throw new Error(`Request failed: ${response.status}`);

        form.reset();
        syncMessageRequired();
        updateMessageCounter();
        setStatus('Message sent! We will contact you soon!', 'success');
    } catch (error) {
        console.error(error);
        setStatus('Message failed to send. Please try again, or give us a call.', 'error');
    } finally {
        submitButton.disabled = false;
    }
});
