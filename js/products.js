// Единственото място, където се сменят продукти, цени и настройки.
// img е тениската, gallery са кадрите в галерията: m- е снимка с модел, d- е принтът отблизо.
// price е в евро. null = цената още не е обявена и тениската не може да се купи.
// След промяна тук пусни: node tools/build.mjs (обновява страниците в teniski/, каталога и sitemap.xml).
const SHOP = {
  instagram: 'https://www.instagram.com/hoodflairus/',
  chat: 'https://ig.me/m/hoodflairus',      // отваря направо чата, там пристигат поръчките
  freeShipping: 51.13,                     // 100 лв по фиксирания курс 1,95583
  sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
};
const PRODUCTS = [
  { id: 'patron-saint', name: 'Patron Saint of Hustle', price: 39.90, tee: 'черна', side: 'отпред', img: 'patron-saint', gallery: ['m-hustle', 'm-hustle-2'], alt: 'Скелет светец с ореол, златни вериги и пачки долари', about: 'Светецът на хората, които не спират. Златен ореол, вериги и пачки в двете ръце.' },
  { id: 'rich-healthy', name: 'По-добре богат и здрав', price: 34.90, tee: 'черна', side: 'отпред', img: 'rich', gallery: ['m-rich', 'm-rich-2', 'm-rich-3', 'm-rich-4', 'm-rich-5'], alt: 'Надпис „По-добре богат и здрав, отколкото беден и болен“', about: '…отколкото беден и болен. Няма какво да се добави.' },
  { id: 'king', name: 'King of the Hood', price: null, tee: 'бяла', side: 'на гърба', img: 'king', gallery: ['d-king'], alt: 'Лъвски череп с корона', about: 'Лъвски череп с корона и надпис King of the Hood.' },
  { id: 'reaper-salute', name: 'Reaper Salute', price: 29.90, tee: 'бяла', side: 'на гърба', img: 'reaper', gallery: ['m-reaper'], alt: 'Жътвар с качулка и вдигната ръка', about: 'Жътварят поздравява. По своя си начин.' },
  { id: 'samurai', name: 'Urban Cyber Samurai Skull', price: null, tee: 'бяла', side: 'отпред', img: 'samurai', gallery: ['m-samurai'], alt: 'Череп със самурайски шлем и слушалки', about: 'Самурайски шлем отгоре, слушалки отдолу, HoodFlair отстрани.' },
  { id: 'crown', name: 'Crown Logo', price: 27.90, tee: 'бяла', side: 'на гърба', img: 'crown', gallery: ['m-crown'], alt: 'Логото HoodFlair с корона', about: 'Логото с короната, голямо и на гърба. На кадъра с модела е черният вариант с принт отпред.' },
  { id: 'cerberus', name: 'Street Cerberus', price: null, tee: 'бяла', side: 'на гърба', img: 'cerberus', gallery: ['m-cerberus'], alt: 'Три глави на питбул с верига', about: 'Три глави, една верига. Loyal to the streets.' },
  { id: 'fear-none', name: 'Hood Reaper: Fear None', price: 32.90, tee: 'бяла', side: 'отпред', img: 'fear-none', gallery: ['m-fear'], alt: 'Мускулест жътвар с коса', about: 'Fear none, respect all. Жътвар, който не пропуска тренировка.' },
  { id: 'no-mercy', name: 'No Mercy Club', price: null, tee: 'бяла', side: 'отпред', img: 'no-mercy', gallery: ['d-no-mercy'], alt: 'Щит с череп и два кръстосани ножа', about: 'Клубен щит с череп и два ножа. Черно, червено и златно.' },
  { id: 'fallen-angel', name: 'The Fallen Hooded Angel', price: null, tee: 'бяла', side: 'на гърба', img: 'fallen-angel', gallery: ['m-fallen'], alt: 'Ангел скелет с качулка и разперени крила', about: 'Rise from the darkness. Криле от тръни и качулка вместо ореол.' },
  { id: 'iron-reaper', name: 'Iron Reaper Gym', price: 32.90, tee: 'бяла', side: 'отпред', img: 'gym', gallery: ['m-gym'], alt: 'Жътвар с качулка вдига щанга', about: 'За залата. Жътварят държи щангата вместо коса.' },
  { id: 'blessed', name: 'Blessed & Stressed', price: null, tee: 'черна', side: 'отпред', img: 'blessed', gallery: ['m-blessed', 'm-blessed-2'], alt: 'Уморена светица с кафе и телефон', about: 'Кафе в едната ръка, телефон в другата, ореолът още се държи.' },
  { id: 'gargoyle', name: 'Gothic Gargoyle', price: null, tee: 'бяла', side: 'на гърба', img: 'gargoyle', gallery: ['d-gargoyle'], alt: 'Гаргойл с криле върху каменен постамент', about: 'Каменният пазач слиза от покрива и сяда на гърба ти.' },
  { id: 'no-pain', name: 'No Pain No Crown', price: null, tee: 'бяла', side: 'на гърба', img: 'no-pain', gallery: ['d-no-pain'], alt: 'Череп с корона и кръстосани дъмбели', about: 'Череп, корона и дъмбели. В този ред.' },
  { id: 'skull-beanie', name: 'Skull Beanie', price: 29.90, tee: 'бяла', side: 'на гърба', img: 'skull', gallery: ['d-skull'], alt: 'Череп с плетена шапка и светкавица', about: 'Череп с шапка. За студените дни и за другите.' },
  { id: 'street-artist', name: 'Street Artist', price: null, tee: 'бяла', side: 'отпред', img: 'street-artist', gallery: ['d-street'], alt: 'Скелетна ръка с капещ спрей', about: 'Скелетна ръка, спрей и боя, която още тече.' },
  { id: 'crowned-reaper', name: 'Crowned Reaper', price: null, tee: 'бяла', side: 'отпред', img: 'crowned-skull', gallery: ['d-crowned'], alt: 'Череп с корона и роза между зъбите', about: 'Корона, суичър и роза между зъбите.' },
  { id: 'syringe', name: 'Syringe Logo', price: 27.90, tee: 'бяла', side: 'на гърба', img: 'syringe', gallery: ['m-syringe', 'm-syringe-2'], alt: 'Логото HoodFlair със спринцовка', about: 'Логото със спринцовката. В галерията са вариантите с принт отпред и на гърба.' },
  { id: 'angel-wing', name: 'Angel Wing', price: null, tee: 'бяла', side: 'на гърба', img: 'angel-wing', gallery: ['m-angel'], alt: 'Ангел с ореол и спуснати криле', about: 'Ангел с ореол, криле и надпис HoodFlair.' },
  { id: 'broken-heart', name: 'Patron of Bills: Broken Heart', price: null, tee: 'черна', side: 'отпред', img: 'broken-heart', gallery: ['m-heart'], alt: 'Скелет трейдър, разбито сърце и падащи свещи', about: 'Разбито сърце, червени свещи и пълно спокойствие.' },
  { id: 'patron-bills', name: 'Patron of Bills', price: null, tee: 'черна', side: 'отпред', img: 'patron-bills', gallery: ['m-pbills', 'm-pbills-2'], alt: 'Светец с ореол, хванал се за главата сред сметки', about: 'Сметките летят, ореолът свети, а той вече смята наум.' },
  { id: 'money-maker', name: 'Patron of Bills: Money Maker', price: null, tee: 'черна', side: 'отпред', img: 'money-maker', gallery: ['m-bills'], alt: 'Светец, затрупан от сметки и банкноти', about: 'Покровителят на сметките. И той не знае откъде идват.' },
  { id: 'sleep', name: 'Sleep Is for the Weak', price: null, tee: 'черна', side: 'отпред', img: 'sleep', gallery: ['m-sleep'], alt: 'Изтощен светец с кафе и часовник', about: 'Светец с кафе и часовник, който отдавна е минал полунощ.' },
];
