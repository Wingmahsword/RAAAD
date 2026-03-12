/* =============================================
   RAAAD! ENERGY — Interactive JS
   Smooth scroll, parallax, cursor, counters
   ============================================= */

document.addEventListener('DOMContentLoaded', () => {

    // -------- LOADER --------
    const loader = document.getElementById('loader');
    window.addEventListener('load', () => {
        setTimeout(() => {
            loader.classList.add('hidden');
        }, 3500);
    });
    // Fallback if load event was already fired
    if (document.readyState === 'complete') {
        setTimeout(() => loader.classList.add('hidden'), 3500);
    }

    // -------- CUSTOM CURSOR --------
    const dot = document.getElementById('cursorDot');
    const ring = document.getElementById('cursorRing');
    let mouseX = 0, mouseY = 0;
    let ringX = 0, ringY = 0;

    // Hide on touch devices
    if ('ontouchstart' in window) {
        dot.style.display = 'none';
        ring.style.display = 'none';
    } else {
        document.addEventListener('mousemove', (e) => {
            mouseX = e.clientX;
            mouseY = e.clientY;
            dot.style.left = mouseX + 'px';
            dot.style.top = mouseY + 'px';
        });

        function animateRing() {
            ringX += (mouseX - ringX) * 0.12;
            ringY += (mouseY - ringY) * 0.12;
            ring.style.left = ringX + 'px';
            ring.style.top = ringY + 'px';
            requestAnimationFrame(animateRing);
        }
        animateRing();

        // Hover effect on interactive elements
        const hoverTargets = document.querySelectorAll('a, button, .product-card, .feature-card');
        hoverTargets.forEach(el => {
            el.addEventListener('mouseenter', () => ring.classList.add('hover'));
            el.addEventListener('mouseleave', () => ring.classList.remove('hover'));
        });
    }

    // -------- NAV HIDE/SHOW ON SCROLL --------
    const nav = document.getElementById('nav');
    let lastScrollY = 0;

    window.addEventListener('scroll', () => {
        const currentY = window.scrollY;
        if (currentY > lastScrollY && currentY > 100) {
            nav.classList.add('hide-nav');
        } else {
            nav.classList.remove('hide-nav');
        }
        lastScrollY = currentY;
    }, { passive: true });

    // -------- HERO PARALLAX (handled by webgl-can.js) --------

    // -------- INTERSECTION OBSERVER ANIMATIONS --------
    const animateElements = document.querySelectorAll('[data-animate]');

    const observerOptions = {
        root: null,
        rootMargin: '0px 0px -60px 0px',
        threshold: 0.15
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const delay = entry.target.dataset.delay || 0;
                setTimeout(() => {
                    entry.target.classList.add('visible');
                }, parseInt(delay));
                observer.unobserve(entry.target);
            }
        });
    }, observerOptions);

    animateElements.forEach(el => observer.observe(el));

    // -------- COUNTER ANIMATION --------
    const statNumbers = document.querySelectorAll('[data-count]');

    const counterObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const el = entry.target;
                const target = parseInt(el.dataset.count);
                const duration = 2000;
                const start = performance.now();

                function updateCount(now) {
                    const elapsed = now - start;
                    const progress = Math.min(elapsed / duration, 1);
                    // Ease out quart
                    const eased = 1 - Math.pow(1 - progress, 4);
                    const current = Math.round(target * eased);
                    el.textContent = current;
                    if (progress < 1) {
                        requestAnimationFrame(updateCount);
                    } else {
                        el.textContent = target;
                    }
                }

                requestAnimationFrame(updateCount);
                counterObserver.unobserve(el);
            }
        });
    }, { threshold: 0.5 });

    statNumbers.forEach(el => counterObserver.observe(el));

    // -------- SMOOTH SCROLL FOR NAV LINKS --------
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            const href = this.getAttribute('href');
            if (href === '#') return;
            e.preventDefault();
            const target = document.querySelector(href);
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });

    // -------- MARQUEE SPEED CONTROL ON SCROLL --------
    const marqueeTrack = document.querySelector('.marquee-track');
    if (marqueeTrack) {
        window.addEventListener('scroll', () => {
            const scrollSpeed = Math.min(Math.abs(window.scrollY) * 0.002, 3);
            marqueeTrack.style.animationDuration = Math.max(10, 25 - scrollSpeed * 5) + 's';
        }, { passive: true });
    }

});
