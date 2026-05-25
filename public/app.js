const form = document.getElementById('profile-form');
const statusEl = document.getElementById('status');
const profileCard = document.getElementById('profile-card');
const imageFileInput = document.getElementById('imageFile');

function setStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.style.color = isError ? '#8c2b2b' : '';
}

function renderProfile(profile) {
  const avatar = document.createElement('div');
  avatar.className = 'avatar';

  if (profile.imageSrc) {
    const image = document.createElement('img');
    image.src = profile.imageSrc;
    image.alt = `${profile.name} profile photo`;
    image.addEventListener('error', () => {
      const fallback = document.createElement('div');
      fallback.className = 'avatar avatar-fallback';
      fallback.textContent = profile.initials || 'PR';
      avatar.replaceWith(fallback);
    });
    avatar.appendChild(image);
  } else {
    avatar.classList.add('avatar-fallback');
    avatar.textContent = profile.initials || 'PR';
  }

  const title = document.createElement('h2');
  title.textContent = profile.name;

  const bio = document.createElement('p');
  bio.textContent = profile.bio;

  const content = document.createElement('div');
  content.append(title, bio);

  profileCard.classList.remove('empty');
  profileCard.replaceChildren(avatar, content);
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  setStatus('Generating profile card...');

  try {
    const payload = new FormData();
    payload.append('name', form.name.value);
    payload.append('bio', form.bio.value);
    payload.append('imageUrl', form.imageUrl.value);

    if (imageFileInput.files && imageFileInput.files[0]) {
      payload.append('imageFile', imageFileInput.files[0]);
    }

    const response = await fetch('/api/profile-card', {
      method: 'POST',
      body: payload,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Unable to create the profile card.');
    }

    renderProfile(data.profile);
    setStatus(imageFileInput.files && imageFileInput.files[0] ? 'Profile card ready from uploaded image.' : 'Profile card ready.');
  } catch (error) {
    setStatus(error.message, true);
  }
});
