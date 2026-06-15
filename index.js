const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isTouchDevice = window.matchMedia('(hover: none)').matches;

if (!prefersReducedMotion && !isTouchDevice) {
    const spotlight = document.createElement('div');
    spotlight.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9999;transition:opacity .4s;opacity:0;';
    document.body.appendChild(spotlight);

    document.addEventListener('mousemove', e => {
        spotlight.style.opacity = '1';
        spotlight.style.background = `radial-gradient(600px circle at ${e.clientX}px ${e.clientY}px, rgba(201,168,76,.12) 0%, rgba(201,168,76,.04) 35%, transparent 70%)`;
    });

    document.addEventListener('mouseleave', () => {
        spotlight.style.opacity = '0';
    });
}



const revealEls = document.querySelectorAll('.reveal');

if (prefersReducedMotion) {
    revealEls.forEach(el => el.classList.add('is-visible'));
} else {
    const revealObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('is-visible');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.15, rootMargin: '0px 0px -60px 0px' });

    revealEls.forEach(el => revealObserver.observe(el));
}



const menuToggle = document.getElementById('menu-toggle');
const navMenu = document.getElementById('nav-menu');

function closeMenu(){
    navMenu.classList.remove('is-open');
    menuToggle.setAttribute('aria-expanded', 'false');
}

menuToggle.addEventListener('click', () => {
    const isOpen = navMenu.classList.toggle('is-open');
    menuToggle.setAttribute('aria-expanded', String(isOpen));
});

navMenu.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', closeMenu);
});


const CART_STORAGE_KEY = 'coffeetech-cart';

const cartToggle = document.getElementById('cart-toggle');
const cartDrawer = document.getElementById('cart-drawer');
const cartOverlay = document.getElementById('cart-overlay');
const cartClose = document.getElementById('cart-close');
const cartItemsEl = document.getElementById('cart-items');
const cartEmptyEl = document.getElementById('cart-empty');
const cartCountEl = document.getElementById('cart-count');
const cartTotalEl = document.getElementById('cart-total-value');
const cartCheckoutBtn = document.getElementById('cart-checkout');

let cart = loadCart();

function loadCart(){
    try {
        const raw = localStorage.getItem(CART_STORAGE_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch (err) {
        return [];
    }
}

function saveCart(){
    try {
        localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch (err) {
    }
}

function formatPrice(value){
    return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function addToCart(button){
    const card = button.closest('.card');
    const name = card.dataset.name;
    const price = parseFloat(card.dataset.price);

    const existing = cart.find(item => item.name === name);
    if (existing) {
        existing.qty += 1;
    } else {
        cart.push({ name, price, qty: 1 });
    }

    saveCart();
    renderCart();
    bumpBadge();
    openCart();
}

function changeQty(name, delta){
    const item = cart.find(i => i.name === name);
    if (!item) return;

    item.qty += delta;
    if (item.qty <= 0) {
        cart = cart.filter(i => i.name !== name);
    }

    saveCart();
    renderCart();
}

function removeItem(name){
    cart = cart.filter(i => i.name !== name);
    saveCart();
    renderCart();
}


function getInitials(name){
    return name.split(' ').map(w => w[0]).join('').slice(0,2).toUpperCase();
}

function renderCart(){
    const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);
    const totalPrice = cart.reduce((sum, item) => sum + item.qty * item.price, 0);

    cartCountEl.textContent = totalItems;
    cartTotalEl.textContent = formatPrice(totalPrice);
    cartCheckoutBtn.disabled = cart.length === 0;

  
    const headerCount = document.getElementById('cart-header-count');
    if (headerCount) {
        headerCount.textContent = totalItems > 0 ? `${totalItems} ${totalItems === 1 ? 'item' : 'itens'}` : '';
    }

    cartItemsEl.innerHTML = '';

    if (cart.length === 0) {
        cartItemsEl.innerHTML = `
            <div class="cart-empty">
                <svg class="cart-empty-icon" xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#c9a84c" stroke-width="1" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/>
                    <line x1="3" y1="6" x2="21" y2="6"/>
                    <path d="M16 10a4 4 0 0 1-8 0"/>
                </svg>
                <p class="cart-empty-title">Carrinho vazio</p>
                <p class="cart-empty-sub">Adicione um café para começar sua experiência.</p>
            </div>
        `;
        return;
    }

    cart.forEach((item, i) => {
        const row = document.createElement('div');
        row.className = 'cart-item';
        row.style.animationDelay = `${i * 0.06}s`;
        row.innerHTML = `
            <div class="cart-item-dot" aria-hidden="true">${getInitials(item.name)}</div>
            <div class="cart-item-body">
                <h4>${item.name}</h4>
                <span class="cart-item-unit-price">${formatPrice(item.price)} / un.</span>
            </div>
            <div class="cart-item-right">
                <span class="cart-item-subtotal">${formatPrice(item.price * item.qty)}</span>
                <div class="cart-item-controls">
                    <button type="button" aria-label="Diminuir quantidade de ${item.name}" data-action="decrease">&minus;</button>
                    <span class="cart-item-qty">${item.qty}</span>
                    <button type="button" aria-label="Aumentar quantidade de ${item.name}" data-action="increase">&plus;</button>
                </div>
                <button class="cart-item-remove" type="button" aria-label="Remover ${item.name}">Remover</button>
            </div>
        `;

        row.querySelector('[data-action="decrease"]').addEventListener('click', () => changeQty(item.name, -1));
        row.querySelector('[data-action="increase"]').addEventListener('click', () => changeQty(item.name, 1));
        row.querySelector('.cart-item-remove').addEventListener('click', () => removeItem(item.name));

        cartItemsEl.appendChild(row);
    });
}

function bumpBadge(){
    cartCountEl.style.transform = 'scale(1.4)';
    cartCountEl.style.background = '#e8c97a';
    setTimeout(() => {
        cartCountEl.style.transform = '';
        cartCountEl.style.background = '';
    }, 300);
}

function openCart(){
    cartDrawer.classList.add('is-open');
    cartOverlay.classList.add('is-open');
    cartDrawer.setAttribute('aria-hidden', 'false');
    cartToggle.setAttribute('aria-expanded', 'true');
}

function closeCart(){
    cartDrawer.classList.remove('is-open');
    cartOverlay.classList.remove('is-open');
    cartDrawer.setAttribute('aria-hidden', 'true');
    cartToggle.setAttribute('aria-expanded', 'false');
}

cartToggle.addEventListener('click', () => {
    if (cartDrawer.classList.contains('is-open')) {
        closeCart();
    } else {
        openCart();
    }
});

cartClose.addEventListener('click', closeCart);
cartOverlay.addEventListener('click', closeCart);

document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
        closeCart();
        closeMenu();
    }
});

cartCheckoutBtn.addEventListener('click', () => {
    alert('Obrigado pela preferência! O checkout estará disponível em breve — em caso de dúvidas, fale com a gente pelo formulário de contato.');
});

renderCart();



const contactForm = document.getElementById('contact-form');
const formNote = document.getElementById('form-note');

contactForm.addEventListener('submit', e => {
    e.preventDefault();

    if (!contactForm.checkValidity()) {
        formNote.textContent = 'Preencha todos os campos antes de enviar.';
        formNote.classList.remove('is-success');
        return;
    }

    formNote.textContent = 'Mensagem enviada! Em breve nossa equipe entrará em contato.';
    formNote.classList.add('is-success');
    contactForm.reset();
});

const newsletterForm = document.getElementById('newsletter-form');
const newsletterNote = document.getElementById('newsletter-note');

if (newsletterForm) {
    newsletterForm.addEventListener('submit', e => {
        e.preventDefault();
        newsletterNote.textContent = '✓ Inscrição confirmada! Você receberá nossas novidades em breve.';
        newsletterForm.reset();
    });
}

/* ── Partículas de café no hero ───────────────────────── */
(function(){
    const canvas = document.getElementById('coffee-particles');
    if (!canvas || prefersReducedMotion) return;
    const ctx = canvas.getContext('2d');
    const hero = canvas.parentElement;

    function resize(){
        canvas.width  = hero.offsetWidth;
        canvas.height = hero.offsetHeight;
    }

    // Aguarda o layout estabilizar antes de inicializar
    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            resize();
            init();
        });
    });
    window.addEventListener('resize', resize);

    const COLORS = ['rgba(201,168,76,', 'rgba(232,201,122,', 'rgba(160,128,60,'];
    let particles = [];

    function makeParticle(fromBottom){
        const w = canvas.width;
        const h = canvas.height;
        return {
            x: Math.random() * w,
            y: fromBottom ? h + 10 : Math.random() * h,
            size: Math.random() * 3.5 + 1,
            speed: Math.random() * .4 + .15,
            drift: (Math.random() - .5) * .25,
            opacity: Math.random() * .45 + .1,
            color: COLORS[Math.floor(Math.random() * COLORS.length)],
            life: 0,
            maxLife: Math.random() * 220 + 100,
        };
    }

    function init(){
        particles = Array.from({ length: 40 }, () => makeParticle(false));
        draw();
    }

    function draw(){
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        particles.forEach((p, i) => {
            p.y    -= p.speed;
            p.x    += p.drift;
            p.life++;
            const alpha = p.opacity * (1 - (p.life / p.maxLife) ** 2);
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fillStyle = p.color + alpha + ')';
            ctx.fill();
            if (p.life >= p.maxLife || p.y < -10) {
                particles[i] = makeParticle(true);
            }
        });
        requestAnimationFrame(draw);
    }
})();

/* ── Ripple nos botões ──────────────────────────────────── */
document.querySelectorAll('.hero button, .card button, .contato-form button').forEach(btn => {
    btn.addEventListener('click', function(e){
        const rect = this.getBoundingClientRect();
        const r = document.createElement('span');
        r.className = 'ripple-effect';
        const size = Math.max(rect.width, rect.height);
        r.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - rect.left - size/2}px;top:${e.clientY - rect.top - size/2}px`;
        this.appendChild(r);
        setTimeout(() => r.remove(), 700);
    });
});

/* ── Contador animado nos stats ─────────────────────────── */
function animateCounter(el, target, suffix, duration){
    const isFloat = target % 1 !== 0;
    const start = performance.now();
    const update = (now) => {
        const p = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        const val = isFloat ? (eased * target).toFixed(1) : Math.round(eased * target);
        el.textContent = val + suffix;
        if (p < 1) requestAnimationFrame(update);
    };
    requestAnimationFrame(update);
}

const statEls = document.querySelectorAll('.sobre-stat strong');
const statData = [
    { target: 12, suffix: '' },
    { target: 27, suffix: 's' },
    { target: 98, suffix: '%' },
];

let statsAnimated = false;
const statsObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
        if (entry.isIntersecting && !statsAnimated) {
            statsAnimated = true;
            statEls.forEach((el, i) => {
                const d = statData[i];
                if (d) animateCounter(el, d.target, d.suffix, 1400);
            });
        }
    });
}, { threshold: 0.5 });

if (statEls.length) statsObserver.observe(statEls[0].closest('.sobre-stats'));

/* ── Carrossel de Depoimentos ───────────────────────────── */
(function(){
    const track    = document.querySelector('.depo-track');
    const cards    = Array.from(document.querySelectorAll('.depo-card'));
    const dotsWrap = document.querySelector('.depo-dots');
    const btnPrev  = document.querySelector('.depo-prev');
    const btnNext  = document.querySelector('.depo-next');
    if (!track || !cards.length) return;

    const total   = cards.length;
    const visible = () => window.innerWidth < 700 ? 1 : 2;
    let current   = 0;
    let autoTimer = null;

    /* Define largura dos cards dinamicamente */
    function setCardWidths(){
        const vis = visible();
        const wrapWidth = track.parentElement.offsetWidth;
        const cardWidth = wrapWidth / vis;
        cards.forEach(c => { c.style.width = cardWidth + 'px'; });
    }

    /* Cria dots — uma bolinha por posição navegável */
    const dotCount = () => total - visible() + 1;
    let dots = [];

    function buildDots(){
        dotsWrap.innerHTML = '';
        dots = Array.from({ length: dotCount() }, (_, i) => {
            const btn = document.createElement('button');
            btn.className = 'depo-dot';
            btn.setAttribute('role', 'tab');
            btn.setAttribute('aria-label', `Depoimento ${i + 1}`);
            btn.addEventListener('click', () => goTo(i));
            dotsWrap.appendChild(btn);
            return btn;
        });
    }

    function goTo(idx){
        current = ((idx % total) + total) % total;
        const vis = visible();
        const max = total - vis;
        const clamped = Math.min(current, max < 0 ? 0 : max);
        const cardWidth = track.parentElement.offsetWidth / vis;
        track.style.transform = `translateX(-${cardWidth * clamped}px)`;

        cards.forEach((c, i) => {
            const active = vis === 1
                ? i === current
                : i >= clamped && i < clamped + vis;
            c.classList.toggle('is-active', active);
        });

        dots.forEach((d, i) => d.classList.toggle('is-active', i === clamped));
    }

    function startAuto(){
        clearInterval(autoTimer);
        autoTimer = setInterval(() => goTo(current + 1), 4000);
    }

    btnPrev.addEventListener('click', () => { goTo(current - 1); startAuto(); });
    btnNext.addEventListener('click', () => { goTo(current + 1); startAuto(); });

    /* Swipe touch */
    let touchX = null;
    track.addEventListener('touchstart', e => { touchX = e.touches[0].clientX; }, { passive:true });
    track.addEventListener('touchend',   e => {
        if (touchX === null) return;
        const dx = e.changedTouches[0].clientX - touchX;
        if (Math.abs(dx) > 40) { goTo(current + (dx < 0 ? 1 : -1)); startAuto(); }
        touchX = null;
    });

    /* Pausa no hover */
    track.addEventListener('mouseenter', () => clearInterval(autoTimer));
    track.addEventListener('mouseleave', startAuto);

    window.addEventListener('resize', () => { buildDots(); setCardWidths(); goTo(current); });

    buildDots();
    setCardWidths();
    goTo(0);
    startAuto();
})();