(function () {
    const XS = (window.XS = window.XS || {});
    const { computed, onMounted, onUnmounted, ref } = Vue;
    const store = XS.store;
    const util = XS.util;

    const DesktopView = {
        name: 'DesktopView',
        setup() {
            const state = store.state;
            const now = ref(new Date());
            let timer = null;
            onMounted(() => {
                timer = window.setInterval(() => {
                    now.value = new Date();
                }, 60000);
            });
            onUnmounted(() => {
                if (timer) {
                    window.clearInterval(timer);
                }
            });

            const gridApps = XS.APPS.slice(0, 4);
            const dockApps = XS.APPS.slice(4);
            const greeting = computed(() => {
                const hour = now.value.getHours();
                if (hour < 6) {
                    return '夜深了';
                }
                if (hour < 11) {
                    return '早上好';
                }
                if (hour < 14) {
                    return '中午好';
                }
                if (hour < 18) {
                    return '下午好';
                }
                return '晚上好';
            });
            const dateLine = computed(() => {
                const d = now.value;
                const weekdays = ['日', '一', '二', '三', '四', '五', '六'];
                return d.getMonth() + 1 + '月' + d.getDate() + '日 · 星期' + weekdays[d.getDay()];
            });
            const name = computed(() => (state.account && state.account.name) || 'user');

            function open(app) {
                store.goApp(app.id);
            }

            return { state, gridApps, dockApps, greeting, dateLine, name, open };
        },
        template: `
            <div class="desktop-view">
                <header class="desktop-head">
                    <p class="desktop-hello">{{ greeting }}，{{ name }}</p>
                    <p class="desktop-date">{{ dateLine }}</p>
                </header>

                <div class="app-grid">
                    <button v-for="app in gridApps" :key="app.id" class="app-tile" type="button" @click="open(app)">
                        <span class="app-icon" :class="'tone-' + app.tone">
                            <Icon :name="app.icon" :size="30"></Icon>
                        </span>
                        <span class="app-label">{{ app.label }}</span>
                    </button>
                </div>

                <div class="desktop-fill"></div>

                <nav class="dock">
                    <button v-for="app in dockApps" :key="app.id" class="app-tile dock-tile" type="button" @click="open(app)">
                        <span class="app-icon" :class="'tone-' + app.tone">
                            <Icon :name="app.icon" :size="25"></Icon>
                        </span>
                        <span class="app-label">{{ app.label }}</span>
                    </button>
                </nav>
            </div>
        `,
    };

    XS.views = XS.views || {};
    XS.views.DesktopView = DesktopView;
})();
