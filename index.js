// ---------- Gallery modal ----------
const modal = document.querySelector('.modal');
const modalImg = modal.querySelector('.modal-content');

const closeModal = () => {
    modal.style.display = 'none';
};

document.querySelectorAll('.gallery-img').forEach((img) => {
    img.addEventListener('click', () => {
        modalImg.src = img.src;
        modalImg.alt = img.alt;
        modal.style.display = 'block';
    });
});

modal.querySelector('.close').addEventListener('click', closeModal);
modal.querySelector('.modal-overlay').addEventListener('click', closeModal);
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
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
