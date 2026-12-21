(function () {
  'use strict';

  var KEY = '__kinokong_lampa_stable_20261221__';
  var BASE = 'https://kinokong.es';
  if (window[KEY]) return;
  window[KEY] = true;

  var sections = [
    ['Главная и новинки', '/'],
    ['Фильмы', '/kino/'],
    ['Сериалы', '/serialo/'],
    ['Мультфильмы', '/multik/'],
    ['Аниме', '/animes/'],
    ['ТВ-шоу', '/tv-shou/'],
    ['Фильмы Marvel', '/ подборки/'],
    ['Новинки', '/lastnews/'],
    ['Поиск', 'SEARCH']
  ];

  function openPage(path) {
    var url = BASE + path;
    try {
      if (window.Lampa && Lampa.Utils && typeof Lampa.Utils.openURL === 'function') {
        Lampa.Utils.openURL(url);
        return;
      }
    } catch (e) {}
    try {
      window.open(url, '_blank');
    } catch (e) {}
    try {
      if (window.Lampa && Lampa.Noty) Lampa.Noty.show('Откройте сайт: ' + url);
    } catch (e) {}
  }

  function showMenu() {
    if (!window.Lampa || !Lampa.Select || typeof Lampa.Select.show !== 'function') {
      openPage('/');
      return;
    }
    Lampa.Select.show({
      title: 'KinoKong',
      items: sections.map(function (entry) {
        return { title: entry[0], path: entry[1] };
      }),
      onSelect: function (item) {
        if (!item || !item.path) return;
        if (item.path === 'SEARCH') {
          if (Lampa.Input && typeof Lampa.Input.edit === 'function') {
            Lampa.Input.edit({
              title: 'Поиск на KinoKong',
              value: '',
              free: true,
              onEnter: function (query) {
                if (query) openPage('/index.php?do=search&subaction=search&story=' + encodeURIComponent(query));
              }
            });
          } else {
            openPage('/');
          }
        } else {
          openPage(item.path);
        }
      }
    });
  }

  function addMenu() {
    if (!window.$ || !window.Lampa) return false;
    var list = $('.menu .menu__list').first();
    if (!list.length) return false;
    if (list.find('.kinokong-stable-entry').length) return true;

    var item = $('<li class="menu__item selector kinokong-stable-entry"><div class="menu__ico">K</div><div class="menu__text">KinoKong</div></li>');
    item.on('hover:enter', showMenu);
    list.append(item);
    return true;
  }

  function init() {
    var tries = 0;
    var timer = setInterval(function () {
      tries += 1;
      if (addMenu() || tries >= 40) clearInterval(timer);
    }, 500);
  }

  function ready() {
    if (window.appready) init();
    else if (window.Lampa && Lampa.Listener && typeof Lampa.Listener.follow === 'function') {
      Lampa.Listener.follow('app', function (event) {
        if (event && event.type === 'ready') init();
      });
    } else {
      var count = 0;
      var wait = setInterval(function () {
        count += 1;
        if (window.appready) {
          clearInterval(wait);
          init();
        } else if (count >= 40) {
          clearInterval(wait);
        }
      }, 500);
    }
  }

  try { ready(); }
  catch (error) {
    try { console.error('[KinoKong] init error', error); } catch (e) {}
  }
})();
