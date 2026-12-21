(function () {
    'use strict';

    var KEY = 'plugin_kinokong_lampa_ready';
    var BASE = 'https://kinokong.es';

    if (window[KEY]) return;

    function absolute(url) {
        if (!url) return '';
        url = String(url).trim();
        if (url.indexOf('//') === 0) return 'https:' + url;
        if (/^https?:\/\//i.test(url)) return url;
        if (url.charAt(0) === '/') return BASE + url;
        return BASE + '/' + url;
    }

    function addStyle() {
        if (document.getElementById('kinokong-lampa-style')) return;
        var css = '.kk-wrap{padding:1.5em 2em;color:#fff}.kk-row{display:flex;flex-wrap:wrap;gap:.6em;margin-bottom:1em}.kk-btn{padding:.7em 1em;border-radius:4px;background:rgba(255,255,255,.14);cursor:pointer}.kk-search{display:flex;gap:.5em;margin-bottom:1em}.kk-search input{padding:.8em;min-width:12em;color:#111}.kk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(125px,1fr));gap:1em}.kk-card{cursor:pointer;min-width:0}.kk-card img{width:100%;height:185px;object-fit:cover;background:#222}.kk-name{font-size:.9em;margin-top:.4em;line-height:1.3;overflow-wrap:anywhere}.kk-status{opacity:.8;padding:.8em 0}.kk-error{color:#ffaaaa}.kk-detail{max-width:900px;line-height:1.5}.kk-detail img{max-width:200px;max-height:300px;object-fit:contain;float:left;margin:0 1em 1em 0}';
        $('<style id="kinokong-lampa-style"></style>').text(css).appendTo('head');
    }

    function extractCards(html) {
        var root = $('<div></div>').html(html);
        var seen = {};
        var result = [];

        root.find('a[href]').each(function () {
            var link = $(this);
            var href = absolute(link.attr('href') || '');

            if (!/^https?:\/\/kinokong\.(?:es|co)\//i.test(href)) return;
            if (!/\.html(?:$|[?#])/i.test(href) || seen[href]) return;

            var image = link.find('img').first();
            if (!image.length) image = link.parent().find('img').first();

            var title = (link.text() || '').replace(/\s+/g, ' ').trim();
            if (!title) title = image.attr('alt') || image.attr('title') || '';
            if (!title) return;

            var poster = image.attr('data-src') || image.attr('data-original') || image.attr('src') || '';
            if (/^data:/i.test(poster)) poster = '';

            seen[href] = true;
            result.push({
                title: title,
                url: href,
                img: absolute(poster)
            });
        });

        return result;
    }

    function Catalog(object) {
        var self = this;
        var request = new Lampa.Reguest();
        var currentUrl = object.url || BASE + '/';
        var searchForm = null;
        var active = false;
        var html = $('<div class="kk-wrap"><div class="kk-row kk-categories"></div><div class="kk-search"><input class="kk-query" type="text" placeholder="Поиск на KinoKong"><div class="kk-btn selector kk-submit">Найти</div></div><div class="kk-status">Открываю каталог…</div><div class="kk-grid"></div><div class="kk-row kk-pages"></div></div>');

        function showStatus(message, error) {
            html.find('.kk-status').text(message).toggleClass('kk-error', !!error).show();
        }

        function openItem(item) {
            Lampa.Activity.push({
                url: item.url,
                title: item.title,
                component: 'kk_detail',
                item: item,
                page: 1
            });
        }

        function renderCards(items) {
            var grid = html.find('.kk-grid').empty();
            items.forEach(function (item) {
                var card = $('<div class="kk-card selector"><img><div class="kk-name"></div></div>');
                if (item.img) card.find('img').attr('src', item.img);
                else card.find('img').hide();
                card.find('.kk-name').text(item.title);
                card.on('hover:enter', function () { openItem(item); });
                grid.append(card);
            });
        }

        function renderPages(root) {
            var pages = {};
            html.find('.kk-pages').empty();
            root.find('a[href]').each(function () {
                var a = $(this);
                var label = (a.text() || '').trim();
                var href = absolute(a.attr('href') || '');
                if (/^\d+$/.test(label) && href.indexOf(BASE + '/') === 0 && href !== currentUrl) {
                    pages[href] = label;
                }
            });
            Object.keys(pages).slice(0, 12).forEach(function (href) {
                var button = $('<div class="kk-btn selector"></div>').text(pages[href]);
                button.on('hover:enter', function () { load(href); });
                html.find('.kk-pages').append(button);
            });
        }

        function load(url) {
            currentUrl = url;
            html.find('.kk-grid,.kk-pages').empty();
            showStatus('Загружаю каталог…');
            request.native(url, function (response) {
                if (!active) return;
                var root = $('<div></div>').html(response);
                var items = extractCards(response);

                if (!searchForm) {
                    var form = root.find('form').filter(function () {
                        return $(this).find('input[name="story"],input[name="q"]').length > 0;
                    }).first();

                    if (form.length) {
                        var input = form.find('input[name="story"],input[name="q"]').first();
                        searchForm = {
                            action: absolute(form.attr('action') || '/'),
                            name: input.attr('name') || 'story'
                        };
                    }
                }

                if (!items.length) {
                    showStatus('Каталог не вернул карточки. Возможно, сайт изменил адреса или защиту.', true);
                    return;
                }

                showStatus('Найдено материалов: ' + items.length);
                renderCards(items);
                renderPages(root);
            }, function () {
                if (active) showStatus('Не удалось получить ответ KinoKong. Проверьте доступность сайта.', true);
            });
        }

        function search() {
            var query = html.find('.kk-query').val();
            if (!query) return;

            if (!searchForm) {
                showStatus('Форма поиска сайта не найдена. Откройте главную страницу и попробуйте снова.', true);
                return;
            }

            var target = searchForm.action + (searchForm.action.indexOf('?') >= 0 ? '&' : '?') +
                'do=search&subaction=search&' + encodeURIComponent(searchForm.name) + '=' + encodeURIComponent(query);

            load(target);
        }

        var categories = [
            ['Главная / Новинки', '/'],
            ['Фильмы', '/kino/'],
            ['Сериалы', '/serialo/'],
            ['Мультфильмы', '/multiki/'],
            ['Аниме', '/animes/'],
            ['ТВ-шоу', '/doc/'],
            ['Фильмы 4K', '/films-4k/']
        ];

        categories.forEach(function (category) {
            var button = $('<div class="kk-btn selector"></div>').text(category[0]);
            button.on('hover:enter', function () { load(BASE + category[1]); });
            html.find('.kk-categories').append(button);
        });

        html.find('.kk-submit').on('hover:enter', search);
        html.find('.kk-query').on('keydown', function (event) {
            if (event.keyCode === 13) search();
        });

        this.create = function () {
            addStyle();
            active = true;
            load(currentUrl);
            return html;
        };
        this.render = function () { return html; };
        this.start = function () { active = true; };
        this.stop = function () { active = false; };
        this.pause = function () {};
        this.resume = function () { active = true; };
        this.empty = function () {};
        this.destroy = function () {
            active = false;
            request.clear();
            html.remove();
        };
    }

    function Detail(object) {
        var request = new Lampa.Reguest();
        var url = object.url || (object.item && object.item.url) || BASE + '/';
        var html = $('<div class="kk-wrap"><div class="kk-detail"><div class="kk-status">Загружаю описание…</div><div class="kk-body"></div><div class="kk-btn selector kk-open">Открыть страницу на KinoKong</div></div></div>');
        var active = false;

        function openSource() {
            // Используем переход в текущем WebView — надёжнее для телевизоров, чем popup.
            window.location.href = url;
        }

        html.find('.kk-open').on('hover:enter', openSource);

        this.create = function () {
            addStyle();
            active = true;
            request.native(url, function (response) {
                if (!active) return;
                var root = $('<div></div>').html(response);
                var title = (root.find('h1').first().text() || '').trim() || 'Материал KinoKong';
                var description = root.find('.full-text,.story,.shortstory,.description').first().text().trim();
                var poster = root.find('meta[property="og:image"]').attr('content') ||
                    root.find('.full-poster img,.poster img').first().attr('src') || '';

                var content = $('<div></div>').append($('<h2></h2>').text(title));
                if (poster) content.append($('<img>').attr('src', absolute(poster)));
                if (description) content.append($('<p></p>').text(description.slice(0, 1500)));
                content.append($('<p></p>').text('Выбор плеера выполняется на сайте KinoKong. Воспроизведение внешних плееров внутри Lampa этой версией не поддерживается.'));
                html.find('.kk-status').hide();
                html.find('.kk-body').empty().append(content);
            }, function () {
                if (active) html.find('.kk-status').text('Описание недоступно. Можно открыть исходную страницу.').addClass('kk-error');
            });
            return html;
        };

        this.render = function () { return html; };
        this.start = function () { active = true; };
        this.stop = function () { active = false; };
        this.pause = function () {};
        this.resume = function () { active = true; };
        this.empty = function () {};
        this.destroy = function () {
            active = false;
            request.clear();
            html.remove();
        };
    }

    function initialize() {
        if (!window.Lampa || !Lampa.Component || !Lampa.Activity || !Lampa.Reguest) return;

        try {
            Lampa.Component.add('kk_catalog', Catalog);
            Lampa.Component.add('kk_detail', Detail);
            window[KEY] = true;

            var button = $('<li class="menu__item selector"><div class="menu__ico">K</div><div class="menu__text">KinoKong</div></li>');
            button.on('hover:enter', function () {
                Lampa.Activity.push({
                    url: BASE + '/',
                    title: 'KinoKong',
                    component: 'kk_catalog',
                    page: 1
                });
            });

            var menu = $('.menu .menu__list').eq(0);
            if (menu.length && !menu.find('.kk-menu-item').length) {
                button.addClass('kk-menu-item');
                menu.append(button);
            }
            console.log('[KinoKong] plugin initialized');
        }
        catch (error) {
            console.error('[KinoKong] initialization error', error);
            if (Lampa.Noty && Lampa.Noty.show) Lampa.Noty.show('KinoKong: ' + (error.message || error));
        }
    }

    function start() {
        if (!window.Lampa) return;
        if (window.appready) initialize();
        else if (Lampa.Listener && Lampa.Listener.follow) {
            Lampa.Listener.follow('app', function (event) {
                if (event.type === 'ready') initialize();
            });
        }
    }

    start();
})();