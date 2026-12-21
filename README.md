# KinoKong для Lampa

Лёгкое расширение добавляет пункт **KinoKong** в главное меню Lampa. Внутри — переходы к реальным разделам сайта: новинки, фильмы, сериалы, мультфильмы, аниме, ТВ-шоу и подборка 4K.

## Установка

В Lampa откройте **Настройки → Расширения → Добавить плагин** и вставьте:

`https://cdn.jsdelivr.net/gh/vsemradu/kinokong-lampa@main/kinokong-lampa.js`

Альтернативный прямой адрес GitHub:

`https://raw.githubusercontent.com/vsemradu/kinokong-lampa/main/kinokong-lampa.js`

## Ограничение

Плагин открывает выбранный раздел на сайте KinoKong. Он не загружает HTML сайта напрямую в Lampa: на телевизорах VIDAA такие запросы могут блокироваться политикой CORS. Поэтому каталог и выбор плеера работают на стороне сайта. Встроенное воспроизведение Alloha/HDVB в Lampa не реализовано.

## Совместимость

Код использует базовые API Lampa `Component`, `Activity`, `Listener` и jQuery. Не выполняет сетевые запросы при старте и не зависит от GitHub Pages.
