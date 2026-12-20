const PHONE_URL = new URL('./phone/index.html', import.meta.url).href;
const OVERLAY_ID = 'xs-phone-overlay';
const IFRAME_ID = 'xs-phone-frame';

let overlay = null;
let iframe = null;
let loadedOnce = false;
let previousBodyOverflow = '';

const CAT_SVG = `
<svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
  <path d="M7.7 14.1 5.7 6.2c-.2-.9.8-1.5 1.5-.9l5.6 4.1" fill="#fff" stroke="#3f464e" stroke-width="1" stroke-linejoin="round"></path>
  <path d="M24.3 14.1l2-7.9c.2-.9-.8-1.5-1.5-.9l-5.6 4.1" fill="#fff" stroke="#3f464e" stroke-width="1" stroke-linejoin="round"></path>
  <path d="M8.4 12.2 7.1 7.9l3.6 2.6" fill="#f4bec6"></path>
  <path d="M23.6 12.2l1.3-4.3-3.6 2.6" fill="#f4bec6"></path>
  <path d="M16 9.6c4.8 0 8.6 3.4 8.6 8 0 4.4-3.6 7.3-8.6 7.3S7.4 22 7.4 17.6c0-4.6 3.8-8 8.6-8z" fill="#fff" stroke="#3f464e" stroke-width="1"></path>
  <path d="M12.1 17.8c.5-.7 1.4-.7 1.9 0" stroke="#4a5058" stroke-width="1.45" stroke-linecap="round"></path>
  <path d="M18 17.8c.5-.7 1.4-.7 1.9 0" stroke="#4a5058" stroke-width="1.45" stroke-linecap="round"></path>
  <path d="M15.3 20.2h1.4l-.7.8z" fill="#e6a0a9"></path>
  <path d="M14.3 22c.6.7 2.8.7 3.4 0" stroke="#4a5058" stroke-width="1.1" stroke-linecap="round"></path>
  <path d="M7.2 18.6 4.2 17.9M7.2 20.8 4.4 21.6M24.8 18.6l3-.7M24.8 20.8l2.8.8" stroke="#4a5058" stroke-width="1" stroke-linecap="round"></path>
  <circle cx="10.4" cy="20.2" r="1.25" fill="#f4bcc4" opacity=".72"></circle>
  <circle cx="21.6" cy="20.2" r="1.25" fill="#f4bcc4" opacity=".72"></circle>
</svg>`;

const FISH_SVG = `
<svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
  <path d="M23 16.6 29 12.6c.7-.5 1.5.1 1.5.9v6.2c0 .8-.8 1.4-1.5.9l-6-4" fill="#fff" stroke="#3f464e" stroke-width="1" stroke-linejoin="round"></path>
  <ellipse cx="13.9" cy="16.6" rx="9.2" ry="6.6" fill="#fff" stroke="#3f464e" stroke-width="1"></ellipse>
  <path d="M12.7 10.4 14.6 7.4c.3-.4.8-.4 1.2 0l2 2.9" fill="#fff" stroke="#3f464e" stroke-width="1" stroke-linejoin="round"></path>
  <path d="M13.6 22.7 15.4 25.3c.3.4.9.4 1.3 0l1.7-2.5" fill="#fff" stroke="#3f464e" stroke-width="1" stroke-linejoin="round"></path>
  <circle cx="9.2" cy="15" r="1.35" fill="#3f464e"></circle>
  <circle cx="8.8" cy="14.6" r=".35" fill="#fff"></circle>
  <path d="M6.5 18.6c.6.5 1.4.5 2 0" stroke="#4a5058" stroke-width="1" stroke-linecap="round"></path>
  <circle cx="11.4" cy="19" r="1.15" fill="#f4bcc4" opacity=".7"></circle>
  <path d="M17 14.8c1 .7 1.6 1.4 1.9 2.1M19.6 13.9c.9.6 1.4 1.3 1.7 2" stroke="#a5abb1" stroke-width=".8" stroke-linecap="round"></path>
</svg>`;

const PHONE_SVG = `
<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"
     stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <rect x="6.5" y="2.5" width="11" height="19" rx="2.8"></rect>
  <path d="M10.5 5.2h3"></path>
  <circle cx="12" cy="18.3" r="0.7" fill="currentColor" stroke="none"></circle>
</svg>`;

let currentPet = 'cat';
try {
    if (localStorage.getItem('xs-pet') === 'fish') {
        currentPet = 'fish';
    }
} catch {
    currentPet = 'cat';
}

function applyPet() {
    const floater = document.getElementById('xs-floater');
    if (floater) {
        floater.innerHTML = currentPet === 'fish' ? FISH_SVG : CAT_SVG;
        floater.dataset.pet = currentPet;
        floater.title = currentPet === 'fish'
            ? '打开小手机（可拖动，菜单里可换猫猫）'
            : '打开小手机（可拖动，菜单里可换鱼鱼）';
        floater.setAttribute('aria-label', '打开小手机');
    }
    const toggle = document.getElementById('xs-pet-toggle');
    if (toggle) {
        toggle.innerHTML = `
            <div class="extensionsMenuExtensionButton xs-menu-icon">${currentPet === 'fish' ? CAT_SVG : FISH_SVG}</div>
            <span>${currentPet === 'fish' ? '换成小猫猫' : '换成小鱼鱼'}</span>
        `;
    }
}

function setPet(pet) {
    currentPet = pet === 'fish' ? 'fish' : 'cat';
    try {
        localStorage.setItem('xs-pet', currentPet);
    } catch {
        // ignore storage failures
    }
    applyPet();
}

function makeOverlay() {
    if (overlay) {
        return;
    }

    overlay = document.createElement('dialog');
    overlay.id = OVERLAY_ID;
    overlay.className = 'xs-phone-overlay';
    overlay.setAttribute('aria-hidden', 'true');
    overlay.setAttribute('aria-label', '小手机');
    overlay.innerHTML = `
        <div class="xs-phone-frame">
            <div class="xs-phone-loading" id="xs-phone-loading">
                <div class="xs-phone-spinner"></div>
                <span>小手机启动中</span>
            </div>
            <iframe id="${IFRAME_ID}" title="小手机" allow="clipboard-read; clipboard-write"></iframe>
            <button class="xs-phone-close" type="button" aria-label="关闭小手机" title="关闭小手机（Esc）">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
                    <path d="M6 6l12 12M18 6L6 18"></path>
                </svg>
            </button>
        </div>
    `;
    document.body.appendChild(overlay);
    iframe = overlay.querySelector('#' + IFRAME_ID);
    iframe.addEventListener('load', () => {
        const loading = overlay.querySelector('#xs-phone-loading');
        if (loading) {
            loading.classList.add('xs-hidden');
        }
        loadedOnce = true;
    });
    overlay.addEventListener('click', (event) => {
        if (event.target === overlay) {
            closePhone();
        }
    });
    overlay.querySelector('.xs-phone-close').addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        closePhone();
    });
    overlay.addEventListener('cancel', (event) => {
        event.preventDefault();
        closePhone();
    });
    overlay.addEventListener('close', () => {
        overlay.classList.remove('xs-open');
        overlay.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = previousBodyOverflow || '';
    });
}

function fitOverlayToViewport() {
    if (!overlay || !overlay.classList.contains('xs-open')) {
        return;
    }
    const viewport = window.visualViewport;
    const width = viewport ? viewport.width : window.innerWidth;
    const height = viewport ? viewport.height : window.innerHeight;
    const left = viewport ? viewport.offsetLeft : 0;
    const top = viewport ? viewport.offsetTop : 0;
    overlay.style.setProperty('left', left + 'px', 'important');
    overlay.style.setProperty('top', top + 'px', 'important');
    overlay.style.setProperty('width', width + 'px', 'important');
    overlay.style.setProperty('height', height + 'px', 'important');
    overlay.style.setProperty('right', 'auto', 'important');
    overlay.style.setProperty('bottom', 'auto', 'important');
}

function openPhone() {
    makeOverlay();
    const loading = overlay.querySelector('#xs-phone-loading');
    if (!loadedOnce && loading) {
        loading.classList.remove('xs-hidden');
    }

    if (!iframe.getAttribute('src')) {
        iframe.setAttribute('src', PHONE_URL);
    }

    // If the wand menu is what opened us, let SillyTavern close it itself
    // so its internal dropdown state stays in sync.
    const wandMenu = document.getElementById('extensionsMenu');
    const wandButton = document.getElementById('extensionsMenuButton');
    if (wandMenu && wandButton) {
        const style = window.getComputedStyle(wandMenu);
        if (style.display !== 'none' && style.visibility !== 'hidden') {
            wandButton.click();
        }
    }

    if (!overlay.classList.contains('xs-open')) {
        previousBodyOverflow = document.body.style.overflow;
    }
    document.body.style.overflow = 'hidden';
    if (typeof overlay.showModal === 'function') {
        if (!overlay.open) {
            overlay.showModal();
        }
    } else {
        overlay.setAttribute('open', '');
    }
    overlay.classList.add('xs-open');
    overlay.setAttribute('aria-hidden', 'false');
    fitOverlayToViewport();
    window.setTimeout(() => {
        try {
            iframe.focus();
        } catch {
            // ignore focus errors on old WebViews
        }
    }, 60);
}

function closePhone() {
    if (!overlay) {
        return;
    }
    overlay.classList.remove('xs-open');
    overlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = previousBodyOverflow || '';
    if (overlay.open) {
        if (typeof overlay.close === 'function') {
            overlay.close();
        } else {
            overlay.removeAttribute('open');
        }
    }
}

function togglePhone() {
    if (overlay && overlay.classList.contains('xs-open')) {
        closePhone();
    } else {
        openPhone();
    }
}

function addMenuEntry() {
    if (document.getElementById('xs-menu-entry')) {
        return true;
    }
    const menu = document.getElementById('extensionsMenu');
    if (!menu) {
        return false;
    }

    const entry = document.createElement('div');
    entry.id = 'xs-menu-entry';
    entry.className = 'list-group-item flex-container flexGap5';
    entry.title = '打开小手机';
    entry.innerHTML = `
        <div class="extensionsMenuExtensionButton xs-menu-icon">${PHONE_SVG}</div>
        <span>小手机</span>
    `;
    entry.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        togglePhone();
    });
    menu.appendChild(entry);
    return true;
}

function addPetToggleEntry() {
    if (document.getElementById('xs-pet-toggle')) {
        return true;
    }
    const menu = document.getElementById('extensionsMenu');
    if (!menu) {
        return false;
    }
    const entry = document.createElement('div');
    entry.id = 'xs-pet-toggle';
    entry.className = 'list-group-item flex-container flexGap5';
    entry.title = '切换小手机悬浮图标';
    entry.innerHTML = `
        <div class="extensionsMenuExtensionButton xs-menu-icon">${currentPet === 'fish' ? CAT_SVG : FISH_SVG}</div>
        <span>${currentPet === 'fish' ? '换成小猫猫' : '换成小鱼鱼'}</span>
    `;
    entry.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        setPet(currentPet === 'fish' ? 'cat' : 'fish');
    });
    menu.appendChild(entry);
    return true;
}

function addTopBarEntry() {
    if (document.getElementById('xs-top-drawer')) {
        return true;
    }
    const holder = document.getElementById('top-settings-holder');
    if (!holder) {
        return false;
    }

    const drawer = document.createElement('div');
    drawer.id = 'xs-top-drawer';
    drawer.className = 'drawer xs-top-drawer';
    drawer.innerHTML = `
        <div class="drawer-toggle xs-top-toggle" role="button" tabindex="0" title="小手机">
            <div class="drawer-icon closedIcon xs-top-icon">${PHONE_SVG}</div>
        </div>
    `;
    const toggle = drawer.querySelector('.xs-top-toggle');
    toggle.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        togglePhone();
    });
    toggle.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            togglePhone();
        }
    });
    holder.appendChild(drawer);
    return true;
}

function addFloatingEntry() {
    if (document.getElementById('xs-floater')) {
        return true;
    }
    if (!document.body) {
        return false;
    }

    const floater = document.createElement('button');
    floater.id = 'xs-floater';
    floater.className = 'xs-floater';
    floater.type = 'button';
    floater.title = '打开小手机（可拖动）';
    floater.setAttribute('aria-label', '打开小手机');
    document.body.appendChild(floater);
    applyPet();

    let suppressClick = false;
    let drag = null;

    const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

    function placeInitial() {
        const saved = (() => {
            try {
                return JSON.parse(localStorage.getItem('xs-floater-pos') || 'null');
            } catch {
                return null;
            }
        })();
        const width = floater.offsetWidth || 92;
        const height = floater.offsetHeight || 40;
        let left = saved ? Number(saved.left) : window.innerWidth - width - 14;
        let top = saved ? Number(saved.top) : window.innerHeight - height - 104;
        left = clamp(Number.isFinite(left) ? left : 0, 6, Math.max(6, window.innerWidth - width - 6));
        top = clamp(Number.isFinite(top) ? top : 0, 6, Math.max(6, window.innerHeight - height - 6));
        floater.style.left = left + 'px';
        floater.style.top = top + 'px';
        floater.style.right = 'auto';
        floater.style.bottom = 'auto';
    }

    function onPointerDown(event) {
        if (event.pointerType === 'mouse' && event.button !== 0) {
            return;
        }
        const rect = floater.getBoundingClientRect();
        drag = {
            pointerId: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            left: rect.left,
            top: rect.top,
            moved: false,
        };
        floater.setPointerCapture?.(event.pointerId);
        floater.addEventListener('pointermove', onPointerMove);
        floater.addEventListener('pointerup', onPointerUp);
        floater.addEventListener('pointercancel', onPointerUp);
    }

    function onPointerMove(event) {
        if (!drag) {
            return;
        }
        const dx = event.clientX - drag.startX;
        const dy = event.clientY - drag.startY;
        if (!drag.moved && Math.hypot(dx, dy) < 5) {
            return;
        }
        drag.moved = true;
        const width = floater.offsetWidth || 92;
        const height = floater.offsetHeight || 40;
        const left = clamp(drag.left + dx, 6, Math.max(6, window.innerWidth - width - 6));
        const top = clamp(drag.top + dy, 6, Math.max(6, window.innerHeight - height - 6));
        floater.style.left = left + 'px';
        floater.style.top = top + 'px';
    }

    function onPointerUp(event) {
        if (!drag) {
            return;
        }
        const wasMoved = drag.moved;
        try {
            floater.releasePointerCapture?.(event.pointerId);
        } catch {
            // ignore
        }
        floater.removeEventListener('pointermove', onPointerMove);
        floater.removeEventListener('pointerup', onPointerUp);
        floater.removeEventListener('pointercancel', onPointerUp);
        drag = null;
        if (wasMoved) {
            suppressClick = true;
            try {
                localStorage.setItem(
                    'xs-floater-pos',
                    JSON.stringify({ left: floater.offsetLeft, top: floater.offsetTop })
                );
            } catch {
                // ignore storage failures
            }
            window.setTimeout(() => {
                suppressClick = false;
            }, 80);
        }
    }

    floater.addEventListener('pointerdown', onPointerDown);
    floater.addEventListener('click', (event) => {
        if (suppressClick) {
            event.preventDefault();
            event.stopPropagation();
            return;
        }
        event.preventDefault();
        event.stopPropagation();
        togglePhone();
    });
    placeInitial();
    window.addEventListener('resize', () => {
        if (drag) {
            return;
        }
        const width = floater.offsetWidth || 92;
        const height = floater.offsetHeight || 40;
        floater.style.left = clamp(floater.offsetLeft, 6, Math.max(6, window.innerWidth - width - 6)) + 'px';
        floater.style.top = clamp(floater.offsetTop, 6, Math.max(6, window.innerHeight - height - 6)) + 'px';
    });
    return true;
}

function installEntries() {
    const menuReady = addMenuEntry();
    const petReady = addPetToggleEntry();
    const topReady = addTopBarEntry();
    const floaterReady = addFloatingEntry();
    return menuReady && petReady && topReady && floaterReady;
}

export async function init() {
    // The wand menu and top bar are built after extension scripts load.
    let attempts = 0;
    const timer = window.setInterval(() => {
        attempts += 1;
        if (installEntries() || attempts > 120) {
            window.clearInterval(timer);
        }
    }, 500);

    window.addEventListener('message', (event) => {
        if (event.origin !== window.location.origin) {
            return;
        }
        if (event.source !== iframe?.contentWindow) {
            return;
        }
        if (event.data && event.data.type === 'xs-phone:close') {
            closePhone();
        }
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && overlay?.classList.contains('xs-open')) {
            closePhone();
        }
    });

    window.addEventListener('resize', fitOverlayToViewport);
    window.addEventListener('orientationchange', fitOverlayToViewport);
    if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', fitOverlayToViewport);
        window.visualViewport.addEventListener('scroll', fitOverlayToViewport);
    }

    installEntries();
}
