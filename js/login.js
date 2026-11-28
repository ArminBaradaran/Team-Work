// login.js — authenticate, fetch that user's cart, redirect to product.html
document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.getElementById('loginForm');
  const loginBtn = document.getElementById('loginBtn');
  const usernameInput = document.getElementById('username');
  const passwordInput = document.getElementById('password');
  const messageDiv = document.getElementById('message');

  function showMessage(text, type = 'info') {
    messageDiv.textContent = text;
    messageDiv.className = `message ${type}`;
  }

  function setLoading(isLoading) {
    if (isLoading) {
      loginBtn.classList.add('loading');
      loginBtn.disabled = true;
      loginBtn.querySelector('.btn-text').textContent = 'logging in...';
    } else {
      loginBtn.classList.remove('loading');
      loginBtn.disabled = false;
      loginBtn.querySelector('.btn-text').textContent = 'log in';
    }
  }

  // Fake Store API gives us a JWT on login. The JWT payload contains
  // { sub: <userId>, user: <username>, iat: ... } — we can decode it
  // to find which user's cart to fetch.
  function decodeJwtPayload(token) {
    try {
      const payload = token.split('.')[1];
      const decoded = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
      return JSON.parse(decoded);
    } catch {
      return null;
    }
  }

  async function handleLogin(event) {
    event.preventDefault();

    const username = usernameInput.value.trim();
    const password = passwordInput.value.trim();

    if (!username || !password) {
      showMessage('please fill in both username and password', 'error');
      return;
    }

    setLoading(true);
    showMessage('authenticating...', 'info');

    try {
      // 1. authenticate
      const authRes = await fetch('https://fakestoreapi.com/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      const authData = await authRes.json();

      if (!authRes.ok || !authData.token) {
        throw new Error(authData.message || `login failed (status ${authRes.status})`);
      }

      // 2. figure out the user's id from the JWT payload
      const payload = decodeJwtPayload(authData.token);
      const userId = payload?.sub;

      if (!userId) {
        throw new Error('could not resolve user id from token');
      }

      // 3. fetch that specific user's cart
      showMessage('loading your cart...', 'info');
      const cartRes = await fetch(`https://fakestoreapi.com/carts/user/${userId}`);

      if (!cartRes.ok) {
        throw new Error(`could not load cart (status ${cartRes.status})`);
      }

      const carts = await cartRes.json();

      // 4. persist everything product.html needs
      localStorage.setItem('fakeStoreToken', authData.token);
      localStorage.setItem('fakeStoreUser', username);
      localStorage.setItem('fakeStoreUserId', String(userId));
      localStorage.setItem('fakeStoreCarts', JSON.stringify(carts));

      showMessage(`✅ welcome, ${username}! redirecting...`, 'success');
      setLoading(false);

      setTimeout(() => {
        window.location.href = '../pages/product.html';
      }, 800);
    } catch (error) {
      console.error('login error:', error);
      if (error.message.toLowerCase().includes('invalid') || error.message.includes('401')) {
        showMessage('❌ invalid username or password. try again.', 'error');
      } else if (error.message.includes('Failed to fetch')) {
        showMessage('🌐 network error. check your connection or CORS.', 'error');
      } else {
        showMessage(`⚠️ ${error.message}`, 'error');
      }
      setLoading(false);
    }
  }

  loginForm.addEventListener('submit', handleLogin);
  showMessage('enter credentials to authenticate', 'info');
});