(function () {
  'use strict';

  var KEY = '__kinokong_lampa_plugin_v4__';
  var BASE = 'https://kinokong.es';
  if (window[KEY]) return;
  window[KEY] = true;

  var sections = [
    { title: 'Главная / фильмы и новинки', url: '/' },
    { title: 'Сериалы', url: '/serialo/' },
    { title: 'Аниме', url: '/animes/' },
    { title: 'Мультфильмы', url: '/' },
    { title: 'ТВ-передачи и шоу', url: '/doc/' }
  ];

  function notice(message) {
    try {
      if (window.Lampa && Lampa.Noty && Lampa.Noty.show) Lampa.Noty.show(message);
    } catch (e) {}
  }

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
    notice('Откройте KinoKong вручную: ' + url);
  }

  function showCatalog() {
    if (!window.Lampa || !Lampa.Select || typeof Lampa.Select.show !== 'function') {
      openPage('/');
      return;
    }

    Lampa.Select.show({
      title: 'KinoKong',
      items: sections.map(function (section) {
        return { title: section.title, url: section.url };
      }),
      onSelect: function (item) {
        if (item && item.url) openPage(item.url);
      },
      onBack: function () {
        try { Lampa.Controller.toggle('menu'); } catch (e) {}
      }
    });
  }

  function addMenu() {
    if (!window.$ || !window.Lampa) return false;
    var list = $('.menu .menu__list').eq(0);
    if (!list.length) return false;
    if (list.find('.kinokong-lampa-entry').length) return true;

    var button = $('<li class="menu__item selector kinokong-lampa-entry"><div class="menu__ico">K</div><div class="menu__text">KinoKong</div></li>');
    button.on('hover:enter', showCatalog);
    list.append(button);
    return true;
  }

  function init() {
    if (addMenu()) return;
    var attempts = 0;
    var timer = setInterval(function () {
      attempts += 1;
      if (addMenu() || attempts >= 20) clearInterval(timer);
    }, 500);
  }

  if (window.appready) init();
  else if (window.Lampa && Lampa.Listener && typeof Lampa.Listener.follow === 'function') {
    Lampa.Listener.follow('app', function (event) {
      if (event && event.type === 'ready') init();
    });
  } else {
    var attempts = 0;
    var timer = setInterval(function () {
      attempts += 1;
      if (window.appready || attempts >= 30) {
        clearInterval(timer);
        if (window.appready) init();
      }
    }, 500);
  }
})();
