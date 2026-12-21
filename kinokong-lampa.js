(function () {
  'use strict';

  var FLAG = '__kinokong_lampa_loader_v5__';
  var SITE = 'https://kinokong.es';
  if (window[FLAG]) return;
  window[FLAG] = true;

  var links = [
    { title: 'Главная — новинки и фильмы', url: SITE + '/' },
    { title: 'Сериалы', url: SITE + '/serialo/' },
    { title: 'Аниме', url: SITE + '/animes/' },
    { title: 'ТВ-передачи и шоу', url: SITE + '/doc/' },
    { title: 'Поиск KinoKong', search: true }
  ];

  function openUrl(url) {
    try {
      if (window.Lampa && Lampa.Platform && typeof Lampa.Platform.openURL === 'function') {
        Lampa.Platform.openURL(url);
        return;
      }
    } catch (e) {}
    try {
      if (window.Lampa && Lampa.Utils && typeof Lampa.Utils.openURL === 'function') {
        Lampa.Utils.openURL(url);
        return;
      }
    } catch (e) {}
    try { window.open(url, '_blank'); } catch (e) {}
  }

  function showMenu() {
    if (!window.Lampa || !Lampa.Select || typeof Lampa.Select.show !== 'function') {
      openUrl(SITE + '/');
      return;
    }
    Lampa.Select.show({
      title: 'KinoKong',
      items: links.map(function (item) { return { title: item.title, url: item.url, search: item.search }; }),
      onSelect: function (item) {
        if (!item) return;
        if (item.search) {
          if (Lampa.Input && typeof Lampa.Input.edit === 'function') {
            Lampa.Input.edit({
              title: 'Поиск на KinoKong',
              value: '',
              free: true,
              nomic: true,
              onEnter: function (query) {
                query = String(query || '').trim();
                if (query) openUrl(SITE + '/index.php?story=' + encodeURIComponent(query) + '&do=search&subaction=search');
              }
            });
          } else {
            openUrl(SITE + '/');
          }
        } else if (item.url) {
          openUrl(item.url);
        }
      }
    });
  }

  function addMenuButton() {
    if (!window.Lampa || !window.$) return false;
    var list = $('.menu .menu__list').eq(0);
    if (!list.length) return false;
    if (list.find('.kinokong-v5-entry').length) return true;
    var item = $('<li class="menu__item selector kinokong-v5-entry"><div class="menu__ico">K</div><div class="menu__text">KinoKong</div></li>');
    item.on('hover:enter', showMenu);
    list.append(item);
    return true;
  }

  function init() {
    var count = 0;
    if (addMenuButton()) return;
    var timer = setInterval(function () {
      count++;
      if (addMenuButton() || count >= 20) clearInterval(timer);
    }, 500);
  }

  function start() {
    if (window.appready) {
      init();
    } else if (window.Lampa && Lampa.Listener && typeof Lampa.Listener.follow === 'function') {
      Lampa.Listener.follow('app', function (event) {
        if (event && event.type === 'ready') init();
      });
    } else {
      var attempts = 0;
      var wait = setInterval(function () {
        attempts++;
        if (window.appready) {
          clearInterval(wait);
          init();
        } else if (attempts >= 30) {
          clearInterval(wait);
        }
      }, 500);
    }
  }

  try { start(); }
  catch (error) {
    try { console.error('[KinoKong] init failed', error); } catch (e) {}
  }
})();
