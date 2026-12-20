(function () {
    const XS = (window.XS = window.XS || {});
    const { ref, reactive, computed } = Vue;
    const store = XS.store;
    const util = XS.util;

    const LoginView = {
        name: 'LoginView',
        setup() {
            const state = store.state;
            const mode = ref('list');
            const busy = ref(false);
            const form = reactive({
                name: '',
                avatarId: '',
                gender: '女',
                age: '',
                background: '',
                personality: '',
            });

            const accounts = computed(() =>
                [...state.accounts].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
            );

            function beginRegister() {
                Object.assign(form, {
                    name: '',
                    avatarId: '',
                    gender: '女',
                    age: '',
                    background: '',
                    personality: '',
                });
                mode.value = 'register';
            }

            async function enter(account) {
                if (busy.value) {
                    return;
                }
                busy.value = true;
                try {
                    await store.login(account.id);
                } catch (error) {
                    store.setToast(util.errorText(error), 'bad');
                } finally {
                    busy.value = false;
                }
            }

            async function submit() {
                if (busy.value) {
                    return;
                }
                const name = form.name.trim();
                if (!name) {
                    store.setToast('先起个名字吧', 'bad');
                    return;
                }
                if (name.length > 20) {
                    store.setToast('名字短一点，20 个字以内', 'bad');
                    return;
                }
                const age = Number(form.age);
                if (!form.age && form.age !== 0) {
                    store.setToast('年龄还没填', 'bad');
                    return;
                }
                if (!Number.isInteger(age) || age < 1 || age > 99) {
                    store.setToast('年龄填 1 到 99 之间的整数', 'bad');
                    return;
                }
                busy.value = true;
                try {
                    await store.register({
                        name,
                        avatarId: form.avatarId || null,
                        gender: form.gender || '不设定',
                        age,
                        background: form.background.trim(),
                        personality: form.personality.trim(),
                    });
                } catch (error) {
                    store.setToast(util.errorText(error), 'bad');
                } finally {
                    busy.value = false;
                }
            }

            return {
                state,
                mode,
                busy,
                form,
                accounts,
                beginRegister,
                enter,
                submit,
            };
        },
        template: `
            <transition name="fade" mode="out-in">
                <div v-if="mode === 'list'" key="list" class="login-view">
                    <div class="login-brand">
                        <div class="login-mark"><Icon name="phone" :size="32"></Icon></div>
                        <h1>小手机</h1>
                        <p>只属于我们的小小世界</p>
                    </div>

                    <div v-if="accounts.length" class="account-list">
                        <button v-for="account in accounts" :key="account.id" class="account-card" type="button" :disabled="busy" @click="enter(account)">
                            <Avatar :name="account.name" :asset-id="account.avatarId" :size="48"></Avatar>
                            <span class="account-meta">
                                <strong>{{ account.name }}</strong>
                                <small>{{ account.gender }} · {{ account.age }} 岁</small>
                            </span>
                            <Icon name="chevronRight" :size="16"></Icon>
                        </button>
                    </div>
                    <div v-else class="login-empty">
                        <div class="empty-icon"><Icon name="user" :size="26"></Icon></div>
                        <p>还没有账号。先为自己造一部小手机吧。</p>
                    </div>

                    <button class="primary-btn login-create" type="button" :disabled="busy" @click="beginRegister">
                        <Icon name="plus" :size="18"></Icon>
                        <span>新建账号</span>
                    </button>
                    <p class="login-foot">数据只保存在这台设备里。</p>
                </div>

                <AppFrame v-else key="register" title="新建账号" @back="mode = 'list'">
                    <form class="form-wrap" @submit.prevent="submit">
                        <div class="profile-top">
                            <AvatarPicker v-model="form.avatarId" :name="form.name || '我'" :size="86"></AvatarPicker>
                            <div class="profile-top-copy">
                                <strong>{{ form.name || '你的名字' }}</strong>
                                <span>点一下换头像，不加也能进</span>
                            </div>
                        </div>

                        <label class="field">
                            <span>名字</span>
                            <input v-model="form.name" type="text" maxlength="20" placeholder="怎么叫你？" autocomplete="off">
                        </label>

                        <div class="field">
                            <span>性别</span>
                            <div class="seg-row">
                                <button v-for="option in ['女', '男', '其他', '不设定']" :key="option" type="button" class="seg-btn" :class="{ active: form.gender === option }" @click="form.gender = option">{{ option }}</button>
                            </div>
                        </div>

                        <label class="field">
                            <span>年龄</span>
                            <input v-model="form.age" type="number" inputmode="numeric" min="1" max="99" placeholder="18" autocomplete="off">
                        </label>

                        <label class="field">
                            <span>背景（可选）</span>
                            <textarea v-model="form.background" rows="3" placeholder="你是什么样的一个人"></textarea>
                        </label>

                        <label class="field">
                            <span>性格（可选）</span>
                            <textarea v-model="form.personality" rows="3" placeholder="喜欢什么、讨厌什么、说话的习惯"></textarea>
                        </label>

                        <button class="primary-btn form-submit" type="submit" :disabled="busy">
                            <span v-if="busy" class="mini-spinner"></span>
                            <span>{{ busy ? '正在造手机…' : '创建并进入' }}</span>
                        </button>
                    </form>
                </AppFrame>
            </transition>
        `,
    };

    XS.views = XS.views || {};
    XS.views.LoginView = LoginView;
})();
