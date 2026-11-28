// product.js — shows the logged-in user's cart(s) from Fake Store API
document.addEventListener('DOMContentLoaded', async () => {
  const token = localStorage.getItem('fakeStoreToken');
  const user = localStorage.getItem('fakeStoreUser');
  const userId = localStorage.getItem('fakeStoreUserId');
  const cachedCarts = localStorage.getItem('fakeStoreCarts');

  const greeting = document.getElementById('greeting');
  const logoutBtn = document.getElementById('logoutBtn');
  const summary = document.getElementById('summary');
  const statusDiv = document.getElementById('status');
  const grid = document.getElementById('cartGrid');

  // ---- guard: must be logged in ----
  if (!token || !userId) {
    window.location.replace('../pages/login.html');
    return;
  }

  greeting.textContent = `hi, ${user || 'user'}`;

  // ---- logout ----
  logoutBtn.addEventListener('click', () => {
    ['fakeStoreToken', 'fakeStoreUser', 'fakeStoreUserId', 'fakeStoreCarts']
      .forEach((k) => localStorage.removeItem(k));
    window.location.href = 'login.html';
  });

  try {
    // 1. get the user's carts (use cache from login if present, else fetch)
    let carts;
    if (cachedCarts) {
      carts = JSON.parse(cachedCarts);
    } else {
      const res = await fetch(`https://fakestoreapi.com/carts/user/${userId}`);
      if (!res.ok) throw new Error(`status ${res.status}`);
      carts = await res.json();
      localStorage.setItem('fakeStoreCarts', JSON.stringify(carts));
    }

    if (!Array.isArray(carts) || carts.length === 0) {
      statusDiv.textContent = '🛒 your cart is empty.';
      return;
    }

    // 2. fetch all products so we can show names/images/prices
    const prodRes = await fetch('https://fakestoreapi.com/products');
    if (!prodRes.ok) throw new Error(`products status ${prodRes.status}`);
    const products = await prodRes.json();
    const productMap = new Map(products.map((p) => [p.id, p]));

    statusDiv.style.display = 'none';

    // 3. compute overall summary
    let totalItems = 0;
    let totalSpent = 0;

    // 4. render each cart as a card
    carts.forEach((cart, cartIndex) => {
      const card = document.createElement('article');
      card.className = 'cart-card';
      card.style.animationDelay = `${cartIndex * 60}ms`;

      // order head
      const head = document.createElement('div');
      head.className = 'order-head';
      head.innerHTML = `
        <span class="order-id">order #${cart.id}</span>
        <span class="order-date">${new Date(cart.date).toLocaleDateString()}</span>
      `;
      card.appendChild(head);

      let cartTotal = 0;

      // line items
      cart.products.forEach((item) => {
        const p = productMap.get(item.productId);
        const price = p ? p.price : 0;
        const lineTotal = price * item.quantity;
        cartTotal += lineTotal;
        totalItems += item.quantity;
        totalSpent += lineTotal;

        const row = document.createElement('div');
        row.className = 'line-item';
        row.innerHTML = `
          <div class="thumb">
            <img src="${p ? p.image : ''}" alt="${p ? p.title : 'product'}" loading="lazy">
          </div>
          <div class="meta">
            <div class="name">${p ? p.title : `product #${item.productId}`}</div>
            <div class="qty">qty: ${item.quantity} · $${price.toFixed(2)} each</div>
          </div>
          <div class="line-price">$${lineTotal.toFixed(2)}</div>
        `;
        card.appendChild(row);
      });

      // card total
      const totalRow = document.createElement('div');
      totalRow.className = 'card-total';
      totalRow.innerHTML = `
        <span>order total</span>
        <span class="amount">$${cartTotal.toFixed(2)}</span>
      `;
      card.appendChild(totalRow);

      grid.appendChild(card);
    });

    // 5. summary pills
    summary.innerHTML = `
      <span class="pill">👤 user <strong>${user}</strong></span>
      <span class="pill">🧾 orders <strong>${carts.length}</strong></span>
      <span class="pill">📦 items <strong>${totalItems}</strong></span>
      <span class="pill">💰 total <strong>$${totalSpent.toFixed(2)}</strong></span>
    `;
  } catch (err) {
    console.error('failed to load cart:', err);
    statusDiv.textContent = '⚠️ could not load your cart. try again later.';
    statusDiv.classList.add('error');
  }
});