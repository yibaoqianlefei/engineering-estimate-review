'use strict';

const pagesPlayerKey = 'cost-study-pages-player';
const pagesPlayers = ['马韶涵', '刘俊飞'];
const loginForm = document.querySelector('[data-pages-login]');
const playerInput = document.querySelector('#player-name');
const loginError = document.querySelector('#login-error');

loginForm.addEventListener('submit', event => {
  event.preventDefault();
  const player = playerInput.value.trim();
  if (!pagesPlayers.includes(player)) {
    loginError.hidden = false;
    playerInput.focus();
    return;
  }
  sessionStorage.setItem(pagesPlayerKey, player);
  location.replace('./' + (/^#[\w-]+$/.test(location.hash) ? location.hash : '#race'));
});
