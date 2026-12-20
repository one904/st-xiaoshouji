(function () {
    const XS = (window.XS = window.XS || {});

    function splitDialogueChunk(chunk, out) {
        if (!chunk) {
            return;
        }
        const lines = String(chunk)
            .replace(/\r/g, '')
            .split('\n');
        lines.forEach((line) => {
            const text = line.trim();
            if (text) {
                out.push({ role: 'friend', kind: 'bubble', text });
            }
        });
    }

    /**
     * Turn a raw model reply into message nodes.
     * Supported tags: <think>…</think>, <narration>…</narration>.
     * Everything else is split into one bubble per non-empty line.
     */
    function parseAiReply(raw) {
        let text = String(raw == null ? '' : raw).replace(/\r\n/g, '\n');

        const thinkParts = [];
        text = text.replace(/<think>([\s\S]*?)<\/think>/gi, (_, inner) => {
            if (inner && inner.trim()) {
                thinkParts.push(inner.trim());
            }
            return '\n';
        });
        // A truncated reply may leave an unclosed think block.
        text = text.replace(/<think>([\s\S]*)$/i, (_, inner) => {
            if (inner && inner.trim()) {
                thinkParts.push(inner.trim());
            }
            return '\n';
        });
        text = text.replace(/<\/think>/gi, '');

        const nodes = [];
        const thinkText = thinkParts.filter(Boolean).join('\n\n');
        if (thinkText) {
            nodes.push({ role: 'friend', kind: 'think', text: thinkText });
        }

        const body = [];
        const narrationPattern = /<narration>([\s\S]*?)<\/narration>/gi;
        let lastIndex = 0;
        let match;
        while ((match = narrationPattern.exec(text))) {
            splitDialogueChunk(text.slice(lastIndex, match.index), body);
            const narration = String(match[1] || '').trim();
            if (narration) {
                body.push({ role: 'friend', kind: 'narration', text: narration });
            }
            lastIndex = narrationPattern.lastIndex;
        }
        splitDialogueChunk(text.slice(lastIndex), body);

        // Unclosed / stray narration tags should not leak raw markup into bubbles.
        const cleaned = [];
        body.forEach((node) => {
            if (node.kind === 'narration') {
                cleaned.push(node);
                return;
            }
            let value = node.text.replace(/<\/?narration>/gi, '').trim();
            if (!value) {
                return;
            }
            cleaned.push({ role: 'friend', kind: 'bubble', text: value });
        });

        cleaned.forEach((node) => nodes.push(node));
        return nodes;
    }

    function hasDialogue(nodes) {
        return Array.isArray(nodes) && nodes.some((node) => node.kind === 'bubble');
    }

    function nodesToRaw(nodes, fallback) {
        if (!Array.isArray(nodes) || !nodes.length) {
            return fallback || '';
        }
        const hasThink = nodes.some((node) => node.kind === 'think');
        const hasNarration = nodes.some((node) => node.kind === 'narration');
        const parts = [];
        nodes.forEach((node) => {
            if (node.kind === 'think') {
                parts.push('<think>' + node.text + '</think>');
            } else if (node.kind === 'narration') {
                parts.push('<narration>' + node.text + '</narration>');
            } else {
                parts.push(node.text);
            }
        });
        if (!hasThink && !hasNarration) {
            return fallback || parts.join('\n');
        }
        return parts.join('\n');
    }

    XS.parse = {
        parseAiReply,
        hasDialogue,
        nodesToRaw,
    };
})();
