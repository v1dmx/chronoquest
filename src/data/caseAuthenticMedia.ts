import { EpochId } from './quests';

export interface AuthenticArchivalExhibit {
  id: string;
  kind: 'photo' | 'map' | 'manuscript';
  kindLabel: string;
  title: string;
  src: string;
  provenance: string;
  year: string;
  caption: string;
}

export interface AuthenticArchivalVideo {
  title: string;
  src: string;
  poster: string;
  duration: string;
  provenance: string;
  caption: string;
}

export interface CaseAuthenticMediaBundle {
  folderCoverImage: string;
  folderCoverAlt: string;
  folderCoverCaption: string;
  folderMapThumb: string;
  folderMapAlt: string;
  folderMapLabel: string;
  exhibits: AuthenticArchivalExhibit[];
  video: AuthenticArchivalVideo;
}

export interface EpochAttachmentSpecimen {
  title: string;
  subtitle: string;
  src: string;
  kindLabel: string;
}

export const EPOCH_FOLDER_ATTACHMENTS: Record<
  Exclude<EpochId, 'all'>,
  EpochAttachmentSpecimen[]
> = {
  antiquity: [
    {
      title: 'Карта мира Клавдия Птолемея',
      subtitle: 'Ульмское издание, 1482 г.',
      src: '/archive-media/ptolemy_map_1482.jpg',
      kindLabel: 'КАРТА',
    },
    {
      title: 'Папирус Оксиринха (P.Oxy. I 29)',
      subtitle: 'Египет, I–II вв. н.э.',
      src: '/archive-media/oxy_papyrus.jpg',
      kindLabel: 'ПАПИРУС',
    },
    {
      title: 'Антикитерский механизм (Фрагм. A)',
      subtitle: 'Нац. музей, Афины',
      src: '/archive-media/antikythera_frag_a.webp',
      kindLabel: 'АРТЕФАКТ',
    },
    {
      title: 'Бронзовый шлем Мильтиада',
      subtitle: 'Археологический музей Олимпии',
      src: '/archive-media/helmet_miltiades.jpg',
      kindLabel: 'МУЗЕЙ',
    },
  ],
  medieval: [
    {
      title: 'Карта мира Фра Мауро',
      subtitle: 'Венеция, ок. 1459 г.',
      src: '/archive-media/fra_mauro_map.jpg',
      kindLabel: 'КАРТА',
    },
    {
      title: 'Каталанский атлас Крескеса',
      subtitle: 'Майорка, 1375 г.',
      src: '/archive-media/catalan_atlas_1375.jpg',
      kindLabel: 'АТЛАС',
    },
    {
      title: 'Рукопись «Аль-джабр» аль-Хорезми',
      subtitle: 'Бодлианская библиотека, MS Hunt. 214',
      src: '/archive-media/khwarizmi_bodleian.jpg',
      kindLabel: 'РУКОПИСЬ',
    },
    {
      title: 'Секстант обсерватории Улугбека',
      subtitle: 'Самарканд, 1420-е гг.',
      src: '/archive-media/ulugh_beg_sextant.jpg',
      kindLabel: 'ОБЪЕКТ',
    },
  ],
  age_of_discovery: [
    {
      title: 'Carta Universal (Падрон Реаль)',
      subtitle: 'Диогу Рибейру, Севилья, 1529 г.',
      src: '/archive-media/ribeiro_padron_1529.jpg',
      kindLabel: 'ПАДРОН',
    },
    {
      title: 'Карта Maris Pacifici',
      subtitle: 'Абрахам Ортелий, 1589 г.',
      src: '/archive-media/ortelius_pacific_1589.jpg',
      kindLabel: 'КАРТА',
    },
    {
      title: 'Карта Магелланова пролива',
      subtitle: 'Голландский морской атлас',
      src: '/archive-media/magellan_strait_chart.jpg',
      kindLabel: 'ЛОЦИЯ',
    },
    {
      title: 'Планисфера Кантино',
      subtitle: 'Лиссабон, 1502 г.',
      src: '/archive-media/cantino_1502.jpg',
      kindLabel: 'СЕКРЕТНО',
    },
  ],
  twentieth_century: [
    {
      title: 'Шифромашина «Энигма»',
      subtitle: 'Музей науки и техники, Милан',
      src: '/archive-media/enigma_machine_photo.jpg',
      kindLabel: 'ПРИБОР',
    },
    {
      title: 'ЭВМ Colossus Mark 2',
      subtitle: 'Блетчли-Парк, 1944 г.',
      src: '/archive-media/colossus_mark2_1944.jpg',
      kindLabel: 'ФОТО 1944',
    },
    {
      title: 'Расшифровка депеши Блетчли',
      subtitle: 'Архивный лист, 1945 г.',
      src: '/archive-media/bletchley_decrypt_1945.jpg',
      kindLabel: 'ДЕПЕША',
    },
    {
      title: 'Шифратор Lorenz SZ42',
      subtitle: 'Телетайпная криптомашина',
      src: '/archive-media/lorenz_sz42.jpg',
      kindLabel: 'ЭКСПОНАТ',
    },
  ],
};

export const CASE_AUTHENTIC_MEDIA: Record<string, CaseAuthenticMediaBundle> = {
  alexandria: {
    folderCoverImage: '/archive-media/oxy_papyrus.jpg',
    folderCoverAlt:
      'Подлинный египетский папирус из Оксиринха P.Oxy. I 29 с греческим научным текстом',
    folderCoverCaption: 'Папирус P.Oxy. I 29 (I–II вв. н.э.) · Пенсильванский университет',
    folderMapThumb: '/archive-media/ptolemy_map_1482.jpg',
    folderMapAlt: 'Печатная карта мира Клавдия Птолемея (Ульм, 1482)',
    folderMapLabel: 'Карта Птолемея (1482)',
    exhibits: [
      {
        id: 'alex-oxy',
        kind: 'manuscript',
        kindLabel: 'Подлинный папирус',
        title: 'Оксиринхский папирус P.Oxy. I 29 (Евклид)',
        src: '/archive-media/oxy_papyrus.jpg',
        provenance: 'Египет · I–II вв. н.э. · Музей археологии Пенсильванского ун-та',
        year: 'I–II вв. н.э.',
        caption:
          'Один из древнейших сохранившихся египетских папирусов эллинистической учёной традиции с геометрической диаграммой «Начал» Евклида, работавшего в Александрии.',
      },
      {
        id: 'alex-map',
        kind: 'map',
        kindLabel: 'Историческая карта',
        title: 'Карта ойкумены Клавдия Птолемея (издание 1482 г.)',
        src: '/archive-media/ptolemy_map_1482.jpg',
        provenance: '«География» К. Птолемея (Александрия, II в. н.э.) · Ульм, 1482 г.',
        year: 'II / XV в.',
        caption:
          'Картографический свод александрийского астронома и географа Клавдия Птолемея, опиравшегося на труды Эратосфена и фонды Александрийской библиотеки.',
      },
      {
        id: 'alex-eng',
        kind: 'photo',
        kindLabel: 'Историческая гравюра',
        title: 'Великая библиотека Александрии в представлении XIX века',
        src: '/archive-media/alexandria_engraving.jpg',
        provenance: 'Литография О. фон Корвена (Otto von Corven)',
        year: 'XIX в.',
        caption:
          'Классическая историческая реконструкция зала хранения свитков Мусейона, противопоставленная реальным данным о долгом упадке библиотеки.',
      },
    ],
    video: {
      title: 'Античная библиотека Цельса в Эфесе (аналог эллинистических залов)',
      src: 'https://upload.wikimedia.org/wikipedia/commons/transcoded/0/01/Ephesus_Ancient_City_-_Celsus_Library_4K.webm/Ephesus_Ancient_City_-_Celsus_Library_4K.webm.480p.vp9.webm',
      poster: '/archive-media/alexandria_engraving.jpg',
      duration: 'Видеохроника · Эфес',
      provenance: 'Wikimedia Commons · Документальная съёмка руин библиотеки Цельса',
      caption:
        'Натурная съёмка уцелевшего фасада античной библиотеки Средиземноморья, возведённой по образцу александрийского и пергамского книгохранилищ.',
    },
  },

  antikythera: {
    folderCoverImage: '/archive-media/antikythera_frag_a.webp',
    folderCoverAlt: 'Подлинный бронзовый фрагмент A Антикитерского механизма в Афинах',
    folderCoverCaption: 'Фрагмент A · Национальный археологический музей Афин',
    folderMapThumb: '/archive-media/ptolemy_map_1482.jpg',
    folderMapAlt: 'Античная карта Средиземноморья по Клавдию Птолемею',
    folderMapLabel: 'Средиземноморье (Птолемей)',
    exhibits: [
      {
        id: 'antik-frag',
        kind: 'photo',
        kindLabel: 'Музейное фото',
        title: 'Антикитерский механизм — главный фрагмент A (лицевая сторона)',
        src: '/archive-media/antikythera_frag_a.webp',
        provenance: 'Национальный археологический музей, Афины (экспонат X 15087)',
        year: 'ок. 100 г. до н.э.',
        caption:
          'Подлинная фотография крупного бронзового зубчатого колеса с 223 зубцами (цикл затмений сарос), поднятого со дна у острова Антикитера.',
      },
      {
        id: 'antik-map',
        kind: 'map',
        kindLabel: 'Античная география',
        title: 'Карта Средиземноморья и Эгейских островов (Птолемей)',
        src: '/archive-media/ptolemy_map_1482.jpg',
        provenance: 'Ренессансный отпечаток античных координат Птолемея',
        year: 'II в. / 1482 г.',
        caption:
          'Морские маршруты между Родосом, Малой Азией, Критом и Пелопоннесом, где потерпела крушение римская грузовая галера.',
      },
      {
        id: 'antik-oxy',
        kind: 'manuscript',
        kindLabel: 'Греческий источник',
        title: 'Эллинистический научный папирус с геометрией',
        src: '/archive-media/oxy_papyrus.jpg',
        provenance: 'Оксиринхские папирусы · Эллинистическая традиция',
        year: 'I–II вв. н.э.',
        caption:
          'Свидетельство уровня греческой математической школы, на базе которой Гиппарх и родосские мастера рассчитывали эпициклические передачи.',
      },
    ],
    video: {
      title: 'Демонстрация зубчатых передач Антикитерского механизма в действии',
      src: 'https://upload.wikimedia.org/wikipedia/commons/transcoded/c/c5/Lego_Antikythera_Mechanism.webm/Lego_Antikythera_Mechanism.webm.480p.vp9.webm',
      poster: '/archive-media/antikythera_frag_a.webp',
      duration: 'Кинодемонстрация · Механика',
      provenance: 'Wikimedia Commons · Рабочая кинематическая реконструкция (Афины/Лондон)',
      caption:
        'Наглядная демонстрация сцепления дифференциальных и эпициклических шестерён для расчёта затмений и неровного движения Луны.',
    },
  },

  marathon_athens: {
    folderCoverImage: '/archive-media/helmet_miltiades.jpg',
    folderCoverAlt: 'Подлинный бронзовый шлем полководца Мильтиада в Музее Олимпии',
    folderCoverCaption: 'Шлем Мильтиада (посвящение после Марафона) · Олимпия',
    folderMapThumb: '/archive-media/salamis_plan.png',
    folderMapAlt: 'Исторический план морского сражения при Саламине',
    folderMapLabel: 'План пролива Саламин',
    exhibits: [
      {
        id: 'mar-helmet',
        kind: 'photo',
        kindLabel: 'Музейный артефакт',
        title: 'Шлем стратега Мильтиада с посвятительной надписью Зевсу',
        src: '/archive-media/helmet_miltiades.jpg',
        provenance: 'Археологический музей Олимпии, Греция',
        year: '490 г. до н.э.',
        caption:
          'Подлинный коринфский бронзовый шлем, пожертвованный афинским полководцем Мильтиадом в святилище Олимпии с выгравированным именем ΜΙΛΤΙΑΔΗΣ.',
      },
      {
        id: 'mar-soros',
        kind: 'photo',
        kindLabel: 'Историческое фото',
        title: 'Марафонская равнина и курган павших гоплитов (Сорос)',
        src: '/archive-media/marathon_soros.jpg',
        provenance: 'Исторический снимок равнины Марафон, Аттика',
        year: 'XIX–XX вв.',
        caption:
          'Погребальный холм 192 афинских граждан, погибших на правом и левом крыльях фаланги в 490 г. до н.э.',
      },
      {
        id: 'mar-salamis',
        kind: 'map',
        kindLabel: 'План сражения',
        title: 'Схема пролива при Саламине (сентябрь 480 г. до н.э.)',
        src: '/archive-media/salamis_plan.png',
        provenance: 'Классическая военно-историческая схема античности',
        year: '480 г. до н.э.',
        caption:
          'Расположение 200 новых афинских триер, построенных на серебро Лаврионских рудников, в узкой западне против флота Ксеркса.',
      },
    ],
    video: {
      title: 'Афинский Акрополь — обзор святилища Аттики с воздуха',
      src: 'https://upload.wikimedia.org/wikipedia/commons/transcoded/d/d7/Acropolis.webm/Acropolis.webm.480p.vp9.webm',
      poster: '/archive-media/marathon_soros.jpg',
      duration: 'Документальная съёмка · Афины',
      provenance: 'Wikimedia Commons · Архивная аэросъёмка Акрополя',
      caption:
        'Панорама Афинского Акрополя, разрушенного войсками Ксеркса в 480 г. до н.э. и отстроенного заново после морской победы при Саламине.',
    },
  },

  silkroad: {
    folderCoverImage: '/archive-media/ulugh_beg_sextant.jpg',
    folderCoverAlt:
      'Подлинная каменная траншея гигантского секстанта обсерватории Улугбека в Самарканде',
    folderCoverCaption: 'Секстант обсерватории Улугбека (XV в.) · Самарканд',
    folderMapThumb: '/archive-media/fra_mauro_map.jpg',
    folderMapAlt: 'Венецианская карта мира Фра Мауро 1459 года с Центральной Азией',
    folderMapLabel: 'Карта Фра Мауро (1459)',
    exhibits: [
      {
        id: 'sr-ulugh',
        kind: 'photo',
        kindLabel: 'Подлинный объект',
        title: 'Подземная дуга меридианного секстанта Улугбека',
        src: '/archive-media/ulugh_beg_sextant.jpg',
        provenance: 'Самарканд, Узбекистан · постройка ок. 1420 г.',
        year: '1420–1437 гг.',
        caption:
          'Уцелевшая 40-метровая мраморная шкала главного астрономического инструмента Самарканда, позволившая измерить длину звёздного года с ошибкой менее минуты.',
      },
      {
        id: 'sr-registan',
        kind: 'photo',
        kindLabel: 'Архитектура эпохи',
        title: 'Площадь Регистан и медресе Улугбека в Самарканде',
        src: '/archive-media/samarkand_registan.jpg',
        provenance: 'Самарканд · Медресе 1417–1420 гг.',
        year: 'XV в.',
        caption:
          'Высшая школа математики и астрономии тимуридского Самарканда, где преподавали Кази-заде ар-Руми и аль-Каши.',
      },
      {
        id: 'sr-framauro',
        kind: 'map',
        kindLabel: 'Историческая карта',
        title: 'Карта мира Фра Мауро (ок. 1459 г.)',
        src: '/archive-media/fra_mauro_map.jpg',
        provenance: 'Библиотека Марчиана, Венеция (копия 1806 г.)',
        year: '1459 г.',
        caption:
          'Крупнейшая средневековая планисфера, на которую венецианский картограф впервые детально нанёс караванные пути через Самарканд, Бухару и Персию.',
      },
    ],
    video: {
      title: 'Панорамное исследование средневековой карты мира (Bodleian Libraries)',
      src: 'https://upload.wikimedia.org/wikipedia/commons/transcoded/8/8e/Bodleian_Libraries%2C_Mappemonde%28KenBurns%29.webm/Bodleian_Libraries%2C_Mappemonde%28KenBurns%29.webm.480p.vp9.webm',
      poster: '/archive-media/fra_mauro_map.jpg',
      duration: 'Музейный фильм · Оксфорд',
      provenance: 'Бодлианская библиотека, Оксфордский университет',
      caption:
        'Крупный план средневековой картографии Евразии, соединявшей торговые маршруты Шёлкового пути и астрономические центры Востока.',
    },
  },

  khwarizmi_baghdad: {
    folderCoverImage: '/archive-media/khwarizmi_bodleian.jpg',
    folderCoverAlt:
      'Подлинный манускрипт трактата аль-Хорезми об алгебре из Бодлианской библиотеки',
    folderCoverCaption: 'Рукопись «Аль-джабр» (MS Hunt. 214) · Бодлианская библ.',
    folderMapThumb: '/archive-media/catalan_atlas_1375.jpg',
    folderMapAlt: 'Каталанский атлас 1375 года Авраама Крескеса',
    folderMapLabel: 'Каталанский атлас (1375)',
    exhibits: [
      {
        id: 'khw-ms',
        kind: 'manuscript',
        kindLabel: 'Подлинная рукопись',
        title: 'Страница трактата аль-Хорезми «Аль-джабр ва-ль-мукабала»',
        src: '/archive-media/khwarizmi_bodleian.jpg',
        provenance: 'Бодлианская библиотека, Оксфорд · MS Huntington 214 (список 1342 г.)',
        year: 'IX / XIV в.',
        caption:
          'Арабская рукопись с геометрическим доказательством решения квадратного уравнения через дополнение квадрата — без буквенной символики «x» и «=».',
      },
      {
        id: 'khw-baghdad',
        kind: 'manuscript',
        kindLabel: 'Миниатюра Багдада',
        title: 'Библиотека учёных в Багдаде («Макамат» аль-Харири)',
        src: '/archive-media/baghdad_maqamat.jpg',
        provenance: 'Иллюстрация Яхьи ибн Махмуда аль-Васити, Багдад, 1237 г. (BnF)',
        year: '1237 г.',
        caption:
          'Подлинная миниатюра книжного собрания Багдада, показывающая атмосферу научных диспутов и переписки трактатов эпохи Аббасидов.',
      },
      {
        id: 'khw-atlas',
        kind: 'map',
        kindLabel: 'Средневековая карта',
        title: 'Каталанский атлас (1375 г.) — торговые пути Азии',
        src: '/archive-media/catalan_atlas_1375.jpg',
        provenance: 'Национальная библиотека Франции (BnF), Париж',
        year: '1375 г.',
        caption:
          'Шедевр средневековой картографии с городами от Хорезма и Самарканда до Ближнего Востока, где использовались расчёты аль-Хорезми.',
      },
    ],
    video: {
      title: 'Архивная съёмка средневековой карты и манускрипта (Bodleian Libraries)',
      src: 'https://upload.wikimedia.org/wikipedia/commons/transcoded/8/8e/Bodleian_Libraries%2C_Mappemonde%28KenBurns%29.webm/Bodleian_Libraries%2C_Mappemonde%28KenBurns%29.webm.480p.vp9.webm',
      poster: '/archive-media/khwarizmi_bodleian.jpg',
      duration: 'Музейный фильм · Оксфорд',
      provenance: 'Бодлианская библиотека · Собрание средневековых рукописей',
      caption:
        'Бодлианская библиотека хранит как древнейшую арабскую копию алгебры аль-Хорезми (MS Hunt. 214), так и средневековые карты мира.',
    },
  },

  kashgar_letters: {
    folderCoverImage: '/archive-media/mogao_dunhuang.jpg',
    folderCoverAlt:
      'Пещерный комплекс Могао у Дуньхуана — место находки согдийских писем на Шёлковом пути',
    folderCoverCaption: 'Комплекс Могао, Дуньхуан · точка находки согдийских писем',
    folderMapThumb: '/archive-media/catalan_atlas_1375.jpg',
    folderMapAlt: 'Каталанский атлас 1375 г. — караванный тракт в Китай',
    folderMapLabel: 'Путь через Памир (1375)',
    exhibits: [
      {
        id: 'kas-mogao',
        kind: 'photo',
        kindLabel: 'Археологический узел',
        title: 'Храм Девяти этажей в Могао (Дуньхуан)',
        src: '/archive-media/mogao_dunhuang.jpg',
        provenance: 'Ганьсу, Китай · западная окраина пустыни Такла-Макан',
        year: 'IV–XI вв.',
        caption:
          'Неподалёку отсюда в 1907 г. Аурел Стейн нашёл запечатанную почтовую сумку согдийских купцов с нераспечатанными письмами в Самарканд и Кашгар.',
      },
      {
        id: 'kas-kashi',
        kind: 'photo',
        kindLabel: 'Ворота Памира',
        title: 'Исторический оазис Кашгар (Каши)',
        src: '/archive-media/kashgar_old.jpg',
        provenance: 'Западный край Таримской впадины, предгорья Памира',
        year: 'Исторический центр',
        caption:
          'Главный перевалочный узел, где сходились северная и южная дороги вокруг Такла-Макана перед подъёмом на Памирские перевалы.',
      },
      {
        id: 'kas-atlas',
        kind: 'map',
        kindLabel: 'Атлас караванов',
        title: 'Караванный маршрут в Китай (Каталанский атлас, 1375 г.)',
        src: '/archive-media/catalan_atlas_1375.jpg',
        provenance: 'Авраам Крескес · BnF, Париж',
        year: '1375 г.',
        caption:
          'Фрагмент средневекового атласа с изображением купеческих караванов верблюдов, пересекающих азиатские пустыни по эстафете оазисов.',
      },
    ],
    video: {
      title: 'Движение по средневековой карте мира Евразии (Bodleian Libraries)',
      src: 'https://upload.wikimedia.org/wikipedia/commons/transcoded/8/8e/Bodleian_Libraries%2C_Mappemonde%28KenBurns%29.webm/Bodleian_Libraries%2C_Mappemonde%28KenBurns%29.webm.480p.vp9.webm',
      poster: '/archive-media/mogao_dunhuang.jpg',
      duration: 'Музейный фильм · Картография',
      provenance: 'Бодлианская библиотека, Оксфорд',
      caption:
        'Детальный разбор средневековой карты мира с путями между Согдианой, Таримской впадиной и Восточным Китаем.',
    },
  },

  magellan: {
    folderCoverImage: '/archive-media/nao_victoria_ortelius.png',
    folderCoverAlt: 'Гравюра XVI века корабля «Виктория» из атласа Абрахама Ортелия',
    folderCoverCaption: 'Каракка «Виктория» · гравюра А. Ортелия (1589)',
    folderMapThumb: '/archive-media/ortelius_pacific_1589.jpg',
    folderMapAlt: 'Карта Тихого океана Maris Pacifici Абрахама Ортелия 1589 г.',
    folderMapLabel: 'Maris Pacifici (1589)',
    exhibits: [
      {
        id: 'mag-victoria',
        kind: 'photo',
        kindLabel: 'Гравюра 1589 г.',
        title: 'Каракка «Виктория» под всеми парусами (Абрахам Ортелий)',
        src: '/archive-media/nao_victoria_ortelius.png',
        provenance: 'Антверпен, 1589 г. · деталь карты Maris Pacifici',
        year: '1589 г.',
        caption:
          'Историческое изображение единственного судна армады Магеллана, обогнувшего земной шар и вернувшегося в Севилью в сентябре 1522 г.',
      },
      {
        id: 'mag-map',
        kind: 'map',
        kindLabel: 'Подлинная карта XVI в.',
        title: 'Первая печатная карта Тихого океана — Maris Pacifici (1589 г.)',
        src: '/archive-media/ortelius_pacific_1589.jpg',
        provenance: 'Абрахам Ортелий, Theatrum Orbis Terrarum',
        year: '1589 г.',
        caption:
          'Историческая морская карта, обобщившая открытия кругосветного плавания 1519–1522 гг. от Патагонии до Молуккских островов.',
      },
      {
        id: 'mag-portrait',
        kind: 'photo',
        kindLabel: 'Архивный портрет',
        title: 'Портрет Фернана Магеллана (XVI век)',
        src: '/archive-media/magellan_portrait.jpg',
        provenance: 'Историческая галерея эпохи Великих географических открытий',
        year: 'XVI в.',
        caption:
          'Капитан-генерал экспедиции, убедивший испанскую корону искать западный проход к Островам Пряностей.',
      },
    ],
    video: {
      title: 'Историческая кинохроника 1907 г.: трансокеанский путь в Тихий океан',
      src: 'https://upload.wikimedia.org/wikipedia/commons/transcoded/f/f3/Inauguraci%C3%B3n_del_Ferrocarril_de_Tehuantepec%2C_Salvador_Toscano_%2823-1-1907%29.webm/Inauguraci%C3%B3n_del_Ferrocarril_de_Tehuantepec%2C_Salvador_Toscano_%2823-1-1907%29.webm.240p.vp9.webm',
      poster: '/archive-media/ortelius_pacific_1589.jpg',
      duration: 'Хроника 1907 г. · С. Тоскано',
      provenance: 'Подлинный немой фильм 23 января 1907 г. (Wikimedia Commons)',
      caption:
        'Подлинная кинохроника начала XX века о маршруте между Атлантическим и Тихим океанами, призванном заменить долгий обход через южные проливы.',
    },
  },

  seville_padron: {
    folderCoverImage: '/archive-media/archivo_indias_seville.jpg',
    folderCoverAlt: 'Здание Главного архива Индий в Севилье (Испания)',
    folderCoverCaption: 'Главный архив Индий · Севилья, Испания',
    folderMapThumb: '/archive-media/ribeiro_padron_1529.jpg',
    folderMapAlt: 'Карта мира Диогу Рибейру 1529 г. — копия Падрон Реаль',
    folderMapLabel: 'Падрон Реаль (1529)',
    exhibits: [
      {
        id: 'sev-ribeiro',
        kind: 'map',
        kindLabel: 'Подлинный Падрон',
        title: 'Carta Universal Диогу Рибейру (1529 г.)',
        src: '/archive-media/ribeiro_padron_1529.jpg',
        provenance: 'Космограф Севильской палаты Диогу Рибейру · Библ. Ватикана / Веймар',
        year: '1529 г.',
        caption:
          'Научный эталон испанского Падрон Реаль: впервые нанесена реальная протяжённость Тихого океана после возвращения экипажа Элькано.',
      },
      {
        id: 'sev-cantino',
        kind: 'map',
        kindLabel: 'Тайная копия 1502 г.',
        title: 'Планисфера Кантино (тайно вывезена из Лиссабона в 1502 г.)',
        src: '/archive-media/cantino_1502.jpg',
        provenance: 'Библиотека Эстенсе, Модена, Италия',
        year: '1502 г.',
        caption:
          'Живой пример секретной картографической войны: подкупленный картограф скопировал эталонную карту океанов для герцога Феррары.',
      },
      {
        id: 'sev-archivo',
        kind: 'photo',
        kindLabel: 'Здание архива',
        title: 'Главный архив Индий (Archivo General de Indias)',
        src: '/archive-media/archivo_indias_seville.jpg',
        provenance: 'Севилья, Андалусия · 43 000 дел морских экспедиций',
        year: 'XVI–XVIII вв.',
        caption:
          'Историческое хранилище в Севилье, где собраны подлинные судовые журналы, королевские указы и отчёты Casa de Contratación.',
      },
    ],
    video: {
      title: 'Кинообзор старинной карты мира (Bodleian Libraries)',
      src: 'https://upload.wikimedia.org/wikipedia/commons/transcoded/8/8e/Bodleian_Libraries%2C_Mappemonde%28KenBurns%29.webm/Bodleian_Libraries%2C_Mappemonde%28KenBurns%29.webm.480p.vp9.webm',
      poster: '/archive-media/ribeiro_padron_1529.jpg',
      duration: 'Музейный фильм · Картография',
      provenance: 'Бодлианская библиотека, Оксфорд',
      caption:
        'Крупноплановая съёмка деталей исторической планисферы с пометками береговой линии и румбов.',
    },
  },

  pacific_cape: {
    folderCoverImage: '/archive-media/strait_of_magellan_photo.jpg',
    folderCoverAlt: 'Подлинная фотография суровых вод и горных берегов Магелланова пролива',
    folderCoverCaption: 'Магелланов пролив · 52° южной широты',
    folderMapThumb: '/archive-media/magellan_strait_chart.jpg',
    folderMapAlt: 'Старинная карта Магелланова пролива и Огненной Земли',
    folderMapLabel: 'Freti Magellanici (XVII в.)',
    exhibits: [
      {
        id: 'pac-chart',
        kind: 'map',
        kindLabel: 'Морская лоция',
        title: 'Старинная карта Freti Magellanici (пролив и Огненная Земля)',
        src: '/archive-media/magellan_strait_chart.jpg',
        provenance: 'Голландский морской атлас XVII века · Архив карт',
        year: 'XVII в.',
        caption:
          'Подробная гравированная карта извилистых фьордов пролива, с мелями, течениями и западным выходом у мыса Десеадо.',
      },
      {
        id: 'pac-photo',
        kind: 'photo',
        kindLabel: 'Реальная съёмка',
        title: 'Магелланов пролив между Патагонией и Огненной Землёй',
        src: '/archive-media/strait_of_magellan_photo.jpg',
        provenance: 'Натурная фотография акватории пролива',
        year: 'Современный вид',
        caption:
          'Узкие скалистые проходы длиной около 580 км, через которые три уцелевшие каракки Магеллана пробивались 38 суток.',
      },
      {
        id: 'pac-ortelius',
        kind: 'map',
        kindLabel: 'Карта океана',
        title: 'Атлас Ортелия: выход из пролива в Maris Pacifici',
        src: '/archive-media/ortelius_pacific_1589.jpg',
        provenance: 'Антверпен, 1589 г.',
        year: '1589 г.',
        caption:
          'Показывает иллюзию ренессансных карт, недооценивавших ширину Тихого океана, из-за чего команда голодала 99 дней.',
      },
    ],
    video: {
      title: 'Архивная плёнка 1907 г.: межокеанская переправа между Атлантикой и Тихим океаном',
      src: 'https://upload.wikimedia.org/wikipedia/commons/transcoded/f/f3/Inauguraci%C3%B3n_del_Ferrocarril_de_Tehuantepec%2C_Salvador_Toscano_%2823-1-1907%29.webm/Inauguraci%C3%B3n_del_Ferrocarril_de_Tehuantepec%2C_Salvador_Toscano_%2823-1-1907%29.webm.240p.vp9.webm',
      poster: '/archive-media/magellan_strait_chart.jpg',
      duration: 'Киноархив 1907 г.',
      provenance: 'Фильм Сальвадора Тоскано, январь 1907 г.',
      caption:
        'Подлинные кадры 1907 года, показывающие логистику пути между океанами до открытия Панамского канала.',
    },
  },

  enigma: {
    folderCoverImage: '/archive-media/enigma_machine_photo.jpg',
    folderCoverAlt:
      'Подлинная немецкая шифровальная машина Энигма с роторами и коммутационной панелью',
    folderCoverCaption: 'Машина «Энигма» · Музей науки и техники, Милан',
    folderMapThumb: '/archive-media/bletchley_mansion.jpg',
    folderMapAlt: 'Историческое здание Блетчли-Парка — центра британских дешифровщиков',
    folderMapLabel: 'Усадьба Блетчли-Парк',
    exhibits: [
      {
        id: 'eni-machine',
        kind: 'photo',
        kindLabel: 'Подлинный экспонат',
        title: 'Трёхроторная шифровальная машина «Энигма» (Wehrmacht)',
        src: '/archive-media/enigma_machine_photo.jpg',
        provenance: 'Национальный музей науки и техники, Милан',
        year: '1930–1940-е гг.',
        caption:
          'Видны три сменных шифровальных колеса, панель лампочек с буквами и передняя штекерная коммутационная доска.',
      },
      {
        id: 'eni-rejewski',
        kind: 'photo',
        kindLabel: 'Архивный портрет',
        title: 'Математик Мариан Реевский (снимок 1932 года)',
        src: '/archive-media/rejewski_1932.jpg',
        provenance: 'Архив Польского бюро шифров, 1932 г.',
        year: '1932 г.',
        caption:
          'Сотрудник Познанского отделения Бюро шифров, применивший теорию перестановок для вычисления проводки роторов «Энигмы».',
      },
      {
        id: 'eni-bombe',
        kind: 'photo',
        kindLabel: 'Фото военного времени',
        title: 'Электромеханическая машина Bombe в Блетчли-Парке',
        src: '/archive-media/bletchley_bombe_wwii.jpg',
        provenance: 'Подлинное военное фото · Барак 6 / 11, Блетчли-Парк',
        year: '1940–1944 гг.',
        caption:
          'Созданная Аланом Тьюрингом и Гордоном Уэлчманом установка из десятков вращающихся барабанов для быстрого поиска суточных ключей.',
      },
    ],
    video: {
      title: 'Подлинная демонстрация шифрования и расшифровки на машине «Энигма»',
      src: 'https://upload.wikimedia.org/wikipedia/commons/transcoded/f/f7/Encrypting_and_decrypting_using_an_enigma_machine.webm/Encrypting_and_decrypting_using_an_enigma_machine.webm.480p.vp9.webm',
      poster: '/archive-media/enigma_machine_photo.jpg',
      duration: 'Документальное видео · Энигма',
      provenance: 'Wikimedia Commons · Практическая работа с подлинными роторами',
      caption:
        'Живая демонстрация настройки колец, вращения роторов и взаимного шифрования текста на реальной машине «Энигма».',
    },
  },

  bletchley_colossus: {
    folderCoverImage: '/archive-media/colossus_mark2_1944.jpg',
    folderCoverAlt:
      'Подлинная фотография 1944 года: ЭВМ Colossus Mark 2 в Блетчли-Парке с операторами Дороти Дю Буассон и Элси Букер',
    folderCoverCaption: 'Colossus Mark 2 · Подлинное фото 1944 г., Блетчли-Парк',
    folderMapThumb: '/archive-media/bletchley_decrypt_1945.jpg',
    folderMapAlt: 'Подлинная расшифрованная немецкая депеша из Блетчли-Парка 1945 г.',
    folderMapLabel: 'Перехват «Ультра» (1945)',
    exhibits: [
      {
        id: 'col-1944',
        kind: 'photo',
        kindLabel: 'Военное фото 1944 г.',
        title: 'Colossus Mark 2 и операторы WRNS (Дороти Дю Буассон и Элси Букер)',
        src: '/archive-media/colossus_mark2_1944.jpg',
        provenance: 'Национальный архив Великобритании · рассекречено после войны',
        year: '1944 г.',
        caption:
          'Единственная известная подлинная фотография работающего программируемого лампового вычислителя «Колосс» в Блоке F Блетчли-Парка.',
      },
      {
        id: 'col-lorenz',
        kind: 'photo',
        kindLabel: 'Трофейный шифратор',
        title: '12-роторный телетайпный шифратор Lorenz SZ42 («Тунни»)',
        src: '/archive-media/lorenz_sz42.jpg',
        provenance: 'Экспозиция Блетчли-Парка, Великобритания',
        year: '1941–1945 гг.',
        caption:
          'Именно логику этого аппарата для связи высших штабов Вермахта Билл Татт восстановил по одной ошибке связиста в августе 1941 года.',
      },
      {
        id: 'col-decrypt',
        kind: 'manuscript',
        kindLabel: 'Подлинный документ',
        title: 'Перехваченная и расшифрованная телеграмма Блетчли-Парка',
        src: '/archive-media/bletchley_decrypt_1945.jpg',
        provenance: 'Правительственная школа кодов и шифров (GC&CS), 1945 г.',
        year: '1945 г.',
        caption:
          'Оригинальный лист дешифровки с переводом секретного сообщения верховного командования Германии.',
      },
    ],
    video: {
      title: 'Демонстрация принципа работы роторного шифра (Энигма / Блетчли-Парк)',
      src: 'https://upload.wikimedia.org/wikipedia/commons/transcoded/f/f7/Encrypting_and_decrypting_using_an_enigma_machine.webm/Encrypting_and_decrypting_using_an_enigma_machine.webm.480p.vp9.webm',
      poster: '/archive-media/colossus_mark2_1944.jpg',
      duration: 'Документальное видео · Криптоанализ',
      provenance: 'Wikimedia Commons · Музейная демонстрация шифратора',
      caption:
        'Наглядный показ механических и электрических перестановок, автоматизированных в Блетчли-Парке с помощью «Бомб» и «Колосса».',
    },
  },

  paris_courier_1939: {
    folderCoverImage: '/archive-media/gustave_bertrand.jpg',
    folderCoverAlt:
      'Архивный портрет майора Гюстава Бертрана, руководителя дешифровального отдела Франции',
    folderCoverCaption: 'Гюстав Бертран · 2-е бюро французской разведки',
    folderMapThumb: '/archive-media/bletchley_hut4.jpg',
    folderMapAlt: 'Исторический барак 4 в Блетчли-Парке периода Второй мировой войны',
    folderMapLabel: 'Станция X · Барак 4',
    exhibits: [
      {
        id: 'par-bertrand',
        kind: 'photo',
        kindLabel: 'Архивное фото',
        title: 'Гюстав Бертран — координатор связи Париж — Варшава',
        src: '/archive-media/gustave_bertrand.jpg',
        provenance: 'Французский военный архив (секция D 2-го бюро)',
        year: '1930-е гг.',
        caption:
          'Руководитель группы «ПК Бруно» под Парижем, передавший полякам секретные инструкции «Энигмы», купленные у агента «Аше» (Г.-Т. Шмидта).',
      },
      {
        id: 'par-mansion',
        kind: 'photo',
        kindLabel: 'Исторический штаб',
        title: 'Усадьба Блетчли-Парк — центр обмена союзников',
        src: '/archive-media/bletchley_mansion.jpg',
        provenance: 'Бакингемшир, Англия',
        year: '1939–1945 гг.',
        caption:
          'Станция X, куда в августе 1939 года через Париж прибыли польские чертежи «Бомбы» и один из двух дубликатов машины «Энигма».',
      },
      {
        id: 'par-hut4',
        kind: 'photo',
        kindLabel: 'Военный барак',
        title: 'Исторический барак № 4 комплекса Блетчли-Парк',
        src: '/archive-media/bletchley_hut4.jpg',
        provenance: 'Блетчли-Парк, Великобритания',
        year: '1940-е гг.',
        caption:
          'Деревянные бараки военного времени, где аналитики переводили и наносили на карты расшифрованные морские и железнодорожные сводки.',
      },
    ],
    video: {
      title: 'Подлинная французская кинохроника 1939–1945 годов (Actualités)',
      src: 'https://upload.wikimedia.org/wikipedia/commons/7/75/Actualit%C3%A9s_1939-1945%2C_France.webm',
      poster: '/archive-media/gustave_bertrand.jpg',
      duration: 'Кинохроника 1939–1945 · Франция',
      provenance: 'Архивная кинохроника Франции 1939–1945 гг. (Wikimedia Commons)',
      caption:
        'Подлинные документальные кадры Франции периода 1939–1945 годов — времени работы тайных курьеров между Берлином, Парижем и Варшавой.',
    },
  },
};
