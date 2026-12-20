(function () {
    const XS = (window.XS = window.XS || {});
    const { ref, reactive, computed } = Vue;
    const store = XS.store;
    const util = XS.util;

    function emptyForm() {
        return {
            name: '',
            avatarId: '',
            gender: '女',
            persona: '',
            mbti: '',
            background: '',
            taboos: '',
            extra: '',
            references: '',
            greeting: '',
        };
    }

    const ArchiveView = {
        name: 'ArchiveView',
        setup() {
            const state = store.state;
            const formOpen = ref(false);
            const editingId = ref('');
            const oldAvatarId = ref('');
            const busy = ref(false);
            const form = reactive(emptyForm());

            const characters = computed(() => state.characters.slice().sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)));

            function backToDesktop() {
                store.goDesktop();
            }

            function isFriend(characterId) {
                return state.friends.some((friend) => friend.characterId === characterId);
            }

            function openNew() {
                Object.assign(form, emptyForm());
                editingId.value = '';
                oldAvatarId.value = '';
                formOpen.value = true;
            }

            function openEdit(character) {
                Object.assign(form, emptyForm(), {
                    name: character.name || '',
                    avatarId: character.avatarId || '',
                    gender: character.gender || '女',
                    persona: character.persona || '',
                    mbti: character.mbti || '',
                    background: character.background || '',
                    taboos: character.taboos || '',
                    extra: character.extra || '',
                    references: character.references || '',
                    greeting: character.greeting || '',
                });
                editingId.value = character.id;
                oldAvatarId.value = character.avatarId || '';
                formOpen.value = true;
            }

            async function discardPickedAvatar() {
                if (form.avatarId && form.avatarId !== oldAvatarId.value) {
                    await store.cleanupAsset(form.avatarId);
                }
            }

            async function cancelForm() {
                await discardPickedAvatar();
                formOpen.value = false;
                editingId.value = '';
                oldAvatarId.value = '';
            }

            async function save() {
                if (busy.value) {
                    return;
                }
                const name = form.name.trim();
                const persona = form.persona.trim();
                if (!name) {
                    store.setToast('角色还没名字', 'bad');
                    return;
                }
                if (name.length > 24) {
                    store.setToast('名字短一点，24 个字以内', 'bad');
                    return;
                }
                if (!persona) {
                    store.setToast('人设不能空着', 'bad');
                    return;
                }
                busy.value = true;
                try {
                    const payload = {
                        name,
                        avatarId: form.avatarId || null,
                        gender: form.gender || '不设定',
                        persona,
                        mbti: form.mbti.trim(),
                        background: form.background.trim(),
                        taboos: form.taboos.trim(),
                        extra: form.extra.trim(),
                        references: form.references.trim(),
                        greeting: form.greeting.trim(),
                    };
                    if (editingId.value) {
                        payload.id = editingId.value;
                    }
                    await store.upsertCharacter(payload);
                    if (editingId.value && oldAvatarId.value && oldAvatarId.value !== form.avatarId) {
                        await store.cleanupAsset(oldAvatarId.value);
                    }
                    formOpen.value = false;
                    editingId.value = '';
                    oldAvatarId.value = '';
                    store.setToast('角色存好了，去聊天通讯录里找她吧');
                } catch (error) {
                    store.setToast(util.errorText(error), 'bad');
                } finally {
                    busy.value = false;
                }
            }

            return {
                state,
                formOpen,
                editingId,
                busy,
                form,
                characters,
                backToDesktop,
                isFriend,
                openNew,
                openEdit,
                cancelForm,
                save,
            };
        },
        template: `
            <div class="archive-root">
                <transition name="page" mode="out-in">
                    <AppFrame v-if="!formOpen" key="list" title="档案" subtitle="捏一个角色，送进通讯录" @back="backToDesktop">
                        <template #actions>
                            <button class="icon-btn" type="button" aria-label="新建角色" @click="openNew">
                                <Icon name="plus" :size="20"></Icon>
                            </button>
                        </template>
                        <div class="page-pad">
                            <div v-if="!characters.length" class="tab-empty">
                                <EmptyState icon="user" title="还没有角色" text="上传头像、写人设，她就会有自己的通讯账号。">
                                    <button class="primary-btn" type="button" @click="openNew">捏一个角色</button>
                                </EmptyState>
                            </div>
                            <div v-else class="character-list">
                                <button v-for="character in characters" :key="character.id" class="character-card" type="button" @click="openEdit(character)">
                                    <Avatar :name="character.name" :asset-id="character.avatarId" :size="56"></Avatar>
                                    <span class="character-main">
                                        <span class="character-title">
                                            <strong>{{ character.name }}</strong>
                                            <span v-if="isFriend(character.id)" class="tag">已是好友</span>
                                        </span>
                                        <span class="character-sub">{{ character.gender || '不设定' }}<template v-if="character.mbti"> · {{ character.mbti }}</template></span>
                                        <span class="character-persona">{{ character.persona ? character.persona.slice(0, 58) : '还没有写人设' }}</span>
                                    </span>
                                    <Icon name="chevronRight" :size="16"></Icon>
                                </button>
                            </div>
                            <p class="page-note">保存后，角色会自动获得一个通讯账号；去聊天通讯录里就能添加。</p>
                        </div>
                    </AppFrame>

                    <AppFrame v-else key="form" :title="editingId ? '编辑角色' : '捏一个角色'" :subtitle="editingId ? '改完记得保存' : '给她一个人设'" @back="cancelForm">
                        <form class="form-wrap" @submit.prevent="save">
                            <div class="profile-top">
                                <AvatarPicker v-model="form.avatarId" :name="form.name || '角色'" :size="86"></AvatarPicker>
                                <div class="profile-top-copy">
                                    <strong>{{ form.name || '新角色' }}</strong>
                                    <span>角色头像，不加会用默认的</span>
                                </div>
                            </div>

                            <label class="field">
                                <span>名字</span>
                                <input v-model="form.name" type="text" maxlength="24" placeholder="她叫什么？">
                            </label>

                            <div class="field">
                                <span>性别</span>
                                <div class="seg-row">
                                    <button v-for="option in ['女', '男', '其他', '不设定']" :key="option" type="button" class="seg-btn" :class="{ active: form.gender === option }" @click="form.gender = option">{{ option }}</button>
                                </div>
                            </div>

                            <label class="field">
                                <span>人设 <em>必填，不限字数</em></span>
                                <textarea v-model="form.persona" rows="6" placeholder="她是谁、怎么说话、在意什么、和你的关系"></textarea>
                            </label>

                            <label class="field">
                                <span>MBTI（可选）</span>
                                <input v-model="form.mbti" type="text" maxlength="10" placeholder="比如 INFP">
                            </label>

                            <label class="field">
                                <span>角色背景（可选）</span>
                                <textarea v-model="form.background" rows="3" placeholder="经历、住处、身份"></textarea>
                            </label>

                            <label class="field">
                                <span>角色扮演禁忌（可选）</span>
                                <textarea v-model="form.taboos" rows="3" placeholder="哪些话题或行为不要写"></textarea>
                            </label>

                            <label class="field">
                                <span>补充设定（可选）</span>
                                <textarea v-model="form.extra" rows="3" placeholder="八维、表格、其他想让她记住的设定"></textarea>
                            </label>

                            <label class="field">
                                <span>参考话（可选）</span>
                                <textarea v-model="form.references" rows="3" placeholder="几句她说话的样子，只做语气参考"></textarea>
                            </label>

                            <label class="field">
                                <span>开场白（可选）</span>
                                <textarea v-model="form.greeting" rows="2" placeholder="加好友时自动发出的第一句；不加就默认打招呼"></textarea>
                            </label>

                            <button class="primary-btn form-submit" type="submit" :disabled="busy">
                                <span v-if="busy" class="mini-spinner"></span>
                                <span>{{ busy ? '保存中…' : '保存角色' }}</span>
                            </button>
                        </form>
                    </AppFrame>
                </transition>
            </div>
        `,
    };

    XS.views = XS.views || {};
    XS.views.ArchiveView = ArchiveView;
})();
