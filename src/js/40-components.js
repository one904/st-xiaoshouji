(function () {
    const XS = (window.XS = window.XS || {});
    const { ref, computed, watch, onMounted, onUnmounted } = Vue;
    const util = XS.util;
    const store = XS.store;

    const ICON_PATHS = {
        back: '<path d="M15 18l-6-6 6-6"/>',
        phone: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.8"/><path d="M10.5 5.2h3"/><circle cx="12" cy="18.3" r=".7" fill="currentColor" stroke="none"/>',
        close: '<path d="M6 6l12 12M18 6L6 18"/>',
        chat: '<path d="M20.5 11.5a7.5 7.5 0 0 1-7.5 7.5H7l-3.5 2v-3.2A7.5 7.5 0 0 1 5 5.2h8a7.5 7.5 0 0 1 7.5 6.3z"/><path d="M8 10.3h8M8 13.7h5"/>',
        book: '<path d="M5 5.5A2.5 2.5 0 0 1 7.5 3H20v18H7.5A2.5 2.5 0 0 1 5 18.5v-13z"/><path d="M5 6.5A2.5 2.5 0 0 1 7.5 4H20"/><path d="M9 8.5h7M9 12h5"/>',
        layers: '<path d="M12 3.5l8.5 4.7-8.5 4.7-8.5-4.7L12 3.5z"/><path d="M3.5 12.4L12 17l8.5-4.6M3.5 16.2L12 20.8l8.5-4.6"/>',
        user: '<circle cx="12" cy="8" r="3.2"/><path d="M5 20c.5-3.2 3.2-5 7-5s6.5 1.8 7 5"/>',
        bag: '<path d="M5.5 8.5h13L19.5 21h-15L5.5 8.5z"/><path d="M9 8.5V6.2a3 3 0 0 1 6 0v2.3"/>',
        bell: '<path d="M18 8.5a6 6 0 0 0-12 0c0 7-3 7-3 8.5h18c0-1.5-3-1.5-3-8.5z"/><path d="M9.8 21h4.4"/>',
        palette: '<path d="M12 3a9 9 0 1 0 0 18h1.4a2.6 2.6 0 0 0 0-5.2H12a2.5 2.5 0 0 1 0-5h4.3A4.7 4.7 0 0 0 21 6.2 8.8 8.8 0 0 0 12 3z"/><circle cx="7.5" cy="10.2" r="1"/><circle cx="10.5" cy="7.2" r="1"/><circle cx="15" cy="8.8" r="1"/>',
        gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-2.88 1.2V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-2.88-1.2l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 3.5 15H3.4a2 2 0 1 1 0-4h.09a1.7 1.7 0 0 0 1.2-2.88l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 10.4 5H10.5a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 2.88 1.2l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 20.5 12v.09a1.7 1.7 0 0 0-1.1 2.91z"/>',
        plus: '<path d="M12 5v14M5 12h14"/>',
        more: '<circle cx="5" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.2" fill="currentColor" stroke="none"/>',
        send: '<path d="M21 3L10 14"/><path d="M21 3l-7 18-4-7-7-4 18-7z"/>',
        menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
        edit: '<path d="M4 20h4l11-11-4-4L4 16v4z"/><path d="M13.5 5.5l4 4"/>',
        trash: '<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/><path d="M10 11v6M14 11v6"/>',
        refresh: '<path d="M20 11a8 8 0 0 0-14.9-4M4 13a8 8 0 0 0 14.9 4"/><path d="M4 4v5h5M20 20v-5h-5"/>',
        check: '<path d="M5 12l5 5L20 7"/>',
        chevronRight: '<path d="M9 6l6 6-6 6"/>',
        chevronDown: '<path d="M6 9l6 6 6-6"/>',
        chevronUp: '<path d="M6 15l6-6 6 6"/>',
        search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
        image: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8.5" cy="9" r="1.5"/><path d="M21 16l-5-5-9 9"/>',
        logout: '<path d="M10 5H5v14h5"/><path d="M14 8l4 4-4 4"/><path d="M18 12H9"/>',
        compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5 5-2z"/>',
        signal: '<path d="M4 18v-3M9 18v-6M14 18V9M19 18V5"/>',
        wifi: '<path d="M2.5 9.5a14 14 0 0 1 19 0"/><path d="M6 13a9 9 0 0 1 12 0"/><path d="M9.5 16.4a4 4 0 0 1 5 0"/><circle cx="12" cy="20" r=".8" fill="currentColor" stroke="none"/>',
        battery: '<rect x="2" y="7" width="17" height="10" rx="2"/><path d="M21 10v4"/><rect x="4" y="9" width="12" height="6" rx="1" fill="currentColor" stroke="none"/>',
        eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
        eyeOff: '<path d="M3 3l18 18"/><path d="M10.6 5.8A10.5 10.5 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-3 3.7M6.2 6.9A17 17 0 0 0 2.5 12S6 18.5 12 18.5c1.1 0 2.1-.2 3-.5"/>',
        spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z"/>',
        info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
        warning: '<path d="M12 3.5L22 20H2L12 3.5z"/><path d="M12 9v5M12 17v.3"/>',
        clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
        key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l2 2M14 9l2 2"/>',
        sidebar: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/>',
        play: '<path d="M8 5l11 7-11 7V5z"/>',
        pause: '<path d="M8 5v14M16 5v14"/>',
        download: '<path d="M12 3v12M7 11l5 5 5-5"/><path d="M4 21h16"/>',
        heart: '<path d="M20 8.5a5 5 0 0 0-8.5-3.5L12 4.5 12.5 5A5 5 0 0 0 4 8.5c0 5.5 8 11 8 11s8-5.5 8-11z"/>',
        arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    };

    const Icon = {
        name: 'Icon',
        props: {
            name: { type: String, default: 'info' },
            size: { type: [Number, String], default: 22 },
        },
        computed: {
            markup() {
                const content = ICON_PATHS[this.name] || ICON_PATHS.info;
                return (
                    '<svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="currentColor" ' +
                    'stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
                    content +
                    '</svg>'
                );
            },
            style() {
                const size = typeof this.size === 'number' ? this.size + 'px' : this.size;
                return { width: size, height: size };
            },
        },
        template: '<span class="xs-icon" :style="style" v-html="markup"></span>',
    };

    const AVATAR_COLORS = ['#dce6ee', '#e6e1ef', '#dfece5', '#efe6db', '#e7e4e1', '#dfe9ee', '#ebe1e3'];

    function hashString(value) {
        let hash = 0;
        const text = String(value || '');
        for (let index = 0; index < text.length; index += 1) {
            hash = (hash * 31 + text.charCodeAt(index)) >>> 0;
        }
        return hash;
    }

    const Avatar = {
        name: 'Avatar',
        props: {
            name: { type: String, default: '' },
            assetId: { type: String, default: '' },
            size: { type: [Number, String], default: 44 },
            square: { type: Boolean, default: false },
        },
        setup(props) {
            const load = () => {
                if (props.assetId) {
                    store.ensureAsset(props.assetId);
                }
            };
            onMounted(load);
            watch(() => props.assetId, load);
            const url = computed(() => (props.assetId && store.state.assetUrls[props.assetId]) || '');
            const initial = computed(() => {
                const value = String(props.name || '').trim();
                return value ? value.slice(0, 1) : '·';
            });
            const style = computed(() => {
                const size = typeof props.size === 'number' ? props.size + 'px' : props.size;
                const bg = AVATAR_COLORS[hashString(props.name || props.assetId) % AVATAR_COLORS.length];
                return {
                    width: size,
                    height: size,
                    backgroundColor: bg,
                    borderRadius: props.square ? '22%' : '50%',
                    fontSize: Math.max(12, Math.round(Number(props.size) * 0.38 || 16)) + 'px',
                };
            });
            return { url, initial, style };
        },
        template:
            '<span class="xs-avatar" :style="style"><img v-if="url" :src="url" alt=""><span v-else>{{ initial }}</span></span>',
    };

    const StatusBar = {
        name: 'StatusBar',
        setup() {
            const now = ref(new Date());
            let timer = null;
            onMounted(() => {
                timer = window.setInterval(() => {
                    now.value = new Date();
                }, 15000);
            });
            onUnmounted(() => {
                if (timer) {
                    window.clearInterval(timer);
                }
            });
            const inFrame = window.parent && window.parent !== window;
            const time = computed(() => util.formatClock(now.value));
            function exitToTavern() {
                window.parent.postMessage({ type: 'xs-phone:close' }, '*');
            }
            return { time, inFrame, exitToTavern };
        },
        template: `
            <div class="status-bar">
                <div class="status-left">
                    <button v-if="inFrame" class="status-tavern" type="button" @click="exitToTavern">
                        <Icon name="back" :size="13"></Icon>
                        <span>酒馆</span>
                    </button>
                    <span class="status-time">{{ time }}</span>
                </div>
                <div class="status-right">
                    <Icon name="signal" :size="16"></Icon>
                    <Icon name="wifi" :size="16"></Icon>
                    <Icon name="battery" :size="22"></Icon>
                </div>
            </div>
        `,
    };

    const BottomSheet = {
        name: 'BottomSheet',
        props: {
            open: { type: Boolean, default: false },
            title: { type: String, default: '' },
            tall: { type: Boolean, default: false },
        },
        emits: ['close'],
        template: `
            <transition name="sheet">
                <div v-if="open" class="sheet-layer" @click.self="$emit('close')">
                    <section class="sheet" :class="{ 'sheet-tall': tall }" role="dialog">
                        <div class="sheet-grip"></div>
                        <header class="sheet-head">
                            <h3>{{ title }}</h3>
                            <button class="icon-btn" type="button" aria-label="关闭" @click="$emit('close')">
                                <Icon name="close" :size="18"></Icon>
                            </button>
                        </header>
                        <div class="sheet-body"><slot></slot></div>
                    </section>
                </div>
            </transition>
        `,
    };

    const SideSheet = {
        name: 'SideSheet',
        props: {
            open: { type: Boolean, default: false },
            title: { type: String, default: '' },
        },
        emits: ['close'],
        template: `
            <transition name="side">
                <div v-if="open" class="side-layer" @click.self="$emit('close')">
                    <aside class="side-sheet" role="dialog">
                        <header class="side-head">
                            <h3>{{ title }}</h3>
                            <button class="icon-btn" type="button" aria-label="关闭" @click="$emit('close')">
                                <Icon name="close" :size="18"></Icon>
                            </button>
                        </header>
                        <div class="side-body"><slot></slot></div>
                    </aside>
                </div>
            </transition>
        `,
    };

    const AppFrame = {
        name: 'AppFrame',
        props: {
            title: { type: String, default: '' },
            subtitle: { type: String, default: '' },
            scroll: { type: Boolean, default: true },
        },
        emits: ['back'],
        template: `
            <section class="app-frame">
                <header class="app-frame-head">
                    <button class="icon-btn app-back" type="button" aria-label="返回" @click="$emit('back')">
                        <Icon name="back" :size="22"></Icon>
                    </button>
                    <div class="app-frame-title">
                        <h2>{{ title }}</h2>
                        <span v-if="subtitle">{{ subtitle }}</span>
                    </div>
                    <div class="app-frame-actions"><slot name="actions"></slot></div>
                </header>
                <div class="app-frame-body" :class="{ 'is-scroll': scroll }"><slot></slot></div>
            </section>
        `,
    };

    const EmptyState = {
        name: 'EmptyState',
        props: {
            icon: { type: String, default: 'info' },
            title: { type: String, default: '' },
            text: { type: String, default: '' },
        },
        template: `
            <div class="empty-state">
                <div class="empty-icon"><Icon :name="icon" :size="26"></Icon></div>
                <h3>{{ title }}</h3>
                <p v-if="text">{{ text }}</p>
                <div class="empty-action"><slot></slot></div>
            </div>
        `,
    };

    const AvatarPicker = {
        name: 'AvatarPicker',
        props: {
            modelValue: { type: String, default: '' },
            name: { type: String, default: '' },
            size: { type: Number, default: 76 },
        },
        emits: ['update:modelValue'],
        setup(props, { emit }) {
            const busy = ref(false);
            async function onPick(event) {
                const file = event.target.files && event.target.files[0];
                event.target.value = '';
                if (!file) {
                    return;
                }
                busy.value = true;
                try {
                    const assetId = await store.uploadImage(file, 720);
                    emit('update:modelValue', assetId);
                } catch (error) {
                    store.setToast('这张图片没存进去：' + util.errorText(error), 'bad');
                } finally {
                    busy.value = false;
                }
            }
            return { busy, onPick };
        },
        template: `
            <label class="avatar-picker">
                <Avatar :name="name" :asset-id="modelValue" :size="size"></Avatar>
                <span class="avatar-picker-badge">
                    <span v-if="busy" class="mini-spinner"></span>
                    <Icon v-else name="image" :size="14"></Icon>
                </span>
                <input type="file" accept="image/*" hidden @change="onPick">
            </label>
        `,
    };

    const ChatMessage = {
        name: 'ChatMessage',
        props: {
            msg: { type: Object, required: true },
            friend: { type: Object, required: true },
            character: { type: Object, required: true },
            account: { type: Object, required: true },
        },
        emits: ['menu'],
        setup(props, { emit }) {
            const open = ref(false);
            let timer = null;
            let startX = 0;
            let startY = 0;
            let lastEmit = 0;

            function clearTimer() {
                if (timer) {
                    window.clearTimeout(timer);
                    timer = null;
                }
            }
            function emitMenu() {
                const now = Date.now();
                if (now - lastEmit < 600) {
                    return;
                }
                lastEmit = now;
                emit('menu', props.msg);
            }
            function onDown(event) {
                if (event.pointerType === 'mouse' && event.button !== 0) {
                    return;
                }
                startX = event.clientX;
                startY = event.clientY;
                clearTimer();
                timer = window.setTimeout(() => {
                    timer = null;
                    emitMenu();
                    if (navigator.vibrate) {
                        navigator.vibrate(8);
                    }
                }, 480);
            }
            function onMove(event) {
                if (!timer) {
                    return;
                }
                if (Math.abs(event.clientX - startX) > 9 || Math.abs(event.clientY - startY) > 9) {
                    clearTimer();
                }
            }
            function onUp() {
                clearTimer();
            }
            function onContext(event) {
                event.preventDefault();
                clearTimer();
                emitMenu();
            }
            const clock = computed(() => util.formatClock(props.msg.createdAt));
            const userAvatar = computed(() => props.account && props.account.avatarId);
            const friendAvatar = computed(() => props.character && props.character.avatarId);
            const friendName = computed(() => {
                const remark = props.friend && props.friend.remark;
                return remark || (props.character && props.character.name) || '好友';
            });
            const accountName = computed(() => (props.account && props.account.name) || 'user');
            return {
                open,
                clock,
                userAvatar,
                friendAvatar,
                friendName,
                accountName,
                onDown,
                onMove,
                onUp,
                onContext,
            };
        },
        template: `
                <div v-if="msg.kind === 'think'" class="msg-think">
                    <button class="think-toggle" type="button" @click="open = !open">
                        <span class="think-label"><Icon name="spark" :size="14"></Icon>思考过程</span>
                        <Icon :name="open ? 'chevronUp' : 'chevronDown'" :size="14"></Icon>
                    </button>
                    <transition name="fade">
                        <div v-if="open" class="think-text">{{ msg.text }}</div>
                    </transition>
                </div>
                <div v-else-if="msg.kind === 'narration'" class="msg-narration" :class="{ mine: msg.role === 'user' }">
                    <span>{{ msg.text }}</span>
                </div>
                <div v-else class="msg-row" :class="msg.role === 'user' ? 'mine' : 'theirs'">
                    <div v-if="msg.role === 'friend'" class="msg-avatar">
                        <Avatar :name="friendName" :asset-id="friendAvatar" :size="38"></Avatar>
                        <span class="msg-time">{{ clock }}</span>
                    </div>
                    <div
                        class="msg-bubble"
                        @pointerdown="onDown"
                        @pointermove="onMove"
                        @pointerup="onUp"
                        @pointercancel="onUp"
                        @pointerleave="onUp"
                        @contextmenu="onContext"
                    >{{ msg.text }}</div>
                    <div v-if="msg.role === 'user'" class="msg-avatar">
                        <Avatar :name="accountName" :asset-id="userAvatar" :size="38"></Avatar>
                        <span class="msg-time">{{ clock }}</span>
                    </div>
                </div>
        `,
    };

    const ToastHost = {
        name: 'ToastHost',
        setup() {
            return { state: store.state };
        },
        template: `
            <transition name="toast">
                <div v-if="state.toast" class="toast" :class="'toast-' + state.toast.tone">{{ state.toast.text }}</div>
            </transition>
        `,
    };

    XS.components = {
        Icon,
        Avatar,
        StatusBar,
        BottomSheet,
        SideSheet,
        AppFrame,
        EmptyState,
        AvatarPicker,
        ChatMessage,
        ToastHost,
    };
})();
