// ---------- Gallery modal (carousel) ----------
const modal = document.querySelector('.modal');
const modalImg = modal.querySelector('.modal-content');
const galleryImgs = [...document.querySelectorAll('.gallery-img')];
let currentIndex = 0;

const isModalOpen = () => modal.style.display === 'block';

// Show the image at `index`, wrapping around at either end.
const showImage = (index) => {
    currentIndex = (index + galleryImgs.length) % galleryImgs.length;
    const img = galleryImgs[currentIndex];
    modalImg.src = img.src;
    modalImg.alt = img.alt;
};

const closeModal = () => {
    modal.style.display = 'none';
};

galleryImgs.forEach((img, index) => {
    img.addEventListener('click', () => {
        showImage(index);
        modal.style.display = 'block';
    });
});

modal.querySelector('.modal-prev').addEventListener('click', () => showImage(currentIndex - 1));
modal.querySelector('.modal-next').addEventListener('click', () => showImage(currentIndex + 1));
modal.querySelector('.close').addEventListener('click', closeModal);
modal.querySelector('.modal-overlay').addEventListener('click', closeModal);

document.addEventListener('keydown', (e) => {
    if (!isModalOpen()) return;
    if (e.key === 'Escape') closeModal();
    else if (e.key === 'ArrowLeft') showImage(currentIndex - 1);
    else if (e.key === 'ArrowRight') showImage(currentIndex + 1);
});

// Swipe left/right on touch screens.
let touchStartX = null;
modal.addEventListener('touchstart', (e) => {
    touchStartX = e.changedTouches[0].clientX;
}, { passive: true });
modal.addEventListener('touchend', (e) => {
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
const messageLimit = document.getElementById('messageLimit');

// A message is required when "Other Service" is checked.
const syncMessageRequired = () => {
    messageInput.required = otherService.checked;
    messageInput.placeholder = `Message (${otherService.checked ? 'required' : 'optional'})`;
};

const updateMessageCounter = () => {
    messageLimit.textContent = `${MESSAGE_LIMIT - messageInput.value.length}/${MESSAGE_LIMIT}`;
};

otherService.addEventListener('change', syncMessageRequired);
messageInput.addEventListener('input', updateMessageCounter);

form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const formData = new FormData(form);
    const data = Object.fromEntries(formData);
    data.type_of_service = formData.getAll('type_of_service');

    submitButton.disabled = true;
    try {
        const response = await fetch('/api/sendmail', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
        });
        if (!response.ok) throw new Error(`Request failed: ${response.status}`);

        alert('Message sent! We will contact you soon!');
        form.reset();
        syncMessageRequired();
        updateMessageCounter();
    } catch (error) {
        console.error(error);
        alert('Message failed to send. Please try again.');
    } finally {
        submitButton.disabled = false;
    }
});
