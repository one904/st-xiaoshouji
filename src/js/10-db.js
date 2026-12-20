(function () {
    const XS = (window.XS = window.XS || {});
    const DB_NAME = 'st-xiaoshouji';
    const DB_VERSION = 1;
    let dbPromise = null;

    function openDatabase() {
        if (dbPromise) {
            return dbPromise;
        }
        dbPromise = new Promise((resolve, reject) => {
            if (!window.indexedDB) {
                reject(new Error('这个浏览器不能保存数据'));
                return;
            }
            let request;
            try {
                request = window.indexedDB.open(DB_NAME, DB_VERSION);
            } catch (error) {
                reject(new Error('这个浏览器不能保存数据'));
                return;
            }

            request.onupgradeneeded = () => {
                const db = request.result;
                if (!db.objectStoreNames.contains('accounts')) {
                    db.createObjectStore('accounts', { keyPath: 'id' });
                }
                if (!db.objectStoreNames.contains('characters')) {
                    db.createObjectStore('characters', { keyPath: 'id' });
                }
                if (!db.objectStoreNames.contains('friends')) {
                    const store = db.createObjectStore('friends', { keyPath: 'id' });
                    store.createIndex('accountId', 'accountId', { unique: false });
                }
                if (!db.objectStoreNames.contains('messages')) {
                    const store = db.createObjectStore('messages', { keyPath: 'id' });
                    store.createIndex('convId', 'convId', { unique: false });
                }
                if (!db.objectStoreNames.contains('assets')) {
                    db.createObjectStore('assets', { keyPath: 'id' });
                }
                if (!db.objectStoreNames.contains('meta')) {
                    db.createObjectStore('meta', { keyPath: 'key' });
                }
            };

            request.onsuccess = () => {
                const db = request.result;
                db.onversionchange = () => {
                    db.close();
                    dbPromise = null;
                };
                resolve(db);
            };

            request.onerror = () => {
                reject(new Error('本机数据仓库打不开，可能是浏览器隐私模式'));
            };

            request.onblocked = () => {
                reject(new Error('本机数据正被另一个窗口占用'));
            };
        });
        return dbPromise;
    }

    function transaction(storeName, mode, executor) {
        return openDatabase().then(
            (db) =>
                new Promise((resolve, reject) => {
                    const tx = db.transaction(storeName, mode);
                    const store = tx.objectStore(storeName);
                    let result;
                    try {
                        result = executor(store, tx);
                    } catch (error) {
                        reject(error);
                        return;
                    }
                    tx.oncomplete = () => resolve(result);
                    tx.onerror = () => reject(tx.error || new Error('保存失败'));
                    tx.onabort = () => reject(tx.error || new Error('保存被中断'));
                })
        );
    }

    function get(storeName, key) {
        return openDatabase().then(
            (db) =>
                new Promise((resolve, reject) => {
                    const tx = db.transaction(storeName, 'readonly');
                    const request = tx.objectStore(storeName).get(key);
                    request.onsuccess = () => resolve(request.result);
                    request.onerror = () => reject(request.error || new Error('读取失败'));
                })
        );
    }

    function getAll(storeName) {
        return openDatabase().then(
            (db) =>
                new Promise((resolve, reject) => {
                    const tx = db.transaction(storeName, 'readonly');
                    const request = tx.objectStore(storeName).getAll();
                    request.onsuccess = () => resolve(request.result || []);
                    request.onerror = () => reject(request.error || new Error('读取失败'));
                })
        );
    }

    function getAllByIndex(storeName, indexName, value) {
        return openDatabase().then(
            (db) =>
                new Promise((resolve, reject) => {
                    const tx = db.transaction(storeName, 'readonly');
                    const request = tx.objectStore(storeName).index(indexName).getAll(value);
                    request.onsuccess = () => resolve(request.result || []);
                    request.onerror = () => reject(request.error || new Error('读取失败'));
                })
        );
    }

    function put(storeName, value) {
        return transaction(storeName, 'readwrite', (store) => store.put(value)).then(() => value);
    }

    function putMany(storeName, values) {
        return transaction(storeName, 'readwrite', (store) => {
            values.forEach((value) => store.put(value));
            return values;
        });
    }

    function del(storeName, key) {
        return transaction(storeName, 'readwrite', (store) => store.delete(key));
    }

    function delMany(storeName, keys) {
        return transaction(storeName, 'readwrite', (store) => {
            keys.forEach((key) => store.delete(key));
        });
    }

    function getMeta(key, fallback) {
        return get('meta', key).then((row) => (row ? row.value : fallback));
    }

    function setMeta(key, value) {
        return put('meta', { key, value });
    }

    async function saveAsset(blob, name) {
        const id = XS.util.uid('asset');
        const record = {
            id,
            blob,
            name: name || 'image',
            type: blob && blob.type ? blob.type : 'application/octet-stream',
            bytes: blob && blob.size ? blob.size : 0,
            createdAt: Date.now(),
        };
        await put('assets', record);
        return record;
    }

    XS.db = {
        openDatabase,
        get,
        getAll,
        getAllByIndex,
        put,
        putMany,
        del,
        delMany,
        getMeta,
        setMeta,
        saveAsset,
    };
})();
