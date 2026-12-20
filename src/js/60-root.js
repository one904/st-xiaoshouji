(function () {
    const XS = (window.XS = window.XS || {});
    const { onMounted } = Vue;
    const store = XS.store;

    const Root = {
        name: 'PhoneRoot',
        setup() {
            const state = store.state;
            onMounted(() => {
                store.bootstrap();
            });
            function reload() {
                window.location.reload();
            }
            return { state, reload };
        },
        template: `
            <div class="phone-shell">
                <StatusBar></StatusBar>
                <main class="phone-main">
                    <transition name="page" mode="out-in">
                        <div v-if="!state.ready" key="boot" class="boot-screen">
                            <div class="boot-logo"><Icon name="phone" :size="30"></Icon></div>
                            <div class="boot-spinner"></div>
                            <p>正在打开小手机</p>
                        </div>
                        <div v-else-if="state.dbError" key="db-error" class="boot-screen">
                            <div class="boot-logo"><Icon name="warning" :size="30"></Icon></div>
                            <h2>本机数据打不开</h2>
                            <p>{{ state.dbError }}</p>
                            <p class="boot-hint">试试换一个浏览器，或者关掉隐私模式再刷新。</p>
                            <button class="primary-btn" type="button" @click="reload">刷新重试</button>
                        </div>
                        <LoginView v-else-if="!state.account" key="login"></LoginView>
                        <DesktopView v-else-if="state.screen === 'desktop'" key="desktop"></DesktopView>
                        <div v-else-if="state.screen === 'app'" :key="'app-' + state.app" class="app-host">
                            <ChatApp v-if="state.app === 'chat'"></ChatApp>
                            <ArchiveView v-else-if="state.app === 'archive'"></ArchiveView>
                            <SettingsView v-else-if="state.app === 'settings'"></SettingsView>
                            <NoticesView v-else-if="state.app === 'notices'"></NoticesView>
                            <PlaceholderView v-else :app-id="state.app"></PlaceholderView>
                        </div>
                    </transition>
                </main>
                <ToastHost></ToastHost>
            </div>
        `,
    };

    XS.Root = Root;
})();
