(function () {
    const XS = (window.XS = window.XS || {});
    const util = XS.util;

    const PROVIDERS = {
        openai: {
            label: 'OpenAI 兼容',
            defaultBase: 'https://api.openai.com/v1',
            placeholder: 'https://api.openai.com/v1',
        },
        anthropic: {
            label: 'Claude',
            defaultBase: 'https://api.anthropic.com/v1',
            placeholder: 'https://api.anthropic.com/v1',
        },
    };

    function providerLabel(provider) {
        return (PROVIDERS[provider] || PROVIDERS.openai).label;
    }

    function normalizeBase(baseUrl, provider) {
        const fallback = provider === 'anthropic' ? PROVIDERS.anthropic.defaultBase : PROVIDERS.openai.defaultBase;
        let value = String(baseUrl || '').trim();
        if (!value) {
            return fallback;
        }
        if (!/^https?:\/\//i.test(value)) {
            value = 'https://' + value;
        }
        value = value.replace(/\/+$/, '');
        try {
            const url = new URL(value);
            if (!url.pathname || url.pathname === '/') {
                url.pathname = '/v1';
            }
            url.hash = '';
            return url.toString().replace(/\/+$/, '');
        } catch (error) {
            return value;
        }
    }

    function modelBase(config) {
        return normalizeBase(config.baseUrl, config.provider);
    }

    function chatEndpoint(config) {
        const base = modelBase(config);
        return base + (config.provider === 'anthropic' ? '/messages' : '/chat/completions');
    }

    function modelsEndpoint(config) {
        return modelBase(config) + '/models';
    }

    function proxied(url, config) {
        if (!config.useProxy) {
            return url;
        }
        return window.location.origin + '/proxy/' + url;
    }

    function headersFor(config) {
        const key = String(config.apiKey || '').trim();
        if (config.provider === 'anthropic') {
            const headers = {
                'content-type': 'application/json',
                'anthropic-version': '2023-06-01',
                'anthropic-dangerous-direct-browser-access': 'true',
                'x-api-key': key,
            };
            return headers;
        }
        const headers = { 'content-type': 'application/json' };
        if (key) {
            headers.authorization = 'Bearer ' + key;
        }
        return headers;
    }

    async function fetchJson(url, options, timeoutMs, externalSignal) {
        const controller = new AbortController();
        let timedOut = false;
        const onAbort = () => {
            try {
                controller.abort();
            } catch (error) {
                // ignore
            }
        };
        if (externalSignal) {
            if (externalSignal.aborted) {
                onAbort();
            } else {
                externalSignal.addEventListener('abort', onAbort, { once: true });
            }
        }
        const timer = window.setTimeout(() => {
            timedOut = true;
            onAbort();
        }, timeoutMs || 120000);

        let response;
        try {
            response = await fetch(url, Object.assign({}, options, { signal: controller.signal }));
        } catch (error) {
            if (error && error.name === 'AbortError') {
                if (timedOut) {
                    throw new Error('请求超时了，等太久就换个小一点的模型或检查网络');
                }
                const abortError = new Error('这次回复被取消了');
                abortError.aborted = true;
                throw abortError;
            }
            const raw = String(error && error.message ? error.message : error);
            const isNetwork = /Failed to fetch|NetworkError|Load failed|fetch/i.test(raw);
            const friendly = new Error(
                isNetwork
                    ? '网络请求失败。可能是站子没有放行跨域，去 API 设置里打开「经酒馆代理」再试。'
                    : '请求失败：' + raw
            );
            friendly.network = isNetwork;
            throw friendly;
        } finally {
            window.clearTimeout(timer);
            if (externalSignal) {
                externalSignal.removeEventListener('abort', onAbort);
            }
        }

        if (!response.ok) {
            let body = '';
            try {
                body = await response.text();
            } catch (error) {
                body = '';
            }
            let message = '';
            try {
                const parsed = JSON.parse(body);
                message = parsed?.error?.message || parsed?.message || '';
            } catch (error) {
                message = body.replace(/\s+/g, ' ').trim();
            }
            if (/CORS proxy is disabled/i.test(body)) {
                throw new Error('酒馆的跨域代理没开，记得在 config.yaml 里把 enableCorsProxy 改成 true，再重启酒馆');
            }
            throw new Error('接口返回 ' + response.status + (message ? '：' + util.shorten(message, 160) : ''));
        }

        const text = await response.text();
        if (!text.trim()) {
            throw new Error('接口返回了空内容');
        }
        try {
            return JSON.parse(text);
        } catch (error) {
            throw new Error('接口返回的不是 JSON：' + util.shorten(text, 100));
        }
    }

    function extractOpenAIContent(message) {
        const content = message && message.content;
        if (typeof content === 'string') {
            return content;
        }
        if (Array.isArray(content)) {
            return content
                .map((part) => {
                    if (typeof part === 'string') {
                        return part;
                    }
                    if (part && typeof part.text === 'string') {
                        return part.text;
                    }
                    return '';
                })
                .join('');
        }
        return '';
    }

    async function chat(config, payload, signal) {
        const provider = config.provider === 'anthropic' ? 'anthropic' : 'openai';
        const key = String(config.apiKey || '').trim();
        if (!String(config.model || '').trim()) {
            throw new Error('还没填模型名称');
        }
        if (!key && provider === 'anthropic') {
            throw new Error('Claude 协议需要 API Key');
        }

        const temperature = Number.isFinite(Number(config.temperature)) ? Number(config.temperature) : 0.8;
        const maxTokens = Math.max(64, Math.min(8192, Number(config.maxTokens) || 1024));
        let body;
        if (provider === 'anthropic') {
            body = {
                model: String(config.model).trim(),
                max_tokens: maxTokens,
                temperature,
                system: payload.system,
                messages: [{ role: 'user', content: payload.user }],
            };
        } else {
            body = {
                model: String(config.model).trim(),
                temperature,
                max_tokens: maxTokens,
                stream: false,
                messages: [
                    { role: 'system', content: payload.system },
                    { role: 'user', content: payload.user },
                ],
            };
        }

        const data = await fetchJson(
            proxied(chatEndpoint(config), config),
            {
                method: 'POST',
                headers: headersFor(config),
                body: JSON.stringify(body),
            },
            180000,
            signal
        );

        if (data && data.error) {
            throw new Error(data.error.message || '接口报错');
        }

        let text = '';
        let reasoning = '';
        if (provider === 'anthropic') {
            const blocks = Array.isArray(data.content) ? data.content : [];
            const texts = [];
            const thoughts = [];
            blocks.forEach((block) => {
                if (!block) {
                    return;
                }
                if (block.type === 'text' && typeof block.text === 'string') {
                    texts.push(block.text);
                } else if (block.type === 'thinking' && typeof block.thinking === 'string') {
                    thoughts.push(block.thinking);
                }
            });
            text = texts.join('\n');
            reasoning = thoughts.join('\n');
        } else {
            const choice = Array.isArray(data.choices) ? data.choices[0] : null;
            const message = choice && choice.message ? choice.message : {};
            text = extractOpenAIContent(message);
            reasoning = [message.reasoning_content, message.reasoning]
                .filter((item) => typeof item === 'string' && item.trim())
                .join('\n');
        }

        text = String(text || '').trim();
        reasoning = String(reasoning || '').trim();
        if (!text && reasoning) {
            throw new Error('模型只回了思考，没有说正文。把最大输出调大一点再试。');
        }
        if (!text) {
            throw new Error('模型没有返回内容');
        }
        if (reasoning && !/<think>/i.test(text)) {
            text = '<think>' + reasoning + '</think>\n' + text;
        }
        return text;
    }

    async function fetchModels(config, signal) {
        const provider = config.provider === 'anthropic' ? 'anthropic' : 'openai';
        const data = await fetchJson(
            proxied(modelsEndpoint(config), config),
            {
                method: 'GET',
                headers: headersFor(config),
            },
            30000,
            signal
        );
        let list = [];
        if (Array.isArray(data?.data)) {
            list = data.data;
        } else if (Array.isArray(data?.models)) {
            list = data.models;
        } else if (Array.isArray(data)) {
            list = data;
        }
        const ids = list
            .map((item) => {
                if (typeof item === 'string') {
                    return item;
                }
                return item && (item.id || item.name || item.model);
            })
            .filter((item) => typeof item === 'string' && item.trim())
            .map((item) => item.trim());
        const unique = Array.from(new Set(ids)).sort();
        if (!unique.length) {
            throw new Error('这个站子没返回模型列表，手动填模型名就好');
        }
        return unique;
    }

    XS.api = {
        PROVIDERS,
        providerLabel,
        normalizeBase,
        chatEndpoint,
        modelsEndpoint,
        chat,
        fetchModels,
    };
})();
