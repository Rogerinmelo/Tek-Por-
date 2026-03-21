const navToggle = document.getElementById('navToggle');
const sideMenu = document.getElementById('sideMenu');
const closeMenuBtn = document.getElementById('closeMenuBtn');
const menuBackdrop = document.getElementById('menuBackdrop');
const updatesList = document.getElementById('updatesList');
const eventsList = document.getElementById('eventsList');
const rankingList = document.getElementById('rankingList');
const googleLoginBtn = document.getElementById('googleLoginBtn');
const steamLoginBtn = document.getElementById('steamLoginBtn');
const loginBtn = document.getElementById('loginBtn');
const loginMessage = document.getElementById('loginMessage');
const preRegisterForm = document.getElementById('preRegisterForm');
const preRegisterMessage = document.getElementById('preRegisterMessage');
const year = document.getElementById('year');
const mainLogo = document.getElementById('mainLogo');

const updateImages = [
  'https://images.unsplash.com/photo-1579373903781-fd5c0c30c4cd?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=900&q=80',
];

const eventImages = [
  'https://images.unsplash.com/photo-1560253023-3ec5d502959f?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1526772662000-3f88f10405ff?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1511884642898-4c92249e20b6?auto=format&fit=crop&w=900&q=80',
];

function openMenu() {
  sideMenu.classList.add('open');
  sideMenu.setAttribute('aria-hidden', 'false');
  menuBackdrop.hidden = false;
  navToggle.setAttribute('aria-expanded', 'true');
}

function closeMenu() {
  sideMenu.classList.remove('open');
  sideMenu.setAttribute('aria-hidden', 'true');
  menuBackdrop.hidden = true;
  navToggle.setAttribute('aria-expanded', 'false');
}

navToggle.addEventListener('click', () => {
  if (sideMenu.classList.contains('open')) closeMenu();
  else openMenu();
});

closeMenuBtn.addEventListener('click', closeMenu);
menuBackdrop.addEventListener('click', closeMenu);

async function requestJSON(url, options = {}) {
  const response = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Erro de comunicação com servidor.');
  return data;
}

function renderCards(node, items, imagePool, key) {
  node.innerHTML = '';
  items.forEach((item, index) => {
    const card = document.createElement('article');
    card.className = 'news-card';
    const image = imagePool[index % imagePool.length];
    card.innerHTML = `
      <img src="${image}" alt="${item.title || item.name}" />
      <div class="text">
        <small>${item.date}</small>
        <p>${item[key]}</p>
      </div>
    `;
    node.appendChild(card);
  });
}

async function loadHomeData() {
  try {
    const [updates, events, ranking] = await Promise.all([
      requestJSON('/api/updates'),
      requestJSON('/api/events'),
      requestJSON('/api/ranking'),
    ]);

    renderCards(updatesList, updates.items.slice(0, 3), updateImages, 'title');
    renderCards(eventsList, events.items.slice(0, 3), eventImages, 'name');

    rankingList.innerHTML = '';
    ranking.players.slice(0, 10).forEach((player, index) => {
      const li = document.createElement('li');
      li.textContent = `#${index + 1} ${player.name} — ${player.power.toLocaleString('pt-BR')} poder`;
      rankingList.appendChild(li);
    });
  } catch (error) {
    loginMessage.textContent = error.message;
  }
}

async function handleLogin(provider) {
  try {
    const data = await requestJSON(`/api/auth/${provider}`);
    loginMessage.textContent = data.message;
    window.open(data.authUrl, '_blank', 'noopener,noreferrer');
  } catch (error) {
    loginMessage.textContent = error.message;
  }
}

googleLoginBtn.addEventListener('click', () => handleLogin('google'));
steamLoginBtn.addEventListener('click', () => handleLogin('steam'));
loginBtn.addEventListener('click', () => handleLogin('google'));

preRegisterForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const nick = document.getElementById('nick').value.trim();
  const email = document.getElementById('email').value.trim();

  try {
    const data = await requestJSON('/api/preregister', {
      method: 'POST',
      body: JSON.stringify({ nick, email }),
    });
    preRegisterMessage.textContent = data.message;
    preRegisterForm.reset();
  } catch (error) {
    preRegisterMessage.textContent = error.message;
  }
});

mainLogo.addEventListener('error', () => {
  mainLogo.replaceWith(Object.assign(document.createElement('h1'), {
    textContent: 'TK PORTAL',
    style: 'font-family:Poppins,sans-serif;letter-spacing:.1em;color:#d8c7ff;',
  }));
});

year.textContent = new Date().getFullYear();
loadHomeData();
