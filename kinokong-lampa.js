(function () {
    'use strict';

    var FLAG = 'kinokong_lampa_menu_v2';
    var BASE = 'https://kinokong.es';

    if (window[FLAG]) return;

    function notify(message) {
        if (window.Lampa && Lampa.Noty && typeof Lampa.Noty.show === 'function') {
            Lampa.Noty.show(message);
        }
    }

    function openPage(url) {
        // Открываем сайт отдельно, чтобы не подменять страницу Lampa.
        var opened = null;
        try {
            opened = window.open(url, '_blank');
        } catch (e) {}
        if (!opened) {
            notify('Если KinoKong не открылся, разрешите всплывающие окна для Lampa.');
        }
    }

    function MenuScreen(object) {
        var root = $('<div class="kk-screen" style="padding:2em;color:#fff"></div>');
        var hint = $('<div style="opacity:.8;margin-bottom:1.2em">Выберите раздел. Сайт откроется отдельно.</div>');
        var list = $('<div class="kk-list"></div>');
        var categories = [
            ['Главная / Новинки', '/'],
            ['Фильмы', '/kino/'],
            ['Сериалы', '/serialo/'],
            ['Мультфильмы', '/multiki/'],
            ['Аниме', '/animes/'],
            ['ТВ-шоу', '/doc/'],
            ['Фильмы 4K', '/films-4k/'],
            ['Топ по рейтингу', '/top/']
        ];

        root.append(hint, list);

        categories.forEach(function (category) {
            var button = $('<div class="selector" style="padding:1em;margin:.4em 0;background:rgba(255,255,255,.1);border-radius:5px"></div>');
            button.text(category[0]);
            button.on('hover:enter', function () {
                openPage(BASE + category[1]);
            });
            list.append(button);
        });

        this.create = function () { return this.render(); };
        this.render = function () { return root; };
        this.start = function () {};
        this.stop = function () {};
        this.pause = function () {};
        this.resume = function () {};
        this.empty = function () {};
        this.destroy = function () { root.remove(); };
    }

    function init() {
        if (!window.Lampa || !Lampa.Component || !Lampa.Activity) return false;

        try {
            if (!Lampa.Component.get || !Lampa.Component.get('kinokong_menu_v2')) {
                Lampa.Component.add('kinokong_menu_v2', MenuScreen);
            }

            var menu = $('.menu .menu__list').eq(0);
            if (menu.length && !menu.find('.kinokong-menu-entry').length) {
                var entry = $('<li class="menu__item selector kinokong-menu-entry"><div class="menu__ico">K</div><div class="menu__text">KinoKong</div></li>');
                entry.on('hover:enter', function () {
                    Lampa.Activity.push({
                        url: '',
                        title: 'KinoKong',
                        component: 'kinokong_menu_v2',
                        page: 1
                    });
                });
                menu.append(entry);
            }

            window[FLAG] = true;
            console.log('[KinoKong] menu plugin loaded');
            return true;
        } catch (error) {
            console.error('[KinoKong] initialization failed:', error);
            notify('KinoKong: ' + (error && error.message ? error.message : 'ошибка инициализации'));
            return false;
        }
    }

    function boot() {
        if (!window.Lampa) return;
        if (window.appready) {
            init();
        } else if (Lampa.Listener && typeof Lampa.Listener.follow === 'function') {
            Lampa.Listener.follow('app', function (event) {
                if (event && event.type === 'ready') init();
            });
        }
    }

    boot();
})();