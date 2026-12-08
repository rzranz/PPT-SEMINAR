/**
 * =========================================================================
 * PRESENTATION LOGIC & CONTROLLER
 * Ujian Komprehensif (Pendidikan & Fisika — 29 Topik)
 * Jurusan Pendidikan Fisika — UIN Sunan Gunung Djati Bandung
 * =========================================================================
 */

'use strict';

let mouseIdleTimer = null;
let timerSeconds = 0;
let timerInterval = null;
let timerRunning = true;

// =========================================================================
// 1. REVEAL.JS INITIALIZATION & CORE CONFIG
// =========================================================================
Reveal.initialize({
    width: 1280,
    height: 720,
    margin: 0.02,
    minScale: 0.2,
    maxScale: 2.5,
    hash: true,
    history: true,
    center: false,
    controls: false,
    transition: 'slide',
    backgroundTransition: 'fade',
    transitionSpeed: 'fast',
    overview: true,
    keyboard: true,
    touch: true,
    mouseWheel: false
});

Reveal.on('ready', event => {
    initSlideJumpMenu();
    updateCustomUI(event.indexh);
    renderMathFormulas();
    animateCountersInSlide(event.currentSlide);
    startTimer();
});

Reveal.on('slidechanged', event => {
    updateCustomUI(event.indexh);
    animateCountersInSlide(event.currentSlide);
    if (event.indexh === Reveal.getTotalSlides() - 1) {
        setTimeout(fireConfetti, 400);
    }
});

// =========================================================================
// 2. PER-SLIDE INTERACTIVE TAB SWITCHER & TOPIC JUMP
// =========================================================================
function switchSlideTab(btnEl, tabId) {
    if (!btnEl) return;
    const section = btnEl.closest('section');
    if (!section) return;

    section.querySelectorAll('.kompre-tab-btn').forEach(btn => btn.classList.remove('active'));
    section.querySelectorAll('.kompre-tab-panel').forEach(panel => panel.classList.remove('active'));

    btnEl.classList.add('active');
    const targetPanel = section.querySelector('#' + tabId);
    if (targetPanel) {
        targetPanel.classList.add('active');
    }
}

function jumpToTopic(slideIdx, tabId) {
    Reveal.slide(slideIdx);
    if (!tabId) return;

    setTimeout(() => {
        const slides = document.querySelectorAll('.reveal .slides > section');
        const targetSlide = slides[slideIdx];
        if (!targetSlide) return;

        const targetBtn = targetSlide.querySelector(`.kompre-tab-btn[data-tab="${tabId}"]`);
        if (targetBtn) {
            switchSlideTab(targetBtn, tabId);
        }
    }, 60);
}

// Micro-Interaction: Animated Number Counter on Slide Enter
function animateCountersInSlide(slideEl) {
    if (!slideEl) return;
    const counters = slideEl.querySelectorAll('.count-up');
    counters.forEach(el => {
        const target = parseFloat(el.getAttribute('data-target'));
        const decimals = parseInt(el.getAttribute('data-decimals') || '0', 10);
        const suffix = el.getAttribute('data-suffix') || '';
        const useComma = el.getAttribute('data-comma') === 'true';
        if (isNaN(target)) return;

        const duration = 900;
        const startTime = performance.now();

        function step(now) {
            const progress = Math.min((now - startTime) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            const currentVal = (target * eased).toFixed(decimals);
            el.textContent = (useComma ? currentVal.replace('.', ',') : currentVal) + suffix;
            if (progress < 1) {
                requestAnimationFrame(step);
            }
        }
        requestAnimationFrame(step);
    });
}

// =========================================================================
// 3. FULLSCREEN PRESENTATION MODE CONTROLLER
// =========================================================================
function togglePresentationMode() {
    if (!document.fullscreenElement) {
        const docEl = document.documentElement;
        const requestFs = docEl.requestFullscreen ||
                          docEl.webkitRequestFullscreen ||
                          docEl.mozRequestFullScreen ||
                          docEl.msRequestFullscreen;
        if (requestFs) {
            requestFs.call(docEl).catch(err => {
                console.warn('Fullscreen request failed:', err);
            });
        }
    } else {
        const exitFs = document.exitFullscreen ||
                       document.webkitExitFullscreen ||
                       document.mozCancelFullScreen ||
                       document.msExitFullscreen;
        if (exitFs) {
            exitFs.call(document);
        }
    }
}

const btnFullscreen = document.getElementById('btnFullscreen');
if (btnFullscreen) {
    btnFullscreen.addEventListener('click', togglePresentationMode);
}

['fullscreenchange', 'webkitfullscreenchange', 'mozfullscreenchange', 'MSFullscreenChange'].forEach(evt => {
    document.addEventListener(evt, handleFullscreenSync);
});

function handleFullscreenSync() {
    const isFull = !!(document.fullscreenElement ||
                      document.webkitFullscreenElement ||
                      document.mozFullScreenElement ||
                      document.msFullscreenElement);

    document.body.classList.toggle('is-fullscreen', isFull);

    const fsLabel = document.getElementById('fsBtnLabel');
    if (fsLabel) {
        fsLabel.textContent = isFull ? 'Keluar (ESC)' : 'Presentasi (F)';
    }

    setTimeout(() => {
        Reveal.layout();
    }, 180);
}

let windowResizeTimer = null;
window.addEventListener('resize', () => {
    clearTimeout(windowResizeTimer);
    windowResizeTimer = setTimeout(() => {
        Reveal.layout();
    }, 150);
});

const floatingBar = document.getElementById('floating-presentation-bar');
document.addEventListener('mousemove', () => {
    if (document.body.classList.contains('is-fullscreen') && floatingBar) {
        floatingBar.classList.remove('idle-fade');
        clearTimeout(mouseIdleTimer);
        mouseIdleTimer = setTimeout(() => {
            floatingBar.classList.add('idle-fade');
        }, 2800);
    }
});

document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

    if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        togglePresentationMode();
    } else if (e.key === 'j' || e.key === 'J') {
        e.preventDefault();
        const menu = document.getElementById('slide-jump-menu');
        if (menu) {
            menu.style.display = menu.style.display === 'flex' ? 'none' : 'flex';
        }
    }
});

// =========================================================================
// 4. KATEX MATH FORMULA AUTO-RENDER
// =========================================================================
function renderMathFormulas() {
    if (typeof renderMathInElement === 'function') {
        renderMathInElement(document.body, {
            delimiters: [
                { left: '$$', right: '$$', display: true },
                { left: '$', right: '$', display: false }
            ],
            throwOnError: false
        });
    }
}

// =========================================================================
// 5. UI SYNCHRONIZATION (BREADCRUMB, PROGRESS BAR, COUNTER)
// =========================================================================
function updateCustomUI(index) {
    const total = Reveal.getTotalSlides();
    const current = index + 1;

    const formattedCurrent = current < 10 ? '0' + current : current;
    const formattedTotal = total < 10 ? '0' + total : total;
    const counterText = `${formattedCurrent} / ${formattedTotal}`;

    const badge = document.getElementById('slideNumberBadge');
    if (badge) badge.textContent = counterText;

    const floatingCounter = document.getElementById('floatingCounterBadge');
    if (floatingCounter) floatingCounter.textContent = counterText;

    const progressBar = document.getElementById('deck-progress-bar');
    if (progressBar) {
        progressBar.style.width = ((current / total) * 100) + '%';
    }

    const currentSection = Reveal.getCurrentSlide();
    const slideTitle = currentSection ? (currentSection.getAttribute('data-title') || 'Ujian Komprehensif') : '';
    const breadcrumb = document.getElementById('current-slide-breadcrumb');
    if (breadcrumb) {
        breadcrumb.textContent = `Slide ${current}: ${slideTitle}`;
    }

    document.querySelectorAll('.jump-item').forEach((item, idx) => {
        item.classList.toggle('active', idx === index);
    });
}

// =========================================================================
// 6. QUICK SLIDE JUMP MENU DRAWER
// =========================================================================
function initSlideJumpMenu() {
    const menuContainer = document.getElementById('slide-jump-menu');
    if (!menuContainer) return;

    menuContainer.innerHTML = '';
    const slides = document.querySelectorAll('.reveal .slides > section');

    slides.forEach((slide, idx) => {
        const title = slide.getAttribute('data-title') || `Slide ${idx + 1}`;
        const item = document.createElement('div');
        item.className = 'jump-item' + (idx === 0 ? ' active' : '');
        item.innerHTML = `
            <span class="jump-num">${idx + 1 < 10 ? '0' + (idx + 1) : idx + 1}</span>
            <span>${title}</span>
        `;
        item.addEventListener('click', () => {
            Reveal.slide(idx);
            menuContainer.style.display = 'none';
        });
        menuContainer.appendChild(item);
    });

    const btnJump = document.getElementById('btnToggleJump');
    if (btnJump) {
        btnJump.addEventListener('click', (e) => {
            e.stopPropagation();
            menuContainer.style.display = menuContainer.style.display === 'flex' ? 'none' : 'flex';
        });
    }

    document.addEventListener('click', (e) => {
        if (!e.target.closest('#slide-jump-menu') && !e.target.closest('#btnToggleJump')) {
            menuContainer.style.display = 'none';
        }
    });
}

// =========================================================================
// 7. LIVE PRESENTATION STOPWATCH
// =========================================================================
function startTimer() {
    if (timerInterval) clearInterval(timerInterval);
    timerInterval = setInterval(() => {
        if (timerRunning) {
            timerSeconds++;
            const mins = Math.floor(timerSeconds / 60);
            const secs = timerSeconds % 60;
            const timerEl = document.getElementById('timerText');
            if (timerEl) {
                timerEl.textContent =
                    (mins < 10 ? '0' + mins : mins) + ':' + (secs < 10 ? '0' + secs : secs);
            }
        }
    }, 1000);
}

const timerBox = document.getElementById('sessionTimer');
if (timerBox) {
    timerBox.addEventListener('click', () => {
        timerRunning = !timerRunning;
        timerBox.style.opacity = timerRunning ? '1' : '0.6';
    });

    timerBox.addEventListener('dblclick', () => {
        timerSeconds = 0;
        const timerEl = document.getElementById('timerText');
        if (timerEl) timerEl.textContent = '00:00';
    });
}

// =========================================================================
// 8. CELEBRATION CONFETTI (CLOSING SLIDE)
// =========================================================================
function fireConfetti() {
    if (typeof confetti === 'function') {
        confetti({
            particleCount: 120,
            spread: 80,
            origin: { y: 0.6 },
            colors: ['#1b5e3a', '#65c447', '#53a497', '#f59e0b']
        });
    }
}
