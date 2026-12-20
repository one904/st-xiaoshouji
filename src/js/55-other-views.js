(function () {
    const XS = (window.XS = window.XS || {});
    const { computed } = Vue;
    const store = XS.store;

    const NoticesView = {
        name: 'NoticesView',
        setup() {
            return { goSettings: () => store.goApp('settings'), goDesktop: () => store.goDesktop() };
        },
        template: `
            <AppFrame title="通知" subtitle="更新与使用说明" @back="goDesktop">
                <div class="page-pad notice-page">
                    <article class="notice-card">
                        <div class="notice-head">
                            <span class="notice-dot"></span>
                            <strong>小手机 0.1.2 装好了</strong>
                            <small>窄版</small>
                        </div>
                        <p>这一版先装了：登录与多账号、角色档案、好友、真实 AI 聊天、思维链与旁白、长按编辑删除重说、API 设置。</p>
                        <p>0.1.2 修了浮层：现在小手机是真正的顶层全屏，不再会被酒馆主题带偏；关闭按钮在屏幕顶部中间，手机左上角也一直能点。</p>
                        <p>悬浮图标现在有猫猫和小鱼鱼，输入框上方魔杖菜单里可以切换。</p>
                        <p>好友回你之前会停 3 到 10 秒，是故意做的线上聊天延迟。聊天记录和 API Key 都只留在本机。</p>
                        <button class="mini-btn" type="button" @click="goSettings">去配 API</button>
                    </article>

                    <article class="notice-card">
                        <div class="notice-head">
                            <strong>第一次用，按这个顺序走</strong>
                        </div>
                        <ol class="notice-steps">
                            <li>在设置里配一个 API，点“设为使用”。</li>
                            <li>去档案捏一个角色，写好人设，保存。</li>
                            <li>回聊天，切到“好友”，在通讯录里添加她。</li>
                            <li>回消息页点开好友，发第一句话。想重来就长按气泡。</li>
                        </ol>
                    </article>

                    <article class="notice-card notice-next">
                        <div class="notice-head">
                            <strong>下一批</strong>
                        </div>
                        <p>世界书、记忆、朋友圈，还有聊天背景和自定义 CSS。它们会在后面的版本一批批接进来。</p>
                    </article>
                </div>
            </AppFrame>
        `,
    };

    const PlaceholderView = {
        name: 'PlaceholderView',
        props: {
            appId: { type: String, required: true },
        },
        setup(props) {
            const app = computed(() => XS.appById(props.appId) || { label: '应用', icon: 'info', desc: '' });
            const strings = computed(() => {
                const map = {
                    worldbook: {
                        title: '世界书还没搬进来',
                        text: '下一批会装：多本世界书、前置中置后置、关键词注入、概率注入和独立开关。',
                    },
                    memory: {
                        title: '记忆还空着',
                        text: '下一批会装：短时记忆、索引记忆、永久记忆和自动总结。现在好友只能记住最近这段会话。',
                    },
                    shop: {
                        title: '商店还没开张',
                        text: '下一批会装：已删应用重新下载、应用与组件分类。',
                    },
                    beautify: {
                        title: '美化还没开工',
                        text: '下一批会装：桌面背景、全局 CSS 和字体。这一版先把壳子和聊天跑顺。',
                    },
                };
                return map[props.appId] || { title: '还在路上', text: '下一批会接进来。' };
            });
            return { app, strings, goDesktop: () => store.goDesktop() };
        },
        template: `
            <AppFrame :title="app.label" :subtitle="app.desc" @back="goDesktop">
                <div class="tab-empty">
                    <EmptyState :icon="app.icon" :title="strings.title" :text="strings.text"></EmptyState>
                </div>
            </AppFrame>
        `,
    };

    XS.views = XS.views || {};
    XS.views.NoticesView = NoticesView;
    XS.views.PlaceholderView = PlaceholderView;
})();
