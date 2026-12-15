export interface HistoricalGlossaryEntry {
  id: string;
  term: string;
  eraTag: string;
  explanation: string;
  pattern: RegExp;
}

export const HISTORICAL_GLOSSARY: HistoricalGlossaryEntry[] = [
  {
    id: 'museion',
    term: 'Мусейон',
    eraTag: 'Античность · Александрия',
    explanation:
      '«Храм муз» — крупный научный и учебный центр при дворе Птолемеев с обсерваторией, садами и главным собранием свитков.',
    pattern: /мусейон[а-яё]*/gi,
  },
  {
    id: 'brucheion',
    term: 'Брухейон',
    eraTag: 'Античность · Александрия',
    explanation:
      'Царский квартал Александрии у Восточной гавани, где находились дворцы Птолемеев и главное здание Мусейона.',
    pattern: /брухейон[а-яё]*/gi,
  },
  {
    id: 'serapeum',
    term: 'Серапеум',
    eraTag: 'Античность · Александрия',
    explanation:
      'Храмовый комплекс бога Сераписа на холме Ракотис; его дочерняя библиотека хранила десятки тысяч свитков вплоть до 391 г. н.э.',
    pattern: /серапеум[а-яё]*/gi,
  },
  {
    id: 'pinakes',
    term: 'Пинакес',
    eraTag: 'III в. до н.э. · Библиография',
    explanation:
      '«Таблицы» Каллимаха в 120 свитках — первый в истории систематический библиотечный каталог с биографиями авторов и перечнями сочинений.',
    pattern: /пинакес[а-яё]*/gi,
  },
  {
    id: 'papyrus',
    term: 'Папирус',
    eraTag: 'Древний Египет · Носитель текста',
    explanation:
      'Писчий материал из переплетённых полос сердцевины нильского тростника; до появления пергамента Египет держал на него монополию.',
    pattern: /папирус[а-яё]*/gi,
  },
  {
    id: 'parchment',
    term: 'Пергамент',
    eraTag: 'II в. до н.э. · Пергам',
    explanation:
      'Прочный писчий материал из специально выделанной недублёной кожи телят или овец; его можно было сгибать в кодекс и переписывать заново.',
    pattern: /пергамент[а-яё]*/gi,
  },
  {
    id: 'edict',
    term: 'Эдикт',
    eraTag: 'Римское право · Поздняя Античность',
    explanation:
      'Официальный указ верховной власти или императора, имевший силу закона на всей территории империи.',
    pattern: /эдикт[а-яё]*/gi,
  },
  {
    id: 'astrolabe',
    term: 'Астролябия',
    eraTag: 'Античность — Средневековье · Прибор',
    explanation:
      'Угломерный астрономический инструмент с диском и алидадой для измерения высоты светил, определения широты и точного времени.',
    pattern: /астроляби[а-яё]*/gi,
  },
  {
    id: 'ephebe',
    term: 'Эфеб',
    eraTag: 'Древняя Греция · Статуя',
    explanation:
      'Юноша в возрасте гражданской и военной подготовки; знаменитая бронзовая статуя «Антикитерского эфеба» найдена на том же затонувшем судне.',
    pattern: /эфеб[а-яё]*/gi,
  },
  {
    id: 'metonic',
    term: 'Метонов цикл',
    eraTag: 'V в. до н.э. · Астрономия',
    explanation:
      'Период в 19 солнечных лет (235 лунных месяцев), после которого фазы Луны вновь приходятся на те же календарные даты.',
    pattern: /метонов[а-яё]*/gi,
  },
  {
    id: 'saros',
    term: 'Сарос',
    eraTag: 'Древняя астрономия · Затмения',
    explanation:
      'Цикл примерно в 18 лет и 11 дней (223 синодических месяца), позволявший предсказывать повторение солнечных и лунных затмений.',
    pattern: /сарос[а-яё]*/gi,
  },
  {
    id: 'corinthian_months',
    term: 'Коринфский календарь',
    eraTag: 'Античность · Греция',
    explanation:
      'Местный лунно-солнечный календарь Коринфа и его колоний (Сиракуз, Эпира), включавший месяцы Апеллей и Фойникай.',
    pattern: /(?:коринфск[а-яё]+|апелле[йяю]|фойника[йяю])/gi,
  },
  {
    id: 'trireme',
    term: 'Триера',
    eraTag: 'V в. до н.э. · Античный флот',
    explanation:
      'Быстроходный гребной боевой корабль с тремя ярусами вёсел и бронзовым подводным тараном на носу, экипаж — около 200 человек.',
    pattern: /триер[а-яё]*/gi,
  },
  {
    id: 'hoplite',
    term: 'Гоплит',
    eraTag: 'Античная Греция · Пехота',
    explanation:
      'Тяжеловооружённый греческий пехотинец с круглым щитом (гоплоном), бронзовым шлемом и длинным копьём, сражавшийся в сомкнутой фаланге.',
    pattern: /гоплит[а-яё]*/gi,
  },
  {
    id: 'drachma_talent',
    term: 'Талант и драхма',
    eraTag: 'Древняя Греция · Мера и монета',
    explanation:
      'Аттический талант равнялся примерно 26,2 кг серебра (6000 драхм); одной триеры хватало на жалование экипажу примерно за месяц по одной драхме в день.',
    pattern: /(?:талант(?:ов|а|у|ом|е)?|драхм[а-яё]*)/gi,
  },
  {
    id: 'laurion',
    term: 'Лаврионские рудники',
    eraTag: 'Аттика · Добыча серебра',
    explanation:
      'Серебро-свинцовые копи на юге Аттики (включая жилу Маронеи), давшие Афинам средства на создание сильнейшего флота Эллады.',
    pattern: /лаврион[а-яё]*/gi,
  },
  {
    id: 'kagaz',
    term: 'Бумага «кагаз»',
    eraTag: 'VIII в. · Самарканд',
    explanation:
      'Прочная глянцевая тряпичная бумага из конопли и льна, которую начали производить в Самарканде после 751 года по образцу китайских мастеров.',
    pattern: /кагаз[а-яё]*/gi,
  },
  {
    id: 'suftaja',
    term: 'Суфтуджа (суфтаджа)',
    eraTag: 'IX–XI вв. · Торговое право',
    explanation:
      'Средневековое переводное письмо-вексель на Шёлковом пути: купец сдавал серебро в одном городе и получал выплату по расписке в другом.',
    pattern: /суфт[ау]дж[а-яё]*/gi,
  },
  {
    id: 'sextant',
    term: 'Секстант Фахри',
    eraTag: 'XV в. · Самарканд',
    explanation:
      'Монументальный угломерный инструмент с дугой 60° (1/6 окружности); в обсерватории Улугбека мраморная дуга достигала радиуса 40,2 м.',
    pattern: /секстант[а-яё]*/gi,
  },
  {
    id: 'zij',
    term: 'Зидж',
    eraTag: 'IX–XV вв. · Исламская астрономия',
    explanation:
      'Свод астрономических и тригонометрических таблиц для расчёта положения звёзд, координат городов, затмений и календаря.',
    pattern: /зидж(?:-и\s+гурагани)?/gi,
  },
  {
    id: 'transoxiana',
    term: 'Мавераннахр (Трансоксиана)',
    eraTag: 'Средневековье · Центральная Азия',
    explanation:
      'Историческая область между реками Амударьёй (Оксом) и Сырдарьёй — сердце Согдианы, Самарканда и Бухары.',
    pattern: /(?:мавераннахр[а-яё]*|трансоксиан[а-яё]*)/gi,
  },
  {
    id: 'madrasa',
    term: 'Медресе',
    eraTag: 'Средневековье · Образование',
    explanation:
      'Высшее учебное и богословское заведение исламского мира, где помимо права и богословия преподавали математику, астрономию и медицину.',
    pattern: /медресе/gi,
  },
  {
    id: 'al_jabr',
    term: 'Аль-джабр',
    eraTag: 'ок. 820 г. · Багдад',
    explanation:
      'Буквально «восполнение» — операция переноса вычитаемого члена в противоположную часть уравнения со знаком плюс; дала название слову «алгебра».',
    pattern: /аль-джабр[а-яё]*/gi,
  },
  {
    id: 'faraid',
    term: 'Фараид',
    eraTag: 'Исламское право · Арифметика',
    explanation:
      'Сложная система законных долей при разделе наследства, для точного расчёта которых аль-Хорезми составил практические уравнения.',
    pattern: /фараид[а-яё]*/gi,
  },
  {
    id: 'nisba',
    term: 'Нисба',
    eraTag: 'Арабская ономастика',
    explanation:
      'Часть арабского имени, указывающая на место происхождения или род; у Мухаммада ибн Мусы нисба «аль-Хорезми» («из Хорезма») дала слово «алгоритм».',
    pattern: /нисб[аыуеой]*/gi,
  },
  {
    id: 'sogdian',
    term: 'Согдийцы',
    eraTag: 'IV–X вв. · Шёлковый путь',
    explanation:
      'Ираноязычный народ из долины Зарафшана (Самарканд), чьи купцы создали главную сеть караванной почты и торговых факторий до границ Китая.',
    pattern: /согдий[а-яё]+/gi,
  },
  {
    id: 'tordesillas',
    term: 'Тордесильясский договор',
    eraTag: '1494 г. · Испания и Португалия',
    explanation:
      'Соглашение о разделе сфер колониального влияния по атлантическому меридиану в 370 лигах к западу от островов Кабо-Верде.',
    pattern: /тордесильясск[а-яё]+/gi,
  },
  {
    id: 'antimeridian',
    term: 'Противомеридиан',
    eraTag: 'XVI в. · География',
    explanation:
      'Продолжение разделительной линии Тордесильяса на противоположном полушарии Земли (в Тихом океане), от которого зависела принадлежность Молукк.',
    pattern: /противомеридиан[а-яё]*/gi,
  },
  {
    id: 'league',
    term: 'Морская лига',
    eraTag: 'Эпоха Великих географических открытий',
    explanation:
      'Старинная единица расстояния на море (у иберийских штурманов XVI в. около 5,5–5,9 км), равная примерно 3–4 морским милям.',
    pattern: /лиг(?:а|и|у|ой|е|ами|ах)?/gi,
  },
  {
    id: 'caravel',
    term: 'Каравелла',
    eraTag: 'XV–XVI вв. · Кораблестроение',
    explanation:
      'Лёгкое высокобортное океанское судно с косыми или комбинированными парусами, позволявшими ходить под острым углом к встречному ветру.',
    pattern: /каравелл[а-яё]*/gi,
  },
  {
    id: 'trade_winds',
    term: 'Пассат',
    eraTag: 'Морская навигация',
    explanation:
      'Устойчивый тропический ветер, дующий от субтропиков к экватору; на нём парусники пересекали Атлантический и Тихий океаны.',
    pattern: /пассат[а-яё]*/gi,
  },
  {
    id: 'casa_padron',
    term: 'Падро́н Реаль и Каса-де-Контратасьон',
    eraTag: '1503–1508 гг. · Севилья',
    explanation:
      'Королевская Палата торговли в Севилье (Каса-де-Контратасьон) и её секретная государственная эталонная карта открытых земель — «Падрон Реаль».',
    pattern: /(?:каса-де-контратасьон|падро(?:н́|н)[а-яё]*(?:\s+реаль)?)/gi,
  },
  {
    id: 'piloto_mayor',
    term: 'Piloto Mayor',
    eraTag: 'XVI в. · Испанская навигация',
    explanation:
      'Главный штурман Каса-де-Контратасьон, экзаменовавший капитанов перед рейсом в Новый Свет и вносивший правки в Падрон Реаль.',
    pattern: /piloto\s+mayor/gi,
  },
  {
    id: 'loxodrome',
    term: 'Локсодрома',
    eraTag: '1569 г. · Картография',
    explanation:
      'Линия пути корабля, пересекающая все меридианы под постоянным курсовым углом компаса; в проекции Меркатора изображается прямой.',
    pattern: /локсодром[а-яё]*/gi,
  },
  {
    id: 'enigma_parts',
    term: 'Ротор и коммутатор «Энигмы»',
    eraTag: '1930–1940-е гг. · Криптография',
    explanation:
      'Вращающиеся диски с внутренней проводкой (роторы) и штекерная панель на передней стенке (коммутатор), менявшие шифр при каждом нажатии клавиши.',
    pattern: /(?:энигм[а-яё]*|ротор[а-яё]*|коммутатор[а-яё]*)/gi,
  },
  {
    id: 'zygalski_sheets',
    term: 'Перфолисты Зыгальского',
    eraTag: '1938–1939 гг. · Польское бюро шифров',
    explanation:
      'Набор из 26×26 листов плотной бумаги с прорезанными отверстиями; при их наложении сквозное просветление выдавало суточную позицию роторов.',
    pattern: /перфолист[а-яё]*/gi,
  },
  {
    id: 'crib',
    term: 'Криб (Crib)',
    eraTag: 'Блетчли-Парк · Криптоанализ',
    explanation:
      'Предполагаемый фрагмент открытого текста (например, «WETTER» или шаблонный заголовок сводки), помогающий сопоставить его с шифрограммой.',
    pattern: /криб[а-яё]*/gi,
  },
  {
    id: 'punched_tape',
    term: 'Перфолента и радиолампы',
    eraTag: '1943–1945 гг. · Машина «Колосс»',
    explanation:
      'Бумажная лента с пробитыми отверстиями, считывавшаяся фотодатчиками, и электровакуумные лампы-переключатели, ускорившие подсчёт совпадений в тысячи раз.',
    pattern: /(?:перфолент[а-яё]*|радиоламп[а-яё]*)/gi,
  },
];

export const DATE_MENTION_PATTERN =
  /((?:ок\.\s+)?(?:\d{1,4}(?:-х)?\s+(?:г\.|гг\.|года|году|годах|годов)(?:\s+(?:до\s+н\.э\.|н\.э\.))?|\d{1,4}\s+(?:до\s+н\.э\.|н\.э\.)|\d{4}-х|[IVX]{1,4}\s+(?:в\.|вв\.|века|веке|веков|век)(?:\s+(?:до\s+н\.э\.|н\.э\.))?))(?=$|[\s.,;:!?—–\-)"»])/g;

const WORD_CHAR_RE = /[А-Яа-яЁёA-Za-z0-9]/;

function isWordBoundary(text: string, start: number, end: number): boolean {
  const prev = start > 0 ? text[start - 1] : '';
  const next = end < text.length ? text[end] : '';
  if (prev && WORD_CHAR_RE.test(prev)) return false;
  if (next && WORD_CHAR_RE.test(next)) return false;
  return true;
}

export type AnnotatedSegment =
  | { kind: 'text'; value: string }
  | { kind: 'date'; value: string; start: number }
  | { kind: 'term'; value: string; entry: HistoricalGlossaryEntry; start: number };

interface RawCandidate {
  kind: 'date' | 'term';
  start: number;
  end: number;
  value: string;
  entry?: HistoricalGlossaryEntry;
}

export function segmentArchivalText(text: string): AnnotatedSegment[] {
  if (!text) return [];

  const candidates: RawCandidate[] = [];

  // 1. Collect date matches
  DATE_MENTION_PATTERN.lastIndex = 0;
  let dateMatch: RegExpExecArray | null;
  while ((dateMatch = DATE_MENTION_PATTERN.exec(text)) !== null) {
    const start = dateMatch.index;
    const value = dateMatch[1];
    candidates.push({
      kind: 'date',
      start,
      end: start + value.length,
      value,
    });
  }

  // 2. Collect historical glossary term matches with proper Cyrillic boundaries
  for (const entry of HISTORICAL_GLOSSARY) {
    const re = new RegExp(entry.pattern.source, entry.pattern.flags);
    let termMatch: RegExpExecArray | null;
    while ((termMatch = re.exec(text)) !== null) {
      const start = termMatch.index;
      const value = termMatch[0];
      const end = start + value.length;
      if (!isWordBoundary(text, start, end)) continue;
      candidates.push({
        kind: 'term',
        start,
        end,
        value,
        entry,
      });
    }
  }

  if (candidates.length === 0) {
    return [{ kind: 'text', value: text }];
  }

  // Sort by earliest start, prefer dates over terms on identical spans, then longest span
  candidates.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    if (a.kind !== b.kind) return a.kind === 'date' ? -1 : 1;
    return b.end - a.end;
  });

  // Deduplicate overlapping matches
  const accepted: RawCandidate[] = [];
  let cursorEnd = 0;
  for (const item of candidates) {
    if (item.start < cursorEnd) continue;
    accepted.push(item);
    cursorEnd = item.end;
  }

  const segments: AnnotatedSegment[] = [];
  let pos = 0;
  for (const item of accepted) {
    if (item.start > pos) {
      segments.push({ kind: 'text', value: text.slice(pos, item.start) });
    }
    if (item.kind === 'date') {
      segments.push({ kind: 'date', value: item.value, start: item.start });
    } else if (item.entry) {
      segments.push({
        kind: 'term',
        value: item.value,
        entry: item.entry,
        start: item.start,
      });
    }
    pos = item.end;
  }

  if (pos < text.length) {
    segments.push({ kind: 'text', value: text.slice(pos) });
  }

  return segments;
}
