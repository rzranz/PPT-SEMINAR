/**
 * =========================================================================
 * STUDY READER CONTROLLER — UJIAN KOMPREHENSIF (29 TOPIK)
 * Fokus: Kenyamanan Baca, Navigasi Cepat, Progress Sidang, & Mode Malam
 * =========================================================================
 */

'use strict';

const STORAGE_MASTERY_KEY = 'kompre_mastered_ids_v1';
const STORAGE_THEME_KEY = 'kompre_dark_mode_v1';

let activeTopicId = 1;
let activeCategory = 'all';
let searchQuery = '';
let masteredIds = new Set();

// =========================================================================
// 1. INITIALIZATION
// =========================================================================
document.addEventListener('DOMContentLoaded', () => {
    loadSavedState();
    parseHashTopic();
    bindUIEvents();
    renderSidebar();
    renderActiveTopic();
});

function loadSavedState() {
    try {
        const savedMastery = JSON.parse(localStorage.getItem(STORAGE_MASTERY_KEY) || '[]');
        if (Array.isArray(savedMastery)) {
            masteredIds = new Set(savedMastery.map(Number));
        }
        const isDark = localStorage.getItem(STORAGE_THEME_KEY) === 'true';
        if (isDark) {
            document.body.classList.add('dark-mode');
            updateThemeButton(true);
        }
    } catch (e) {
        console.warn('Could not load saved state:', e);
    }
}

function parseHashTopic() {
    const match = window.location.hash.match(/^#topik-(\d+)$/);
    if (match) {
        const id = Number(match[1]);
        if (window.KOMPRE_TOPICS.some(t => t.id === id)) {
            activeTopicId = id;
        }
    }
}

// =========================================================================
// 2. EVENT BINDINGS
// =========================================================================
function bindUIEvents() {
    const searchInput = document.getElementById('topicSearchInput');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            searchQuery = e.target.value.trim().toLowerCase();
            renderSidebar();
        });
    }

    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            activeCategory = btn.getAttribute('data-filter') || 'all';
            renderSidebar();
        });
    });

    const themeBtn = document.getElementById('btnThemeToggle');
    if (themeBtn) {
        themeBtn.addEventListener('click', () => {
            const isDark = document.body.classList.toggle('dark-mode');
            localStorage.setItem(STORAGE_THEME_KEY, String(isDark));
            updateThemeButton(isDark);
        });
    }

    const mobileMenuBtn = document.getElementById('btnMobileMenu');
    const backdrop = document.getElementById('sidebarBackdrop');
    if (mobileMenuBtn) {
        mobileMenuBtn.addEventListener('click', () => {
            document.body.classList.toggle('sidebar-open');
        });
    }
    if (backdrop) {
        backdrop.addEventListener('click', () => {
            document.body.classList.remove('sidebar-open');
        });
    }

    document.addEventListener('keydown', (e) => {
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
        if (e.key === 'ArrowRight') {
            goToAdjacentTopic(1);
        } else if (e.key === 'ArrowLeft') {
            goToAdjacentTopic(-1);
        }
    });

    window.addEventListener('hashchange', () => {
        parseHashTopic();
        renderSidebar();
        renderActiveTopic();
    });
}

function updateThemeButton(isDark) {
    const icon = document.getElementById('themeIcon');
    const label = document.getElementById('themeLabel');
    if (icon) {
        icon.className = isDark ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
    }
    if (label) {
        label.textContent = isDark ? 'Mode Terang' : 'Mode Malam';
    }
}

// =========================================================================
// 3. SIDEBAR RENDERING & SEARCH FILTER
// =========================================================================
function getFilteredTopics() {
    return window.KOMPRE_TOPICS.filter(topic => {
        if (activeCategory !== 'all' && topic.category !== activeCategory) {
            return false;
        }
        if (searchQuery) {
            const haystack = `${topic.id} ${topic.title} ${topic.summary} ${topic.takeaway} ${topic.html}`.toLowerCase();
            return haystack.includes(searchQuery);
        }
        return true;
    });
}

function renderSidebar() {
    const listEl = document.getElementById('topicNavList');
    if (!listEl) return;

    const filtered = getFilteredTopics();
    listEl.innerHTML = '';

    if (filtered.length === 0) {
        listEl.innerHTML = `<div style="padding: 20px; text-align: center; color: var(--text-muted); font-size: 13.5px;">Topik tidak ditemukan.</div>`;
        updateMasteryBadge();
        return;
    }

    let lastGroup = null;
    filtered.forEach(topic => {
        if (topic.category !== lastGroup) {
            lastGroup = topic.category;
            const groupLabel = document.createElement('div');
            groupLabel.className = 'topic-nav-group-label';
            groupLabel.textContent = topic.category === 'pendidikan'
                ? 'Bagian I: Pendidikan (1–19)'
                : 'Bagian II: Fisika (20–29)';
            listEl.appendChild(groupLabel);
        }

        const btn = document.createElement('button');
        btn.className = 'topic-nav-item' + (topic.id === activeTopicId ? ' active' : '');
        const numStr = topic.id < 10 ? '0' + topic.id : String(topic.id);
        const checkHtml = masteredIds.has(topic.id)
            ? '<i class="fa-solid fa-circle-check topic-check-icon" title="Sudah Paham"></i>'
            : '';

        btn.innerHTML = `
            <span class="topic-nav-num">${numStr}</span>
            <span class="topic-nav-title">${topic.title}</span>
            ${checkHtml}
        `;
        btn.addEventListener('click', () => {
            selectTopic(topic.id);
            document.body.classList.remove('sidebar-open');
        });
        listEl.appendChild(btn);
    });

    updateMasteryBadge();
}

function updateMasteryBadge() {
    const badge = document.getElementById('masteryCounter');
    if (badge) {
        badge.textContent = `${masteredIds.size} / ${window.KOMPRE_TOPICS.length} Paham`;
    }
}

// =========================================================================
// 4. TOPIC SELECTION & READER RENDERING
// =========================================================================
function selectTopic(topicId) {
    activeTopicId = topicId;
    window.history.replaceState(null, '', `#topik-${topicId}`);
    renderSidebar();
    renderActiveTopic();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function goToAdjacentTopic(delta) {
    const idx = window.KOMPRE_TOPICS.findIndex(t => t.id === activeTopicId);
    if (idx === -1) return;
    const nextIdx = idx + delta;
    if (nextIdx >= 0 && nextIdx < window.KOMPRE_TOPICS.length) {
        selectTopic(window.KOMPRE_TOPICS[nextIdx].id);
    }
}

function toggleMastery(topicId) {
    if (masteredIds.has(topicId)) {
        masteredIds.delete(topicId);
    } else {
        masteredIds.add(topicId);
    }
    try {
        localStorage.setItem(STORAGE_MASTERY_KEY, JSON.stringify([...masteredIds]));
    } catch (e) {
        console.warn('Could not save mastery:', e);
    }
    renderSidebar();
    renderActiveTopic();
}

function renderActiveTopic() {
    const container = document.getElementById('readerContainer');
    if (!container) return;

    const idx = window.KOMPRE_TOPICS.findIndex(t => t.id === activeTopicId);
    const topic = window.KOMPRE_TOPICS[idx] || window.KOMPRE_TOPICS[0];
    const prevTopic = idx > 0 ? window.KOMPRE_TOPICS[idx - 1] : null;
    const nextTopic = idx < window.KOMPRE_TOPICS.length - 1 ? window.KOMPRE_TOPICS[idx + 1] : null;
    const isMastered = masteredIds.has(topic.id);
    const numStr = topic.id < 10 ? '0' + topic.id : String(topic.id);

    container.innerHTML = `
        <div class="topic-hero-card">
            <div class="topic-meta-row">
                <span class="topic-badge ${topic.category === 'fisika' ? 'physics' : ''}">
                    <i class="fa-solid ${topic.category === 'fisika' ? 'fa-atom' : 'fa-book-open'}"></i>
                    Topik ${numStr} / 29 &bull; ${topic.categoryLabel}
                </span>
                <button class="mastery-toggle-btn ${isMastered ? 'mastered' : ''}" onclick="toggleMastery(${topic.id})">
                    <i class="fa-${isMastered ? 'solid' : 'regular'} fa-circle-check"></i>
                    ${isMastered ? 'Sudah Paham' : 'Tandai Sudah Paham'}
                </button>
            </div>
            <h1 class="topic-heading">${topic.id}. ${topic.title}</h1>
            <p style="margin: 0; font-size: 14.5px; color: var(--text-muted);">${topic.summary}</p>
        </div>

        ${topic.html}

        <div class="study-takeaway">
            <div class="study-takeaway-label">
                <i class="fa-solid fa-lightbulb"></i> Inti Jawaban Sidang (Kesimpulan)
            </div>
            <p>${topic.takeaway}</p>
        </div>

        <div class="reader-footer-nav">
            <button class="nav-step-btn" ${prevTopic ? `onclick="selectTopic(${prevTopic.id})"` : 'disabled'}>
                <i class="fa-solid fa-arrow-left"></i>
                <span>${prevTopic ? `${prevTopic.id}. ${prevTopic.title}` : 'Awal Materi'}</span>
            </button>
            <button class="nav-step-btn" ${nextTopic ? `onclick="selectTopic(${nextTopic.id})"` : 'disabled'}>
                <span>${nextTopic ? `${nextTopic.id}. ${nextTopic.title}` : 'Akhir Materi'}</span>
                <i class="fa-solid fa-arrow-right"></i>
            </button>
        </div>
    `;

    renderMathFormulas(container);
}

// =========================================================================
// 5. KATEX MATH FORMULA RENDERER
// =========================================================================
function renderMathFormulas(targetEl) {
    if (typeof renderMathInElement === 'function') {
        renderMathInElement(targetEl || document.body, {
            delimiters: [
                { left: '$$', right: '$$', display: true },
                { left: '$', right: '$', display: false }
            ],
            throwOnError: false
        });
    }
}
