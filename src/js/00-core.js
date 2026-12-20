(function () {
    const XS = (window.XS = window.XS || {});
    let idCounter = 0;

    function uid(prefix) {
        idCounter += 1;
        return (prefix || 'id') + '_' + Date.now().toString(36) + '_' + idCounter.toString(36) + Math.random().toString(36).slice(2, 7);
    }

    function pad2(n) {
        return String(n).padStart(2, '0');
    }

    function formatClock(value) {
        const d = value instanceof Date ? value : new Date(value);
        return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
    }

    function formatDateTime(value) {
        const d = value instanceof Date ? value : new Date(value);
        return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
    }

    function formatDay(value) {
        const d = value instanceof Date ? value : new Date(value);
        const now = new Date();
        if (d.toDateString() === now.toDateString()) {
            return formatClock(d);
        }
        return (d.getMonth() + 1) + '月' + d.getDate() + '日';
    }

    function randomBetween(min, max) {
        return Math.floor(min + Math.random() * (max - min + 1));
    }

    function clamp(value, min, max) {
        return Math.min(max, Math.max(min, Number(value) || 0));
    }

    function shorten(text, length) {
        const value = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
        return value.length > length ? value.slice(0, length) + '…' : value;
    }

    function sleep(ms) {
        return new Promise((resolve) => window.setTimeout(resolve, ms));
    }

    async function withTimeout(promise, ms, message) {
        let timer = null;
        try {
            return await Promise.race([
                promise,
                new Promise((_, reject) => {
                    timer = window.setTimeout(() => reject(new Error(message || '请求超时')), ms);
                }),
            ]);
        } finally {
            if (timer) {
                window.clearTimeout(timer);
            }
        }
    }

    async function normalizeImageFile(file, maxSize) {
        if (!file || !String(file.type || '').startsWith('image/')) {
            return file;
        }
        if (file.type === 'image/gif') {
            return file;
        }
        const limit = maxSize || 720;
        try {
            if (typeof createImageBitmap !== 'function') {
                return file;
            }
            const bitmap = await createImageBitmap(file);
            const longest = Math.max(bitmap.width, bitmap.height);
            if (longest <= limit) {
                bitmap.close && bitmap.close();
                return file;
            }
            const scale = limit / longest;
            const width = Math.max(1, Math.round(bitmap.width * scale));
            const height = Math.max(1, Math.round(bitmap.height * scale));
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(bitmap, 0, 0, width, height);
            bitmap.close && bitmap.close();
            const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.88));
            return blob || file;
        } catch (error) {
            return file;
        }
    }

    function errorText(error) {
        if (!error) {
            return '未知错误';
        }
        const raw = String(error.message || error);
        if (raw.length > 240) {
            return raw.slice(0, 240) + '…';
        }
        return raw;
    }

    XS.util = {
        uid,
        pad2,
        formatClock,
        formatDateTime,
        formatDay,
        randomBetween,
        clamp,
        shorten,
        sleep,
        withTimeout,
        normalizeImageFile,
        errorText,
    };
})();
