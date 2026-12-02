'use strict';

document.querySelector('#login-next').value = location.hash;
document.querySelector('#login-error').hidden = new URLSearchParams(location.search).get('login') !== 'invalid';
