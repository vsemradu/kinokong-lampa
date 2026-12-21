(function () {
  'use strict';

  var PLUGIN = 'kinokong_native_catalog_v1';
  var BASE = 'https://kinokong.es';
  if (window[PLUGIN]) return;
  window[PLUGIN] = true;

  var CATEGORIES = [
    { title: 'Главная и новинки', path: '/' },
    { title: 'Фильмы', path: '/kino/' },
    { title: 'Сериалы', path: '/serialo/' },
    { title: 'Мультфильмы', path: '/multiki/' },
    { title: 'Аниме', path: '/animes/' },
    { title: 'ТВ-шоу', path: '/doc/' },
    { title: 'Фильмы 4K', path: '/films-4k/' },
    { title: 'Топ по рейтингу', path: '/?do=top&mode=rating' },
    { title: 'Топ по просмотрам', path: '/?do=top&mode=views' },
    { title: 'Топ по комментариям', path: '/?do=top&mode=comments' },
    { title: 'Подборки кино', path: '/kino-podborka.html' },
    { title: 'Новости кино', path: '/news-kino/' },
    { title: 'Расписание сериалов', path: '/raspisanie.html' },
    { title: 'Поиск по сайту', search: true }
  ];

  function esc(value) {
    return String(value || '').replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function absolute(url) {
    if (!url) return '';
    if (/^(https?:)?\/\//i.test(url)) return url.indexOf('//') === 0 ? 'https:' + url : url;
    if (url.charAt(0) === '/') return BASE + url;
    return BASE + '/' + url;
  }

  function request(url, done, fail) {
    var net = new Lampa.Reguest();
    net.get(url, function (data) {
      try { done(data, net); } catch (e) { net.clear(); fail(e); }
    }, function (error) {
      net.clear();
      fail(error || new Error('Network error'));
    });
    return net;
  }

  function parseItems(source) {
    var doc = new DOMParser().parseFromString(String(source || ''), 'text/html');
    var found = [];
    var seen = {};
    var anchors = doc.querySelectorAll('a[href]');
    Array.prototype.forEach.call(anchors, function (a) {
      var img = a.querySelector('img');
      if (!img) return;
      var href = absolute(a.getAttribute('href'));
      if (!href || href.indexOf(BASE) !== 0 || href === BASE + '/') return;
      if (/javascript:|mailto:|#/.test(href)) return;
      var title = (a.getAttribute('title') || img.getAttribute('alt') || a.textContent || '').replace(/\s+/g, ' ').trim();
      if (!title || title.length < 2) return;
      var image = absolute(img.getAttribute('data-src') || img.getAttribute('data-original') || img.getAttribute('src') || '');
      if (!image || seen[href]) return;
      if (/logo|avatar|banner|icon/i.test(image)) return;
      seen[href] = true;
      found.push({
        title: title,
        url: href,
        poster: image,
        subtitle: (a.parentNode && a.parentNode.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 180)
      });
    });
    return found;
  }

  function parsePages(source, current) {
    var doc = new DOMParser().parseFromString(String(source || ''), 'text/html');
    var links = doc.querySelectorAll('.navigation a, .pagination a, a[href*="page/"]');
    var pages = [];
    Array.prototype.forEach.call(links, function (a) {
      var label = (a.textContent || '').trim();
      var href = absolute(a.getAttribute('href'));
      if (/^\d+$/.test(label) && href.indexOf(BASE) === 0) {
        pages.push({ title: label, url: href });
      }
    });
    return pages;
  }

  function showError(component, text) {
    component.activity.loader(false);
    component.activity.empty();
    Lampa.Noty.show('KinoKong: ' + text);
  }

  function CategoryScreen(object) {
    var self = this;
    var scroll = new Lampa.Scroll({ mask: true, over: true });
    var html = $('<div class="kinokong-screen"><div class="kinokong-grid"></div></div>');
    var grid = html.find('.kinokong-grid');

    this.create = function () {
      CATEGORIES.forEach(function (category) {
        var card = $('<div class="kinokong-category selector"><div class="kinokong-category__title">' + esc(category.title) + '</div></div>');
        card.on('hover:enter', function () {
          if (category.search) {
            Lampa.Input.edit({
              title: 'Поиск на KinoKong',
              value: '',
              free: true,
              nomic: true,
              onEnter: function (query) {
                if (query) Lampa.Activity.push({ url: '', title: 'Поиск: ' + query, component: 'kinokong_list', path: '/index.php?story=' + encodeURIComponent(query) + '&do=search&subaction=search', page: 1 });
              }
            });
          } else {
            Lampa.Activity.push({ url: '', title: category.title, component: 'kinokong_list', path: category.path, page: 1 });
          }
        });
        grid.append(card);
      });
      scroll.append(html);
      return this.render();
    };
    this.start = function () {
      Lampa.Controller.add('content', {
        toggle: function () { Lampa.Controller.collectionSet(scroll.render()); Lampa.Controller.collectionFocus(false, scroll.render()); },
        up: function () { if (Navigator.canmove('up')) Navigator.move('up'); else Lampa.Controller.toggle('head'); },
        down: function () { Navigator.move('down'); },
        left: function () { if (Navigator.canmove('left')) Navigator.move('left'); else Lampa.Controller.toggle('menu'); },
        right: function () { Navigator.move('right'); },
        back: function () { Lampa.Activity.backward(); }
      });
      Lampa.Controller.toggle('content');
    };
    this.render = function () { return scroll.render(); };
    this.destroy = function () { scroll.destroy(); html.remove(); };
  }

  function ListScreen(object) {
    var self = this;
    var path = object.path || '/';
    var page = object.page || 1;
    var scroll = new Lampa.Scroll({ mask: true, over: true });
    var net = new Lampa.Reguest();
    var html = $('<div class="kinokong-screen"><div class="kinokong-grid"></div></div>');
    var grid = html.find('.kinokong-grid');
    var alive = true;

    function openItem(item) {
      Lampa.Activity.push({ url: '', title: item.title, component: 'kinokong_detail', item: item });
    }

    function draw(items, pages) {
      grid.empty();
      if (!items.length) {
        grid.append('<div class="kinokong-message">На этой странице не удалось найти карточки. Возможно, сайт изменил разметку или запрос заблокирован.</div>');
      }
      items.forEach(function (item) {
        var card = $('<div class="kinokong-card selector"><div class="kinokong-card__poster"><img loading="lazy"></div><div class="kinokong-card__title"></div></div>');
        card.find('img').attr('src', item.poster);
        card.find('.kinokong-card__title').text(item.title);
        card.on('hover:enter', function () { openItem(item); });
        grid.append(card);
      });
      pages.forEach(function (p) {
        var next = $('<div class="kinokong-category selector"><div class="kinokong-category__title">Страница ' + esc(p.title) + ' →</div></div>');
        next.on('hover:enter', function () {
          Lampa.Activity.push({ url: '', title: object.title || 'KinoKong', component: 'kinokong_list', path: p.url.replace(BASE, ''), page: Number(p.title) || page + 1 });
        });
        grid.append(next);
      });
    }

    this.create = function () {
      this.activity.loader(true);
      var url = absolute(path);
      net.get(url, function (data) {
        if (!alive) return;
        self.activity.loader(false);
        var items = parseItems(data);
        draw(items, parsePages(data, page));
        if (!items.length) showError(self, 'сайт не вернул список карточек. Проверьте доступность сайта/CORS.');
      }, function () {
        if (!alive) return;
        showError(self, 'не удалось загрузить каталог. Вероятна блокировка межсайтового запроса (CORS) или недоступность сайта.');
      });
      scroll.append(html);
      return this.render();
    };
    this.start = function () {
      Lampa.Controller.add('content', {
        toggle: function () { Lampa.Controller.collectionSet(scroll.render()); Lampa.Controller.collectionFocus(false, scroll.render()); },
        up: function () { if (Navigator.canmove('up')) Navigator.move('up'); else Lampa.Controller.toggle('head'); },
        down: function () { Navigator.move('down'); },
        left: function () { if (Navigator.canmove('left')) Navigator.move('left'); else Lampa.Controller.toggle('menu'); },
        right: function () { Navigator.move('right'); },
        back: function () { Lampa.Activity.backward(); }
      });
      Lampa.Controller.toggle('content');
    };
    this.render = function () { return scroll.render(); };
    this.destroy = function () { alive = false; net.clear(); scroll.destroy(); html.remove(); };
  }

  function DetailScreen(object) {
    var item = object.item || {};
    var net = new Lampa.Reguest();
    var alive = true;
    var html = $('<div class="kinokong-detail"><div class="kinokong-detail__poster"><img></div><div class="kinokong-detail__info"><div class="kinokong-detail__title"></div><div class="kinokong-detail__meta"></div><div class="kinokong-detail__description"></div><div class="kinokong-detail__players"></div><div class="kinokong-detail__actions"><div class="kinokong-action selector">Открыть страницу материала</div></div></div></div>');
    html.find('img').attr('src', item.poster || '');
    html.find('.kinokong-detail__title').text(item.title || 'KinoKong');
    html.find('.kinokong-detail__description').text(item.subtitle || 'Загружаю описание и доступные плееры…');

    function addAction(label, url) {
      var action = $('<div class="kinokong-action selector"></div>').text(label);
      action.on('hover:enter', function () {
        if (Lampa.Utils && typeof Lampa.Utils.openURL === 'function') Lampa.Utils.openURL(url);
        else window.open(url, '_blank');
      });
      html.find('.kinokong-detail__players').append(action);
    }

    html.find('.kinokong-action').on('hover:enter', function () {
      if (Lampa.Utils && typeof Lampa.Utils.openURL === 'function') Lampa.Utils.openURL(item.url);
      else window.open(item.url, '_blank');
    });

    this.create = function () {
      this.activity.loader(true);
      net.get(item.url, function (data) {
        if (!alive) return;
        var doc = new DOMParser().parseFromString(String(data || ''), 'text/html');
        var heading = doc.querySelector('h1') || doc.querySelector('.short-title') || doc.querySelector('title');
        if (heading && heading.textContent.trim()) html.find('.kinokong-detail__title').text(heading.textContent.trim());
        var description = doc.querySelector('.full-text') || doc.querySelector('.fullstory') || doc.querySelector('.shortstory') || doc.querySelector('[itemprop="description"]');
        if (description) html.find('.kinokong-detail__description').text(description.textContent.replace(/\\s+/g, ' ').trim().slice(0, 1800));
        var meta = [];
        Array.prototype.forEach.call(doc.querySelectorAll('.full-info li, .full-info div, .short-info li'), function (node) {
          var text = (node.textContent || '').replace(/\\s+/g, ' ').trim();
          if (text && text.length < 160 && meta.indexOf(text) < 0 && meta.length < 8) meta.push(text);
        });
        html.find('.kinokong-detail__meta').text(meta.join(' • '));
        var players = [];
        Array.prototype.forEach.call(doc.querySelectorAll('a[href]'), function (a) {
          var label = (a.textContent || a.getAttribute('title') || '').replace(/\\s+/g, ' ').trim();
          if (/alloha|hdvb|lumex|collaps|плеер/i.test(label)) {
            var href = absolute(a.getAttribute('href'));
            if (href.indexOf(BASE) === 0 && players.indexOf(href) < 0) {
              players.push(href);
              addAction('Открыть плеер: ' + label, href);
            }
          }
        });
        if (!players.length) {
          html.find('.kinokong-detail__players').append('<div class="kinokong-detail__hint">Выбор плеера доступен на странице сайта.</div>');
        }
        self.activity.loader(false);
      }, function () {
        if (!alive) return;
        self.activity.loader(false);
        html.find('.kinokong-detail__description').text('Не удалось загрузить подробности. Возможно, сайт блокирует запросы из Lampa (CORS). Страница материала доступна по кнопке ниже.');
      });
      return this.render();
    };
    var self = this;
    this.render = function () { return html; };
    this.destroy = function () { alive = false; net.clear(); html.remove(); };
  }

  function installStyles() {
    if ($('#kinokong-plugin-style').length) return;
    $('head').append('<style id="kinokong-plugin-style">' +
      '.kinokong-screen{padding:1.5em 2em}.kinokong-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(10em,1fr));gap:1em}.kinokong-category{min-height:7em;display:flex;align-items:center;justify-content:center;padding:1em;background:rgba(255,255,255,.08);border-radius:.5em}.kinokong-category__title{text-align:center;font-size:1.2em}.kinokong-card{min-width:0;overflow:hidden;border-radius:.5em;background:rgba(255,255,255,.05)}.kinokong-card__poster{height:15em;background:rgba(255,255,255,.08)}.kinokong-card__poster img{width:100%;height:100%;object-fit:cover}.kinokong-card__title{padding:.65em;font-size:1em;line-height:1.25;max-height:3.8em;overflow:hidden}.kinokong-detail{display:flex;gap:2em;padding:2em}.kinokong-detail__poster{width:18em;flex-shrink:0}.kinokong-detail__poster img{width:100%;border-radius:.5em}.kinokong-detail__title{font-size:2em;margin-bottom:1em}.kinokong-detail__description{font-size:1.1em;opacity:.8;margin-bottom:2em}.kinokong-action{display:inline-block;padding:1em 1.5em;background:rgba(255,255,255,.12);border-radius:.4em}.kinokong-message{padding:2em;opacity:.8}.kinokong-card.focus,.kinokong-category.focus,.kinokong-action.focus{outline:3px solid #fff;transform:scale(1.025)}' +
    '</style>');
  }

  function init() {
    if (!window.Lampa || !Lampa.Component || !Lampa.Activity) return;
    installStyles();
    if (!Lampa.Component.get('kinokong_categories')) Lampa.Component.add('kinokong_categories', CategoryScreen);
    if (!Lampa.Component.get('kinokong_list')) Lampa.Component.add('kinokong_list', ListScreen);
    if (!Lampa.Component.get('kinokong_detail')) Lampa.Component.add('kinokong_detail', DetailScreen);

    var menu = $('.menu .menu__list').eq(0);
    if (menu.find('.kinokong-lampa-entry').length) return;
    var button = $('<li class="menu__item selector kinokong-lampa-entry"><div class="menu__ico">K</div><div class="menu__text">KinoKong</div></li>');
    button.on('hover:enter', function () {
      Lampa.Activity.push({ url: '', title: 'KinoKong', component: 'kinokong_categories', page: 1 });
    });
    menu.append(button);
  }

  if (window.appready) init();
  else Lampa.Listener.follow('app', function (event) {
    if (event && event.type === 'ready') init();
  });
})();
