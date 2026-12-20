(function () {
    const XS = (window.XS = window.XS || {});
    const { ref, reactive, computed } = Vue;
    const store = XS.store;
    const util = XS.util;

    const SettingsView = {
        name: 'SettingsView',
        setup() {
            const state = store.state;
            const formOpen = ref(false);
            const editingId = ref('');
            const busy = ref(false);
            const fetchingModels = ref(false);
            const showKey = ref(false);
            const models = ref([]);
            const promptText = ref(state.promptExtra || '');
            const savePromptBusy = ref(false);
            const configForm = reactive({
                id: '',
                name: '',
                provider: 'openai',
                baseUrl: 'https://api.openai.com/v1',
                apiKey: '',
                model: '',
                temperature: 0.85,
                maxTokens: 1024,
                useProxy: false,
            });

            const configs = computed(() => state.configs.slice());
            const providerOptions = computed(() =>
                Object.keys(XS.api.PROVIDERS).map((key) => ({ id: key, label: XS.api.PROVIDERS[key].label }))
            );

            function backToDesktop() {
                store.goDesktop();
            }

            function openNew() {
                editingId.value = '';
                Object.assign(configForm, {
                    id: '',
                    name: '',
                    provider: 'openai',
                    baseUrl: XS.api.PROVIDERS.openai.defaultBase,
                    apiKey: '',
                    model: '',
                    temperature: 0.85,
                    maxTokens: 1024,
                    useProxy: false,
                });
                models.value = [];
                showKey.value = false;
                formOpen.value = true;
            }

            function openEdit(config) {
                editingId.value = config.id;
                Object.assign(configForm, {
                    id: config.id,
                    name: config.name || '',
                    provider: config.provider || 'openai',
                    baseUrl: config.baseUrl || '',
                    apiKey: config.apiKey || '',
                    model: config.model || '',
                    temperature: Number.isFinite(Number(config.temperature)) ? Number(config.temperature) : 0.85,
                    maxTokens: numberValue(config.maxTokens, 1024),
                    useProxy: !!config.useProxy,
                });
                models.value = [];
                showKey.value = false;
                formOpen.value = true;
            }

            function numberValue(value, fallback) {
                return Number.isFinite(Number(value)) ? Number(value) : fallback;
            }

            function closeForm() {
                if (busy.value) {
                    return;
                }
                formOpen.value = false;
                editingId.value = '';
            }

            function onProviderChange() {
                const defaults = Object.values(XS.api.PROVIDERS).map((item) => item.defaultBase);
                if (!configForm.baseUrl || defaults.indexOf(configForm.baseUrl) >= 0) {
                    configForm.baseUrl = XS.api.PROVIDERS[configForm.provider].defaultBase;
                }
                models.value = [];
            }

            async function fetchModels() {
                if (fetchingModels.value) {
                    return;
                }
                if (configForm.provider === 'anthropic' && !configForm.apiKey.trim()) {
                    store.setToast('Claude 协议先填 API Key', 'bad');
                    return;
                }
                fetchingModels.value = true;
                try {
                    const list = await XS.api.fetchModels(configForm);
                    models.value = list;
                    store.setToast('拉到 ' + list.length + ' 个模型');
                } catch (error) {
                    store.setToast(util.errorText(error), 'bad', 4200);
                } finally {
                    fetchingModels.value = false;
                }
            }

            async function saveConfig() {
                if (busy.value) {
                    return;
                }
                const baseUrl = configForm.baseUrl.trim();
                const model = configForm.model.trim();
                if (!baseUrl) {
                    store.setToast('接口地址还没填', 'bad');
                    return;
                }
                if (!model) {
                    store.setToast('模型名还没填', 'bad');
                    return;
                }
                if (configForm.provider === 'anthropic' && !configForm.apiKey.trim()) {
                    store.setToast('Claude 协议需要 API Key', 'bad');
                    return;
                }
                busy.value = true;
                try {
                    const payload = {
                        id: configForm.id || undefined,
                        name: configForm.name.trim() || XS.api.providerLabel(configForm.provider),
                        provider: configForm.provider,
                        baseUrl,
                        apiKey: configForm.apiKey,
                        model,
                        temperature: util.clamp(configForm.temperature, 0, 1.5),
                        maxTokens: Math.round(util.clamp(configForm.maxTokens, 128, 8192)),
                        useProxy: !!configForm.useProxy,
                    };
                    await store.upsertConfig(payload);
                    formOpen.value = false;
                    editingId.value = '';
                    store.setToast('API 配置存好了');
                } catch (error) {
                    store.setToast(util.errorText(error), 'bad');
                } finally {
                    busy.value = false;
                }
            }

            async function deleteConfig(config) {
                try {
                    await store.deleteConfig(config.id);
                    store.setToast('删掉了');
                } catch (error) {
                    store.setToast(util.errorText(error), 'bad');
                }
            }

            async function useConfig(config) {
                await store.setActiveConfig(config.id);
                store.setToast('已设为聊天用的 API');
            }

            async function savePrompt() {
                if (savePromptBusy.value) {
                    return;
                }
                savePromptBusy.value = true;
                try {
                    await store.savePromptExtra(promptText.value);
                    store.setToast('补充要求存好了');
                } catch (error) {
                    store.setToast(util.errorText(error), 'bad');
                } finally {
                    savePromptBusy.value = false;
                }
            }

            const dataSummary = computed(() => {
                return state.accounts.length + ' 个账号 · ' + state.characters.length + ' 个角色 · ' + state.friends.length + ' 位好友';
            });

            return {
                state,
                formOpen,
                editingId,
                busy,
                fetchingModels,
                showKey,
                models,
                promptText,
                savePromptBusy,
                configForm,
                configs,
                providerOptions,
                dataSummary,
                backToDesktop,
                openNew,
                openEdit,
                closeForm,
                onProviderChange,
                fetchModels,
                saveConfig,
                deleteConfig,
                useConfig,
                savePrompt,
            };
        },
        template: `
            <AppFrame title="设置" subtitle="模型、提示词与本机数据" @back="backToDesktop">
                <div class="page-pad settings-page">
                    <section class="settings-section">
                        <div class="section-head">
                            <h3>API 配置</h3>
                            <button class="mini-btn" type="button" @click="openNew">新增</button>
                        </div>
                        <p class="section-hint">支持 OpenAI 兼容与 Claude 协议。可以存多套，聊天时使用标了“使用中”的那套。</p>

                        <div v-if="!configs.length" class="settings-empty">
                            <p>还没有可用的 API。</p>
                            <button class="primary-btn" type="button" @click="openNew">配第一个 API</button>
                        </div>
                        <div v-else class="api-list">
                            <article v-for="config in configs" :key="config.id" class="api-card">
                                <div class="api-card-top">
                                    <div class="api-name">
                                        <strong>{{ config.name }}</strong>
                                        <span>{{ config.provider === 'anthropic' ? 'Claude' : 'OpenAI 兼容' }}</span>
                                    </div>
                                    <span v-if="config.id === state.activeConfigId" class="active-tag">使用中</span>
                                </div>
                                <p class="api-model">{{ config.model || '还没填模型' }}</p>
                                <p class="api-base">{{ config.baseUrl }}</p>
                                <div class="api-actions">
                                    <button v-if="config.id !== state.activeConfigId" class="mini-btn subtle" type="button" @click="useConfig(config)">设为使用</button>
                                    <button class="mini-btn subtle" type="button" @click="openEdit(config)">编辑</button>
                                    <button class="mini-btn subtle danger-text" type="button" @click="deleteConfig(config)">删除</button>
                                </div>
                            </article>
                        </div>
                        <div class="settings-callout">
                            <Icon name="info" :size="16"></Icon>
                            <p>直连报跨域时，在 API 配置里打开“经酒馆代理”，并确认酒馆 config.yaml 里的 enableCorsProxy 是 true。</p>
                        </div>
                    </section>

                    <section class="settings-section">
                        <div class="section-head">
                            <h3>聊天提示词</h3>
                        </div>
                        <p class="section-hint">写在这里的话会追加到每次聊天系统提示的后面，比如说话习惯、小规矩。</p>
                        <textarea v-model="promptText" rows="4" placeholder="可留空"></textarea>
                        <button class="primary-btn settings-save" type="button" :disabled="savePromptBusy" @click="savePrompt">
                            <span v-if="savePromptBusy" class="mini-spinner"></span>
                            <span>{{ savePromptBusy ? '保存中…' : '保存补充要求' }}</span>
                        </button>
                    </section>

                    <section class="settings-section">
                        <div class="section-head">
                            <h3>本机数据</h3>
                        </div>
                        <p class="section-hint">全部放在这台设备的 IndexedDB 里，不会上传到别处。</p>
                        <div class="data-summary">{{ dataSummary }}</div>
                    </section>

                    <p class="settings-version">小手机 0.1.0 · 窄版</p>
                </div>

                <BottomSheet :open="formOpen" :title="editingId ? '编辑 API' : '新增 API'" tall @close="closeForm">
                    <form class="form-wrap" @submit.prevent="saveConfig">
                        <label class="field">
                            <span>名字</span>
                            <input v-model="configForm.name" type="text" maxlength="30" placeholder="给这套配置起个名字">
                        </label>

                        <label class="field">
                            <span>协议</span>
                            <select v-model="configForm.provider" @change="onProviderChange">
                                <option v-for="item in providerOptions" :key="item.id" :value="item.id">{{ item.label }}</option>
                            </select>
                        </label>

                        <label class="field">
                            <span>接口地址</span>
                            <input v-model="configForm.baseUrl" type="url" placeholder="https://api.openai.com/v1" autocapitalize="off" autocomplete="off" spellcheck="false">
                        </label>

                        <label class="field">
                            <span>API Key</span>
                            <span class="secret-row">
                                <input v-model="configForm.apiKey" :type="showKey ? 'text' : 'password'" placeholder="留在本机，别发给别人" autocomplete="off" spellcheck="false">
                                <button class="icon-btn" type="button" :aria-label="showKey ? '隐藏密钥' : '显示密钥'" @click="showKey = !showKey">
                                    <Icon :name="showKey ? 'eyeOff' : 'eye'" :size="18"></Icon>
                                </button>
                            </span>
                        </label>

                        <div class="field">
                            <span>模型</span>
                            <input v-model="configForm.model" type="text" placeholder="手动填，或拉取列表后选" autocapitalize="off" autocomplete="off" spellcheck="false">
                            <div class="model-row">
                                <button class="mini-btn" type="button" :disabled="fetchingModels" @click="fetchModels">
                                    <span v-if="fetchingModels" class="mini-spinner"></span>
                                    <span>{{ fetchingModels ? '拉取中…' : '拉取模型' }}</span>
                                </button>
                                <select v-if="models.length" :value="configForm.model" @change="configForm.model = $event.target.value">
                                    <option value="">从列表里选</option>
                                    <option v-for="model in models" :key="model" :value="model">{{ model }}</option>
                                </select>
                            </div>
                        </div>

                        <div class="field-row">
                            <label class="field half">
                                <span>温度 {{ Number(configForm.temperature).toFixed(2) }}</span>
                                <input v-model.number="configForm.temperature" type="range" min="0" max="1.5" step="0.05">
                            </label>
                            <label class="field half">
                                <span>最大输出</span>
                                <input v-model.number="configForm.maxTokens" type="number" min="128" max="8192" step="64">
                            </label>
                        </div>

                        <label class="check-row">
                            <input v-model="configForm.useProxy" type="checkbox">
                            <span>经酒馆代理</span>
                        </label>
                        <p class="sheet-note">站子不放行跨域时打开它。需要酒馆重启前先在 config.yaml 里启用 enableCorsProxy。</p>

                        <div class="sheet-actions">
                            <button class="ghost-btn" type="button" @click="closeForm">取消</button>
                            <button class="primary-btn" type="submit" :disabled="busy">
                                <span v-if="busy" class="mini-spinner"></span>
                                <span>{{ busy ? '保存中…' : '保存' }}</span>
                            </button>
                        </div>
                    </form>
                </BottomSheet>
            </AppFrame>
        `,
    };

    XS.views = XS.views || {};
    XS.views.SettingsView = SettingsView;
})();
