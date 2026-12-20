(function () {
    const XS = (window.XS = window.XS || {});
    const { ref, computed, watch, nextTick, onUnmounted } = Vue;
    const store = XS.store;
    const util = XS.util;

    const ChatHome = {
        name: 'ChatHome',
        emits: ['open-chat'],
        setup(props, { emit }) {
            const state = store.state;
            const tab = ref('messages');
            const search = ref('');
            const addingId = ref('');
            const tabs = [
                { id: 'messages', label: '消息', icon: 'chat' },
                { id: 'contacts', label: '好友', icon: 'book' },
                { id: 'discover', label: '发现', icon: 'compass' },
                { id: 'me', label: '我', icon: 'user' },
            ];

            const sortedFriends = computed(() => {
                return state.friends
                    .map((friend) => {
                        const character = store.characterOf(friend.characterId);
                        const last = store.lastVisibleMessage(friend.id);
                        return {
                            friend,
                            character,
                            last,
                            sortAt: last ? last.createdAt : friend.addedAt || 0,
                        };
                    })
                    .sort((a, b) => b.sortAt - a.sortAt);
            });

            const characters = computed(() => {
                const keyword = search.value.trim().toLowerCase();
                const list = state.characters.slice();
                if (!keyword) {
                    return list;
                }
                return list.filter((character) => {
                    return [character.name, character.persona, character.mbti, character.gender]
                        .filter(Boolean)
                        .some((value) => String(value).toLowerCase().includes(keyword));
                });
            });

            const unreadTotal = computed(() => state.friends.reduce((sum, friend) => sum + (friend.unread || 0), 0));

            function backToDesktop() {
                store.goDesktop();
            }

            function openChat(friend) {
                emit('open-chat', friend.id);
            }

            function preview(friend) {
                if (state.typing[friend.id]) {
                    return '对方正在输入...';
                }
                const last = store.lastVisibleMessage(friend.id);
                if (!last) {
                    return '还没有聊过';
                }
                return util.shorten(last.text, 26);
            }

            function timeOf(friend) {
                const last = store.lastVisibleMessage(friend.id);
                return last ? util.formatDay(last.createdAt) : '';
            }

            function friendName(friend) {
                if (friend.remark) {
                    return friend.remark;
                }
                const character = store.characterOf(friend.characterId);
                return character ? character.name : '好友';
            }

            function isFriend(character) {
                return state.friends.some((friend) => friend.characterId === character.id);
            }

            function friendIdFor(character) {
                return store.makeConvId(state.accountId, character.id);
            }

            async function openOrAdd(character) {
                if (isFriend(character)) {
                    emit('open-chat', friendIdFor(character));
                    return;
                }
                if (addingId.value) {
                    return;
                }
                addingId.value = character.id;
                try {
                    const friend = await store.addFriend(character.id);
                    emit('open-chat', friend.id);
                } catch (error) {
                    store.setToast(util.errorText(error), 'bad');
                } finally {
                    addingId.value = '';
                }
            }

            function goArchive() {
                store.goApp('archive');
            }

            function goSettings() {
                store.goApp('settings');
            }

            function logout() {
                store.logout();
            }

            return {
                state,
                tab,
                search,
                tabs,
                sortedFriends,
                characters,
                unreadTotal,
                addingId,
                backToDesktop,
                openChat,
                preview,
                timeOf,
                friendName,
                isFriend,
                openOrAdd,
                goArchive,
                goSettings,
                logout,
            };
        },
        template: `
            <AppFrame title="聊天" :scroll="false" @back="backToDesktop">
                <template #actions>
                    <button class="icon-btn" type="button" aria-label="添加好友" @click="tab = 'contacts'">
                        <Icon name="plus" :size="20"></Icon>
                    </button>
                </template>

                <div class="chat-home">
                    <transition name="fade" mode="out-in">
                        <section v-if="tab === 'messages'" key="messages" class="tab-pane">
                            <div v-if="!sortedFriends.length" class="tab-empty">
                                <EmptyState icon="chat" title="还没有好友" text="去通讯录找一个角色，说第一句话吧。">
                                    <button class="primary-btn" type="button" @click="tab = 'contacts'">去通讯录</button>
                                </EmptyState>
                            </div>
                            <div v-else class="chat-list">
                                <button v-for="item in sortedFriends" :key="item.friend.id" class="chat-row" type="button" @click="openChat(item.friend)">
                                    <Avatar :name="friendName(item.friend)" :asset-id="item.character && item.character.avatarId" :size="48"></Avatar>
                                    <span class="chat-row-main">
                                        <span class="chat-row-top">
                                            <strong>{{ friendName(item.friend) }}</strong>
                                            <small>{{ timeOf(item.friend) }}</small>
                                        </span>
                                        <span class="chat-row-bottom">
                                            <span class="chat-row-preview">{{ preview(item.friend) }}</span>
                                            <span v-if="item.friend.unread" class="unread-badge">{{ item.friend.unread > 99 ? '99+' : item.friend.unread }}</span>
                                        </span>
                                    </span>
                                </button>
                            </div>
                        </section>

                        <section v-else-if="tab === 'contacts'" key="contacts" class="tab-pane">
                            <label class="search-box">
                                <Icon name="search" :size="17"></Icon>
                                <input v-model="search" type="search" placeholder="搜角色名、人设、性格">
                            </label>
                            <div v-if="!characters.length" class="tab-empty">
                                <EmptyState :icon="search.trim() ? 'search' : 'user'" :title="search.trim() ? '没找到这个角色' : '角色通讯录还是空的'" :text="search.trim() ? '换个关键词试试。' : '先去档案里捏一个角色。'">
                                    <button v-if="!search.trim()" class="primary-btn" type="button" @click="goArchive">去档案捏角色</button>
                                </EmptyState>
                            </div>
                            <div v-else class="contact-list">
                                <div v-for="character in characters" :key="character.id" class="contact-row">
                                    <Avatar :name="character.name" :asset-id="character.avatarId" :size="46"></Avatar>
                                    <div class="contact-meta">
                                        <div class="contact-name">
                                            <strong>{{ character.name }}</strong>
                                            <span>{{ character.gender || '不设定' }}<template v-if="character.mbti"> · {{ character.mbti }}</template></span>
                                        </div>
                                        <p>{{ character.persona ? character.persona.slice(0, 46) : '还没有写人设' }}</p>
                                    </div>
                                    <button class="mini-btn" :class="{ subtle: isFriend(character) }" type="button" :disabled="addingId === character.id" @click="openOrAdd(character)">
                                        {{ addingId === character.id ? '…' : (isFriend(character) ? '打开' : '添加') }}
                                    </button>
                                </div>
                            </div>
                        </section>

                        <section v-else-if="tab === 'discover'" key="discover" class="tab-pane">
                            <div class="tab-empty">
                                <EmptyState icon="compass" title="朋友圈还在装修" text="这一版先把聊天跑通，朋友圈下一批接进来。"></EmptyState>
                            </div>
                        </section>

                        <section v-else key="me" class="tab-pane">
                            <div class="me-card">
                                <Avatar :name="state.account && state.account.name" :asset-id="state.account && state.account.avatarId" :size="76"></Avatar>
                                <h3>{{ state.account && state.account.name }}</h3>
                                <p class="me-meta">{{ state.account && state.account.gender }} · {{ state.account && state.account.age }} 岁</p>
                                <p v-if="state.account && state.account.background" class="me-note">{{ state.account.background }}</p>
                                <p v-if="state.account && state.account.personality" class="me-note">{{ state.account.personality }}</p>
                            </div>
                            <div class="me-actions">
                                <button class="list-btn" type="button" @click="goSettings">
                                    <span class="list-btn-label"><Icon name="key" :size="18"></Icon>模型与 API</span>
                                    <Icon name="chevronRight" :size="16"></Icon>
                                </button>
                                <button class="list-btn" type="button" @click="logout">
                                    <span class="list-btn-label"><Icon name="logout" :size="18"></Icon>切换账号</span>
                                    <Icon name="chevronRight" :size="16"></Icon>
                                </button>
                            </div>
                        </section>
                    </transition>

                    <nav class="chat-tabbar">
                        <button v-for="item in tabs" :key="item.id" class="chat-tab" :class="{ active: tab === item.id }" type="button" @click="tab = item.id">
                            <span class="chat-tab-icon">
                                <Icon :name="item.icon" :size="22"></Icon>
                                <span v-if="item.id === 'messages' && unreadTotal" class="tab-badge">{{ unreadTotal > 99 ? '99+' : unreadTotal }}</span>
                            </span>
                            <span>{{ item.label }}</span>
                        </button>
                    </nav>
                </div>
            </AppFrame>
        `,
    };

    const ChatRoom = {
        name: 'ChatRoom',
        props: {
            friendId: { type: String, required: true },
        },
        emits: ['back'],
        setup(props, { emit }) {
            const state = store.state;
            const draft = ref('');
            const draftEl = ref(null);
            const messagesEl = ref(null);
            const narrationMode = ref(false);
            const inputMenuOpen = ref(false);
            const menuMsg = ref(null);
            const editTarget = ref(null);
            const editText = ref('');
            const friendSettingsOpen = ref(false);
            const remarkDraft = ref('');

            const friend = computed(() => store.friendOf(props.friendId));
            const character = computed(() => (friend.value ? store.characterOf(friend.value.characterId) : null));
            const account = computed(() => state.account);
            const messages = computed(() => store.convMessages(props.friendId));
            const typing = computed(() => !!state.typing[props.friendId]);
            const error = computed(() => state.errors[props.friendId] || '');
            const hasApi = computed(() => {
                // Touch the reactive fields so the computed notices settings changes.
                void state.configs;
                void state.activeConfigId;
                return XS.reply.hasUsableConfig();
            });
            const timeAware = computed(() => store.isTimeAware());

            const title = computed(() => {
                if (!friend.value) {
                    return '好友';
                }
                return friend.value.remark || (character.value && character.value.name) || '好友';
            });
            const statusText = computed(() => (typing.value ? '对方正在输入...' : '在线'));

            const calloutText = computed(() => {
                const err = error.value;
                if (!err) {
                    return hasApi.value ? '' : '还没有可用的 API，好友暂时不会回你。';
                }
                if (hasApi.value && err.indexOf('还没有可用的 API') >= 0) {
                    return 'API 已经配好了，点重试让她回你。';
                }
                return err;
            });

            const editTitle = computed(() => (editTarget.value && editTarget.value.role === 'friend' ? '编辑这条回复的原文' : '编辑消息'));

            function scrollToBottom() {
                nextTick(() => {
                    const el = messagesEl.value;
                    if (el) {
                        el.scrollTop = el.scrollHeight;
                    }
                });
            }

            function autoGrow() {
                const el = draftEl.value;
                if (!el) {
                    return;
                }
                el.style.height = 'auto';
                el.style.height = Math.min(el.scrollHeight, 112) + 'px';
            }

            watch(
                () => messages.value.length,
                () => {
                    scrollToBottom();
                }
            );
            watch(typing, (value) => {
                if (value) {
                    scrollToBottom();
                }
            });
            watch(draft, () => {
                nextTick(autoGrow);
            });

            nextTick(scrollToBottom);

            async function send() {
                const text = draft.value.trim();
                if (!text) {
                    return;
                }
                const narration = narrationMode.value;
                try {
                    await XS.reply.send(props.friendId, text, { narration });
                    draft.value = '';
                    narrationMode.value = false;
                    await nextTick();
                    autoGrow();
                    scrollToBottom();
                    if (draftEl.value) {
                        draftEl.value.focus();
                    }
                } catch (error) {
                    store.setToast(util.errorText(error), 'bad');
                }
            }

            function openInputMenu() {
                inputMenuOpen.value = true;
            }

            function chooseNarration() {
                narrationMode.value = !narrationMode.value;
                inputMenuOpen.value = false;
                nextTick(() => {
                    if (draftEl.value) {
                        draftEl.value.focus();
                    }
                });
            }

            async function toggleTimeAware() {
                await store.updateAccountSettings({ timeAware: !store.isTimeAware() });
            }

            function openFriendSettings() {
                remarkDraft.value = friend.value ? friend.value.remark || '' : '';
                friendSettingsOpen.value = true;
            }

            async function saveRemark() {
                await store.updateFriend(props.friendId, { remark: remarkDraft.value.trim() });
                friendSettingsOpen.value = false;
                store.setToast('备注改好了');
            }

            function openMenu(msg) {
                menuMsg.value = msg;
            }

            function startEdit() {
                const msg = menuMsg.value;
                if (!msg) {
                    return;
                }
                menuMsg.value = null;
                let raw = msg.text;
                if (msg.role === 'friend') {
                    const turnNodes = messages.value.filter((item) => item.role === 'friend' && item.turnId === msg.turnId);
                    raw = XS.parse.nodesToRaw(turnNodes, msg.text);
                }
                editTarget.value = msg;
                editText.value = raw;
            }

            async function saveEdit() {
                const target = editTarget.value;
                if (!target) {
                    return;
                }
                const raw = editText.value.trim();
                if (!raw) {
                    store.setToast('别留空，取消也可以', 'bad');
                    return;
                }
                try {
                    if (target.role === 'friend') {
                        const nodes = XS.parse.parseAiReply(raw);
                        if (!XS.parse.hasDialogue(nodes)) {
                            store.setToast('至少留一句真正说出口的话', 'bad');
                            return;
                        }
                        await store.replaceTurnAi(props.friendId, target.turnId, nodes, raw);
                    } else {
                        await store.updateMessage(props.friendId, target.id, { text: raw });
                    }
                    editTarget.value = null;
                    store.setToast('改好了');
                } catch (error) {
                    store.setToast(util.errorText(error), 'bad');
                }
            }

            async function deleteCurrent() {
                const msg = menuMsg.value;
                if (!msg) {
                    return;
                }
                menuMsg.value = null;
                try {
                    await store.deleteMessageIds(props.friendId, [msg.id]);
                } catch (error) {
                    store.setToast(util.errorText(error), 'bad');
                }
            }

            async function retryCurrent() {
                const msg = menuMsg.value;
                if (!msg) {
                    return;
                }
                menuMsg.value = null;
                await XS.reply.retryTurn(props.friendId, msg.turnId);
            }

            async function retryLast() {
                await XS.reply.retryLast(props.friendId);
            }

            function goSettings() {
                store.goApp('settings');
            }

            const showCallout = computed(() => !!calloutText.value);
            const showRetry = computed(() => hasApi.value && (!!error.value || !hasApi.value));

            return {
                state,
                friend,
                character,
                account,
                messages,
                typing,
                error,
                hasApi,
                timeAware,
                title,
                statusText,
                calloutText,
                showCallout,
                showRetry,
                draft,
                draftEl,
                messagesEl,
                narrationMode,
                inputMenuOpen,
                menuMsg,
                editTarget,
                editText,
                friendSettingsOpen,
                remarkDraft,
                editTitle,
                send,
                autoGrow,
                openInputMenu,
                chooseNarration,
                toggleTimeAware,
                openFriendSettings,
                saveRemark,
                openMenu,
                startEdit,
                saveEdit,
                deleteCurrent,
                retryCurrent,
                retryLast,
                goSettings,
                emitBack: () => emit('back'),
            };
        },
        template: `
            <div class="chat-room">
                <header class="chat-room-head">
                    <button class="icon-btn" type="button" aria-label="返回好友列表" @click="$emit('back')">
                        <Icon name="back" :size="22"></Icon>
                    </button>
                    <div class="chat-peer">
                        <Avatar :name="title" :asset-id="character && character.avatarId" :size="38"></Avatar>
                        <div class="chat-peer-copy">
                            <strong>{{ title }}</strong>
                            <span>{{ statusText }}</span>
                        </div>
                    </div>
                    <button class="icon-btn" type="button" aria-label="好友设置" @click="openFriendSettings">
                        <Icon name="more" :size="20"></Icon>
                    </button>
                </header>

                <div ref="messagesEl" class="chat-messages">
                    <div v-if="!messages.length" class="chat-empty">
                        <p>说第一句话吧。</p>
                    </div>
                    <ChatMessage
                        v-for="msg in messages"
                        :key="msg.id"
                        :msg="msg"
                        :friend="friend"
                        :character="character"
                        :account="account"
                        @menu="openMenu"
                    ></ChatMessage>
                    <div v-if="typing" class="typing-row">
                        <span class="typing-avatar"><Avatar :name="title" :asset-id="character && character.avatarId" :size="30"></Avatar></span>
                        <span class="typing-bubble"><span></span><span></span><span></span></span>
                    </div>
                    <div v-if="showCallout" class="chat-callout">
                        <Icon name="warning" :size="17"></Icon>
                        <div class="chat-callout-copy">
                            <p>{{ calloutText }}</p>
                            <div class="chat-callout-actions">
                                <button v-if="showRetry" class="mini-btn" type="button" @click="retryLast">重试</button>
                                <button class="mini-btn subtle" type="button" @click="goSettings">去设置</button>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="chat-composer">
                    <button class="composer-menu" type="button" aria-label="聊天工具" @click="openInputMenu">
                        <Icon name="menu" :size="20"></Icon>
                    </button>
                    <textarea
                        ref="draftEl"
                        v-model="draft"
                        rows="1"
                        :placeholder="narrationMode ? '写一段旁白…' : '说点什么…'"
                        @input="autoGrow"
                    ></textarea>
                    <button class="composer-send" type="button" aria-label="发送" :disabled="!draft.trim()" @click="send">
                        <Icon name="send" :size="19"></Icon>
                    </button>
                </div>

                <BottomSheet :open="!!menuMsg" title="这条消息" @close="menuMsg = null">
                    <div v-if="menuMsg" class="action-sheet">
                        <button class="action-row" type="button" @click="startEdit">
                            <Icon name="edit" :size="19"></Icon>
                            <span>编辑</span>
                        </button>
                        <button v-if="menuMsg.role === 'friend'" class="action-row" type="button" @click="retryCurrent">
                            <Icon name="refresh" :size="19"></Icon>
                            <span>重说</span>
                        </button>
                        <button class="action-row danger" type="button" @click="deleteCurrent">
                            <Icon name="trash" :size="19"></Icon>
                            <span>删除</span>
                        </button>
                    </div>
                </BottomSheet>

                <BottomSheet :open="!!editTarget" :title="editTitle" tall @close="editTarget = null">
                    <div class="edit-sheet">
                        <textarea v-model="editText" rows="7" placeholder="原文"></textarea>
                        <div class="sheet-actions">
                            <button class="ghost-btn" type="button" @click="editTarget = null">取消</button>
                            <button class="primary-btn" type="button" @click="saveEdit">保存</button>
                        </div>
                    </div>
                </BottomSheet>

                <BottomSheet :open="inputMenuOpen" title="聊天工具" @close="inputMenuOpen = false">
                    <div class="action-sheet">
                        <button class="action-row" type="button" @click="chooseNarration">
                            <Icon name="spark" :size="19"></Icon>
                            <span>{{ narrationMode ? '恢复普通对话' : '发一段旁白' }}</span>
                            <span class="row-hint">{{ narrationMode ? '现在：旁白' : '居中显示' }}</span>
                        </button>
                        <button class="action-row" type="button" @click="toggleTimeAware">
                            <Icon name="clock" :size="19"></Icon>
                            <span>时间感知</span>
                            <span class="row-hint">{{ timeAware ? '已开启' : '已关闭' }}</span>
                        </button>
                        <p class="sheet-note">时间感知开启后，最近聊天会带上真实日期时间。</p>
                    </div>
                </BottomSheet>

                <SideSheet :open="friendSettingsOpen" title="好友设置" @close="friendSettingsOpen = false">
                    <label class="field">
                        <span>备注</span>
                        <input v-model="remarkDraft" type="text" maxlength="20" placeholder="只在这个账号里显示">
                    </label>
                    <button class="primary-btn" type="button" @click="saveRemark">保存</button>
                    <p class="sheet-note">聊天背景和自定义气泡 CSS 还在路上。</p>
                </SideSheet>
            </div>
        `,
    };

    const ChatApp = {
        name: 'ChatApp',
        setup() {
            const activeFriendId = ref(null);

            function openChat(friendId) {
                activeFriendId.value = friendId;
                store.setActiveChat(friendId);
            }

            function closeChat() {
                activeFriendId.value = null;
                store.setActiveChat(null);
            }

            onUnmounted(() => {
                store.setActiveChat(null);
            });

            return { activeFriendId, openChat, closeChat };
        },
        template: `
            <div class="chat-app-root">
                <transition name="page" mode="out-in">
                    <ChatHome v-if="!activeFriendId" key="home" @open-chat="openChat"></ChatHome>
                    <ChatRoom v-else :key="activeFriendId" :friend-id="activeFriendId" @back="closeChat"></ChatRoom>
                </transition>
            </div>
        `,
    };

    XS.views = XS.views || {};
    XS.views.ChatApp = ChatApp;
    XS.components.ChatHome = ChatHome;
    XS.components.ChatRoom = ChatRoom;
})();
