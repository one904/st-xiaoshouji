(function () {
    const XS = (window.XS = window.XS || {});

    XS.APPS = [
        { id: 'chat', label: '聊天', icon: 'chat', tone: 'blue', desc: '和好友说话' },
        { id: 'worldbook', label: '世界书', icon: 'book', tone: 'lavender', desc: '世界设定与条目' },
        { id: 'memory', label: '记忆', icon: 'layers', tone: 'green', desc: '好友记得的事' },
        { id: 'archive', label: '档案', icon: 'user', tone: 'sand', desc: '捏一个角色' },
        { id: 'shop', label: '商店', icon: 'bag', tone: 'blue', desc: '应用与组件' },
        { id: 'notices', label: '通知', icon: 'bell', tone: 'amber', desc: '更新与说明' },
        { id: 'beautify', label: '美化', icon: 'palette', tone: 'rose', desc: '桌面外观' },
        { id: 'settings', label: '设置', icon: 'gear', tone: 'grey', desc: 'API 与数据' },
    ];

    XS.appById = function (id) {
        return XS.APPS.find((app) => app.id === id) || null;
    };
})();
