"use client";

import { useEffect, useMemo, useState } from "react";
import menAir from "./card-art-assets/men-air-swordsman.webp?inline";
import menLight from "./card-art-assets/men-celestial-light.webp?inline";
import menEarth from "./card-art-assets/men-earth-guardian.webp?inline";
import menFire from "./card-art-assets/men-fire-warrior.webp?inline";
import menShadow from "./card-art-assets/men-shadow-transform.webp?inline";
import menWater from "./card-art-assets/men-water-oracle.webp?inline";
import womenAir from "./card-art-assets/women-air-swordswoman.webp?inline";
import womenLight from "./card-art-assets/women-celestial-light.webp?inline";
import womenEarth from "./card-art-assets/women-earth-guardian.webp?inline";
import womenFire from "./card-art-assets/women-fire-warrior.webp?inline";
import womenShadow from "./card-art-assets/women-shadow-transform.webp?inline";
import womenWater from "./card-art-assets/women-water-oracle.webp?inline";
import angelAir from "./card-art-assets/angels-air-angel.webp?inline";
import angelEarth from "./card-art-assets/angels-earth-angel.webp?inline";
import angelFire from "./card-art-assets/angels-fire-angel.webp?inline";
import angelLight from "./card-art-assets/angels-light-angel.webp?inline";
import angelShadow from "./card-art-assets/angels-shadow-angel.webp?inline";
import angelWater from "./card-art-assets/angels-water-angel.webp?inline";

type Orientation = "upright" | "reversed";
type Category = "general" | "love" | "career" | "growth";
type DeckStyle = "men" | "women" | "angels";
type Locale = "zh-TW" | "en";

type TarotCard = {
  id: string;
  name: string;
  english: string;
  number: string;
  symbol: string;
  upright: string;
  reversed: string;
  element: string;
};

type DrawnCard = TarotCard & {
  orientation: Orientation;
  position: string;
};

type ReadingRecord = {
  id: string;
  date: string;
  question: string;
  category: Category;
  spread: number;
  cards: DrawnCard[];
  deckStyle?: DeckStyle;
  aiReading?: AIReading;
};

type QuestionIntent = "reconciliation" | "feelings" | "relationship" | "career" | "money" | "choice" | "timing" | "yesno" | "general";

type ReadingInsight = {
  intentLabel: string;
  verdict: string;
  directAnswer: string;
  overview: string;
  development: string;
  action: string;
  tone: "supportive" | "balanced" | "caution";
};

type AIReading = ReadingInsight & {
  reflectionQuestion: string;
  cardReadings: string[];
};

const majorArcana: TarotCard[] = [
  ["0", "愚者", "The Fool", "✦", "嶄新的開始、自由、相信旅程", "衝動、逃避風險、還沒準備好", "風"],
  ["I", "魔術師", "The Magician", "✧", "創造力、行動、資源已經到位", "能量分散、自我懷疑、操控", "風"],
  ["II", "女祭司", "The High Priestess", "☾", "直覺、內在智慧、尚未揭露的訊息", "忽略直覺、秘密、內在雜音", "水"],
  ["III", "皇后", "The Empress", "❀", "豐盛、滋養、感受與創造", "過度付出、依賴、創意受阻", "土"],
  ["IV", "皇帝", "The Emperor", "♜", "結構、界線、穩定的領導力", "僵化、控制、權威衝突", "火"],
  ["V", "教皇", "The Hierophant", "◇", "傳承、學習、可靠的方法", "打破慣例、重新定義信念", "土"],
  ["VI", "戀人", "The Lovers", "♡", "真誠連結、選擇、價值一致", "失衡、猶豫、價值衝突", "風"],
  ["VII", "戰車", "The Chariot", "♢", "意志、推進、掌握方向", "失去方向、過度用力、內在拉扯", "水"],
  ["VIII", "力量", "Strength", "∞", "溫柔的勇氣、耐心、自我信任", "耗竭、不安、壓抑情緒", "火"],
  ["IX", "隱者", "The Hermit", "✺", "獨處、尋找答案、內在指引", "封閉、孤立、逃避交流", "土"],
  ["X", "命運之輪", "Wheel of Fortune", "◉", "轉機、週期、順勢而為", "延遲、抗拒改變、重複模式", "火"],
  ["XI", "正義", "Justice", "⚖", "誠實、因果、清楚的決定", "偏見、失衡、逃避責任", "風"],
  ["XII", "吊人", "The Hanged Man", "▽", "暫停、換個視角、必要的放下", "停滯、拖延、無謂犧牲", "水"],
  ["XIII", "死神", "Death", "☠", "結束與重生、深層轉化", "抗拒結束、依戀過去、停滯", "水"],
  ["XIV", "節制", "Temperance", "△", "整合、療癒、恰到好處", "失衡、急躁、過度消耗", "火"],
  ["XV", "惡魔", "The Devil", "♄", "看見慾望、束縛與陰影", "鬆綁、覺醒、收回主導權", "土"],
  ["XVI", "高塔", "The Tower", "ϟ", "真相突現、結構瓦解、清醒", "延後改變、害怕失控、內在震盪", "火"],
  ["XVII", "星星", "The Star", "☆", "希望、療癒、回到真實的自己", "失望、失去信心、需要休息", "風"],
  ["XVIII", "月亮", "The Moon", "☽", "潛意識、夢境、穿越不確定", "迷霧散去、焦慮、錯誤投射", "水"],
  ["XIX", "太陽", "The Sun", "☼", "喜悅、清晰、被看見的成功", "短暫低潮、期待過高、延遲喜悅", "火"],
  ["XX", "審判", "Judgement", "↟", "召喚、覺醒、重新選擇", "自我批判、逃避召喚、遲疑", "火"],
  ["XXI", "世界", "The World", "◎", "完成、整合、進入下一階段", "尚未收尾、缺少閉環、延遲", "土"],
].map(([number, name, english, symbol, upright, reversed, element]) => ({
  id: `major-${number}`,
  number,
  name,
  english,
  symbol,
  upright,
  reversed,
  element,
}));

const suits = [
  { id: "wands", name: "權杖", english: "Wands", symbol: "♢", element: "火", theme: "熱情、行動與創造力", shadow: "衝動、耗竭與方向分散" },
  { id: "cups", name: "聖杯", english: "Cups", symbol: "♧", element: "水", theme: "情感、關係與直覺", shadow: "情緒壓抑、依賴與不切實際" },
  { id: "swords", name: "寶劍", english: "Swords", symbol: "†", element: "風", theme: "思考、真相與決定", shadow: "焦慮、衝突與過度思考" },
  { id: "pentacles", name: "錢幣", english: "Pentacles", symbol: "⬡", element: "土", theme: "資源、身體與長期成果", shadow: "匱乏感、固著與只看眼前" },
];

const ranks = [
  ["A", "Ace", "王牌", "一股純粹的新能量正在出現", "機會仍在，但需要先清理阻力"],
  ["II", "Two", "二", "兩股力量需要協調與選擇", "猶豫或失衡正在消耗注意力"],
  ["III", "Three", "三", "合作與初步成果開始成形", "溝通落差讓進展變得零散"],
  ["IV", "Four", "四", "建立穩定、守住真正重要的事", "過度防守可能讓能量停住"],
  ["V", "Five", "五", "變動與摩擦正在帶來學習", "衝突尚未被真正理解或消化"],
  ["VI", "Six", "六", "逐漸恢復平衡並向前移動", "過去的包袱仍影響現在"],
  ["VII", "Seven", "七", "考驗信念，辨認真正值得投入的方向", "選項太多或防衛過強"],
  ["VIII", "Eight", "八", "專注與持續行動會帶來突破", "用力方向不對，需要重新校準"],
  ["IX", "Nine", "九", "接近成熟，請相信累積的力量", "疲憊或擔憂遮住了已有的成果"],
  ["X", "Ten", "十", "一個週期抵達高點並準備轉換", "負擔過重，需要放下一部分責任"],
  ["P", "Page", "侍者", "以好奇心接收新消息並開始學習", "消息不完整，先觀察再承諾"],
  ["N", "Knight", "騎士", "帶著明確動機向目標前進", "速度過快或執著於證明自己"],
  ["Q", "Queen", "皇后", "成熟地承接這股能量並相信感受", "把力量用來防衛，忘了照顧自己"],
  ["K", "King", "國王", "穩定掌舵，以經驗做出成熟決定", "控制欲或僵化正在限制可能性"],
];

const minorArcana: TarotCard[] = suits.flatMap((suit) =>
  ranks.map(([number, englishRank, rankName, light, shadow]) => ({
    id: `${suit.id}-${englishRank.toLowerCase()}`,
    number,
    name: `${suit.name}${rankName}`,
    english: `${englishRank} of ${suit.english}`,
    symbol: suit.symbol,
    upright: `${light}；核心關於${suit.theme}`,
    reversed: `${shadow}；提醒留意${suit.shadow}`,
    element: suit.element,
  })),
);

const deck = [...majorArcana, ...minorArcana];

const categories: { id: Category; label: string; note: string }[] = [
  { id: "general", label: "整體指引", note: "看見此刻最需要知道的訊息" },
  { id: "love", label: "感情關係", note: "理解連結、界線與真實感受" },
  { id: "career", label: "工作發展", note: "釐清方向、阻力與下一步" },
  { id: "growth", label: "內在成長", note: "探索模式、療癒與個人力量" },
];

const spreads = [
  { count: 1, label: "一張牌", description: "今日訊息", positions: ["此刻的核心訊息"] },
  { count: 3, label: "三張牌", description: "最適合釐清問題", positions: ["過去的影響", "現在的核心", "接下來的走向"] },
  { count: 5, label: "五張牌", description: "深入探索局勢", positions: ["問題根源", "目前阻力", "尚未看見的資源", "最好的行動", "可能的趨勢"] },
];

const positionEnglish: Record<string, string> = {
  "此刻的核心訊息": "Core message for now",
  "過去的影響": "Past influence",
  "現在的核心": "Present core",
  "接下來的走向": "What comes next",
  "問題根源": "Root of the issue",
  "目前阻力": "Current obstacle",
  "尚未看見的資源": "Hidden resource",
  "最好的行動": "Best action",
  "可能的趨勢": "Likely direction",
};

const categoryEnglish: Record<Category, { label: string; note: string }> = {
  general: { label: "General", note: "See what matters most right now" },
  love: { label: "Love", note: "Understand connection, needs and boundaries" },
  career: { label: "Career", note: "Clarify direction, resistance and next steps" },
  growth: { label: "Growth", note: "Explore patterns, healing and personal power" },
};

const majorEnglishMeaning: Record<string, [string, string]> = {
  "major-0": ["A fresh start, freedom and trust in the journey", "Impulsiveness, avoiding risk or not being ready"],
  "major-I": ["Creation, action and resources already within reach", "Scattered energy, self-doubt or manipulation"],
  "major-II": ["Intuition, inner wisdom and information not yet revealed", "Ignoring intuition, secrecy or inner noise"],
  "major-III": ["Abundance, care, feeling and creation", "Overgiving, dependency or blocked creativity"],
  "major-IV": ["Structure, boundaries and steady leadership", "Rigidity, control or conflict with authority"],
  "major-V": ["Tradition, learning and a reliable method", "Breaking convention or redefining belief"],
  "major-VI": ["True connection, choice and aligned values", "Imbalance, indecision or conflicting values"],
  "major-VII": ["Willpower, momentum and control of direction", "Loss of direction, force or inner conflict"],
  "major-VIII": ["Gentle courage, patience and self-trust", "Exhaustion, insecurity or suppressed emotion"],
  "major-IX": ["Solitude, searching and inner guidance", "Isolation, withdrawal or avoiding communication"],
  "major-X": ["A turning point, cycles and moving with change", "Delay, resistance to change or a repeating pattern"],
  "major-XI": ["Honesty, cause and effect, and a clear decision", "Bias, imbalance or avoiding responsibility"],
  "major-XII": ["Pause, a new perspective and necessary release", "Stagnation, delay or needless sacrifice"],
  "major-XIII": ["An ending, rebirth and deep transformation", "Resistance to endings, attachment or stagnation"],
  "major-XIV": ["Integration, healing and the right proportion", "Imbalance, impatience or overextension"],
  "major-XV": ["Seeing desire, attachment and shadow clearly", "Release, awakening and reclaiming control"],
  "major-XVI": ["Sudden truth, collapse and awakening", "Delayed change, fear of losing control or inner shock"],
  "major-XVII": ["Hope, healing and returning to your true self", "Disappointment, lost faith or a need for rest"],
  "major-XVIII": ["The subconscious, dreams and uncertainty", "The fog lifting, anxiety or projection"],
  "major-XIX": ["Joy, clarity and visible success", "A brief low, high expectations or delayed joy"],
  "major-XX": ["A calling, awakening and choosing again", "Self-judgment, avoidance or hesitation"],
  "major-XXI": ["Completion, integration and the next stage", "Unfinished business, missing closure or delay"],
};

const rankEnglishMeaning: Record<string, [string, string]> = {
  a: ["A pure new current is emerging", "The opportunity remains, but resistance needs clearing"],
  two: ["Two forces need coordination and a choice", "Indecision or imbalance is draining attention"],
  three: ["Cooperation and early results are taking shape", "A communication gap is scattering progress"],
  four: ["Build stability and protect what truly matters", "Overprotection may be stopping the energy"],
  five: ["Change and friction are creating a lesson", "The conflict has not yet been understood"],
  six: ["Balance is returning and movement resumes", "Past baggage is still shaping the present"],
  seven: ["Test your conviction and choose what deserves energy", "Too many options or excessive defensiveness"],
  eight: ["Focus and steady action can create a breakthrough", "Effort is misdirected and needs recalibration"],
  nine: ["You are close to maturity; trust what has accumulated", "Fatigue or worry hides existing progress"],
  ten: ["A cycle reaches its peak and prepares to change", "The load is too heavy; release part of it"],
  page: ["Receive new information with curiosity and learn", "The message is incomplete; observe before committing"],
  knight: ["Move toward the goal with a clear motive", "Speed or the need to prove yourself is taking over"],
  queen: ["Hold this energy maturely and trust your perception", "Defensiveness is replacing self-care"],
  king: ["Lead steadily and decide from experience", "Control or rigidity is limiting possibility"],
};

const suitEnglishMeaning: Record<string, [string, string]> = {
  wands: ["passion, action and creativity", "impulsiveness, burnout and scattered direction"],
  cups: ["emotion, relationships and intuition", "emotional suppression, dependence and fantasy"],
  swords: ["thought, truth and decisions", "anxiety, conflict and overthinking"],
  pentacles: ["resources, the body and long-term results", "scarcity, fixation and short-term thinking"],
};

const ui = {
  "zh-TW": {
    home: "回到 qTarot 首頁", nav: "主要功能", deckAria: "選擇塔羅牌面風格", men: "猛男", women: "美女", angels: "天使", history: "占卜紀錄",
    headlineA: "答案不在牌裡，", headlineB: "它在你心裡。", intro: "塔羅不是替你決定未來，而是讓混亂的感受有一個可以被看見的形狀。",
    breathe: "先深呼吸三次", breatheNote: "想著你的問題，保留一點空間給意料之外的答案。", questionTitle: "你想詢問什麼？", placeholder: "例如：這段關係現在需要我看見什麼？", questionAria: "輸入你想詢問的問題",
    category: "占卜主題", spread: "選擇牌陣", one: "一張牌", oneDesc: "今日訊息", three: "三張牌", threeDesc: "最適合釐清問題", five: "五張牌", fiveDesc: "深入探索局勢",
    start: "開始洗牌", private: "✧ 你的問題與紀錄只會保存在這台裝置", shuffling: "正在洗牌", shuffleNote: "把問題留在心中，讓直覺先於分析。",
    opened: "牌已經為你展開", newReading: "＋ 新的占卜", upright: "正位", reversed: "逆位", element: "元素", reflection: "給你的提問",
    reflectUp: "如果你完全相信自己的能力，今天會先做哪一件事？", reflectDown: "你正在抓住什麼不放？如果鬆開一點，會多出什麼空間？",
    aiLoading: "AI 正在深度解牌", aiLoadingSub: "交叉分析問題、牌位與正逆位…", aiReady: "AI 深度解牌", aiReadySub: "GPT-5.4 mini · 綜合牌陣分析", aiIdle: "這筆紀錄尚未使用 AI", aiIdleSub: "可以重新產生深度解讀", aiRetry: "AI 重新解讀", aiFallback: "目前顯示基礎解讀", retry: "再試一次",
    answer: "針對你問題的解答", reason: "牌面原因", development: "後續發展", next: "最適合你的下一步", reshuffle: "重新洗牌", disclaimer: "塔羅提供自我探索與娛樂用途，不取代醫療、法律或財務專業意見。",
    archive: "占卜紀錄", close: "關閉", emptyTitle: "還沒有占卜紀錄", emptyText: "完成第一次抽牌後，紀錄會出現在這裡。", cards: "張牌", clear: "清除所有紀錄", defaultQuestion: "我此刻最需要知道什麼？",
  },
  en: {
    home: "Return to qTarot home", nav: "Main navigation", deckAria: "Choose a tarot deck style", men: "Men", women: "Women", angels: "Angels", history: "History",
    headlineA: "The answer is not in the cards—", headlineB: "it is already within you.", intro: "Tarot does not decide your future. It gives shape to feelings that have been difficult to see clearly.",
    breathe: "Take three slow breaths", breatheNote: "Hold your question gently and leave room for an unexpected answer.", questionTitle: "What would you like to ask?", placeholder: "For example: What do I need to see about this relationship?", questionAria: "Enter your tarot question",
    category: "Reading focus", spread: "Choose a spread", one: "One card", oneDesc: "Message for today", three: "Three cards", threeDesc: "Best for clarity", five: "Five cards", fiveDesc: "Explore the situation deeply",
    start: "Begin shuffling", private: "✧ Your question and history stay on this device", shuffling: "Shuffling", shuffleNote: "Keep your question in mind and let intuition arrive before analysis.",
    opened: "Your cards are revealed", newReading: "+ New reading", upright: "Upright", reversed: "Reversed", element: "element", reflection: "A question for you",
    reflectUp: "If you fully trusted your ability, what would you do first today?", reflectDown: "What are you holding onto, and what space might open if you loosened your grip?",
    aiLoading: "AI is reading the spread", aiLoadingSub: "Connecting the question, positions and orientations…", aiReady: "AI deep reading", aiReadySub: "GPT-5.4 mini · Full spread analysis", aiIdle: "This record has no AI reading", aiIdleSub: "You can generate a deeper interpretation", aiRetry: "Read with AI", aiFallback: "Showing the standard reading", retry: "Try again",
    answer: "Answer to your question", reason: "Why the cards say this", development: "What may develop", next: "Your best next step", reshuffle: "Shuffle again", disclaimer: "Tarot is for reflection and entertainment. It does not replace medical, legal or financial advice.",
    archive: "Reading history", close: "Close", emptyTitle: "No readings yet", emptyText: "Your completed readings will appear here.", cards: "cards", clear: "Clear all history", defaultQuestion: "What do I most need to know right now?",
  },
} as const;

const categoryLens: Record<Category, string> = {
  general: "把它視為一面鏡子：你真正需要回應的，是已經浮上心頭的那個答案。",
  love: "關係裡最重要的不是猜測對方，而是誠實看見自己的需要、界線與選擇。",
  career: "把訊息落到具體行動：先完成最能改變局勢的一步，再觀察新的資訊。",
  growth: "這張牌邀請你溫柔地看見舊模式，不急著否定自己，而是做出新的選擇。",
};

const positiveMajor = new Set(["major-0", "major-I", "major-III", "major-VI", "major-VII", "major-VIII", "major-X", "major-XIV", "major-XVII", "major-XIX", "major-XX", "major-XXI"]);
const challengingMajor = new Set(["major-XII", "major-XIII", "major-XV", "major-XVI", "major-XVIII"]);

const cardArt = {
  men: { air: menAir, light: menLight, earth: menEarth, fire: menFire, shadow: menShadow, water: menWater },
  women: { air: womenAir, light: womenLight, earth: womenEarth, fire: womenFire, shadow: womenShadow, water: womenWater },
  angels: { air: angelAir, light: angelLight, earth: angelEarth, fire: angelFire, shadow: angelShadow, water: angelWater },
} as const;

function getCardArt(card: TarotCard, deckStyle: DeckStyle) {
  const art = cardArt[deckStyle];
  if (card.id.startsWith("major-") && positiveMajor.has(card.id)) return art.light;
  if (card.id.startsWith("major-") && challengingMajor.has(card.id)) return art.shadow;
  if (card.element === "火") return art.fire;
  if (card.element === "水") return art.water;
  if (card.element === "風") return art.air;
  return art.earth;
}

function positionLabel(position: string, locale: Locale) {
  return locale === "zh-TW" ? position : positionEnglish[position] ?? position;
}

function elementLabel(element: string, locale: Locale) {
  if (locale === "zh-TW") return element;
  return ({ 火: "Fire", 水: "Water", 風: "Air", 土: "Earth" } as Record<string, string>)[element] ?? element;
}

function englishCardMeaning(card: TarotCard, orientation: Orientation) {
  const major = majorEnglishMeaning[card.id];
  if (major) return major[orientation === "upright" ? 0 : 1];
  const [suit = "", rank = ""] = card.id.split("-");
  const rankMeaning = rankEnglishMeaning[rank] ?? ["This energy is becoming active", "This energy is blocked or misdirected"];
  const suitMeaning = suitEnglishMeaning[suit] ?? ["the central issue", "the shadow of the issue"];
  return orientation === "upright"
    ? `${rankMeaning[0]}; the focus is ${suitMeaning[0]}.`
    : `${rankMeaning[1]}; watch for ${suitMeaning[1]}.`;
}

function detectQuestionIntent(question: string, category: Category): QuestionIntent {
  const text = question.replace(/\s/g, "").toLowerCase();
  if (/(復合|回來|重新在一起|挽回|前任|reconcile|reconciliation|ex.*back|getbacktogether)/.test(text)) return "reconciliation";
  if (/(喜歡我|愛我|想我|在乎我|對我的感覺|他的心意|她的心意|對方.*感覺|feelaboutme|loveme|likeme|missme)/.test(text)) return "feelings";
  if (/(感情|關係|戀愛|交往|另一半|我們之間|桃花|relationship|dating|romance|partner)/.test(text) || category === "love") return "relationship";
  if (/(工作|職場|事業|轉職|離職|升遷|面試|創業|案子|客戶|career|job|work|promotion|interview|business)/.test(text) || category === "career") return "career";
  if (/(錢|財運|收入|投資|買進|賣出|獲利|債務|金錢|money|income|invest|profit|debt|finance)/.test(text)) return "money";
  if (/(該不該|要不要|選哪|選擇|二選一|留下還是|去還是|shouldi|choose|choice|whichone)/.test(text)) return "choice";
  if (/(何時|什麼時候|多久|幾月|時間|when|howlong|timing)/.test(text)) return "timing";
  if (/(是否|會不會|能不能|可不可以|有沒有|值得嗎|成功嗎|好嗎|嗎[？?]?|\?$|will|can i|is it|are we|does|do i)/.test(text)) return "yesno";
  return "general";
}

function cardScore(card: DrawnCard) {
  let score = card.orientation === "upright" ? 1 : -1;
  if (positiveMajor.has(card.id)) score += card.orientation === "upright" ? 1 : -1;
  if (challengingMajor.has(card.id)) score += card.orientation === "upright" ? -1 : 1;
  if (card.name.includes("寶劍") && card.orientation === "reversed") score -= 0.35;
  if ((card.name.includes("聖杯") || card.name.includes("權杖")) && card.orientation === "upright") score += 0.25;
  return score;
}

function buildReadingInsight(question: string, category: Category, cards: DrawnCard[]): ReadingInsight {
  const asked = question.trim() || "我此刻最需要知道什麼？";
  const intent = detectQuestionIntent(asked, category);
  const total = cards.reduce((sum, card, index) => sum + cardScore(card) * (index === cards.length - 1 ? 1.25 : 1), 0);
  const normalized = total / Math.max(cards.length, 1);
  const tone: ReadingInsight["tone"] = normalized > .55 ? "supportive" : normalized < -.45 ? "caution" : "balanced";
  const first = cards[0];
  const middle = cards[Math.floor(cards.length / 2)];
  const last = cards[cards.length - 1];
  const firstMeaning = first.orientation === "upright" ? first.upright : first.reversed;
  const middleMeaning = middle.orientation === "upright" ? middle.upright : middle.reversed;
  const lastMeaning = last.orientation === "upright" ? last.upright : last.reversed;
  const tendency = tone === "supportive" ? "正向發展" : tone === "caution" ? "暫緩與重新評估" : "有條件地推進";

  const base = {
    intentLabel: "問題核心",
    verdict: tone === "supportive" ? "牌面偏向肯定" : tone === "caution" ? "牌面偏向保留" : "牌面呈現變動",
    directAnswer: `就「${asked}」而言，牌面傾向${tendency}。關鍵不在等待一個外在答案，而是先處理${middleMeaning.split("、")[0]}這個核心課題。`,
    overview: `${first.position}的${first.name}${first.orientation === "upright" ? "正位" : "逆位"}指出事情從「${firstMeaning.split("、")[0]}」開始；${middle.position}顯示真正影響結果的是「${middleMeaning.split("、")[0]}」。`,
    development: `${last.position}由${last.name}${last.orientation === "upright" ? "正位" : "逆位"}收尾，表示接下來較可能走向「${lastMeaning.split("、")[0]}」，但你的回應方式仍會改變最後結果。`,
    action: category === "love" ? "先確認自己的底線，再用一句不帶試探或指責的話表達真實需要。" : category === "career" ? "把問題拆成一個可驗證的小步驟，今天先完成最能改變局勢的那一項。" : category === "growth" ? "寫下你最害怕發生的結果，再標出其中哪些是事實、哪些只是想像。" : "在 24 小時內完成一個不需要等待別人同意的小行動。",
    tone,
  } satisfies ReadingInsight;

  if (intent === "reconciliation") {
    return {
      ...base,
      intentLabel: "復合可能",
      verdict: tone === "supportive" ? "有重新連結的可能" : tone === "caution" ? "目前不適合急著復合" : "有牽掛，但條件尚未成熟",
      directAnswer: tone === "supportive"
        ? `針對「${asked}」，牌面顯示雙方仍有重新靠近的空間；但這不是回到原點，而是必須用新的相處方式重新開始。`
        : tone === "caution"
          ? `針對「${asked}」，目前牌面不支持立刻追回或強推復合。感情可能還在，但造成分開的核心問題尚未真正改變。`
          : `針對「${asked}」，答案不是單純的會或不會。雙方之間仍有未完的情緒，但能否復合取決於舊問題是否被誠實處理。`,
      action: "先停止猜測對方，用一次坦白但不施壓的溝通確認彼此目前的意願；若只有你在努力，就先把力量收回來。",
    };
  }

  if (intent === "feelings") {
    return {
      ...base,
      intentLabel: "對方心意",
      verdict: tone === "supportive" ? "有真實的情感與在意" : tone === "caution" ? "情感被防衛或距離感壓住" : "有感覺，但態度仍矛盾",
      directAnswer: tone === "supportive"
        ? `就「${asked}」來看，對方不是毫無感覺，牌面顯示有在意與靠近的意願；只是感情要落實，仍需要看對方是否願意用行動回應。`
        : tone === "caution"
          ? `就「${asked}」來看，對方目前比較像在退縮、觀望或保護自己。即使存在情緒，也不足以代表對方已準備好承擔關係。`
          : `就「${asked}」來看，對方心裡有波動，但感受與行動並不一致。不要只解讀訊息或氣氛，要看對方是否持續且明確地靠近。`,
      action: "觀察對方接下來的實際行動，而不是替曖昧訊號補上你希望聽見的答案。",
    };
  }

  if (intent === "relationship") {
    return {
      ...base,
      intentLabel: "關係走向",
      verdict: tone === "supportive" ? "關係有成長空間" : tone === "caution" ? "關係需要停下來整頓" : "關係正處於重新定義期",
      directAnswer: `針對「${asked}」，這段關係接下來的重點是${middleMeaning.split("、")[0]}。${tone === "supportive" ? "只要雙方願意把話說清楚，關係可以更穩定。" : tone === "caution" ? "若繼續避開真正的問題，距離感會增加。" : "它不一定會結束，但原本的相處方式已經不夠用了。"}`,
      action: "把你需要的安全感與界線說清楚，然後觀察對方是否願意一起承擔，而不是只給口頭安慰。",
    };
  }

  if (intent === "career") {
    return {
      ...base,
      intentLabel: "工作發展",
      verdict: tone === "supportive" ? "值得推進" : tone === "caution" ? "先修正再行動" : "機會與風險並存",
      directAnswer: `針對「${asked}」，牌面${tone === "supportive" ? "支持你往前推進，目前的能力與資源比你以為的更完整" : tone === "caution" ? "提醒你不要只因焦慮而做決定，現階段仍有資訊或準備不足" : "顯示方向可行，但條件與責任需要談清楚"}。真正的轉折點是${middleMeaning.split("、")[0]}。`,
      action: "列出這個決定的三個必要條件，先確認薪資／資源、時間成本與成長空間，再做承諾。",
    };
  }

  if (intent === "money") {
    return {
      ...base,
      intentLabel: "金錢與資源",
      verdict: tone === "supportive" ? "資源有增長機會" : tone === "caution" ? "不適合冒進" : "先求穩，再求成長",
      directAnswer: `針對「${asked}」，牌面目前${tone === "supportive" ? "偏向有利，但成果來自紀律與長期累積，不是短期運氣" : tone === "caution" ? "不支持高風險或情緒化決定，先守住現金流與安全邊界" : "顯示有機會，但回報與風險尚未完全清楚"}。`,
      action: "先設定你能承受的最大損失與退出條件；未確認前，不因害怕錯過而投入更多。",
    };
  }

  if (intent === "choice") {
    return {
      ...base,
      intentLabel: "選擇建議",
      verdict: tone === "supportive" ? "較支持主動改變" : tone === "caution" ? "較支持暫緩決定" : "先補足資訊再選",
      directAnswer: `針對「${asked}」，牌面${tone === "supportive" ? "比較支持那個能讓你成長、擴張並拿回主導權的選項" : tone === "caution" ? "建議先不要因壓力立即二選一；你可能還沒看見全部代價" : "沒有要求你立刻選邊，而是先釐清哪個選項更符合長期價值"}。`,
      action: "把兩個選項各寫下「一年後會得到什麼、會失去什麼」；優先選擇讓你更自由，而不是只讓你暫時比較安心的方向。",
    };
  }

  if (intent === "timing") {
    return {
      ...base,
      intentLabel: "時間與進度",
      verdict: tone === "supportive" ? "進展正在靠近" : tone === "caution" ? "時機尚未成熟" : "進度取決於一個關鍵條件",
      directAnswer: `針對「${asked}」，塔羅比較能指出時機條件，而不是保證某個日期。牌面顯示${tone === "supportive" ? "事情已經開始移動，當你完成眼前的準備後，進度會明顯加快" : tone === "caution" ? "目前仍在延遲或整理期，勉強催促反而容易讓事情後退" : "時間點尚未固定，關鍵在於先完成未處理的溝通或決定"}。`,
      action: "不要只等日期；替自己設定一個觀察期限，期限內看實際進展，沒有變化就重新選擇。",
    };
  }

  if (intent === "yesno") {
    return {
      ...base,
      intentLabel: "直接回答",
      verdict: tone === "supportive" ? "偏向「是」" : tone === "caution" ? "目前偏向「否」" : "答案是「有條件」",
      directAnswer: tone === "supportive"
        ? `針對「${asked}」，牌面整體偏向「是」。不過這個肯定不是自動發生，你仍需要主動回應${middleMeaning.split("、")[0]}這項條件。`
        : tone === "caution"
          ? `針對「${asked}」，以目前狀態來看偏向「否」或「還不到時候」。主要阻力是${middleMeaning.split("、")[0]}，若情況沒有改變，結果也不容易改變。`
          : `針對「${asked}」，牌面給的不是單純是或否，而是「有條件」。當${middleMeaning.split("、")[0]}被處理後，答案才會逐漸明朗。`,
    };
  }

  return base;
}

function buildEnglishReadingInsight(question: string, category: Category, cards: DrawnCard[]): ReadingInsight {
  const asked = question.trim() || ui.en.defaultQuestion;
  const intent = detectQuestionIntent(asked, category);
  const total = cards.reduce((sum, card, index) => sum + cardScore(card) * (index === cards.length - 1 ? 1.25 : 1), 0);
  const normalized = total / Math.max(cards.length, 1);
  const tone: ReadingInsight["tone"] = normalized > .55 ? "supportive" : normalized < -.45 ? "caution" : "balanced";
  const first = cards[0];
  const middle = cards[Math.floor(cards.length / 2)];
  const last = cards[cards.length - 1];
  const firstMeaning = englishCardMeaning(first, first.orientation);
  const middleMeaning = englishCardMeaning(middle, middle.orientation);
  const lastMeaning = englishCardMeaning(last, last.orientation);
  const orientation = (card: DrawnCard) => card.orientation === "upright" ? "upright" : "reversed";
  const verdict = tone === "supportive" ? "The spread leans positive" : tone === "caution" ? "The spread advises caution" : "The answer is conditional";
  const action = category === "love"
    ? "State one real need without testing or blaming the other person, then watch whether their actions meet it."
    : category === "career"
      ? "Name the three conditions this decision must meet—resources, time cost and growth—before you commit."
      : category === "growth"
        ? "Write down the outcome you fear, then mark which parts are facts and which parts are assumptions."
        : "Take one concrete step within 24 hours that does not require anyone else's permission.";

  const base: ReadingInsight = {
    intentLabel: ({ love: "Relationship direction", career: "Career direction", growth: "Inner growth", general: "Core message" } as Record<Category, string>)[category],
    verdict,
    directAnswer: `For “${asked},” the cards point toward ${tone === "supportive" ? "forward movement" : tone === "caution" ? "pausing and reassessing" : "progress only if the central condition is addressed"}. The turning point is ${middleMeaning.toLowerCase()}`,
    overview: `${positionLabel(first.position, "en")} begins with ${first.english} ${orientation(first)}, indicating ${firstMeaning.toLowerCase()}. ${positionLabel(middle.position, "en")} is shaped by ${middle.english} ${orientation(middle)}: ${middleMeaning.toLowerCase()}`,
    development: `${positionLabel(last.position, "en")} closes with ${last.english} ${orientation(last)}, suggesting ${lastMeaning.toLowerCase()}. Your response can still change how this develops.`,
    action,
    tone,
  };

  if (intent === "yesno") {
    return {
      ...base,
      intentLabel: "Direct answer",
      verdict: tone === "supportive" ? "Leaning yes" : tone === "caution" ? "Leaning no for now" : "Yes, but only conditionally",
      directAnswer: tone === "supportive"
        ? `For “${asked},” the spread leans yes. It is not automatic: ${middle.english} says you still need to address ${middleMeaning.toLowerCase()}`
        : tone === "caution"
          ? `For “${asked},” the current answer leans no or not yet. ${middle.english} identifies the main obstacle: ${middleMeaning.toLowerCase()}`
          : `For “${asked},” the answer is conditional. The situation becomes clearer only after you address ${middleMeaning.toLowerCase()}`,
    };
  }
  if (intent === "reconciliation" || intent === "feelings" || intent === "relationship") {
    return {
      ...base,
      intentLabel: intent === "reconciliation" ? "Reconciliation potential" : intent === "feelings" ? "Emotional direction" : "Relationship direction",
      verdict: tone === "supportive" ? "There is room for genuine connection" : tone === "caution" ? "Do not force the relationship now" : "Feelings and readiness are not yet aligned",
      directAnswer: `For “${asked},” ${tone === "supportive" ? "the connection has room to grow, provided both people act consistently" : tone === "caution" ? "the emotional situation is too guarded or unstable to push forward safely" : "there may be feeling here, but feeling alone is not enough; consistent action is the deciding evidence"}. ${middle.english} is the key card because it points to ${middleMeaning.toLowerCase()}`,
    };
  }
  return base;
}

function contextualCardMeaning(card: DrawnCard, question: string, category: Category, locale: Locale) {
  if (locale === "en") {
    const asked = question.trim() || ui.en.defaultQuestion;
    const meaning = englishCardMeaning(card, card.orientation);
    return `In the context of “${asked},” ${card.english} appears ${card.orientation} in “${positionLabel(card.position, locale)}.” It points to ${meaning.toLowerCase()} This is not a fixed prediction; it shows the condition that most needs your attention now.`;
  }
  const asked = question.trim() || "你此刻最需要知道的事";
  const meaning = card.orientation === "upright" ? card.upright : card.reversed;
  const lens = categoryLens[category];
  return `在「${asked}」這個問題裡，${card.name}${card.orientation === "upright" ? "正位" : "逆位"}落在「${card.position}」，表示${meaning}。${lens}`;
}

function drawCards(count: number, positions: string[]): DrawnCard[] {
  const pool = [...deck];
  const result: DrawnCard[] = [];
  for (let i = 0; i < count; i += 1) {
    const index = Math.floor(Math.random() * pool.length);
    const card = pool.splice(index, 1)[0];
    result.push({ ...card, orientation: Math.random() < 0.28 ? "reversed" : "upright", position: positions[i] });
  }
  return result;
}

function dateLabel(iso: string, locale: Locale) {
  return new Intl.DateTimeFormat(locale === "zh-TW" ? "zh-TW" : "en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}

export default function Home() {
  const [question, setQuestion] = useState("");
  const [category, setCategory] = useState<Category>("general");
  const [spread, setSpread] = useState(3);
  const [phase, setPhase] = useState<"setup" | "shuffling" | "result">("setup");
  const [cards, setCards] = useState<DrawnCard[]>([]);
  const [activeCard, setActiveCard] = useState(0);
  const [history, setHistory] = useState<ReadingRecord[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [currentReadingId, setCurrentReadingId] = useState<string | null>(null);
  const [aiReading, setAiReading] = useState<AIReading | null>(null);
  const [aiStatus, setAiStatus] = useState<"idle" | "loading" | "ready" | "error" | "not_configured">("idle");
  const [aiError, setAiError] = useState("");
  const [deckStyle, setDeckStyle] = useState<DeckStyle>("men");
  const [locale, setLocale] = useState<Locale>("en");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("qtarot-readings");
      if (saved) setHistory(JSON.parse(saved));
      const savedDeckStyle = localStorage.getItem("qtarot-deck-style");
      if (savedDeckStyle === "men" || savedDeckStyle === "women" || savedDeckStyle === "angels") setDeckStyle(savedDeckStyle);
      const savedLocale = localStorage.getItem("qtarot-locale");
      if (savedLocale === "zh-TW" || savedLocale === "en") setLocale(savedLocale);
      else setLocale(navigator.language.toLowerCase() === "zh-tw" ? "zh-TW" : "en");
    } catch {
      // Private browsing may not allow storage; the reading still works.
    }
  }, []);

  function chooseDeckStyle(nextStyle: DeckStyle) {
    setDeckStyle(nextStyle);
    try { localStorage.setItem("qtarot-deck-style", nextStyle); } catch { /* optional */ }
  }

  function chooseLocale(nextLocale: Locale) {
    setLocale(nextLocale);
    setAiReading(null);
    if (cards.length) setAiStatus("idle");
    try { localStorage.setItem("qtarot-locale", nextLocale); } catch { /* optional */ }
  }

  const selectedSpread = useMemo(() => spreads.find((item) => item.count === spread) ?? spreads[1], [spread]);
  const current = cards[activeCard];
  const t = ui[locale];
  const insight = useMemo(() => cards.length ? (locale === "zh-TW" ? buildReadingInsight(question, category, cards) : buildEnglishReadingInsight(question, category, cards)) : null, [question, category, cards, locale]);
  const displayInsight = aiReading ?? insight;

  async function requestAiReading(nextCards: DrawnCard[], readingId?: string) {
    const aiEndpoint = (window as Window & { QTAROT_CONFIG?: { aiEndpoint?: string } }).QTAROT_CONFIG?.aiEndpoint?.trim();
    if (!aiEndpoint) {
      setAiReading(null);
      setAiStatus("not_configured");
      setAiError("");
      return;
    }
    setAiStatus("loading");
    setAiError("");
    setAiReading(null);
    try {
      const response = await fetch(aiEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: question.trim() || t.defaultQuestion,
          category,
          cards: nextCards,
          locale,
        }),
      });
      const payload = await response.json() as { reading?: AIReading; error?: string; code?: string };
      if (!response.ok || !payload.reading) {
        setAiStatus(payload.code === "AI_NOT_CONFIGURED" ? "not_configured" : "error");
        setAiError(payload.error || (locale === "zh-TW" ? "AI 暫時無法完成解牌。" : "AI could not complete this reading."));
        return;
      }

      const resolvedReading = payload.reading;
      setAiReading(resolvedReading);
      setAiStatus("ready");
      if (readingId) {
        setHistory((previous) => {
          const next = previous.map((record) => record.id === readingId ? { ...record, aiReading: resolvedReading } : record);
          try { localStorage.setItem("qtarot-readings", JSON.stringify(next)); } catch { /* optional */ }
          return next;
        });
      }
    } catch {
      setAiStatus("error");
      setAiError(locale === "zh-TW" ? "AI 解牌連線失敗，請檢查網路後再試一次。" : "The AI reading could not connect. Check your network and try again.");
    }
  }

  function beginReading() {
    if (phase === "shuffling") return;
    setPhase("shuffling");
    setCards([]);
    setActiveCard(0);
    setAiReading(null);
    setAiStatus("idle");
    setAiError("");
    window.setTimeout(() => {
      const nextCards = drawCards(selectedSpread.count, selectedSpread.positions);
      setCards(nextCards);
      setPhase("result");
      const record: ReadingRecord = {
        id: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        date: new Date().toISOString(),
        question: question.trim() || t.defaultQuestion,
        category,
        spread,
        cards: nextCards,
        deckStyle,
      };
      setCurrentReadingId(record.id);
      setHistory((previous) => {
        const next = [record, ...previous].slice(0, 20);
        try { localStorage.setItem("qtarot-readings", JSON.stringify(next)); } catch { /* optional */ }
        return next;
      });
      void requestAiReading(nextCards, record.id);
    }, 1350);
  }

  function resetReading() {
    setPhase("setup");
    setCards([]);
    setActiveCard(0);
    setCurrentReadingId(null);
    setAiReading(null);
    setAiStatus("idle");
    setAiError("");
  }

  function restoreReading(record: ReadingRecord) {
    setQuestion(record.question);
    setCategory(record.category);
    setSpread(record.spread);
    chooseDeckStyle(record.deckStyle ?? "men");
    setCards(record.cards);
    setActiveCard(0);
    setCurrentReadingId(record.id);
    setAiReading(record.aiReading ?? null);
    setAiStatus(record.aiReading ? "ready" : "idle");
    setAiError("");
    setPhase("result");
    setHistoryOpen(false);
  }

  function clearHistory() {
    setHistory([]);
    try { localStorage.removeItem("qtarot-readings"); } catch { /* optional */ }
  }

  const activeCategory = categories.find((item) => item.id === category) ?? categories[0];
  const activeCategoryText = locale === "zh-TW" ? activeCategory : { ...activeCategory, ...categoryEnglish[activeCategory.id] };
  const spreadText = (count: number) => {
    if (locale === "zh-TW") return count === 1 ? [t.one, t.oneDesc] : count === 3 ? [t.three, t.threeDesc] : [t.five, t.fiveDesc];
    return count === 1 ? [t.one, t.oneDesc] : count === 3 ? [t.three, t.threeDesc] : [t.five, t.fiveDesc];
  };
  const deckName = deckStyle === "women" ? t.women : deckStyle === "angels" ? t.angels : t.men;

  return (
    <main className="app-shell" data-deck={deckStyle} lang={locale}>
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />

      <header className="topbar">
        <button className="brand liquid-button" onClick={resetReading} aria-label={t.home}>
          <span className="brand-mark"><i />Q<i /></span>
          <span><b>qTarot</b><small>QUIET ORACLE</small></span>
        </button>
        <nav className="topbar-actions" aria-label={t.nav}>
          <div className="deck-switch" role="group" aria-label={t.deckAria}>
            <button className={deckStyle === "men" ? "active" : ""} onClick={() => chooseDeckStyle("men")} aria-pressed={deckStyle === "men"}>{t.men}</button>
            <button className={deckStyle === "women" ? "active" : ""} onClick={() => chooseDeckStyle("women")} aria-pressed={deckStyle === "women"}>{t.women}</button>
            <button className={deckStyle === "angels" ? "active" : ""} onClick={() => chooseDeckStyle("angels")} aria-pressed={deckStyle === "angels"}>{t.angels}</button>
          </div>
          <button className="locale-button liquid-button" onClick={() => chooseLocale(locale === "zh-TW" ? "en" : "zh-TW")} aria-label={locale === "zh-TW" ? "Switch to English" : "切換為繁體中文"}>
            {locale === "zh-TW" ? "EN" : "中文"}
          </button>
          <button className="quiet-button liquid-button" onClick={() => setHistoryOpen(true)}>
            <span className="history-glyph">↺</span> {t.history}
            {history.length > 0 && <em>{history.length}</em>}
          </button>
        </nav>
      </header>

      {phase === "setup" && (
        <section className="reading-stage setup-stage">
          <div className="intro-copy">
            <p className="eyebrow"><span /> A MOMENT OF CLARITY</p>
            <h1>{t.headlineA}<br /><em>{t.headlineB}</em></h1>
            <p className="intro-text">{t.intro}</p>
            <div className="ritual-note">
              <span>01</span>
              <p><b>{t.breathe}</b><small>{t.breatheNote}</small></p>
            </div>
          </div>

          <div className="oracle-panel">
            <div className="panel-heading">
              <div><span>YOUR QUESTION</span><h2>{t.questionTitle}</h2></div>
              <span className="moon-phase">◐</span>
            </div>
            <label className="question-field">
              <textarea
                value={question}
                onChange={(event) => setQuestion(event.target.value.slice(0, 120))}
                placeholder={t.placeholder}
                rows={3}
                aria-label={t.questionAria}
              />
              <span>{question.length}/120</span>
            </label>

            <div className="field-group">
              <div className="field-label"><span>{t.category}</span><small>{activeCategoryText.note}</small></div>
              <div className="category-grid">
                {categories.map((item) => (
                  <button key={item.id} className={category === item.id ? "active" : ""} onClick={() => setCategory(item.id)}>
                    <i>{item.id === "general" ? "✦" : item.id === "love" ? "♡" : item.id === "career" ? "⌁" : "☾"}</i>
                    {locale === "zh-TW" ? item.label : categoryEnglish[item.id].label}
                  </button>
                ))}
              </div>
            </div>

            <div className="field-group spread-group">
              <div className="field-label"><span>{t.spread}</span><small>{locale === "zh-TW" ? `78 張完整${deckName}塔羅牌組` : `Complete 78-card ${deckName.toLowerCase()} deck`}</small></div>
              <div className="spread-options">
                {spreads.map((item) => (
                  <button key={item.count} className={spread === item.count ? "active" : ""} onClick={() => setSpread(item.count)}>
                    <span className="mini-cards" aria-hidden="true">
                      {Array.from({ length: Math.min(item.count, 5) }).map((_, index) => <i key={index} />)}
                    </span>
                    <b>{spreadText(item.count)[0]}</b><small>{spreadText(item.count)[1]}</small>
                  </button>
                ))}
              </div>
            </div>

            <button className="primary-button" onClick={beginReading}>
              <span>{t.start}</span><i>→</i>
            </button>
            <p className="privacy-note">{t.private}</p>
          </div>
        </section>
      )}

      {phase === "shuffling" && (
        <section className="shuffle-stage" aria-live="polite">
          <div className="shuffle-deck" aria-hidden="true">
            <div className="tarot-back back-one"><span>Q</span></div>
            <div className="tarot-back back-two"><span>Q</span></div>
            <div className="tarot-back back-three"><span>Q</span></div>
          </div>
          <p className="eyebrow"><span /> FOLLOW YOUR FIRST IMPULSE</p>
          <h1>{t.shuffling}</h1>
          <p>{t.shuffleNote}</p>
          <div className="loading-stars"><i>✦</i><i>✦</i><i>✦</i></div>
        </section>
      )}

      {phase === "result" && current && (
        <section className="result-stage">
          <div className="result-head">
            <div>
              <p className="eyebrow"><span /> YOUR READING</p>
              <h1>{t.opened}</h1>
              <p className="asked-question">“{question.trim() || t.defaultQuestion}”</p>
            </div>
            <button className="outline-button liquid-button" onClick={resetReading}>{t.newReading}</button>
          </div>

          <div className={`card-spread cards-${cards.length}`}>
            {cards.map((card, index) => (
              <button
                key={`${card.id}-${index}`}
                className={`reading-card ${activeCard === index ? "selected" : ""}`}
                style={{ "--delay": `${index * 120}ms` } as React.CSSProperties}
                onClick={() => setActiveCard(index)}
                aria-label={`${positionLabel(card.position, locale)}: ${locale === "zh-TW" ? card.name : card.english}, ${card.orientation === "reversed" ? t.reversed : t.upright}`}
              >
                <span className="position-label">{positionLabel(card.position, locale)}</span>
                <span className={`card-face ${card.orientation === "reversed" ? "is-reversed" : ""}`}>
                  <span className="card-art" style={{ backgroundImage: `url(${getCardArt(card, deckStyle)})` }} />
                  <span className="corner-number">{card.number}</span>
                  <span className="card-orbit"><i /><b>{card.symbol}</b><i /></span>
                  <span className="card-constellation">· ✦ ·<br />✧ · ✧<br />· ✦ ·</span>
                  <span className="card-title"><b>{locale === "zh-TW" ? card.name : card.english}</b><small>{locale === "zh-TW" ? card.english : card.name}</small></span>
                </span>
                <span className={`orientation ${card.orientation}`}>{card.orientation === "upright" ? t.upright : t.reversed}</span>
              </button>
            ))}
          </div>

          <div className="interpretation-grid">
            <article className="meaning-panel">
              <div className="meaning-topline">
                <span>{String(activeCard + 1).padStart(2, "0")} / {String(cards.length).padStart(2, "0")}</span>
                <span>{elementLabel(current.element, locale)} {t.element} · {current.orientation === "upright" ? "UPRIGHT" : "REVERSED"}</span>
              </div>
              <p className="position-kicker">{positionLabel(current.position, locale)}</p>
              <h2>{locale === "zh-TW" ? current.name : current.english} <small>{locale === "zh-TW" ? current.english : current.name}</small></h2>
              <p className="meaning-lead">{locale === "zh-TW" ? (current.orientation === "upright" ? current.upright : current.reversed) : englishCardMeaning(current, current.orientation)}</p>
              <div className="divider-symbol"><span /><i>✦</i><span /></div>
              <p className="meaning-body">{aiReading?.cardReadings[activeCard] ?? contextualCardMeaning(current, question, category, locale)}</p>
              <div className="reflection-box">
                <span>{t.reflection}</span>
                <p>{aiReading?.reflectionQuestion ?? (current.orientation === "upright" ? t.reflectUp : t.reflectDown)}</p>
              </div>
            </article>

            <aside className="summary-panel">
              <span className="summary-icon">☽</span>
              <p className="eyebrow">ANSWER TO YOUR QUESTION</p>
              {aiStatus !== "not_configured" && (
                <div className={`ai-reading-status ${aiStatus}`} aria-live="polite">
                  {aiStatus === "loading" && <><i /><span><b>{t.aiLoading}</b><small>{t.aiLoadingSub}</small></span></>}
                  {aiStatus === "ready" && <><strong>✦</strong><span><b>{t.aiReady}</b><small>{t.aiReadySub}</small></span></>}
                  {aiStatus === "idle" && <><strong>◇</strong><span><b>{t.aiIdle}</b><small>{t.aiIdleSub}</small></span><button onClick={() => void requestAiReading(cards, currentReadingId ?? undefined)}>{t.aiRetry}</button></>}
                  {aiStatus === "error" && <><strong>!</strong><span><b>{t.aiFallback}</b><small>{aiError}</small></span><button onClick={() => void requestAiReading(cards, currentReadingId ?? undefined)}>{t.retry}</button></>}
                </div>
              )}
              <div className={`answer-verdict ${displayInsight?.tone ?? "balanced"}`}>
                <span>{displayInsight?.intentLabel}</span>
                <b>{displayInsight?.verdict}</b>
              </div>
              <h3>{t.answer}</h3>
              <p className={`direct-answer ${aiStatus === "loading" ? "is-loading" : ""}`}>{displayInsight?.directAnswer}</p>
              <div className="answer-details">
                <div><span>{t.reason}</span><p>{displayInsight?.overview}</p></div>
                <div><span>{t.development}</span><p>{displayInsight?.development}</p></div>
              </div>
              <div className="action-card">
                <span>{t.next}</span>
                <p>{displayInsight?.action}</p>
              </div>
              <button className="text-button liquid-button" onClick={beginReading}>{t.reshuffle} <span>↗</span></button>
            </aside>
          </div>
        </section>
      )}

      <footer>
        <span>qTarot © {new Date().getFullYear()}</span>
        <p>{t.disclaimer}</p>
        <span>78 {deckStyle === "women" ? "WOMEN" : deckStyle === "angels" ? "ANGELS" : "MEN"} · 4 ELEMENTS</span>
      </footer>

      {historyOpen && (
        <div className="modal-backdrop" onMouseDown={() => setHistoryOpen(false)}>
          <aside className="history-drawer" onMouseDown={(event) => event.stopPropagation()} aria-modal="true" role="dialog" aria-label={t.archive}>
            <div className="drawer-head">
              <div><p className="eyebrow">READING ARCHIVE</p><h2>{t.archive}</h2></div>
              <button className="liquid-button" onClick={() => setHistoryOpen(false)} aria-label={t.close}>×</button>
            </div>
            {history.length === 0 ? (
              <div className="empty-history"><span>☾</span><h3>{t.emptyTitle}</h3><p>{t.emptyText}</p></div>
            ) : (
              <div className="history-list">
                {history.map((record) => (
                  <button key={record.id} onClick={() => restoreReading(record)}>
                    <span className="history-date">{dateLabel(record.date, locale)}</span>
                    <b>{record.question}</b>
                    <small>{locale === "zh-TW" ? categories.find((item) => item.id === record.category)?.label : categoryEnglish[record.category].label} · {record.spread} {t.cards}</small>
                    <span className="history-cards">{record.cards.map((card) => card.symbol).join("  ")}</span>
                  </button>
                ))}
              </div>
            )}
            {history.length > 0 && <button className="clear-history liquid-button" onClick={clearHistory}>{t.clear}</button>}
          </aside>
        </div>
      )}
    </main>
  );
}
