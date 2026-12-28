let cart = JSON.parse(localStorage.getItem('cart') || '{}'), search = '';
const rs = n => '₹' + n.toLocaleString('en-IN');
function setQty(id, n) { n > 0 ? cart[id] = Math.min(n, 20) : delete cart[id]; localStorage.setItem('cart', JSON.stringify(cart)); }
async function route() {
  const [page, id] = location.hash.slice(1).split('/'), count = Object.values(cart).reduce((a, b) => a + b, 0);
  nav([['#', 'Shop'], ['#cart', `Cart (${count})`], ['#orders', 'Orders']]);
  if (page === 'login' || (page === 'orders' && !me)) return authView();
  const all = await api('/products'), view = $('#app');
  const add = () => on('[data-add]', b => { setQty(b.dataset.add, (cart[b.dataset.add] || 0) + 1); toast('Added to cart'); route(); });
  if (page === 'product') {
    const p = all.find(x => x.id == id); if (!p) return location.hash = '#';
    view.innerHTML = h`<div class="grid"><div class="art" style="height:320px;font-size:160px">${p.icon}</div><div><h1>${p.name}</h1><p>${p.info}</p><h2>${rs(p.price)}</h2><button data-add="${p.id}">Add to cart</button></div></div>`;
  } else if (page === 'cart') {
    const rows = all.filter(p => cart[p.id]);
    view.innerHTML = h`<div class="narrow"><h1>Your cart</h1>${rows.map(p => h`<div class="card row"><b>${p.icon} ${p.name}</b><span><button class="ghost" data-q="${p.id}" data-d="-1">−</button> ${cart[p.id]} <button class="ghost" data-q="${p.id}" data-d="1">+</button></span><b>${rs(p.price * cart[p.id])}</b></div>`)}
    ${rows.length ? h`<form><h2>Total ${rs(rows.reduce((s, p) => s + p.price * cart[p.id], 0))}</h2><textarea name="address" placeholder="Full delivery address" required></textarea><button>Place order (cash on delivery)</button></form>` : h`<p>Your cart is empty. <a href="#">Browse products</a></p>`}</div>`;
    on('[data-q]', b => { setQty(b.dataset.q, cart[b.dataset.q] + +b.dataset.d); route(); });
    form('form', async d => { if (!me) return location.hash = '#login'; await api('/orders', { ...d, cart }); cart = {}; localStorage.removeItem('cart'); toast('Order placed'); location.hash = '#orders'; });
  } else if (page === 'orders') {
    const orders = await api('/orders');
    view.innerHTML = h`<div class="narrow"><h1>Your orders</h1>${orders.map(o => h`<div class="card"><div class="row"><b>Order #${o.id}</b><b>${rs(o.total)}</b></div>${JSON.parse(o.items).map(i => h`<div>${i.qty} × ${i.name}</div>`)}<small>${o.address}</small></div>`)}${orders.length ? '' : 'No orders yet.'}</div>`;
  } else {
    view.innerHTML = h`<div class="hero"><h1>Good things,<br>delivered.</h1><p>Everyday tech and gear at honest prices.</p></div><input id="s" placeholder="Search products" value="${search}"><div class="grid" id="list"></div>`;
    const draw = () => { $('#list').innerHTML = h`${all.filter(p => p.name.toLowerCase().includes(search.toLowerCase())).map(p => h`<div class="card"><a href="#product/${p.id}"><div class="art">${p.icon}</div><h3>${p.name}</h3></a><div class="row"><b>${rs(p.price)}</b><button data-add="${p.id}">Add to cart</button></div></div>`)}`; add(); };
    $('#s').oninput = e => { search = e.target.value; draw(); }; draw();
  }
  add();
}
route();
