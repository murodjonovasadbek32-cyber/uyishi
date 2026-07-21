const badge = document.getElementById('badge');
const stage = document.querySelector('.stage');
const shuffleBtn = document.getElementById('shuffleBtn');
const glare = document.getElementById('glare');
const img = document.getElementById('userImage');
const skeleton = document.getElementById('photoSkeleton');
const fields = document.querySelectorAll('[data-field]');

// A few curated holographic palettes; a new one is picked on every shuffle
// so the ID never quite catches the same light twice.
const PALETTES = [
  ['#7c6ff0', '#34d8c6', '#f45ca0'],
  ['#f97316', '#22d3ee', '#a855f7'],
  ['#10b981', '#6366f1', '#f43f5e'],
  ['#eab308', '#ec4899', '#38bdf8'],
];

function applyPalette([c1, c2, c3]) {
  const root = document.documentElement.style;
  root.setProperty('--holo-1', c1);
  root.setProperty('--holo-2', c2);
  root.setProperty('--holo-3', c3);
}

function fetchWithTimeout(url, ms = 8000) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), ms);
  return fetch(url, { signal: controller.signal }).finally(() => clearTimeout(id));
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const test = new Image();
    test.onload = () => resolve(src);
    test.onerror = () => reject(new Error('image failed'));
    test.src = src;
  });
}

function staggerFields() {
  fields.forEach((el, i) => {
    el.classList.remove('enter');
    // Force reflow so the animation can retrigger on repeated clicks.
    void el.offsetWidth;
    el.style.animationDelay = `${i * 60}ms`;
    el.classList.add('enter');
  });
}

// Fetches one random user, quietly retrying on failure. Resolves with the
// user object, or null if every attempt failed.
async function fetchRandomUser(attemptsLeft = 3) {
  try {
    const res = await fetchWithTimeout('https://randomuser.me/api/');
    if (!res.ok) throw new Error('Api error: ' + res.status);
    const data = await res.json();
    return data.results[0];
  } catch (err) {
    console.error('Fetch attempt failed:', err);
    if (attemptsLeft > 1) {
      await new Promise((r) => setTimeout(r, 500));
      return fetchRandomUser(attemptsLeft - 1);
    }
    return null;
  }
}

async function changeUser() {
  shuffleBtn.disabled = true;
  badge.classList.add('flip');
  applyPalette(PALETTES[Math.floor(Math.random() * PALETTES.length)]);
  skeleton.classList.add('active');
  img.classList.add('loading');

  const user = await fetchRandomUser();

  // Wait out the rest of the flip so the swap lands when the card is
  // edge-on to the viewer, regardless of how long the fetch took.
  await new Promise((r) => setTimeout(r, 320));

  if (user) {
    let photoSrc = user.picture.large;
    try {
      await loadImage(photoSrc);
    } catch {
      photoSrc = `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name.first + ' ' + user.name.last)}&background=random`;
    }

    img.src = photoSrc;
    document.getElementById('userName').innerText = `${user.name.first} ${user.name.last}`;
    document.getElementById('userEmail').innerText = user.email;
    document.getElementById('userPhone').innerText = user.phone;
    document.getElementById('userLocation').innerText = `${user.location.city}, ${user.location.country}`;
    document.getElementById('userAge').innerText = user.dob.age;
    staggerFields();
  } else {
    document.getElementById('userName').innerText = 'Ulanishda xatolik';
    document.getElementById('userEmail').innerText = "Internetni tekshirib qayta urinib ko'ring";
  }

  img.classList.remove('loading');
  skeleton.classList.remove('active');

  setTimeout(() => {
    badge.classList.remove('flip');
    shuffleBtn.disabled = false;
  }, 380);
}

// Tilt + glare that track the cursor, like real foil catching the light.
stage.addEventListener('mousemove', (e) => {
  const rect = badge.getBoundingClientRect();
  const x = (e.clientX - rect.left) / rect.width;
  const y = (e.clientY - rect.top) / rect.height;

  badge.style.transform = `rotateY(${(x - 0.5) * 10}deg) rotateX(${-(y - 0.5) * 10}deg)`;
  glare.style.setProperty('--gx', `${x * 100}%`);
  glare.style.setProperty('--gy', `${y * 100}%`);
});
stage.addEventListener('mouseleave', () => {
  badge.style.transform = 'rotateY(0deg) rotateX(0deg)';
});

// Keyboard shortcut: press space to shuffle without reaching for the mouse.
document.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && !shuffleBtn.disabled) {
    e.preventDefault();
    changeUser();
  }
});
