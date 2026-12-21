(function () {
  'use strict';

  var KEY = '__kinokong_lampa_v3__';
  var BASE = 'https://kinokong.es';
  if (window[KEY]) return;

  function notify(message) {
    try {
      if (window.Lampa && Lampa.Noty && typeof Lampa.Noty.show === 'function') {
        Lampa.Noty.show(message);
      }
    } catch (e) {}
  }

  function openSite(path) {
    var url = BASE + path;
    try {
      if (window.Lampa && Lampa.Utils && typeof Lampa.Utils.openURL === 'function') {
        Lampa.Utils.openURL(url);
        return;
      }
    } catch (e) {}
    try {
      var w = window.open(url, '_blank');
      if (w) return;
    } catch (e) {}
    notify('Не удалось открыть KinoKong. Откройте сайт вручную: ' + url);
  }

  function addMenu() {
    if (!window.Lampa || !window.$) return false;
    var menu = $('.menu .menu__list').first();
    if (!menu.length) return false;
    if (menu.find('.kinokong-menu-entry').length) {
      window[KEY] = true;
      return true;
    }

    var item = $('<li class="menu__item selector kinokong-menu-entry"><div class="menu__ico">K</div><div class="menu__text">KinoKong</div></li>');
    item.on('hover:enter', function () {
      openSite('/');
    });
    menu.append(item);
    window[KEY] = true;
    return true;
  }

  function boot() {
    if (!window.Lampa || !Lampa.Listener || typeof Lampa.Listener.follow !== 'function') {
      // Do not throw while Lampa is still starting.
      return;
    }
    Lampa.Listener.follow('app', function (event) {
      if (event && event.type === 'ready') {
        if (!addMenu()) {
          // Menu can be rendered after the app-ready event on some devices.
          setTimeout(addMenu, 1200);
        }
      }
    });
    if (window.appready) addMenu();
  }

  try {
    boot();
  } catch (error) {
    console.error('[KinoKong] plugin startup error', error);
    notify('KinoKong: ошибка запуска расширения');
  }
})();