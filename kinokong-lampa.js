(function () {
  'use strict';

  var FLAG = '__kinokong_launcher_final__';
  var SITE = 'https://kinokong.es';
  if (window[FLAG]) return;
  window[FLAG] = true;

  function openSite(url) {
    url = url || SITE + '/';
    try {
      if (window.Lampa && Lampa.Utils && typeof Lampa.Utils.openURL === 'function') {
        Lampa.Utils.openURL(url);
        return;
      }
    } catch (e) {}
    try {
      var opened = window.open(url, '_blank');
      if (opened) return;
    } catch (e) {}
    try {
      if (window.Lampa && Lampa.Noty && typeof Lampa.Noty.show === 'function') {
        Lampa.Noty.show('Не удалось открыть ссылку. Откройте KinoKong: ' + url);
      }
    } catch (e) {}
  }

  function showMenu() {
    if (!window.Lampa || !Lampa.Select || typeof Lampa.Select.show !== 'function') {
      openSite(SITE + '/');
      return;
    }

    Lampa.Select.show({
      title: 'KinoKong',
      items: [
        { title: 'Открыть KinoKong', action: 'home' },
        { title: 'Поиск на KinoKong', action: 'search' }
      ],
      onSelect: function (item) {
        if (!item) return;
        if (item.action === 'search' && Lampa.Input && typeof Lampa.Input.edit === 'function') {
          Lampa.Input.edit({
            title: 'Поиск на KinoKong',
            value: '',
            free: true,
            onEnter: function (query) {
              query = String(query || '').trim();
              if (query) openSite(SITE + '/index.php?do=search&subaction=search&story=' + encodeURIComponent(query));
            }
          });
        } else {
          openSite(SITE + '/');
        }
      }
    });
  }

  function addMenu() {
    if (!window.Lampa || !window.$) return false;
    var list = $('.menu .menu__list').first();
    if (!list.length) return false;
    if (list.find('.kinokong-final-entry').length) return true;

    var item = $('<li class="menu__item selector kinokong-final-entry"><div class="menu__ico">K</div><div class="menu__text">KinoKong</div></li>');
    item.on('hover:enter', showMenu);
    item.on('click', showMenu);
    list.append(item);
    return true;
  }

  function init() {
    var attempt = 0;
    var timer = setInterval(function () {
      attempt += 1;
      if (addMenu() || attempt >= 30) clearInterval(timer);
    }, 500);
  }

  try {
    if (window.appready) init();
    else if (window.Lampa && Lampa.Listener && typeof Lampa.Listener.follow === 'function') {
      Lampa.Listener.follow('app', function (event) {
        if (event && event.type === 'ready') init();
      });
    }
  } catch (error) {
    try { console.error('[KinoKong] plugin init failed', error); } catch (e) {}
  }
})();
