(function () {
    const XS = window.XS;
    const app = Vue.createApp(XS.Root);
    Object.keys(XS.components || {}).forEach((name) => {
        app.component(name, XS.components[name]);
    });
    Object.keys(XS.views || {}).forEach((name) => {
        app.component(name, XS.views[name]);
    });
    app.config.errorHandler = (error) => {
        console.error('[小手机]', error);
        if (XS.store && XS.store.setToast) {
            XS.store.setToast('小手机卡了一下：' + XS.util.errorText(error), 'bad', 4200);
        }
    };
    app.mount('#app');
})();
