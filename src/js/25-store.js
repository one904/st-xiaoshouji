(function () {
    const XS = (window.XS = window.XS || {});
    const { reactive } = Vue;
    const util = XS.util;
    const db = XS.db;

    function plain(value) {
        return value == null ? value : JSON.parse(JSON.stringify(value));
    }

    function makeConvId(accountId, characterId) {
        return accountId + '::' + characterId;
    }

    const state = reactive({
        ready: false,
        dbError: '',
        accounts: [],
        accountId: null,
        account: null,
        characters: [],
        friends: [],
        messages: {},
        seqMap: {},
        configs: [],
        activeConfigId: null,
        promptExtra: '',
        screen: 'login',
        app: null,
        activeChat: null,
        typing: {},
        errors: {},
        assetUrls: {},
        toast: null,
    });

    let bootPromise = null;
    let toastTimer = null;
    const loadingAssets = new Set();

    function setToast(text, tone, duration) {
        if (!text) {
            return;
        }
        if (toastTimer) {
            window.clearTimeout(toastTimer);
        }
        state.toast = { id: util.uid('toast'), text: String(text), tone: tone || 'neutral' };
        toastTimer = window.setTimeout(() => {
            state.toast = null;
            toastTimer = null;
        }, duration || 2800);
    }

    function activeConfig() {
        return state.configs.find((config) => config.id === state.activeConfigId) || null;
    }

    function characterOf(characterId) {
        return state.characters.find((character) => character.id === characterId) || null;
    }

    function friendOf(friendId) {
        return state.friends.find((friend) => friend.id === friendId) || null;
    }

    function convMessages(friendId) {
        return state.messages[friendId] || [];
    }

    async function bootstrap() {
        if (bootPromise) {
            return bootPromise;
        }
        bootPromise = (async () => {
            try {
                await db.openDatabase();
                state.accounts = (await db.getAll('accounts')).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
                state.configs = (await db.getMeta('api.configs', [])) || [];
                state.activeConfigId = (await db.getMeta('api.activeConfigId', null)) || null;
                state.promptExtra = (await db.getMeta('prompt.extra', '')) || '';
                if (state.activeConfigId && !state.configs.some((config) => config.id === state.activeConfigId)) {
                    state.activeConfigId = state.configs.length ? state.configs[0].id : null;
                }
                state.screen = 'login';
                state.ready = true;
            } catch (error) {
                state.dbError = util.errorText(error);
                state.ready = true;
            }
        })();
        return bootPromise;
    }

    async function loadAccountData(accountId) {
        const [characters, friends] = await Promise.all([
            db.getAll('characters'),
            db.getAllByIndex('friends', 'accountId', accountId),
        ]);
        state.characters = characters.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
        state.friends = friends.sort((a, b) => (a.addedAt || 0) - (b.addedAt || 0));
        state.messages = {};
        state.seqMap = {};

        await Promise.all(
            state.friends.map(async (friend) => {
                const messages = await db.getAllByIndex('messages', 'convId', friend.id);
                messages.sort((a, b) => (a.seq || 0) - (b.seq || 0));
                state.messages[friend.id] = messages;
                state.seqMap[friend.id] = messages.reduce((max, message) => Math.max(max, message.seq || 0), 0);
            })
        );
    }

    async function login(accountId) {
        const account = state.accounts.find((item) => item.id === accountId);
        if (!account) {
            throw new Error('这个账号不在了');
        }
        state.accountId = accountId;
        state.account = account;
        state.typing = {};
        state.errors = {};
        state.activeChat = null;
        await loadAccountData(accountId);
        state.app = null;
        state.screen = 'desktop';
    }

    async function register(payload) {
        const account = {
            id: util.uid('acc'),
            name: String(payload.name || '').trim(),
            avatarId: payload.avatarId || null,
            gender: payload.gender || '不设定',
            age: payload.age || '',
            background: payload.background || '',
            personality: payload.personality || '',
            settings: { timeAware: false },
            createdAt: Date.now(),
        };
        await db.put('accounts', plain(account));
        state.accounts.push(account);
        await login(account.id);
        return account;
    }

    function logout() {
        if (XS.reply && typeof XS.reply.cancelAll === 'function') {
            XS.reply.cancelAll();
        }
        state.accountId = null;
        state.account = null;
        state.characters = [];
        state.friends = [];
        state.messages = {};
        state.seqMap = {};
        state.typing = {};
        state.errors = {};
        state.activeChat = null;
        state.app = null;
        state.screen = 'login';
    }

    async function saveAccount(account) {
        state.account = account;
        await db.put('accounts', plain(account));
        const index = state.accounts.findIndex((item) => item.id === account.id);
        if (index >= 0) {
            state.accounts.splice(index, 1, account);
        }
    }

    async function updateAccount(patch) {
        if (!state.account) {
            return;
        }
        const next = Object.assign({}, state.account, patch);
        await saveAccount(next);
    }

    async function updateAccountSettings(patch) {
        if (!state.account) {
            return;
        }
        const settings = Object.assign({ timeAware: false }, state.account.settings || {}, patch);
        await updateAccount({ settings });
    }

    async function savePromptExtra(text) {
        state.promptExtra = String(text || '');
        await db.setMeta('prompt.extra', state.promptExtra);
    }

    async function upsertConfig(config) {
        const clean = plain(config);
        if (!clean.id) {
            clean.id = util.uid('api');
        }
        if (!clean.name) {
            clean.name = XS.api.providerLabel(clean.provider);
        }
        clean.baseUrl = XS.api.normalizeBase(clean.baseUrl, clean.provider);
        clean.temperature = util.clamp(clean.temperature, 0, 1.5);
        clean.maxTokens = Math.round(util.clamp(clean.maxTokens, 128, 8192));
        const index = state.configs.findIndex((item) => item.id === clean.id);
        if (index >= 0) {
            state.configs.splice(index, 1, clean);
        } else {
            state.configs.push(clean);
        }
        await db.setMeta('api.configs', plain(state.configs));
        if (!state.activeConfigId) {
            state.activeConfigId = clean.id;
            await db.setMeta('api.activeConfigId', state.activeConfigId);
        }
        return clean;
    }

    async function setActiveConfig(configId) {
        state.activeConfigId = configId || null;
        await db.setMeta('api.activeConfigId', state.activeConfigId);
    }

    async function deleteConfig(configId) {
        const index = state.configs.findIndex((item) => item.id === configId);
        if (index >= 0) {
            state.configs.splice(index, 1);
        }
        await db.setMeta('api.configs', plain(state.configs));
        if (state.activeConfigId === configId) {
            state.activeConfigId = state.configs.length ? state.configs[0].id : null;
            await db.setMeta('api.activeConfigId', state.activeConfigId);
        }
    }

    async function addFriend(characterId) {
        if (!state.accountId) {
            throw new Error('先登录');
        }
        const character = characterOf(characterId);
        if (!character) {
            throw new Error('找不到这个角色');
        }
        const friendId = makeConvId(state.accountId, characterId);
        const existing = friendOf(friendId);
        if (existing) {
            return existing;
        }
        const friend = {
            id: friendId,
            accountId: state.accountId,
            characterId,
            remark: '',
            unread: 0,
            addedAt: Date.now(),
        };
        await db.put('friends', plain(friend));
        state.friends.push(friend);
        state.messages[friendId] = [];
        state.seqMap[friendId] = 0;

        if (XS.reply && typeof XS.reply.greet === 'function') {
            await XS.reply.greet(friendId);
        }
        return friend;
    }

    async function updateFriend(friendId, patch) {
        const friend = friendOf(friendId);
        if (!friend) {
            return;
        }
        Object.assign(friend, patch);
        await db.put('friends', plain(friend));
    }

    async function upsertCharacter(payload) {
        let character = payload.id ? state.characters.find((item) => item.id === payload.id) : null;
        if (character) {
            Object.assign(character, payload);
        } else {
            character = Object.assign(
                {
                    id: util.uid('char'),
                    createdAt: Date.now(),
                },
                payload
            );
            state.characters.push(character);
            state.characters.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
        }
        await db.put('characters', plain(character));
        return character;
    }

    async function markRead(friendId) {
        const friend = friendOf(friendId);
        if (!friend || !friend.unread) {
            return;
        }
        await updateFriend(friendId, { unread: 0 });
    }

    async function incrementUnread(friendId) {
        const friend = friendOf(friendId);
        if (!friend) {
            return;
        }
        await updateFriend(friendId, { unread: (friend.unread || 0) + 1 });
    }

    function setTyping(friendId, value) {
        state.typing[friendId] = !!value;
    }

    function setError(friendId, message) {
        if (message) {
            state.errors[friendId] = String(message);
        } else {
            delete state.errors[friendId];
        }
    }

    function setActiveChat(friendId) {
        state.activeChat = friendId || null;
        if (friendId) {
            markRead(friendId);
        }
    }

    function nextSeq(friendId) {
        const value = (state.seqMap[friendId] || 0) + 1;
        state.seqMap[friendId] = value;
        return value;
    }

    async function appendMessages(friendId, nodes, options) {
        const opts = options || {};
        if (!state.messages[friendId]) {
            state.messages[friendId] = [];
        }
        const createdAt = Date.now();
        const stored = (nodes || []).map((node) => {
            const copy = Object.assign({}, node);
            copy.id = copy.id || util.uid('msg');
            copy.convId = friendId;
            copy.seq = nextSeq(friendId);
            copy.createdAt = copy.createdAt || createdAt;
            if (opts.raw != null) {
                copy.raw = opts.raw;
            }
            return copy;
        });
        if (!stored.length) {
            return [];
        }
        state.messages[friendId].push(...stored);
        await db.putMany('messages', stored.map(plain));
        return stored;
    }

    async function deleteMessageIds(friendId, ids) {
        const set = new Set(ids);
        const list = state.messages[friendId] || [];
        state.messages[friendId] = list.filter((message) => !set.has(message.id));
        if (ids.length) {
            await db.delMany('messages', ids);
        }
    }

    async function updateMessage(friendId, messageId, patch) {
        const list = state.messages[friendId] || [];
        const message = list.find((item) => item.id === messageId);
        if (!message) {
            return null;
        }
        Object.assign(message, patch);
        await db.put('messages', plain(message));
        return message;
    }

    /**
     * Replace the friend-side nodes of one turn, keeping that turn in its
     * original place in the conversation. Used when editing a raw reply.
     */
    async function replaceTurnAi(friendId, turnId, nodes, raw) {
        const list = state.messages[friendId] || [];
        const oldAi = list.filter((message) => message.role === 'friend' && message.turnId === turnId);
        const baseCreatedAt = oldAi.length ? oldAi[0].createdAt : Date.now();
        const firstOldIndex = oldAi.length ? list.indexOf(oldAi[0]) : -1;

        const filtered = list.filter((message) => !(message.role === 'friend' && message.turnId === turnId));
        let insertAt = filtered.length;
        let lastUserIndex = -1;
        filtered.forEach((message, index) => {
            if (message.role === 'user' && message.turnId === turnId) {
                lastUserIndex = index;
            }
        });
        if (lastUserIndex >= 0) {
            insertAt = lastUserIndex + 1;
        } else if (firstOldIndex >= 0) {
            let removedBefore = 0;
            for (let index = 0; index < firstOldIndex; index += 1) {
                const message = list[index];
                if (message.role === 'friend' && message.turnId === turnId) {
                    removedBefore += 1;
                }
            }
            insertAt = firstOldIndex - removedBefore;
        }

        const createdAt = Date.now();
        const newNodes = (nodes || []).map((node) => {
            const copy = Object.assign({}, node, {
                id: util.uid('msg'),
                convId: friendId,
                role: 'friend',
                turnId,
                createdAt: baseCreatedAt|| createdAt,
                raw: raw,
            });
            return copy;
        });
        const merged = filtered.slice(0, insertAt).concat(newNodes, filtered.slice(insertAt));
        merged.forEach((message, index) => {
            message.seq = index + 1;
        });
        state.messages[friendId] = merged;
        state.seqMap[friendId] = merged.length;
        await db.putMany('messages', merged.map(plain));
        return newNodes;
    }

    async function removeAiTurn(friendId, turnId) {
        const list = state.messages[friendId] || [];
        const toDelete = list.filter((message) => message.role === 'friend' && message.turnId === turnId);
        if (!toDelete.length) {
            return [];
        }
        await deleteMessageIds(
            friendId,
            toDelete.map((message) => message.id)
        );
        return toDelete;
    }

    async function ensureAsset(assetId) {
        if (!assetId || state.assetUrls[assetId] || loadingAssets.has(assetId)) {
            return;
        }
        loadingAssets.add(assetId);
        try {
            const asset = await db.get('assets', assetId);
            if (asset && asset.blob) {
                state.assetUrls[assetId] = URL.createObjectURL(asset.blob);
            }
        } catch (error) {
            // A missing avatar should not break the whole phone.
        } finally {
            loadingAssets.delete(assetId);
        }
    }

    async function uploadImage(file, maxSize) {
        const normalized = await util.normalizeImageFile(file, maxSize || 720);
        const asset = await db.saveAsset(normalized, file && file.name ? file.name : 'image');
        state.assetUrls[asset.id] = URL.createObjectURL(normalized);
        return asset.id;
    }

    async function cleanupAsset(assetId) {
        if (!assetId) {
            return;
        }
        const usedByAccount = state.accounts.some((account) => account.avatarId === assetId);
        const usedByCharacter = state.characters.some((character) => character.avatarId === assetId);
        if (usedByAccount || usedByCharacter) {
            return;
        }
        const url = state.assetUrls[assetId];
        await db.del('assets', assetId);
        if (url) {
            URL.revokeObjectURL(url);
        }
        delete state.assetUrls[assetId];
    }

    function goApp(appId) {
        state.app = appId;
        state.screen = 'app';
        if (appId !== 'chat') {
            setActiveChat(null);
        }
    }

    function goDesktop() {
        setActiveChat(null);
        state.app = null;
        state.screen = 'desktop';
    }

    function isTimeAware() {
        return !!(state.account && state.account.settings && state.account.settings.timeAware);
    }

    function lastVisibleMessage(friendId) {
        const list = convMessages(friendId);
        for (let index = list.length - 1; index >= 0; index -= 1) {
            const message = list[index];
            if (message.kind === 'bubble' || message.kind === 'narration') {
                return message;
            }
        }
        return null;
    }

    XS.store = {
        state,
        bootstrap,
        login,
        register,
        logout,
        updateAccount,
        updateAccountSettings,
        savePromptExtra,
        upsertConfig,
        setActiveConfig,
        deleteConfig,
        activeConfig,
        addFriend,
        updateFriend,
        upsertCharacter,
        markRead,
        incrementUnread,
        setTyping,
        setError,
        setActiveChat,
        appendMessages,
        deleteMessageIds,
        updateMessage,
        replaceTurnAi,
        removeAiTurn,
        ensureAsset,
        uploadImage,
        cleanupAsset,
        goApp,
        goDesktop,
        characterOf,
        friendOf,
        convMessages,
        lastVisibleMessage,
        isTimeAware,
        setToast,
        makeConvId,
        plain,
    };
})();
