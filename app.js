(() => {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const state = {
    lang: localStorage.getItem('qzodiac.lang') || 'zh',
    theme: localStorage.getItem('qzodiac.theme') || 'light',
    chart: null,
    prediction: null,
    engineReady: false,
    period: 'daily',
  };

  const cities = [
    { id: 'taichung', zh: '臺中，台灣', en: 'Taichung, Taiwan', lat: 24.1477, lon: 120.6736, tz: 8, tzid: 'Asia/Taipei' },
    { id: 'taipei', zh: '臺北，台灣', en: 'Taipei, Taiwan', lat: 25.0330, lon: 121.5654, tz: 8, tzid: 'Asia/Taipei' },
    { id: 'kaohsiung', zh: '高雄，台灣', en: 'Kaohsiung, Taiwan', lat: 22.6273, lon: 120.3014, tz: 8, tzid: 'Asia/Taipei' },
    { id: 'hong-kong', zh: '香港', en: 'Hong Kong', lat: 22.3193, lon: 114.1694, tz: 8, tzid: 'Asia/Hong_Kong' },
    { id: 'tokyo', zh: '東京，日本', en: 'Tokyo, Japan', lat: 35.6762, lon: 139.6503, tz: 9, tzid: 'Asia/Tokyo' },
    { id: 'sf', zh: '舊金山，美國', en: 'San Francisco, USA', lat: 37.7749, lon: -122.4194, tz: -8, tzid: 'America/Los_Angeles' },
    { id: 'la', zh: '洛杉磯，美國', en: 'Los Angeles, USA', lat: 34.0522, lon: -118.2437, tz: -8, tzid: 'America/Los_Angeles' },
    { id: 'nyc', zh: '紐約，美國', en: 'New York, USA', lat: 40.7128, lon: -74.0060, tz: -5, tzid: 'America/New_York' },
    { id: 'london', zh: '倫敦，英國', en: 'London, UK', lat: 51.5072, lon: -0.1276, tz: 0, tzid: 'Europe/London' },
    { id: 'paris', zh: '巴黎，法國', en: 'Paris, France', lat: 48.8566, lon: 2.3522, tz: 1, tzid: 'Europe/Paris' },
    { id: 'custom', zh: '自訂座標', en: 'Custom coordinates', lat: 24.1477, lon: 120.6736, tz: 8, tzid: null },
  ];

  const signs = [
    { key: 'aries', glyph: '♈', zh: '牡羊座', en: 'Aries', element: ['火象', 'Fire'], phrase: ['勇敢開創', 'bold beginnings'], keywords: [['直接', '行動', '獨立'], ['direct', 'active', 'independent']] },
    { key: 'taurus', glyph: '♉', zh: '金牛座', en: 'Taurus', element: ['土象', 'Earth'], phrase: ['穩定建構', 'steady creation'], keywords: [['穩定', '感官', '耐心'], ['grounded', 'sensual', 'patient']] },
    { key: 'gemini', glyph: '♊', zh: '雙子座', en: 'Gemini', element: ['風象', 'Air'], phrase: ['靈活連結', 'curious connections'], keywords: [['好奇', '溝通', '多面'], ['curious', 'verbal', 'versatile']] },
    { key: 'cancer', glyph: '♋', zh: '巨蟹座', en: 'Cancer', element: ['水象', 'Water'], phrase: ['溫柔守護', 'tender protection'], keywords: [['敏感', '照顧', '記憶'], ['sensitive', 'caring', 'nostalgic']] },
    { key: 'leo', glyph: '♌', zh: '獅子座', en: 'Leo', element: ['火象', 'Fire'], phrase: ['自信發光', 'radiant expression'], keywords: [['創造', '熱情', '尊嚴'], ['creative', 'warm', 'proud']] },
    { key: 'virgo', glyph: '♍', zh: '處女座', en: 'Virgo', element: ['土象', 'Earth'], phrase: ['精準改善', 'thoughtful refinement'], keywords: [['分析', '細節', '服務'], ['analytical', 'precise', 'helpful']] },
    { key: 'libra', glyph: '♎', zh: '天秤座', en: 'Libra', element: ['風象', 'Air'], phrase: ['尋找平衡', 'graceful balance'], keywords: [['關係', '美感', '公平'], ['relational', 'aesthetic', 'fair']] },
    { key: 'scorpio', glyph: '♏', zh: '天蠍座', en: 'Scorpio', element: ['水象', 'Water'], phrase: ['深入轉化', 'deep transformation'], keywords: [['深度', '忠誠', '洞察'], ['intense', 'loyal', 'perceptive']] },
    { key: 'sagittarius', glyph: '♐', zh: '射手座', en: 'Sagittarius', element: ['火象', 'Fire'], phrase: ['拓展視野', 'expansive truth'], keywords: [['自由', '信念', '探索'], ['free', 'optimistic', 'exploring']] },
    { key: 'capricorn', glyph: '♑', zh: '摩羯座', en: 'Capricorn', element: ['土象', 'Earth'], phrase: ['實現目標', 'lasting achievement'], keywords: [['責任', '策略', '耐力'], ['responsible', 'strategic', 'enduring']] },
    { key: 'aquarius', glyph: '♒', zh: '水瓶座', en: 'Aquarius', element: ['風象', 'Air'], phrase: ['重新定義', 'original thinking'], keywords: [['獨特', '理想', '未來'], ['original', 'idealistic', 'future-minded']] },
    { key: 'pisces', glyph: '♓', zh: '雙魚座', en: 'Pisces', element: ['水象', 'Water'], phrase: ['感受無形', 'intuitive imagination'], keywords: [['直覺', '想像', '同理'], ['intuitive', 'imaginative', 'empathetic']] },
  ];

  const planets = [
    { key: 'Sun', glyph: '☉', zh: '太陽', en: 'Sun' },
    { key: 'Moon', glyph: '☾', zh: '月亮', en: 'Moon' },
    { key: 'Mercury', glyph: '☿', zh: '水星', en: 'Mercury' },
    { key: 'Venus', glyph: '♀', zh: '金星', en: 'Venus' },
    { key: 'Mars', glyph: '♂', zh: '火星', en: 'Mars' },
    { key: 'Jupiter', glyph: '♃', zh: '木星', en: 'Jupiter' },
    { key: 'Saturn', glyph: '♄', zh: '土星', en: 'Saturn' },
    { key: 'Uranus', glyph: '♅', zh: '天王星', en: 'Uranus' },
    { key: 'Neptune', glyph: '♆', zh: '海王星', en: 'Neptune' },
    { key: 'Pluto', glyph: '♇', zh: '冥王星', en: 'Pluto' },
  ];

  const specialPointDefinitions = {
    Ascendant: { key: 'Ascendant', glyph: 'ASC', zh: '上升星座', en: 'Ascendant' },
    Descendant: { key: 'Descendant', glyph: 'DES', zh: '下降星座', en: 'Descendant' },
    Midheaven: { key: 'Midheaven', glyph: 'MC', zh: '天頂星座', en: 'Midheaven' },
    ImumCoeli: { key: 'ImumCoeli', glyph: 'IC', zh: '天底星座', en: 'Imum Coeli' },
    TrueNode: { key: 'TrueNode', glyph: '☊', zh: '北交點（真）', en: 'True North Node' },
    SouthNode: { key: 'SouthNode', glyph: '☋', zh: '南交點', en: 'South Node' },
    Fortune: { key: 'Fortune', glyph: '⊗', zh: '幸運點', en: 'Part of Fortune' },
    Vertex: { key: 'Vertex', glyph: 'Vx', zh: '宿命點', en: 'Vertex' },
  };

  const aspectTypes = [
    { key: 'conjunction', angle: 0, orb: 8, score: 78, glyph: '☌', color: '#a88263' },
    { key: 'sextile', angle: 60, orb: 5, score: 88, glyph: '⚹', color: '#739980' },
    { key: 'square', angle: 90, orb: 7, score: 43, glyph: '□', color: '#b87370' },
    { key: 'trine', angle: 120, orb: 7, score: 95, glyph: '△', color: '#6f8da8' },
    { key: 'opposition', angle: 180, orb: 8, score: 58, glyph: '☍', color: '#9b6e9d' },
  ];

  const birthTimeRanges = [
    { id: 'dawn', start: '00:00', end: '05:59' },
    { id: 'morning', start: '06:00', end: '11:59' },
    { id: 'afternoon', start: '12:00', end: '17:59' },
    { id: 'evening', start: '18:00', end: '23:59' },
  ];

  const translations = {
    zh: {
      navToday: '今日', navChart: '星盤', navPrediction: '推運', navMatch: '合盤', eyebrow: '你的天空，從這裡開始',
      heroTitle: '不是標籤。<br><em>是你的宇宙座標。</em>', heroBody: '以出生時間與地點，讀出太陽、月亮、上升與完整本命星盤。', createChart: '建立我的星盤',
      dailyReading: '正式行運', liveSky: '今日星象', dailyTab: '每日', weeklyTab: '每週', forYourSun: '依你的太陽星座', energy: '能量', love: '關係', focus: '專注',
      transitBasis: '依你的完整本命盤', realTransits: '真實行運交叉相位', activeTransits: '有效相位', exactTransits: '精確 ≤1°', challengingTransits: '張力相位', transitUnavailable: '請先建立本命星盤，才能計算個人行運。', transitNeedsTime: '出生時間未確認，完整個人行運無法推算；請使用確切時間或清楚標示的回推候選時間。', noMajorTransits: '這段期間沒有進入設定容許度的主要行運相位。', dailyTransitLead: '目前最接近精確的行運相位', weeklyTransitLead: '本週最接近精確的行運相位', transitMethod: '以當下星曆位置對本命星位計算；每週模式每 12 小時取樣並保留最小 orb。',
      quickSign: '快速星座判定', findSun: '找出太陽星座', birthday: '生日', yourSun: '你的太陽星座',
      natalKicker: 'NATAL CHART', chartTitle: '讀懂你出生那一刻的天空', chartDescription: '時間決定上升與宮位，地點決定地平線。資料越完整，星盤越準確。',
      birthData: '出生資料', requiredFields: '依你知道的出生資料計算', nameLabel: '名稱', dateLabel: '出生日期', timeLabel: '出生時間', cityLabel: '出生城市',
      timeModeLabel: '出生時間可信度', exactTime: '知道確切時間', approximateTime: '只知道大概時段', unknownTime: '完全不知道', rectifiedTime: '人工／事件回推時間', timeRangeLabel: '大概時段',
      rangeDawn: '凌晨（00:00–05:59）', rangeMorning: '上午（06:00–11:59）', rangeAfternoon: '下午（12:00–17:59）', rangeEvening: '晚上（18:00–23:59）',
      approximateTimeNotice: '系統將檢查整個時段；不採用單一上升、四軸或宮位。', unknownTimeNotice: '系統將檢查出生日期的一整天；不計算上升、四軸、宮位、幸運點與宿命點。',
      rectifiedTimeNotice: '將依選定候選時間建立完整可能星盤；所有宮位、四軸、落宮及相關解讀都會標示為回推。',
      rectificationTitle: '人工回推出生時間', rectificationBody: '輸入經人工或事件回推後選定的候選時間。所有依賴時間的結果都會永久標示為「回推可能」。', rectificationMethod: '回推方式', manualRectification: '人工判定', eventRectification: '人生事件回推', rectificationConfidence: '可信度', confidenceLow: '低', confidenceMedium: '中', confidenceHigh: '高', rectificationNote: '回推依據／備註', rectificationPlaceholder: '例如：以搬遷、婚姻、職涯轉折等事件交叉比對', rectificationConsent: '我了解這是一張完整的可能星盤，不是已確認出生證明。', rectificationConsentRequired: '請先確認你了解這是回推可能星盤。',
      latitude: '緯度', longitude: '經度', timezone: '時區（出生當時）', calculateChart: '計算我的星盤', privacyNote: '出生資料只儲存在你的瀏覽器中。',
      houseSystem: 'PLACIDUS · TROPICAL · TRUE NODE', uncertainSystem: 'TROPICAL · BIRTH TIME UNCERTAIN', save: '儲存', yourSky: 'YOUR SKY', engineLoading: '正在載入天文計算引擎…', engineReady: '本命計算核心已就緒 · Placidus · 約 1 角分精度', engineUnavailable: '計算引擎無法使用 · 未產生星盤',
      evidenceInsight: 'EVIDENCE-LINKED INSIGHT', personalityReading: '個人性格整合解讀', regenerate: '切換解讀角度', positions: 'CELESTIAL POSITIONS', planetTable: '完整星位表',
      tabOverview: '總覽', tabPositions: '星位', tabHouses: '宮位', tabAspects: '相位', tabAngles: '四軸與交點', professionalSummary: '專業盤勢摘要', houseTable: '十二宮、宮主星與 Almuten', aspectTable: '完整相位與容許度', angleTable: '四大尖軸與特殊交點',
      synastryKicker: 'SYNASTRY', matchTitle: '不是誰配誰，是彼此如何影響', matchDescription: '正式計算 A×B 交叉相位，以及 A 落 B 宮、B 落 A 宮。', compareCharts: '計算正式合盤', formalSynastry: 'FORMAL SYNASTRY', crossAspects: 'A × B 交叉相位', houseOverlays: '雙向落宮',
      predictionKicker: 'FORECASTING', predictionTitle: '把未來的星象變成可查證的時間點', predictionDescription: '精確行運、次限、太陽弧、日月返照與食相；每個結果都附方法、時間與容許度。', forecastSettings: 'FORECAST SETTINGS', forecastTarget: '預測目標', targetDate: '目標日期', transitWindow: '精確行運搜尋範圍', next7Days: '未來7天', next30Days: '未來30天', next90Days: '未來90天', returnLocation: '返照盤地點', predictionMethodNote: '次限採一日一年法；太陽弧以次限太陽弧度推進本命盤；日月返照求解精確回歸時刻。', calculateForecast: '計算專業推運', predictionReady: '選擇日期後開始計算。出生時間未知時不會產生完整推運。', exactTransitKicker: 'EXACT TRANSITS', exactTransitTitle: '精確行運事件', progressionKicker: 'SECONDARY PROGRESSIONS', progressionTitle: '次限推運', progressionAspects: '次限 × 本命相位', solarArcKicker: 'SOLAR ARC', solarArcTitle: '太陽弧推運', solarArcAspects: '太陽弧 × 本命相位', solarReturnKicker: 'SOLAR RETURN', solarReturnTitle: '太陽返照盤', lunarReturnKicker: 'LUNAR RETURNS', lunarReturnTitle: '月亮返照', eclipseKicker: 'ECLIPSES', eclipseTitle: '日食、月食與本命觸發', forecastComplete: '專業推運計算完成', forecastNeedsChart: '請先建立一張確切時間或回推候選時間的本命盤。', forecastCalculating: '正在求解精確成相時間…', noExactEvents: '搜尋期間沒有主要行星形成精確主要相位。', noEclipses: '此年度沒有搜尋到日月食事件。', transitPlanet: '行運星', natalPoint: '本命點', exactTime: '精確時間', motion: '運行', progressedPlanet: '次限星', directedPoint: '太陽弧點', position: '位置', returnPoint: '返照點', eclipseType: '食相', eclipseKind: '種類', natalTrigger: '本命觸發', method: '方法', ageLabel: '歲',
      sun: '太陽', moon: '月亮', rising: '上升', identity: '核心自我', emotions: '情緒需求', firstImpression: '外在風格', house: '宮',
      saved: '星盤已儲存在這個瀏覽器', calculated: 'Placidus 本命星盤計算完成', uncertainCalculated: '出生時間不確定版計算完成', enterValid: '請輸入完整且有效的出生資料', calculationFailed: '星盤無法計算，請檢查出生時間、時區與座標', ambiguousTime: '這個出生時間因夏令時間而出現兩次，請改用自訂 UTC 時差', nonexistentTime: '這個出生時間因夏令時間跳時而不存在',
      timeUnknownChart: '出生時間未知版星盤', timeApproximateChart: '出生時間範圍星盤', confirmed: '可確認', possible: '可能', unavailable: '無法確認', noHouse: '不計算宮位',
      unknownRisingBody: '上升星座與十二宮需要確切出生時間。', approximateRisingBody: '此時段可能出現的上升星座：', unknownInsight: '這份解讀只使用整個出生日期都能確認的行星與穩定相位。上升、宮位、四軸、幸運點與宿命點已停用，不會用中午星盤冒充完整結果。',
      approximateInsight: '這份解讀只保留所選時段內都成立的星位與相位。可能改變的月亮與上升會列出範圍，不會強行選定唯一答案。',
      uncertainEngineReady: '時間不確定模式已完成 · 宮位與四軸已停用', timeRangeResult: '計算範圍', stableAspectsOnly: '只保留整個範圍皆成立的相位',
      rectifiedBadge: '回推可能', confirmedBadge: '已確認', applying: '入相', separating: '出相', stationary: '近停滯', noAspects: '此設定下沒有進入容許度的相位。', housesUnavailable: '出生時間不足，十二宮、四軸、幸運點與宿命點無法推算。',
      emotional: '情緒共鳴', communication: '溝通節奏', attraction: '吸引力', stability: '長期穩定',
      matchHigh: '自然共鳴，也能保留彼此空間', matchMid: '有吸引力，也需要練習翻譯彼此', matchLow: '差異很明顯，關係需要成熟協商',
      matchSummaryHigh: '你們的核心節奏容易互相理解。關係越誠實，彼此越能成為對方的推進力量。',
      matchSummaryMid: '你們之間既有火花也有誤讀空間。把感受說清楚，比期待對方自動理解更有效。',
      matchSummaryLow: '這不是「不適合」，而是相處成本較高。清楚界線、具體承諾與不逃避衝突，是關係能否長久的關鍵。',
    },
    en: {
      navToday: 'Today', navChart: 'Chart', navPrediction: 'Forecast', navMatch: 'Synastry', eyebrow: 'Your sky begins here',
      heroTitle: 'Not a label.<br><em>Your coordinates in the cosmos.</em>', heroBody: 'Use your birth time and place to reveal your Sun, Moon, Rising sign, and full natal chart.', createChart: 'Create my chart',
      dailyReading: 'FORMAL TRANSITS', liveSky: 'Today’s sky', dailyTab: 'Daily', weeklyTab: 'Weekly', forYourSun: 'For your Sun sign', energy: 'Energy', love: 'Connection', focus: 'Focus',
      transitBasis: 'Calculated against your full natal chart', realTransits: 'Real transit cross-aspects', activeTransits: 'Active aspects', exactTransits: 'Exact ≤1°', challengingTransits: 'Challenging', transitUnavailable: 'Create a natal chart before calculating personal transits.', transitNeedsTime: 'Birth time is unconfirmed, so a complete personal transit analysis cannot be calculated. Use an exact time or an explicitly labelled rectified candidate.', noMajorTransits: 'No major transit falls within the configured orb limits for this period.', dailyTransitLead: 'Closest active transit right now', weeklyTransitLead: 'Closest transit this week', transitMethod: 'Current ephemeris positions are compared with natal positions; weekly mode samples every 12 hours and retains the smallest orb.',
      quickSign: 'Quick sign finder', findSun: 'Find your Sun sign', birthday: 'Birthday', yourSun: 'Your Sun sign',
      natalKicker: 'NATAL CHART', chartTitle: 'Read the sky at the moment you arrived', chartDescription: 'Time determines the Ascendant and houses; place determines the horizon. Complete data creates a more accurate chart.',
      birthData: 'Birth details', requiredFields: 'Calculated from the birth details you know', nameLabel: 'Name', dateLabel: 'Birth date', timeLabel: 'Birth time', cityLabel: 'Birth city',
      timeModeLabel: 'Birth-time certainty', exactTime: 'Exact time known', approximateTime: 'Approximate time only', unknownTime: 'Time completely unknown', rectifiedTime: 'Rectified candidate time', timeRangeLabel: 'Approximate range',
      rangeDawn: 'Dawn (00:00–05:59)', rangeMorning: 'Morning (06:00–11:59)', rangeAfternoon: 'Afternoon (12:00–17:59)', rangeEvening: 'Evening (18:00–23:59)',
      approximateTimeNotice: 'The entire range will be checked; no single Rising sign, angle, or house will be assumed.', unknownTimeNotice: 'The entire birth date will be checked; Rising, angles, houses, Fortune, and Vertex will not be calculated.',
      rectifiedTimeNotice: 'A complete possible chart will be created from the selected candidate time. Every house, angle, house placement, and dependent interpretation will be marked as rectified.',
      rectificationTitle: 'Rectified birth time', rectificationBody: 'Enter a candidate time selected through manual or event-based rectification. All time-dependent results retain a permanent “rectified possibility” label.', rectificationMethod: 'Method', manualRectification: 'Manual judgment', eventRectification: 'Life-event rectification', rectificationConfidence: 'Confidence', confidenceLow: 'Low', confidenceMedium: 'Medium', confidenceHigh: 'High', rectificationNote: 'Evidence / notes', rectificationPlaceholder: 'For example: relocation, marriage, career milestones, or other dated events', rectificationConsent: 'I understand this is a complete possible chart, not a confirmed birth record.', rectificationConsentRequired: 'Confirm that you understand this is a rectified possible chart.',
      latitude: 'Latitude', longitude: 'Longitude', timezone: 'Time zone at birth', calculateChart: 'Calculate my chart', privacyNote: 'Your birth data stays in this browser.',
      houseSystem: 'PLACIDUS · TROPICAL · TRUE NODE', uncertainSystem: 'TROPICAL · BIRTH TIME UNCERTAIN', save: 'Save', yourSky: 'YOUR SKY', engineLoading: 'Loading astronomical engine…', engineReady: 'Natal calculation core ready · Placidus · ±1 arcminute', engineUnavailable: 'Calculation engine unavailable · no chart generated',
      evidenceInsight: 'EVIDENCE-LINKED INSIGHT', personalityReading: 'Integrated personality reading', regenerate: 'Change reading angle', positions: 'CELESTIAL POSITIONS', planetTable: 'Complete positions',
      tabOverview: 'Overview', tabPositions: 'Positions', tabHouses: 'Houses', tabAspects: 'Aspects', tabAngles: 'Angles & points', professionalSummary: 'Professional chart summary', houseTable: 'Twelve houses, rulers & Almuten', aspectTable: 'Complete aspects and orbs', angleTable: 'Angles and calculated points',
      synastryKicker: 'SYNASTRY', matchTitle: 'Not who matches whom—how you affect each other', matchDescription: 'Calculate formal A×B cross-aspects plus A-in-B and B-in-A house overlays.', compareCharts: 'Calculate formal synastry', formalSynastry: 'FORMAL SYNASTRY', crossAspects: 'A × B cross-aspects', houseOverlays: 'Reciprocal house overlays',
      predictionKicker: 'FORECASTING', predictionTitle: 'Turn future astrology into verifiable timestamps', predictionDescription: 'Exact transits, secondary progressions, solar arcs, solar/lunar returns, and eclipses—with method, time, and orb attached.', forecastSettings: 'FORECAST SETTINGS', forecastTarget: 'Forecast target', targetDate: 'Target date', transitWindow: 'Exact transit search window', next7Days: 'Next 7 days', next30Days: 'Next 30 days', next90Days: 'Next 90 days', returnLocation: 'Return-chart location', predictionMethodNote: 'Secondary progressions use day-for-a-year; solar arcs direct the natal chart by the progressed Sun arc; solar and lunar returns resolve exact return instants.', calculateForecast: 'Calculate professional forecast', predictionReady: 'Choose a date to begin. A complete forecast is not generated when birth time is unknown.', exactTransitKicker: 'EXACT TRANSITS', exactTransitTitle: 'Exact transit events', progressionKicker: 'SECONDARY PROGRESSIONS', progressionTitle: 'Secondary progressions', progressionAspects: 'Progressed × natal aspects', solarArcKicker: 'SOLAR ARC', solarArcTitle: 'Solar arc directions', solarArcAspects: 'Solar arc × natal aspects', solarReturnKicker: 'SOLAR RETURN', solarReturnTitle: 'Solar return chart', lunarReturnKicker: 'LUNAR RETURNS', lunarReturnTitle: 'Lunar returns', eclipseKicker: 'ECLIPSES', eclipseTitle: 'Solar/lunar eclipses and natal triggers', forecastComplete: 'Professional forecast calculated', forecastNeedsChart: 'Create a natal chart with an exact or explicitly rectified candidate time first.', forecastCalculating: 'Resolving exact aspect times…', noExactEvents: 'No major planet forms an exact major aspect during this search interval.', noEclipses: 'No eclipse event was found for this year.', transitPlanet: 'Transit', natalPoint: 'Natal point', exactTime: 'Exact time', motion: 'Motion', progressedPlanet: 'Progressed', directedPoint: 'Solar arc point', position: 'Position', returnPoint: 'Return point', eclipseType: 'Eclipse', eclipseKind: 'Kind', natalTrigger: 'Natal trigger', method: 'Method', ageLabel: 'yrs',
      sun: 'Sun', moon: 'Moon', rising: 'Rising', identity: 'Core identity', emotions: 'Emotional needs', firstImpression: 'Outer style', house: 'House',
      saved: 'Chart saved in this browser', calculated: 'Placidus natal chart calculated', uncertainCalculated: 'Birth-time uncertainty calculation complete', enterValid: 'Enter complete and valid birth details', calculationFailed: 'The chart could not be calculated. Check the birth time, time zone, and coordinates.', ambiguousTime: 'This birth time occurred twice because of daylight saving time. Use a custom UTC offset.', nonexistentTime: 'This local birth time did not exist because the clocks skipped forward.',
      timeUnknownChart: 'Birth-time unknown chart', timeApproximateChart: 'Approximate birth-time chart', confirmed: 'confirmed', possible: 'possible', unavailable: 'unavailable', noHouse: 'houses disabled',
      unknownRisingBody: 'The Rising sign and twelve houses require an exact birth time.', approximateRisingBody: 'Possible Rising signs in this range:', unknownInsight: 'This reading uses only planets and stable aspects that remain valid throughout the birth date. Rising, houses, angles, Fortune, and Vertex are disabled; a noon chart is never presented as a complete result.',
      approximateInsight: 'This reading retains only placements and aspects that remain valid throughout the selected range. Possible Moon and Rising changes are shown as ranges instead of forcing one answer.',
      uncertainEngineReady: 'Time-uncertainty calculation complete · houses and angles disabled', timeRangeResult: 'Calculated range', stableAspectsOnly: 'Only aspects stable across the full range are retained',
      rectifiedBadge: 'rectified possibility', confirmedBadge: 'confirmed', applying: 'applying', separating: 'separating', stationary: 'near stationary', noAspects: 'No aspects fall within the selected orb limits.', housesUnavailable: 'Birth-time evidence is insufficient; houses, angles, Fortune, and Vertex cannot be calculated.',
      emotional: 'Emotional flow', communication: 'Communication', attraction: 'Attraction', stability: 'Long-term stability',
      matchHigh: 'Natural resonance with room to breathe', matchMid: 'Real chemistry that needs translation', matchLow: 'Strong differences that call for mature negotiation',
      matchSummaryHigh: 'Your core rhythms are easy to recognize in each other. The more honest this bond becomes, the more you can help each other move forward.',
      matchSummaryMid: 'There is both spark and room for misunderstanding. Saying what you feel works better than expecting the other person to simply know.',
      matchSummaryLow: 'This does not mean “incompatible.” It means the relationship has a higher operating cost. Clear boundaries, specific commitments, and honest conflict are essential.',
    }
  };

  const insightTemplates = {
    zh: [
      ({ sun, moon, rising }) => `你的${sun.zh}太陽讓你以「${sun.phrase[0]}」建立核心方向；${moon.zh}月亮則顯示，真正讓你安心的，是能夠${moon.phrase[0]}的情緒空間。外界最先看見的${rising.zh}上升，讓你呈現出${rising.keywords[0][0]}而有辨識度的一面。你不是三種矛盾的人格，而是會依情境切換不同層次的同一個人。`,
      ({ sun, moon, rising }) => `你想成為的自己帶著${sun.zh}的${sun.keywords[0][0]}，內在需求卻用${moon.zh}的方式運作；因此，當外在的${rising.zh}形象過度忙著回應世界時，你容易忘記內心真正需要什麼。你的成長不是壓掉其中一面，而是讓三者有清楚分工。`,
    ],
    en: [
      ({ sun, moon, rising }) => `Your ${sun.en} Sun builds direction through ${sun.phrase[1]}. Your ${moon.en} Moon shows that safety comes from emotional space that supports ${moon.phrase[1]}. The world first meets your ${rising.en} Rising—an outer style that feels distinctly ${rising.keywords[1][0]}. These are not competing personalities, but different layers of one person.`,
      ({ sun, moon, rising }) => `The self you are becoming carries the ${sun.keywords[1][0]} quality of ${sun.en}, while your inner needs speak in the language of ${moon.en}. When your ${rising.en} presentation becomes too busy responding to the world, you may overlook what restores you. Growth means giving all three parts a clear role.`,
    ]
  };

  function t(key) { return translations[state.lang][key] ?? key; }
  function langIndex() { return state.lang === 'zh' ? 0 : 1; }
  function normalize(value) { return ((value % 360) + 360) % 360; }
  function signedAngle(value) { const n = normalize(value); return n > 180 ? n - 360 : n; }
  function degToRad(value) { return value * Math.PI / 180; }
  function radToDeg(value) { return value * 180 / Math.PI; }
  function signFromLongitude(lon) { return signs[Math.floor(normalize(lon) / 30)]; }
  function signDegree(lon) { return normalize(lon) % 30; }
  function formatDegree(lon) {
    const parts = window.qZodiacNatalCore
      ? window.qZodiacNatalCore.astrodoorDisplayParts(lon)
      : { degree: Math.floor(signDegree(lon)), minute: Math.floor((signDegree(lon) % 1) * 60) };
    return `${parts.degree}° ${String(parts.minute).padStart(2, '0')}′`;
  }
  function signLabel(sign) { return state.lang === 'zh' ? `${sign.zh} ${sign.en}` : `${sign.en} · ${sign.zh}`; }
  function seedFromString(value) { return [...String(value)].reduce((acc, char) => ((acc * 31) + char.charCodeAt(0)) >>> 0, 2166136261); }

  function calculateChart(input) {
    if (!window.Astronomy || !window.qZodiacNatalCore || !window.qZodiacProfessionalCore) {
      const error = new Error('The natal calculation engine is unavailable.');
      error.code = 'ENGINE_UNAVAILABLE';
      throw error;
    }
    const calculated = input.timeMode && !['exact', 'rectified'].includes(input.timeMode)
      ? window.qZodiacNatalCore.calculateUncertain(input, window.Astronomy)
      : window.qZodiacNatalCore.calculate(input, window.Astronomy);
    const points = calculated.points.map(point => ({ ...planets.find(definition => definition.key === point.key), ...point }));
    const specialPoints = calculated.specialPoints.map(point => ({ ...specialPointDefinitions[point.key], ...point }));
    const allPoints = [...points, ...specialPoints];
    const aspects = calculated.aspects.map(aspect => ({
      ...aspectTypes.find(type => type.key === aspect.key),
      ...aspect,
      a: allPoints.find(point => point.key === aspect.a.key),
      b: allPoints.find(point => point.key === aspect.b.key),
    }));
    return window.qZodiacProfessionalCore.enrichChart({ ...calculated, input, points, specialPoints, aspects });
  }

  function sunSignFromDate(dateText) {
    if (window.Astronomy && /^\d{4}-\d{2}-\d{2}$/.test(dateText || '')) {
      const longitude = window.Astronomy.SunPosition(new Date(`${dateText}T12:00:00Z`)).elon;
      return signFromLongitude(longitude);
    }
    const [, month, day] = dateText.split('-').map(Number);
    const md = month * 100 + day;
    const ranges = [
      [321, 419, 0], [420, 520, 1], [521, 620, 2], [621, 722, 3], [723, 822, 4], [823, 922, 5],
      [923, 1022, 6], [1023, 1121, 7], [1122, 1221, 8], [1222, 1231, 9], [101, 119, 9], [120, 218, 10], [219, 320, 11]
    ];
    return signs[ranges.find(([start, end]) => md >= start && md <= end)?.[2] ?? 0];
  }

  function applyLanguage() {
    document.documentElement.lang = state.lang === 'zh' ? 'zh-Hant' : 'en';
    $$('[data-i18n]').forEach(element => {
      const value = t(element.dataset.i18n);
      if (element.dataset.i18n === 'heroTitle') element.innerHTML = value;
      else element.textContent = value;
    });
    $$('[data-i18n-placeholder]').forEach(element => { element.placeholder = t(element.dataset.i18nPlaceholder); });
    $$('.lang-option').forEach((element, index) => element.classList.toggle('active', (state.lang === 'zh' ? 0 : 1) === index));
    populateCities();
    populateBirthTimeControls();
    renderDaily();
    if (state.chart) renderChartResults(state.chart);
    if (state.prediction) renderPredictionData(state.prediction);
    renderMatch(state.lastMatch || null);
  }

  function populateCities() {
    const ids = ['birthCity', 'personACity', 'personBCity', 'returnCity'];
    ids.forEach(id => {
      const select = $(`#${id}`);
      if (!select) return;
      const selected = select.value || (id === 'personBCity' ? 'taipei' : (id === 'returnCity' ? 'taipei' : 'taichung'));
      select.innerHTML = cities.map(city => `<option value="${city.id}">${state.lang === 'zh' ? city.zh : city.en}</option>`).join('');
      select.value = cities.some(city => city.id === selected) ? selected : 'taichung';
    });
  }

  function populateTimezones() {
    const select = $('#birthTimezone');
    select.innerHTML = Array.from({ length: 27 }, (_, index) => index - 12).map(value => `<option value="${value}"${value === 8 ? ' selected' : ''}>UTC${value >= 0 ? '+' : ''}${value}:00</option>`).join('');
  }

  function populateBirthTimeControls() {
    const modeSelect = $('#birthTimeMode');
    const rangeSelect = $('#birthTimeRange');
    if (!modeSelect || !rangeSelect) return;
    const selectedMode = modeSelect.value || 'exact';
    const selectedRange = rangeSelect.value || 'morning';
    modeSelect.innerHTML = [
      ['exact', t('exactTime')], ['approximate', t('approximateTime')], ['unknown', t('unknownTime')], ['rectified', t('rectifiedTime')],
    ].map(([value, label]) => `<option value="${value}">${label}</option>`).join('');
    rangeSelect.innerHTML = birthTimeRanges.map(range => `<option value="${range.id}">${t(`range${range.id[0].toUpperCase()}${range.id.slice(1)}`)}</option>`).join('');
    modeSelect.value = ['exact', 'approximate', 'unknown', 'rectified'].includes(selectedMode) ? selectedMode : 'exact';
    rangeSelect.value = birthTimeRanges.some(range => range.id === selectedRange) ? selectedRange : 'morning';
    updateBirthTimeModeUI();
  }

  function updateBirthTimeModeUI() {
    const mode = $('#birthTimeMode')?.value || 'exact';
    const timeField = $('#birthTimeField');
    const rangeField = $('#birthTimeRangeField');
    const notice = $('#birthTimeNotice');
    const exactLike = ['exact', 'rectified'].includes(mode);
    if (timeField) timeField.hidden = !exactLike;
    if ($('#birthTime')) $('#birthTime').disabled = !exactLike;
    if (rangeField) rangeField.hidden = mode !== 'approximate';
    if ($('#rectificationFields')) $('#rectificationFields').hidden = mode !== 'rectified';
    if (notice) {
      notice.hidden = mode === 'exact';
      notice.textContent = mode === 'unknown' ? t('unknownTimeNotice') : mode === 'rectified' ? t('rectifiedTimeNotice') : t('approximateTimeNotice');
    }
  }

  function localDateTimeAt(instant, input) {
    if (input.timezoneId) {
      const formatter = new Intl.DateTimeFormat('en-CA', {
        timeZone: input.timezoneId, year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
      });
      const parts = Object.fromEntries(formatter.formatToParts(instant).filter(part => part.type !== 'literal').map(part => [part.type, part.value]));
      return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
    }
    const shifted = new Date(instant.getTime() + Number(input.timezone || 0) * 3600000);
    return { date: shifted.toISOString().slice(0, 10), time: shifted.toISOString().slice(11, 16) };
  }

  function transitChartAt(instant, natalChart, locationInput = null) {
    const input = locationInput ? { ...natalChart.input, ...locationInput } : natalChart.input;
    const local = localDateTimeAt(instant, input);
    return calculateChart({
      name: 'Transit', date: local.date, time: local.time, timeMode: 'exact',
      lat: input.lat, lon: input.lon, timezone: input.timezone, timezoneId: input.timezoneId,
      city: input.city,
    });
  }

  function transitPhase(hit) {
    const speed = Number(hit.a.speed || 0);
    if (Math.abs(speed) < 0.01) return 'stationary';
    const signedSeparation = signedAngle(hit.b.longitude - hit.a.longitude);
    const signedOrb = Math.abs(signedSeparation) - hit.angle;
    const orbVelocity = Math.sign(signedSeparation || 1) * -speed;
    return signedOrb * orbVelocity < 0 ? 'applying' : 'separating';
  }

  function transitHitsAt(instant, natalChart) {
    const transit = transitChartAt(instant, natalChart);
    const natalTargets = new Set(['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto', 'Ascendant', 'Midheaven', 'TrueNode']);
    return window.qZodiacProfessionalCore.synastry(transit, natalChart).aspects
      .filter(hit => planets.some(planet => planet.key === hit.a.key) && natalTargets.has(hit.b.key))
      .map(hit => ({ ...hit, phase: transitPhase(hit), exactAt: instant }));
  }

  function collectTransitPeriod(natalChart, start, weekly) {
    if (!weekly) return transitHitsAt(start, natalChart);
    const closest = new Map();
    for (let step = 0; step <= 14; step += 1) {
      const instant = new Date(start.getTime() + step * 12 * 3600000);
      transitHitsAt(instant, natalChart).forEach(hit => {
        const key = `${hit.a.key}|${hit.b.key}|${hit.key}`;
        if (!closest.has(key) || hit.actualOrb < closest.get(key).actualOrb) closest.set(key, hit);
      });
    }
    return [...closest.values()].sort((a, b) => a.actualOrb - b.actualOrb);
  }

  function formatTransitHit(hit) {
    return `${state.lang === 'zh' ? '行運' : 'Transit'} ${bodyName(hit.a)} ${aspectName(hit)} ${state.lang === 'zh' ? '本命' : 'Natal'} ${bodyName(hit.b)}`;
  }

  function renderDaily() {
    const now = new Date();
    const weekly = state.period === 'weekly';
    const weekEnd = new Date(now.getTime() + 7 * 86400000);
    $('#dailyDate').textContent = weekly
      ? `${now.toLocaleDateString(state.lang === 'zh' ? 'zh-TW' : 'en-US', { month: 'short', day: '2-digit' })} — ${weekEnd.toLocaleDateString(state.lang === 'zh' ? 'zh-TW' : 'en-US', { month: 'short', day: '2-digit' })}`.toUpperCase()
      : now.toLocaleDateString(state.lang === 'zh' ? 'zh-TW' : 'en-US', { month: 'short', day: '2-digit' }).toUpperCase();
    $('#dailySignGlyph').textContent = '☉';
    $('#dailySignName').textContent = t('realTransits');
    $$('[data-period]').forEach(button => button.classList.toggle('active', button.dataset.period === state.period));
    if (!state.chart || !state.engineReady) {
      $('#dailyMessage').textContent = t('transitUnavailable');
      $('#transitList').innerHTML = '';
      ['energyScore', 'loveScore', 'focusScore'].forEach(id => $(`#${id}`).textContent = '—');
      return;
    }
    if (state.chart.timeKnown === false) {
      $('#dailyMessage').textContent = t('transitNeedsTime');
      $('#transitList').innerHTML = '';
      ['energyScore', 'loveScore', 'focusScore'].forEach(id => $(`#${id}`).textContent = '—');
      return;
    }
    try {
      const hits = collectTransitPeriod(state.chart, now, weekly);
      const top = hits.slice(0, 5);
      $('#dailyMessage').textContent = top.length ? `${t(weekly ? 'weeklyTransitLead' : 'dailyTransitLead')}：${formatTransitHit(top[0])}｜orb ${top[0].actualOrb.toFixed(2)}°｜${t(top[0].phase)}` : t('noMajorTransits');
      $('#transitList').innerHTML = top.map(hit => {
        const exactLocal = localDateTimeAt(hit.exactAt, state.chart.input);
        return `<div class="transit-hit"><strong>${formatTransitHit(hit)}</strong><span>orb ${hit.actualOrb.toFixed(2)}° · ${t(hit.phase)} ${state.chart.timeMode === 'rectified' ? provenanceBadge(true, true) : ''}</span>${weekly ? `<span class="transit-time">${exactLocal.date} ${exactLocal.time} · ${state.chart.input.timezoneId || `UTC${Number(state.chart.input.timezone) >= 0 ? '+' : ''}${state.chart.input.timezone}`}</span>` : ''}</div>`;
      }).join('');
      $('#energyScore').textContent = hits.length;
      $('#loveScore').textContent = hits.filter(hit => hit.actualOrb <= 1).length;
      $('#focusScore').textContent = hits.filter(hit => hit.nature === 'challenging').length;
      $('#transitList').setAttribute('title', t('transitMethod'));
    } catch (error) {
      console.error(error);
      $('#dailyMessage').textContent = calculationFailureMessage(error);
      $('#transitList').innerHTML = '';
    }
  }

  function renderQuickSign() {
    const date = $('#quickBirthday').value;
    if (!date) return;
    const sign = sunSignFromDate(date);
    $('#quickResult').innerHTML = `<span class="quick-glyph">${sign.glyph}</span><span><small>${t('yourSun')}</small><strong>${signLabel(sign)}</strong></span>`;
  }

  function svgElement(tag, attrs = {}, text = '') {
    const element = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs).forEach(([key, value]) => element.setAttribute(key, value));
    if (text) element.textContent = text;
    return element;
  }

  function polar(radius, angle, cx = 300, cy = 300) {
    const rad = degToRad(angle - 90);
    return { x: cx + radius * Math.cos(rad), y: cy + radius * Math.sin(rad) };
  }

  function angleForLongitude(longitude, ascendant) { return normalize(270 - normalize(longitude - ascendant)); }

  function ringSegment(rOuter, rInner, startAngle, endAngle) {
    const a = polar(rOuter, startAngle), b = polar(rOuter, endAngle), c = polar(rInner, endAngle), d = polar(rInner, startAngle);
    const large = Math.abs(endAngle - startAngle) > 180 ? 1 : 0;
    return `M ${a.x} ${a.y} A ${rOuter} ${rOuter} 0 ${large} 1 ${b.x} ${b.y} L ${c.x} ${c.y} A ${rInner} ${rInner} 0 ${large} 0 ${d.x} ${d.y} Z`;
  }

  function drawChart(chart) {
    const svg = $('#natalChart');
    svg.replaceChildren();
    const styles = getComputedStyle(document.body);
    const ink = styles.getPropertyValue('--ink').trim();
    const line = styles.getPropertyValue('--line').trim();
    const violet = styles.getPropertyValue('--violet').trim();
    const panel = styles.getPropertyValue('--panel-strong').trim();
    const orientation = chart.timeKnown === false ? 0 : chart.asc;

    svg.append(svgElement('circle', { cx: 300, cy: 300, r: 276, fill: panel, stroke: line, 'stroke-width': 1 }));

    signs.forEach((sign, index) => {
      const start = angleForLongitude(index * 30, orientation);
      svg.append(svgElement('path', {
        d: ringSegment(272, 226, start - 30, start),
        fill: index % 2 ? 'rgba(109,94,168,.055)' : 'transparent',
        stroke: line,
        'stroke-width': .7,
      }));
      const label = polar(249, angleForLongitude(index * 30 + 15, orientation));
      svg.append(svgElement('text', { x: label.x, y: label.y + 7, 'text-anchor': 'middle', fill: violet, 'font-size': 23, 'font-family': 'Georgia, serif' }, sign.glyph));
    });

    if (chart.timeKnown !== false) {
      for (let house = 0; house < 12; house += 1) {
        const angle = angleForLongitude(chart.houses[house], orientation);
        const inner = polar(80, angle), outer = polar(225, angle);
        svg.append(svgElement('line', { x1: inner.x, y1: inner.y, x2: outer.x, y2: outer.y, stroke: house % 3 === 0 ? violet : line, 'stroke-width': house % 3 === 0 ? 1.5 : 1 }));
        const span = normalize(chart.houses[(house + 1) % 12] - chart.houses[house]);
        const midpoint = normalize(chart.houses[house] + span / 2);
        const num = polar(211, angleForLongitude(midpoint, orientation));
        svg.append(svgElement('text', { x: num.x, y: num.y + 3, 'text-anchor': 'middle', fill: ink, opacity: .5, 'font-size': 9, 'font-family': 'DM Sans, sans-serif' }, String(house + 1)));
      }
    }

    chart.aspects.slice(0, 16).forEach(aspect => {
      const a = polar(78, angleForLongitude(aspect.a.longitude, orientation));
      const b = polar(78, angleForLongitude(aspect.b.longitude, orientation));
      svg.append(svgElement('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: aspect.color, 'stroke-width': aspect.actualOrb < 2 ? 1.4 : .8, opacity: aspect.key === 'square' || aspect.key === 'opposition' ? .48 : .35 }));
    });

    svg.append(svgElement('circle', { cx: 300, cy: 300, r: 78, fill: 'none', stroke: line, 'stroke-width': 1 }));

    const usedAngles = [];
    chart.points.forEach((planet, index) => {
      let angle = angleForLongitude(planet.longitude, orientation);
      for (let guard = 0; guard < 8 && usedAngles.some(item => Math.abs(signedAngle(item - angle)) < 5); guard += 1) angle += index % 2 ? 4.8 : -4.8;
      usedAngles.push(angle);
      const point = polar(171, angle);
      const tickIn = polar(186, angleForLongitude(planet.longitude, orientation));
      const tickOut = polar(220, angleForLongitude(planet.longitude, orientation));
      svg.append(svgElement('line', { x1: tickIn.x, y1: tickIn.y, x2: tickOut.x, y2: tickOut.y, stroke: violet, 'stroke-width': 1, opacity: .55 }));
      svg.append(svgElement('circle', { cx: point.x, cy: point.y, r: 16, fill: panel, stroke: line, 'stroke-width': 1 }));
      svg.append(svgElement('text', { x: point.x, y: point.y + 6, 'text-anchor': 'middle', fill: index < 2 ? violet : ink, 'font-size': index < 2 ? 22 : 17, 'font-family': 'Georgia, serif' }, planet.glyph));
    });

    if (chart.timeKnown !== false) {
      const ascPoint = polar(282, 270);
      svg.append(svgElement('text', { x: ascPoint.x + 12, y: ascPoint.y - 8, fill: violet, 'font-size': 9, 'font-weight': 700 }, 'ASC'));
      const mcPoint = polar(282, angleForLongitude(chart.mc, orientation));
      svg.append(svgElement('text', { x: mcPoint.x, y: mcPoint.y, fill: violet, 'font-size': 9, 'font-weight': 700, 'text-anchor': 'middle' }, 'MC'));
    }
  }

  function possibleSignLabels(point) {
    return (point.possibleSignIndices || [Math.floor(normalize(point.longitude) / 30)])
      .map(index => signLabel(signs[index]));
  }

  function uncertainDegreeRange(point) {
    const start = formatDegree(point.longitudeMin ?? point.longitude);
    const end = formatDegree(point.longitudeMax ?? point.longitude);
    return start === end ? start : `${start}–${end}`;
  }

  function bodyName(point) {
    const definition = planets.find(item => item.key === point.key) || specialPointDefinitions[point.key] || point;
    return state.lang === 'zh' ? (definition.zh || definition.key) : (definition.en || definition.key);
  }

  function bodyGlyph(point) {
    return planets.find(item => item.key === point.key)?.glyph || specialPointDefinitions[point.key]?.glyph || point.glyph || '•';
  }

  function planetName(key) {
    const definition = planets.find(item => item.key === key);
    return definition ? (state.lang === 'zh' ? definition.zh : definition.en) : key;
  }

  function dignityLabel(values) {
    if (!values?.length) return '—';
    const labels = {
      domicile: ['入廟', 'domicile'], exaltation: ['擢升', 'exaltation'],
      detriment: ['失勢', 'detriment'], fall: ['落陷', 'fall'],
    };
    return values.map(value => labels[value]?.[langIndex()] || value).join(' · ');
  }

  function provenanceBadge(rectified, dependent = true) {
    const useRectified = rectified && dependent;
    return `<span class="provenance-badge${useRectified ? ' rectified' : ''}">${t(useRectified ? 'rectifiedBadge' : 'confirmedBadge')}</span>`;
  }

  function aspectName(aspect) {
    const type = window.qZodiacProfessionalCore.ASPECT_TYPES.find(item => item.key === aspect.key);
    return type ? `${type.glyph} ${state.lang === 'zh' ? type.zh : type.en}` : aspect.key;
  }

  function renderProfessionalPanels(chart) {
    const rectified = chart.timeMode === 'rectified';
    const positions = chart.professional?.positions || [];
    const positionRows = positions.map(point => {
      const sign = signFromLongitude(point.longitude);
      const motion = Number.isFinite(point.speed) ? `${point.speed >= 0 ? '+' : ''}${point.speed.toFixed(3)}°/d${point.retrograde ? ' ℞' : ''}` : '—';
      const positionText = chart.timeKnown === false ? `${possibleSignLabels(point).join(' / ')} · ${uncertainDegreeRange(point)}` : `${signLabel(sign)} ${formatDegree(point.longitude)}`;
      return `<div class="pro-row"><span class="body-cell"><i>${bodyGlyph(point)}</i>${bodyName(point)}</span><span>${positionText}</span><span>${point.house ? `${t('house')} ${point.house}` : t('noHouse')}</span><span class="${point.retrograde ? 'retrograde' : 'muted-cell'}">${motion}</span><span>${dignityLabel(point.essentialStatus)}</span><span>${provenanceBadge(rectified, Boolean(point.house))}</span></div>`;
    }).join('');
    $('#planetTable').innerHTML = `<div class="pro-row pro-head"><span>${state.lang === 'zh' ? '星體' : 'Body'}</span><span>${state.lang === 'zh' ? '星座位置' : 'Zodiac position'}</span><span>${state.lang === 'zh' ? '宮位' : 'House'}</span><span>${state.lang === 'zh' ? '日速度' : 'Daily speed'}</span><span>${state.lang === 'zh' ? '尊貴狀態' : 'Dignity'}</span><span>${state.lang === 'zh' ? '來源' : 'Source'}</span></div>${positionRows}`;

    const houses = chart.professional?.houses || [];
    if (!houses.length) {
      $('#houseTable').innerHTML = `<div class="disabled-table">${t('housesUnavailable')}</div>`;
    } else {
      const houseRows = houses.map(house => {
        const sign = signFromLongitude(house.cusp);
        const occupants = house.occupants.length ? house.occupants.map(planetName).join('、') : '—';
        return `<div class="pro-row"><span><b>${state.lang === 'zh' ? `第${house.house}宮（${house.nameZh}）` : `House ${house.house} · ${house.nameEn}`}</b></span><span>${signLabel(sign)} ${formatDegree(house.cusp)}</span><span>${planetName(house.traditionalRuler)}</span><span>${planetName(house.modernRuler)}</span><span>${planetName(house.almuten.winner)} · ${house.almuten.score}</span><span>${occupants}<br>${provenanceBadge(rectified, true)}</span></div>`;
      }).join('');
      $('#houseTable').innerHTML = `<div class="pro-row pro-head"><span>${state.lang === 'zh' ? '宮位' : 'House'}</span><span>${state.lang === 'zh' ? '宮始點' : 'Cusp'}</span><span>${state.lang === 'zh' ? '古典宮主星' : 'Traditional ruler'}</span><span>${state.lang === 'zh' ? '現代宮主星' : 'Modern ruler'}</span><span>Almuten</span><span>${state.lang === 'zh' ? '落宮星體／來源' : 'Occupants / source'}</span></div>${houseRows}`;
    }

    const aspectRows = chart.aspects.map(aspect => `<div class="pro-row"><span class="body-cell"><i>${bodyGlyph(aspect.a)}</i>${bodyName(aspect.a)}</span><span class="body-cell"><i>${bodyGlyph(aspect.b)}</i>${bodyName(aspect.b)}</span><span class="aspect-cell">${aspectName(aspect)}</span><span>${aspect.actualOrb.toFixed(2)}°</span><span>${aspect.phase ? t(aspect.phase) : '—'}</span><span>${provenanceBadge(rectified, Boolean(aspect.a.house || aspect.b.house || ['Ascendant','Midheaven'].includes(aspect.a.key) || ['Ascendant','Midheaven'].includes(aspect.b.key)))}</span></div>`).join('');
    $('#aspectTable').innerHTML = aspectRows ? `<div class="pro-row pro-head"><span>${state.lang === 'zh' ? '星體 A' : 'Body A'}</span><span>${state.lang === 'zh' ? '星體 B' : 'Body B'}</span><span>${state.lang === 'zh' ? '相位' : 'Aspect'}</span><span>Orb</span><span>${state.lang === 'zh' ? '狀態' : 'Phase'}</span><span>${state.lang === 'zh' ? '來源' : 'Source'}</span></div>${aspectRows}` : `<div class="disabled-table">${t('noAspects')}</div>`;

    const anglePoints = chart.specialPoints || [];
    const angleRows = anglePoints.map(point => {
      const position = chart.timeKnown === false ? `${possibleSignLabels(point).join(' / ')} · ${uncertainDegreeRange(point)}` : `${signLabel(signFromLongitude(point.longitude))} ${formatDegree(point.longitude)}`;
      const timeDependent = !['TrueNode', 'SouthNode'].includes(point.key);
      return `<div class="pro-row"><span class="body-cell"><i>${bodyGlyph(point)}</i>${bodyName(point)}</span><span>${position}</span><span>${point.house ? `${t('house')} ${point.house}` : t('noHouse')}</span><span>${point.kind || '—'}</span><span>${timeDependent && chart.timeKnown === false ? t('unavailable') : t('confirmed')}</span><span>${provenanceBadge(rectified, timeDependent)}</span></div>`;
    }).join('');
    $('#angleTable').innerHTML = `<div class="pro-row pro-head"><span>${state.lang === 'zh' ? '軸線／交點' : 'Angle / point'}</span><span>${state.lang === 'zh' ? '星座位置' : 'Position'}</span><span>${state.lang === 'zh' ? '宮位' : 'House'}</span><span>${state.lang === 'zh' ? '類型' : 'Type'}</span><span>${state.lang === 'zh' ? '可用性' : 'Availability'}</span><span>${state.lang === 'zh' ? '來源' : 'Source'}</span></div>${angleRows}`;

    const summary = chart.professional?.summary;
    if (summary) {
      const topEntry = object => Object.entries(object).sort((a, b) => b[1] - a[1])[0];
      const [topElement, topElementCount] = topEntry(summary.elements);
      const [topMode, topModeCount] = topEntry(summary.modes);
      const elementNames = { Fire: ['火象','Fire'], Earth: ['土象','Earth'], Air: ['風象','Air'], Water: ['水象','Water'] };
      const modeNames = { Cardinal: ['本位','Cardinal'], Fixed: ['固定','Fixed'], Mutable: ['變動','Mutable'] };
      $('#professionalSummary').innerHTML = [
        [state.lang === 'zh' ? '盤主星' : 'Chart ruler', summary.chartRuler ? planetName(summary.chartRuler) : t('unavailable')],
        [state.lang === 'zh' ? '主導元素' : 'Leading element', `${elementNames[topElement][langIndex()]} · ${topElementCount}/10`],
        [state.lang === 'zh' ? '主導模式' : 'Leading mode', `${modeNames[topMode][langIndex()]} · ${topModeCount}/10`],
        [state.lang === 'zh' ? '日夜盤' : 'Sect', chart.sect ? (chart.sect === 'day' ? (state.lang === 'zh' ? '日盤' : 'Day chart') : (state.lang === 'zh' ? '夜盤' : 'Night chart')) : t('unavailable')],
      ].map(([label, value]) => `<div class="summary-item"><span>${label}</span><strong>${value}</strong></div>`).join('');
    }
    const meta = chart.professional?.metadata;
    $('#calculationProvenance').innerHTML = meta ? `${meta.engine.name} ${meta.engine.version}<br>${meta.settingsHash} · ${meta.confidence}${rectified ? `<br>${t('rectifiedTimeNotice')}` : ''}` : '';
  }

  function renderUncertainChartResults(chart) {
    state.chart = chart;
    $('[data-i18n="houseSystem"]').textContent = t('uncertainSystem');
    drawChart(chart);
    const sun = chart.points.find(point => point.key === 'Sun');
    const moon = chart.points.find(point => point.key === 'Moon');
    const owner = chart.input.name || (state.lang === 'zh' ? '我的' : 'My');
    const title = chart.timeMode === 'unknown' ? t('timeUnknownChart') : t('timeApproximateChart');
    $('#chartOwner').textContent = state.lang === 'zh' ? `${owner} 的${title}` : `${owner}’s ${title.toLowerCase()}`;
    $('#centerSunGlyph').textContent = signFromLongitude(sun.longitude).glyph;

    const sunSigns = possibleSignLabels(sun);
    const moonSigns = possibleSignLabels(moon);
    const risingSigns = chart.uncertainty.possibleAscendantSigns.map(index => signLabel(signs[index]));
    const risingBody = chart.timeMode === 'approximate'
      ? `${t('approximateRisingBody')} ${risingSigns.join(' / ')}`
      : t('unknownRisingBody');
    $('#bigThree').innerHTML = [
      `<article class="big-card" data-glyph="${signFromLongitude(sun.longitude).glyph}"><span class="kicker">${t('sun')} · ${t('confirmed')}</span><h3>${sunSigns.join(' / ')}</h3><p>${uncertainDegreeRange(sun)}</p></article>`,
      `<article class="big-card" data-glyph="${moonSigns.length === 1 ? signFromLongitude(moon.longitude).glyph : '≈'}"><span class="kicker">${t('moon')} · ${moonSigns.length === 1 ? t('confirmed') : t('possible')}</span><h3>${moonSigns.join(' / ')}</h3><p>${uncertainDegreeRange(moon)}</p></article>`,
      `<article class="big-card uncertain-card" data-glyph="?"><span class="kicker">${t('rising')} · ${t('unavailable')}</span><h3>${chart.timeMode === 'approximate' ? risingSigns.join(' / ') : '—'}</h3><p>${risingBody}</p></article>`,
    ].join('');

    $('#insightText').textContent = chart.timeMode === 'unknown' ? t('unknownInsight') : t('approximateInsight');
    const sunSign = signFromLongitude(sun.longitude);
    $('#keywordRow').innerHTML = sunSign.keywords[langIndex()].map(keyword => `<span># ${keyword}</span>`).join('');

    renderProfessionalPanels(chart);

    const notice = $('#chartAccuracyNotice');
    notice.hidden = false;
    notice.textContent = `${t('timeRangeResult')} ${chart.uncertainty.start}–${chart.uncertainty.end} · ${t('stableAspectsOnly')}`;
    const status = $('#engineStatus');
    status.className = 'engine-status ready uncertain';
    status.lastElementChild.textContent = t('uncertainEngineReady');
  }

  function renderChartResults(chart) {
    if (chart.timeKnown === false) return renderUncertainChartResults(chart);
    state.chart = chart;
    $('[data-i18n="houseSystem"]').textContent = t('houseSystem');
    drawChart(chart);
    const sun = signFromLongitude(chart.points[0].longitude);
    const moon = signFromLongitude(chart.points[1].longitude);
    const rising = signFromLongitude(chart.asc);
    const owner = chart.input.name || (state.lang === 'zh' ? '我的' : 'My');
    const rectifiedSuffix = chart.timeMode === 'rectified' ? (state.lang === 'zh' ? ' · 回推可能盤' : ' · rectified possibility') : '';
    $('#chartOwner').textContent = (state.lang === 'zh' ? `${owner} 的本命星盤` : `${owner}’s natal chart`) + rectifiedSuffix;
    $('#centerSunGlyph').textContent = sun.glyph;
    $('#chartAccuracyNotice').hidden = chart.timeMode !== 'rectified';
    if (chart.timeMode === 'rectified') $('#chartAccuracyNotice').textContent = `${t('rectifiedBadge')} · ${chart.rectification?.confidence || 'medium'} · ${chart.rectification?.note || t('rectifiedTimeNotice')}`;

    const bigData = [
      { label: t('sun'), subtitle: t('identity'), sign: sun, longitude: chart.points[0].longitude },
      { label: t('moon'), subtitle: t('emotions'), sign: moon, longitude: chart.points[1].longitude },
      { label: t('rising'), subtitle: t('firstImpression'), sign: rising, longitude: chart.asc },
    ];
    $('#bigThree').innerHTML = bigData.map(item => `<article class="big-card" data-glyph="${item.sign.glyph}"><span class="kicker">${item.label} · ${item.subtitle}</span><h3>${signLabel(item.sign)}</h3><p>${formatDegree(item.longitude)} · ${item.sign.element[langIndex()]}</p></article>`).join('');

    const seed = seedFromString(`${chart.input.date}-${chart.input.time}`);
    const template = insightTemplates[state.lang][seed % insightTemplates[state.lang].length];
    $('#insightText').textContent = template({ sun, moon, rising });
    const keywords = [...sun.keywords[langIndex()].slice(0, 2), ...moon.keywords[langIndex()].slice(0, 2), rising.keywords[langIndex()][0]];
    $('#keywordRow').innerHTML = keywords.map(keyword => `<span># ${keyword}</span>`).join('');

    renderProfessionalPanels(chart);

    const status = $('#engineStatus');
    status.className = 'engine-status ready';
    status.lastElementChild.textContent = t('engineReady');
  }

  function collectBirthForm() {
    const city = cityById($('#birthCity').value);
    const timeMode = $('#birthTimeMode').value;
    const timeRange = birthTimeRanges.find(range => range.id === $('#birthTimeRange').value) || birthTimeRanges[1];
    return {
      name: $('#birthName').value.trim() || 'My', date: $('#birthDate').value, time: $('#birthTime').value,
      lat: Number($('#birthLat').value), lon: Number($('#birthLon').value), timezone: Number($('#birthTimezone').value),
      timezoneId: city.tzid, city: city.id, timeMode,
      timeRange: timeRange.id, timeRangeStart: timeRange.start, timeRangeEnd: timeRange.end,
      rectificationMethod: $('#rectificationMethod')?.value || 'manual',
      rectificationConfidence: $('#rectificationConfidence')?.value || 'medium',
      rectificationNote: $('#rectificationNote')?.value.trim() || '',
    };
  }

  function cityById(id) { return cities.find(city => city.id === id) || cities[0]; }

  function calculateMatchChart(prefix) {
    const city = cityById($(`#person${prefix}City`).value);
    return calculateChart({ name: $(`#person${prefix}Name`).value.trim(), date: $(`#person${prefix}Date`).value, time: $(`#person${prefix}Time`).value, lat: city.lat, lon: city.lon, timezone: city.tz, timezoneId: city.tzid, city: city.id });
  }

  function targetInstant(date, time, input) {
    return window.qZodiacNatalCore.resolveBirthTime({
      date, time, timezone: input.timezone, timezoneId: input.timezoneId,
    }).date;
  }

  function localInstantLabel(instant, input) {
    const local = localDateTimeAt(instant, input);
    return `${local.date} ${local.time} · ${input.timezoneId || `UTC${Number(input.timezone) >= 0 ? '+' : ''}${input.timezone}`}`;
  }

  function predictionLocation(city, natalInput) {
    if (!city || city.id === 'custom') return {
      lat: natalInput.lat, lon: natalInput.lon, timezone: natalInput.timezone,
      timezoneId: natalInput.timezoneId, city: natalInput.city,
    };
    return { lat: city.lat, lon: city.lon, timezone: city.tz, timezoneId: city.tzid, city: city.id };
  }

  function calculatePredictionData() {
    if (!state.chart || state.chart.timeKnown === false) {
      const error = new Error(t('forecastNeedsChart'));
      error.code = 'FORECAST_NEEDS_CHART';
      throw error;
    }
    const targetDate = $('#predictionTargetDate').value;
    const windowDays = Number($('#predictionWindow').value || 30);
    const start = targetInstant(targetDate, '00:00', state.chart.input);
    const target = targetInstant(targetDate, '12:00', state.chart.input);
    const end = new Date(start.getTime() + windowDays * 86400000);
    const natalSnapshotAt = instant => transitChartAt(instant, state.chart);
    const events = window.qZodiacPredictionCore.scanTransitEvents({
      natalChart: state.chart, start, end, snapshotAt: natalSnapshotAt,
      stepHours: 6, toleranceMinutes: 1,
    });
    const progression = window.qZodiacPredictionCore.secondaryProgression({
      natalChart: state.chart, targetDate: target, snapshotAt: natalSnapshotAt, orbLimit: 1.5,
    });
    const solarArc = window.qZodiacPredictionCore.solarArcDirections({
      natalChart: state.chart, targetDate: target, snapshotAt: natalSnapshotAt, orbLimit: 1,
    });
    const city = cityById($('#returnCity').value);
    const location = predictionLocation(city, state.chart.input);
    const returnSnapshotAt = instant => transitChartAt(instant, state.chart, location);
    const solarReturn = window.qZodiacPredictionCore.solarReturn({
      natalChart: state.chart, year: Number(targetDate.slice(0, 4)), snapshotAt: returnSnapshotAt,
      toleranceMinutes: 1,
    });
    const lunarReturns = window.qZodiacPredictionCore.lunarReturns({
      natalChart: state.chart, start, end: new Date(start.getTime() + 90 * 86400000),
      snapshotAt: returnSnapshotAt, toleranceMinutes: 1,
    });
    const eclipseStart = new Date(Date.UTC(Number(targetDate.slice(0, 4)), 0, 1));
    const eclipseEnd = new Date(Date.UTC(Number(targetDate.slice(0, 4)), 11, 31, 23, 59, 59));
    const eclipses = window.qZodiacPredictionCore.eclipseForecast({
      Astronomy: window.Astronomy, natalChart: state.chart, start: eclipseStart, end: eclipseEnd,
      snapshotAt: natalSnapshotAt, orbLimit: 3,
    });
    return { targetDate, windowDays, start, end, events, progression, solarArc, solarReturn, lunarReturns, eclipses, location };
  }

  function emptyPredictionTable(message, columns = 5) {
    return `<div class="disabled-table" style="grid-column:span ${columns}">${message}</div>`;
  }

  function renderPredictionData(data) {
    state.prediction = data;
    const rectified = state.chart?.timeMode === 'rectified';
    const eventHead = `<div class="pro-row pro-head"><span>${t('transitPlanet')}</span><span>${t('natalPoint')}</span><span>${state.lang === 'zh' ? '相位' : 'Aspect'}</span><span>${t('exactTime')}</span><span>${t('motion')}</span></div>`;
    const eventRows = data.events.map(event => `<div class="pro-row"><span class="body-cell"><i>${bodyGlyph(event.transit)}</i>${bodyName(event.transit)}</span><span class="body-cell"><i>${bodyGlyph(event.natal)}</i>${bodyName(event.natal)}</span><span class="aspect-cell">${aspectName(event)} · ${event.actualOrb.toFixed(3)}°</span><span>${localInstantLabel(event.exactAt, state.chart.input)}</span><span>${event.transit.retrograde ? '℞' : 'D'} ${rectified ? provenanceBadge(true, true) : ''}</span></div>`).join('');
    $('#exactTransitCount').textContent = data.events.length;
    $('#transitMethodLine').textContent = `${data.windowDays} ${state.lang === 'zh' ? '天區間 · 每6小時建立包絡 · 二分法求解至1分鐘' : 'day interval · 6-hour brackets · bisection to one minute'}`;
    $('#exactTransitTable').innerHTML = eventHead + (eventRows || emptyPredictionTable(t('noExactEvents')));

    const progression = data.progression;
    $('#progressedAge').textContent = `${progression.ageYears.toFixed(2)} ${t('ageLabel')}`;
    $('#progressionMethodLine').textContent = `${progression.method} · ${state.lang === 'zh' ? '對應星曆日' : 'ephemeris day'} ${progression.progressedInstant.toISOString().slice(0, 16).replace('T', ' ')} UTC · orb ≤ ${progression.orbLimit.toFixed(1)}°`;
    $('#progressionPositionTable').innerHTML = `<div class="pro-row pro-head"><span>${t('progressedPlanet')}</span><span>${t('position')}</span><span>${t('motion')}</span><span>${state.lang === 'zh' ? '黃經速度' : 'Longitude speed'}</span><span>${state.lang === 'zh' ? '來源' : 'Source'}</span></div>${progression.points.map(point => `<div class="pro-row"><span class="body-cell"><i>${bodyGlyph(point)}</i>${bodyName(point)}</span><span>${signLabel(signFromLongitude(point.longitude))} ${formatDegree(point.longitude)}</span><span>${point.retrograde ? '℞' : 'D'}</span><span>${Number(point.speed).toFixed(4)}°/day</span><span>${provenanceBadge(rectified, true)}</span></div>`).join('')}`;
    $('#progressionAspectTable').innerHTML = `<div class="pro-row pro-head"><span>${t('progressedPlanet')}</span><span>${t('natalPoint')}</span><span>${state.lang === 'zh' ? '相位' : 'Aspect'}</span><span>Orb</span><span>${state.lang === 'zh' ? '來源' : 'Source'}</span></div>${progression.aspects.map(item => `<div class="pro-row"><span class="body-cell"><i>${bodyGlyph(item.a)}</i>${bodyName(item.a)}</span><span class="body-cell"><i>${bodyGlyph(item.b)}</i>${bodyName(item.b)}</span><span class="aspect-cell">${aspectName(item)}</span><span>${item.actualOrb.toFixed(2)}°</span><span>${provenanceBadge(rectified, true)}</span></div>`).join('') || emptyPredictionTable(t('noAspects'))}`;

    const solarArc = data.solarArc;
    $('#solarArcValue').textContent = `${solarArc.arc.toFixed(2)}°`;
    $('#solarArcMethodLine').textContent = `${solarArc.method} · orb ≤ ${solarArc.orbLimit.toFixed(1)}°`;
    $('#solarArcPositionTable').innerHTML = `<div class="pro-row pro-head"><span>${t('directedPoint')}</span><span>${t('position')}</span><span>${t('house')}</span><span>${state.lang === 'zh' ? '推進弧' : 'Arc'}</span><span>${state.lang === 'zh' ? '來源' : 'Source'}</span></div>${solarArc.points.map(point => {
      const source = { key: point.sourceKey };
      return `<div class="pro-row"><span class="body-cell"><i>${bodyGlyph(source)}</i>${bodyName(source)}</span><span>${signLabel(signFromLongitude(point.longitude))} ${formatDegree(point.longitude)}</span><span>${point.house || '—'}</span><span>+${solarArc.arc.toFixed(2)}°</span><span>${provenanceBadge(rectified, true)}</span></div>`;
    }).join('')}`;
    $('#solarArcAspectTable').innerHTML = `<div class="pro-row pro-head"><span>${t('directedPoint')}</span><span>${t('natalPoint')}</span><span>${state.lang === 'zh' ? '相位' : 'Aspect'}</span><span>Orb</span><span>${state.lang === 'zh' ? '來源' : 'Source'}</span></div>${solarArc.aspects.map(item => {
      const source = { key: item.a.sourceKey };
      return `<div class="pro-row"><span class="body-cell"><i>${bodyGlyph(source)}</i>${bodyName(source)}</span><span class="body-cell"><i>${bodyGlyph(item.b)}</i>${bodyName(item.b)}</span><span class="aspect-cell">${aspectName(item)}</span><span>${item.actualOrb.toFixed(2)}°</span><span>${provenanceBadge(rectified, true)}</span></div>`;
    }).join('') || emptyPredictionTable(t('noAspects'))}`;

    const solar = data.solarReturn;
    const returnChart = solar.chart;
    const returnSun = returnChart.points.find(point => point.key === 'Sun');
    const returnMoon = returnChart.points.find(point => point.key === 'Moon');
    const returnAsc = returnChart.specialPoints.find(point => point.key === 'Ascendant');
    $('#solarReturnYear').textContent = solar.year;
    $('#solarReturnMethodLine').textContent = `${solar.method} · ${localInstantLabel(solar.exactAt, data.location)} · orb ${solar.actualOrb.toFixed(4)}° ${rectified ? `· ${t('rectifiedBadge')}` : ''}`;
    $('#solarReturnBigThree').innerHTML = [
      [t('sun'), returnSun], [t('moon'), returnMoon], [t('rising'), returnAsc],
    ].map(([label, point]) => `<div><span>${label}</span><strong>${signLabel(signFromLongitude(point.longitude))} ${formatDegree(point.longitude)}</strong></div>`).join('');
    const returnPoints = [...returnChart.points, ...returnChart.specialPoints.filter(point => ['Ascendant', 'Midheaven', 'TrueNode', 'Fortune', 'Vertex'].includes(point.key))];
    $('#solarReturnTable').innerHTML = `<div class="pro-row pro-head"><span>${t('returnPoint')}</span><span>${t('position')}</span><span>${t('house')}</span><span>${t('motion')}</span><span>${state.lang === 'zh' ? '來源' : 'Source'}</span></div>${returnPoints.map(point => `<div class="pro-row"><span class="body-cell"><i>${bodyGlyph(point)}</i>${bodyName(point)}</span><span>${signLabel(signFromLongitude(point.longitude))} ${formatDegree(point.longitude)}</span><span>${point.house || '—'}</span><span>${point.retrograde ? '℞' : (point.kind === 'planet' ? 'D' : '—')}</span><span>${provenanceBadge(rectified, true)}</span></div>`).join('')}`;

    $('#lunarReturnCount').textContent = data.lunarReturns.length;
    $('#lunarReturnMethodLine').textContent = `${state.lang === 'zh' ? '自目標日起搜尋90天 · 月亮回到本命黃經 · 求解至1分鐘' : '90 days from target · Moon returns to natal longitude · solved to one minute'} · ${localInstantLabel(data.lunarReturns[0]?.exactAt || data.start, data.location)}`;
    $('#lunarReturnTable').innerHTML = `<div class="pro-row pro-head"><span>${t('exactTime')}</span><span>${t('moon')}</span><span>ASC</span><span>MC</span><span>${state.lang === 'zh' ? '來源' : 'Source'}</span></div>${data.lunarReturns.map(item => {
      const moon = item.chart.points.find(point => point.key === 'Moon');
      const asc = item.chart.specialPoints.find(point => point.key === 'Ascendant');
      const mc = item.chart.specialPoints.find(point => point.key === 'Midheaven');
      return `<div class="pro-row"><span>${localInstantLabel(item.exactAt, data.location)}</span><span>${signLabel(signFromLongitude(moon.longitude))} ${formatDegree(moon.longitude)}<br>orb ${item.actualOrb.toFixed(3)}°</span><span>${signLabel(signFromLongitude(asc.longitude))} ${formatDegree(asc.longitude)}</span><span>${signLabel(signFromLongitude(mc.longitude))} ${formatDegree(mc.longitude)}</span><span>${provenanceBadge(rectified, true)}</span></div>`;
    }).join('')}`;

    const eclipseKindLabel = kind => ({
      total: state.lang === 'zh' ? '全食' : 'Total', partial: state.lang === 'zh' ? '偏食' : 'Partial',
      annular: state.lang === 'zh' ? '日環食' : 'Annular', penumbral: state.lang === 'zh' ? '半影月食' : 'Penumbral',
    }[kind] || kind);
    $('#eclipseCount').textContent = data.eclipses.length;
    $('#eclipseMethodLine').textContent = `${data.targetDate.slice(0, 4)} · ${state.lang === 'zh' ? '全球食相星曆 · 本命觸發 orb ≤ 3°' : 'global eclipse ephemeris · natal trigger orb ≤ 3°'}`;
    $('#eclipseTable').innerHTML = `<div class="pro-row pro-head"><span>${t('eclipseType')}</span><span>${t('exactTime')}</span><span>${t('position')}</span><span>${t('house')}</span><span>${t('natalTrigger')}</span></div>${data.eclipses.map(event => {
      const triggerText = event.triggers.length ? event.triggers.map(trigger => `${aspectName(trigger)} ${bodyName(trigger.b)} ${trigger.actualOrb.toFixed(2)}°`).join('<br>') : '—';
      return `<div class="pro-row"><span><b>${event.type === 'solar' ? (state.lang === 'zh' ? '日食' : 'Solar') : (state.lang === 'zh' ? '月食' : 'Lunar')}</b><br>${eclipseKindLabel(event.kind)} · ${(event.obscuration * 100).toFixed(1)}%</span><span>${localInstantLabel(event.peak, state.chart.input)}</span><span>${signLabel(signFromLongitude(event.zodiacLongitude))} ${formatDegree(event.zodiacLongitude)}</span><span>${event.natalHouse || '—'} ${rectified ? provenanceBadge(true, true) : ''}</span><span>${triggerText}</span></div>`;
    }).join('') || emptyPredictionTable(t('noEclipses'))}`;
    const status = $('#predictionStatus');
    status.className = 'panel prediction-status ready';
    status.textContent = `${t('forecastComplete')} · ${data.events.length} ${state.lang === 'zh' ? '個精確行運' : 'exact transits'} · ${data.lunarReturns.length} ${state.lang === 'zh' ? '次月亮返照' : 'lunar returns'} · ${data.eclipses.length} ${state.lang === 'zh' ? '個食相' : 'eclipses'} · ${localInstantLabel(data.start, state.chart.input)} → ${localInstantLabel(data.end, state.chart.input)}`;
  }

  function resetPrediction() {
    state.prediction = null;
    const status = $('#predictionStatus');
    if (status) { status.className = 'panel prediction-status'; status.textContent = t('predictionReady'); }
  }

  function calculateCompatibility(chartA, chartB) {
    return window.qZodiacProfessionalCore.synastry(chartA, chartB);
  }

  function renderMatch(match) {
    if (!state.engineReady) return;
    if (!match) {
      const demoA = state.chart?.timeKnown ? state.chart : calculateChart({ name: 'Quincy', date: '1972-03-13', time: '15:00', lat: 25.033, lon: 121.5654, timezone: 8, timezoneId: 'Asia/Taipei' });
      const demoB = calculateChart({ name: 'Someone', date: '1990-10-20', time: '12:00', lat: 25.033, lon: 121.5654, timezone: 8 });
      match = { a: demoA, b: demoB, result: calculateCompatibility(demoA, demoB) };
    }
    state.lastMatch = match;
    const { result } = match;
    const nameA = match.a.input.name || 'A';
    const nameB = match.b.input.name || 'B';
    $('#matchHeadline').textContent = state.lang === 'zh' ? `${nameA} × ${nameB} 正式交叉分析` : `${nameA} × ${nameB} formal cross-analysis`;
    $('#matchSummary').textContent = state.lang === 'zh'
      ? `共找到 ${result.summary.total} 組進入容許度的相位；其中 ${result.summary.exact} 組 orb 在 1° 以內。這裡不使用不透明的「命定百分比」。`
      : `${result.summary.total} aspects fall within their explicit orb limits; ${result.summary.exact} are within 1°. No opaque “destiny percentage” is used.`;
    const stats = [
      [state.lang === 'zh' ? '正式相位' : 'Aspects', result.summary.total],
      [state.lang === 'zh' ? '精確 ≤1°' : 'Exact ≤1°', result.summary.exact],
      [state.lang === 'zh' ? '和諧' : 'Supportive', result.summary.supportive],
      [state.lang === 'zh' ? '張力' : 'Challenging', result.summary.challenging],
      [state.lang === 'zh' ? '合相' : 'Conjunctions', result.summary.fusion],
    ];
    $('#synastryStats').innerHTML = stats.map(([label, value]) => `<div class="synastry-stat"><span>${label}</span><strong>${value}</strong></div>`).join('');
    $('#synastryAspectTable').innerHTML = `<div class="pro-row pro-head"><span>${nameA}</span><span>${nameB}</span><span>${state.lang === 'zh' ? '相位' : 'Aspect'}</span><span>Orb</span></div>${result.aspects.map(aspect => `<div class="pro-row"><span class="body-cell"><i>${bodyGlyph(aspect.a)}</i>${bodyName(aspect.a)}</span><span class="body-cell"><i>${bodyGlyph(aspect.b)}</i>${bodyName(aspect.b)}</span><span class="aspect-cell">${aspectName(aspect)}</span><span>${aspect.actualOrb.toFixed(2)}°</span></div>`).join('')}`;
    const overlayMarkup = rows => `<div class="overlay-list">${rows.map(item => `<span>${planetName(item.body)} → ${state.lang === 'zh' ? `第 ${item.house} 宮` : `House ${item.house}`}</span>`).join('')}</div>`;
    $('#overlayATitle').textContent = state.lang === 'zh' ? `${nameA} 落入 ${nameB} 宮位` : `${nameA} in ${nameB}’s houses`;
    $('#overlayBTitle').textContent = state.lang === 'zh' ? `${nameB} 落入 ${nameA} 宮位` : `${nameB} in ${nameA}’s houses`;
    $('#overlayAInB').innerHTML = overlayMarkup(result.overlayAInB);
    $('#overlayBInA').innerHTML = overlayMarkup(result.overlayBInA);
  }

  function switchDetailPanel(name) {
    $$('[data-detail-panel]').forEach(panel => panel.classList.toggle('active', panel.dataset.detailPanel === name));
    $$('[data-detail]').forEach(button => button.classList.toggle('active', button.dataset.detail === name));
  }

  function switchView(name) {
    $$('[data-view-panel]').forEach(panel => panel.classList.toggle('active', panel.dataset.viewPanel === name));
    $$('[data-view]').forEach(button => button.classList.toggle('active', button.dataset.view === name));
    window.scrollTo({ top: 0, behavior: 'smooth' });
    history.replaceState(null, '', `#${name}`);
    if (name === 'chart' && state.chart) setTimeout(() => drawChart(state.chart), 30);
  }

  let toastTimer;
  function toast(message) {
    const element = $('#toast');
    element.textContent = message;
    element.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => element.classList.remove('show'), 2300);
  }

  function calculationFailureMessage(error) {
    if (error?.code === 'AMBIGUOUS_LOCAL_TIME') return t('ambiguousTime');
    if (error?.code === 'NONEXISTENT_LOCAL_TIME') return t('nonexistentTime');
    if (error?.code === 'ENGINE_UNAVAILABLE') return t('engineUnavailable');
    return t('calculationFailed');
  }

  function bindEvents() {
    $$('[data-view]').forEach(button => button.addEventListener('click', () => switchView(button.dataset.view)));
    $$('[data-jump]').forEach(button => button.addEventListener('click', () => switchView(button.dataset.jump)));
    $('#languageSwitch').addEventListener('click', () => {
      state.lang = state.lang === 'zh' ? 'en' : 'zh';
      localStorage.setItem('qzodiac.lang', state.lang);
      applyLanguage();
    });
    $('#themeToggle').addEventListener('click', () => {
      state.theme = state.theme === 'light' ? 'dark' : 'light';
      localStorage.setItem('qzodiac.theme', state.theme);
      document.body.classList.toggle('dark', state.theme === 'dark');
      $('#themeToggle').textContent = state.theme === 'dark' ? '☼' : '☾';
      if (state.chart) drawChart(state.chart);
    });
    $('#quickCalculate').addEventListener('click', renderQuickSign);
    $('#quickBirthday').addEventListener('change', renderQuickSign);
    $('#birthTimeMode').addEventListener('change', updateBirthTimeModeUI);
    $('#birthTimeRange').addEventListener('change', updateBirthTimeModeUI);
    $$('[data-detail]').forEach(button => button.addEventListener('click', () => switchDetailPanel(button.dataset.detail)));
    $$('[data-period]').forEach(button => button.addEventListener('click', () => {
      state.period = button.dataset.period;
      renderDaily();
    }));
    $('#birthCity').addEventListener('change', event => {
      const city = cityById(event.target.value);
      $('#birthLat').value = city.lat;
      $('#birthLon').value = city.lon;
      $('#birthTimezone').value = city.tz;
    });
    $('#birthForm').addEventListener('submit', event => {
      event.preventDefault();
      const input = collectBirthForm();
      if (!input.date || (['exact', 'rectified'].includes(input.timeMode) && !input.time) || !Number.isFinite(input.lat) || !Number.isFinite(input.lon)) return toast(t('enterValid'));
      if (input.timeMode === 'rectified' && !$('#rectificationConsent').checked) return toast(t('rectificationConsentRequired'));
      try {
        const chart = calculateChart(input);
        localStorage.setItem('qzodiac.birth', JSON.stringify(input));
        resetPrediction();
        renderChartResults(chart);
        renderDaily();
        toast(t(chart.timeKnown === false ? 'uncertainCalculated' : 'calculated'));
      } catch (error) {
        console.error(error);
        toast(calculationFailureMessage(error));
      }
    });
    $('#predictionForm').addEventListener('submit', event => {
      event.preventDefault();
      const status = $('#predictionStatus');
      status.className = 'panel prediction-status';
      status.textContent = t('forecastCalculating');
      setTimeout(() => {
        try {
          renderPredictionData(calculatePredictionData());
          toast(t('forecastComplete'));
        } catch (error) {
          console.error(error);
          status.className = 'panel prediction-status error';
          status.textContent = error.code === 'FORECAST_NEEDS_CHART' ? t('forecastNeedsChart') : calculationFailureMessage(error);
        }
      }, 20);
    });
    $('#saveChart').addEventListener('click', () => {
      if (!state.chart) return;
      localStorage.setItem('qzodiac.chart', JSON.stringify({ input: state.chart.input, savedAt: new Date().toISOString() }));
      toast(t('saved'));
    });
    $('#refreshInsight').addEventListener('click', () => {
      if (!state.chart || state.chart.timeKnown === false) return;
      const current = $('#insightText').textContent;
      const sun = signFromLongitude(state.chart.points[0].longitude), moon = signFromLongitude(state.chart.points[1].longitude), rising = signFromLongitude(state.chart.asc);
      const list = insightTemplates[state.lang];
      const next = list.find(template => template({ sun, moon, rising }) !== current) || list[0];
      $('#insightText').textContent = next({ sun, moon, rising });
    });
    $('#matchForm').addEventListener('submit', event => {
      event.preventDefault();
      try {
        const a = calculateMatchChart('A'), b = calculateMatchChart('B');
        renderMatch({ a, b, result: calculateCompatibility(a, b) });
      } catch (error) {
        console.error(error);
        toast(calculationFailureMessage(error));
      }
    });
    window.addEventListener('resize', () => { if (state.chart) drawChart(state.chart); });
  }

  function restoreBirthData() {
    const saved = JSON.parse(localStorage.getItem('qzodiac.birth') || 'null');
    if (!saved) return;
    $('#birthName').value = saved.name || '';
    $('#birthDate').value = saved.date || '';
    $('#birthTime').value = saved.time || '12:00';
    $('#birthCity').value = saved.city || 'custom';
    $('#birthLat').value = saved.lat;
    $('#birthLon').value = saved.lon;
    $('#birthTimezone').value = saved.timezone;
    $('#birthTimeMode').value = saved.timeMode || 'exact';
    $('#birthTimeRange').value = saved.timeRange || 'morning';
    $('#rectificationMethod').value = saved.rectificationMethod || 'manual';
    $('#rectificationConfidence').value = saved.rectificationConfidence || 'medium';
    $('#rectificationNote').value = saved.rectificationNote || '';
    updateBirthTimeModeUI();
  }

  // Small public surface for automated verification and future backend integration.
  window.qZodiacCore = Object.freeze({
    calculateChart,
    calculateCompatibility,
    calculatePredictionData,
    signFromLongitude,
    sunSignFromDate,
    normalize,
    natalCore: window.qZodiacNatalCore,
  });

  function init() {
    document.body.classList.toggle('dark', state.theme === 'dark');
    $('#themeToggle').textContent = state.theme === 'dark' ? '☼' : '☾';
    state.engineReady = Boolean(window.Astronomy && window.qZodiacNatalCore && window.qZodiacProfessionalCore && window.qZodiacPredictionCore);
    if (!$('#predictionTargetDate').value) $('#predictionTargetDate').value = new Date().toISOString().slice(0, 10);
    populateTimezones();
    populateCities();
    populateBirthTimeControls();
    restoreBirthData();
    bindEvents();
    applyLanguage();
    renderQuickSign();
    if (!state.engineReady) {
      const status = $('#engineStatus');
      status.className = 'engine-status error';
      status.lastElementChild.textContent = t('engineUnavailable');
      return;
    }
    const input = collectBirthForm();
    try {
      state.chart = calculateChart(input);
      renderChartResults(state.chart);
      renderMatch(null);
      renderDaily();
    } catch (error) {
      const status = $('#engineStatus');
      status.className = 'engine-status error';
      status.lastElementChild.textContent = calculationFailureMessage(error);
      console.error(error);
    }
    const hash = location.hash.replace('#', '');
    if (['today', 'chart', 'prediction', 'match'].includes(hash)) switchView(hash);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
