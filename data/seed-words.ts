// Seed data: 150 high-frequency English words with Russian translations.
// First 6 match existing VOCABULARY; rest are common content words.
// Sentences for words 7+ are simple placeholders (AI will generate later).

import type { Word } from "@/lib/db/schema";
import type { GeneratedSentence } from "@/lib/db/schema";

export interface SeedWord {
  id: string;
  lemma: string;
  partOfSpeech?: string;
  translationRu: string;
  tags: string[];
  sentences: { textEn: string; translationRu: string }[];
}

const SEED_WORDS: SeedWord[] = [
  { id: "1", lemma: "hello", partOfSpeech: "int", translationRu: "привет", tags: ["basic"], sentences: [{ textEn: "She said hello to me.", translationRu: "Она поздоровалась со мной." }, { textEn: "Hello, how are you today?", translationRu: "Привет, как ты сегодня?" }, { textEn: "I just wanted to say hello.", translationRu: "Я просто хотел поздороваться." }] },
  { id: "2", lemma: "world", partOfSpeech: "n", translationRu: "мир", tags: ["basic"], sentences: [{ textEn: "The world is full of surprises.", translationRu: "Мир полон сюрпризов." }, { textEn: "She travels around the world.", translationRu: "Она путешествует по всему миру." }, { textEn: "It is a small world after all.", translationRu: "Ведь мир такой маленький." }] },
  { id: "3", lemma: "language", partOfSpeech: "n", translationRu: "язык", tags: ["basic"], sentences: [{ textEn: "English is a global language.", translationRu: "Английский — мировой язык." }, { textEn: "She is learning a new language.", translationRu: "Она учит новый язык." }, { textEn: "Body language can say a lot.", translationRu: "Язык тела может многое сказать." }] },
  { id: "4", lemma: "practice", partOfSpeech: "v", translationRu: "практиковаться", tags: ["basic"], sentences: [{ textEn: "Practice makes perfect.", translationRu: "Повторение — мать учения." }, { textEn: "I need to practice more often.", translationRu: "Мне нужно практиковаться чаще." }, { textEn: "She has a lot of practice in teaching.", translationRu: "У неё большой опыт преподавания." }] },
  { id: "5", lemma: "beautiful", partOfSpeech: "adj", translationRu: "красивый", tags: ["basic"], sentences: [{ textEn: "It is a beautiful day today.", translationRu: "Сегодня прекрасный день." }, { textEn: "She has a beautiful voice.", translationRu: "У неё красивый голос." }, { textEn: "The view from here is beautiful.", translationRu: "Вид отсюда прекрасный." }] },
  { id: "6", lemma: "remember", partOfSpeech: "v", translationRu: "помнить", tags: ["basic"], sentences: [{ textEn: "I cannot remember his name.", translationRu: "Я не могу вспомнить его имя." }, { textEn: "Remember to call me tomorrow.", translationRu: "Не забудь позвонить мне завтра." }, { textEn: "She always remembers my birthday.", translationRu: "Она всегда помнит мой день рождения." }] },
  { id: "7", lemma: "water", partOfSpeech: "n", translationRu: "вода", tags: ["A1"], sentences: [{ textEn: "I drink water every day.", translationRu: "Я пью воду каждый день." }, { textEn: "The water is cold.", translationRu: "Вода холодная." }, { textEn: "Can I have some water?", translationRu: "Можно воды?" }] },
  { id: "8", lemma: "time", partOfSpeech: "n", translationRu: "время", tags: ["A1"], sentences: [{ textEn: "I have no time today.", translationRu: "У меня нет времени сегодня." }, { textEn: "What time is it?", translationRu: "Который час?" }, { textEn: "We had a good time.", translationRu: "Мы хорошо провели время." }] },
  { id: "9", lemma: "people", partOfSpeech: "n", translationRu: "люди", tags: ["A1"], sentences: [{ textEn: "Many people like coffee.", translationRu: "Многим людям нравится кофе." }, { textEn: "There were a lot of people.", translationRu: "Там было много людей." }, { textEn: "People often say that.", translationRu: "Люди часто так говорят." }] },
  { id: "10", lemma: "work", partOfSpeech: "v", translationRu: "работать", tags: ["A1"], sentences: [{ textEn: "I work from home.", translationRu: "Я работаю из дома." }, { textEn: "She works in a hospital.", translationRu: "Она работает в больнице." }, { textEn: "This plan will work.", translationRu: "Этот план сработает." }] },
  { id: "11", lemma: "year", partOfSpeech: "n", translationRu: "год", tags: ["A1"], sentences: [{ textEn: "I am twenty years old.", translationRu: "Мне двадцать лет." }, { textEn: "Next year we will travel.", translationRu: "В следующем году мы поедем путешествовать." }, { textEn: "Happy New Year!", translationRu: "С Новым годом!" }] },
  { id: "12", lemma: "day", partOfSpeech: "n", translationRu: "день", tags: ["A1"], sentences: [{ textEn: "Have a nice day.", translationRu: "Хорошего дня." }, { textEn: "I see her every day.", translationRu: "Я вижу её каждый день." }, { textEn: "What day is it today?", translationRu: "Какой сегодня день?" }] },
  { id: "13", lemma: "thing", partOfSpeech: "n", translationRu: "вещь", tags: ["A1"], sentences: [{ textEn: "The same thing happened.", translationRu: "Произошло то же самое." }, { textEn: "I have many things to do.", translationRu: "У меня много дел." }, { textEn: "That is a good thing.", translationRu: "Это хорошо." }] },
  { id: "14", lemma: "know", partOfSpeech: "v", translationRu: "знать", tags: ["A1"], sentences: [{ textEn: "I know her name.", translationRu: "Я знаю её имя." }, { textEn: "We don't know the answer.", translationRu: "Мы не знаем ответ." }, { textEn: "Do you know the way?", translationRu: "Ты знаешь дорогу?" }] },
  { id: "15", lemma: "think", partOfSpeech: "v", translationRu: "думать", tags: ["A1"], sentences: [{ textEn: "I think so.", translationRu: "Я думаю, да." }, { textEn: "She thinks about her family.", translationRu: "Она думает о своей семье." }, { textEn: "Think before you speak.", translationRu: "Подумай, прежде чем говорить." }] },
  { id: "16", lemma: "good", partOfSpeech: "adj", translationRu: "хороший", tags: ["A1"], sentences: [{ textEn: "This is very good.", translationRu: "Это очень хорошо." }, { textEn: "She is a good friend.", translationRu: "Она хороший друг." }, { textEn: "Good luck!", translationRu: "Удачи!" }] },
  { id: "17", lemma: "new", partOfSpeech: "adj", translationRu: "новый", tags: ["A1"], sentences: [{ textEn: "I have a new phone.", translationRu: "У меня новый телефон." }, { textEn: "What's new?", translationRu: "Что новенького?" }, { textEn: "She started a new job.", translationRu: "Она начала новую работу." }] },
  { id: "18", lemma: "want", partOfSpeech: "v", translationRu: "хотеть", tags: ["A1"], sentences: [{ textEn: "I want to learn English.", translationRu: "Я хочу выучить английский." }, { textEn: "Do you want some tea?", translationRu: "Хочешь чаю?" }, { textEn: "She wants a new car.", translationRu: "Она хочет новую машину." }] },
  { id: "19", lemma: "see", partOfSpeech: "v", translationRu: "видеть", tags: ["A1"], sentences: [{ textEn: "I see you tomorrow.", translationRu: "Увидимся завтра." }, { textEn: "Can you see the board?", translationRu: "Ты видишь доску?" }, { textEn: "I see what you mean.", translationRu: "Понимаю, что ты имеешь в виду." }] },
  { id: "20", lemma: "way", partOfSpeech: "n", translationRu: "способ, путь", tags: ["A1"], sentences: [{ textEn: "This is the right way.", translationRu: "Это правильный путь." }, { textEn: "She did it her way.", translationRu: "Она сделала по-своему." }, { textEn: "Which way is the station?", translationRu: "В какую сторону вокзал?" }] },
];

// Expand to 150 with minimal entries (lemma + translation + one generic sentence set)
const MORE_LEMMAS: { lemma: string; translationRu: string; pos?: string }[] = [
  { lemma: "make", translationRu: "делать", pos: "v" }, { lemma: "take", translationRu: "брать", pos: "v" }, { lemma: "come", translationRu: "приходить", pos: "v" }, { lemma: "go", translationRu: "идти", pos: "v" }, { lemma: "get", translationRu: "получать", pos: "v" },
  { lemma: "give", translationRu: "давать", pos: "v" }, { lemma: "find", translationRu: "находить", pos: "v" }, { lemma: "use", translationRu: "использовать", pos: "v" }, { lemma: "tell", translationRu: "рассказывать", pos: "v" }, { lemma: "ask", translationRu: "спрашивать", pos: "v" },
  { lemma: "try", translationRu: "пробовать", pos: "v" }, { lemma: "leave", translationRu: "оставлять", pos: "v" }, { lemma: "call", translationRu: "звонить", pos: "v" }, { lemma: "keep", translationRu: "держать", pos: "v" }, { lemma: "need", translationRu: "нуждаться", pos: "v" },
  { lemma: "feel", translationRu: "чувствовать", pos: "v" }, { lemma: "become", translationRu: "становиться", pos: "v" }, { lemma: "begin", translationRu: "начинать", pos: "v" }, { lemma: "seem", translationRu: "казаться", pos: "v" }, { lemma: "help", translationRu: "помогать", pos: "v" },
  { lemma: "show", translationRu: "показывать", pos: "v" }, { lemma: "hear", translationRu: "слышать", pos: "v" }, { lemma: "play", translationRu: "играть", pos: "v" }, { lemma: "run", translationRu: "бежать", pos: "v" }, { lemma: "move", translationRu: "двигаться", pos: "v" },
  { lemma: "live", translationRu: "жить", pos: "v" }, { lemma: "believe", translationRu: "верить", pos: "v" }, { lemma: "bring", translationRu: "приносить", pos: "v" }, { lemma: "happen", translationRu: "происходить", pos: "v" }, { lemma: "write", translationRu: "писать", pos: "v" },
  { lemma: "sit", translationRu: "сидеть", pos: "v" }, { lemma: "stand", translationRu: "стоять", pos: "v" }, { lemma: "lose", translationRu: "терять", pos: "v" }, { lemma: "pay", translationRu: "платить", pos: "v" }, { lemma: "meet", translationRu: "встречать", pos: "v" },
  { lemma: "include", translationRu: "включать", pos: "v" }, { lemma: "continue", translationRu: "продолжать", pos: "v" }, { lemma: "learn", translationRu: "учить", pos: "v" }, { lemma: "change", translationRu: "менять", pos: "v" }, { lemma: "lead", translationRu: "вести", pos: "v" },
  { lemma: "understand", translationRu: "понимать", pos: "v" }, { lemma: "watch", translationRu: "смотреть", pos: "v" }, { lemma: "follow", translationRu: "следовать", pos: "v" }, { lemma: "stop", translationRu: "останавливать", pos: "v" }, { lemma: "create", translationRu: "создавать", pos: "v" },
  { lemma: "speak", translationRu: "говорить", pos: "v" }, { lemma: "read", translationRu: "читать", pos: "v" }, { lemma: "spend", translationRu: "тратить", pos: "v" }, { lemma: "grow", translationRu: "расти", pos: "v" }, { lemma: "open", translationRu: "открывать", pos: "v" },
  { lemma: "walk", translationRu: "гулять", pos: "v" }, { lemma: "win", translationRu: "выигрывать", pos: "v" }, { lemma: "offer", translationRu: "предлагать", pos: "v" }, { lemma: "allow", translationRu: "позволять", pos: "v" }, { lemma: "love", translationRu: "любить", pos: "v" },
  { lemma: "consider", translationRu: "считать", pos: "v" }, { lemma: "appear", translationRu: "появляться", pos: "v" }, { lemma: "buy", translationRu: "покупать", pos: "v" }, { lemma: "wait", translationRu: "ждать", pos: "v" }, { lemma: "serve", translationRu: "служить", pos: "v" },
  { lemma: "die", translationRu: "умирать", pos: "v" }, { lemma: "send", translationRu: "отправлять", pos: "v" }, { lemma: "expect", translationRu: "ожидать", pos: "v" }, { lemma: "build", translationRu: "строить", pos: "v" }, { lemma: "stay", translationRu: "оставаться", pos: "v" },
  { lemma: "fall", translationRu: "падать", pos: "v" }, { lemma: "cut", translationRu: "резать", pos: "v" }, { lemma: "reach", translationRu: "достигать", pos: "v" }, { lemma: "kill", translationRu: "убивать", pos: "v" }, { lemma: "remain", translationRu: "оставаться", pos: "v" },
  { lemma: "suggest", translationRu: "предлагать", pos: "v" }, { lemma: "raise", translationRu: "поднимать", pos: "v" }, { lemma: "pass", translationRu: "проходить", pos: "v" }, { lemma: "sell", translationRu: "продавать", pos: "v" }, { lemma: "require", translationRu: "требовать", pos: "v" },
  { lemma: "report", translationRu: "сообщать", pos: "v" }, { lemma: "decide", translationRu: "решать", pos: "v" }, { lemma: "pull", translationRu: "тянуть", pos: "v" }, { lemma: "break", translationRu: "ломать", pos: "v" }, { lemma: "push", translationRu: "толкать", pos: "v" },
  { lemma: "point", translationRu: "указывать", pos: "v" }, { lemma: "hold", translationRu: "держать", pos: "v" }, { lemma: "drive", translationRu: "водить", pos: "v" }, { lemma: "carry", translationRu: "нести", pos: "v" }, { lemma: "look", translationRu: "смотреть", pos: "v" },
  { lemma: "place", translationRu: "место", pos: "n" }, { lemma: "number", translationRu: "число", pos: "n" }, { lemma: "part", translationRu: "часть", pos: "n" }, { lemma: "hand", translationRu: "рука", pos: "n" }, { lemma: "eye", translationRu: "глаз", pos: "n" },
  { lemma: "life", translationRu: "жизнь", pos: "n" }, { lemma: "child", translationRu: "ребёнок", pos: "n" }, { lemma: "woman", translationRu: "женщина", pos: "n" }, { lemma: "man", translationRu: "мужчина", pos: "n" }, { lemma: "house", translationRu: "дом", pos: "n" },
  { lemma: "room", translationRu: "комната", pos: "n" }, { lemma: "school", translationRu: "школа", pos: "n" }, { lemma: "country", translationRu: "страна", pos: "n" }, { lemma: "city", translationRu: "город", pos: "n" }, { lemma: "problem", translationRu: "проблема", pos: "n" },
  { lemma: "question", translationRu: "вопрос", pos: "n" }, { lemma: "fact", translationRu: "факт", pos: "n" }, { lemma: "money", translationRu: "деньги", pos: "n" }, { lemma: "story", translationRu: "история", pos: "n" }, { lemma: "right", translationRu: "правый, правильный", pos: "adj" },
  { lemma: "long", translationRu: "длинный", pos: "adj" }, { lemma: "little", translationRu: "маленький", pos: "adj" }, { lemma: "great", translationRu: "великий", pos: "adj" }, { lemma: "other", translationRu: "другой", pos: "adj" }, { lemma: "old", translationRu: "старый", pos: "adj" },
  { lemma: "first", translationRu: "первый", pos: "adj" }, { lemma: "last", translationRu: "последний", pos: "adj" }, { lemma: "next", translationRu: "следующий", pos: "adj" }, { lemma: "same", translationRu: "тот же", pos: "adj" }, { lemma: "different", translationRu: "разный", pos: "adj" },
  { lemma: "important", translationRu: "важный", pos: "adj" }, { lemma: "big", translationRu: "большой", pos: "adj" }, { lemma: "small", translationRu: "маленький", pos: "adj" }, { lemma: "high", translationRu: "высокий", pos: "adj" }, { lemma: "wrong", translationRu: "неправильный", pos: "adj" },
  { lemma: "easy", translationRu: "лёгкий", pos: "adj" }, { lemma: "hard", translationRu: "трудный", pos: "adj" }, { lemma: "true", translationRu: "верный", pos: "adj" }, { lemma: "full", translationRu: "полный", pos: "adj" }, { lemma: "possible", translationRu: "возможный", pos: "adj" },
];

const GENERIC_SENTENCES = [
  { textEn: "Use this word in a sentence.", translationRu: "Употребите это слово в предложении." },
  { textEn: "I use this word often.", translationRu: "Я часто использую это слово." },
  { textEn: "Can you say it again?", translationRu: "Можете повторить?" },
];

function buildFullSeed(): SeedWord[] {
  const list = [...SEED_WORDS];
  let id = 21;
  for (const w of MORE_LEMMAS) {
    list.push({
      id: String(id++),
      lemma: w.lemma,
      partOfSpeech: w.pos,
      translationRu: w.translationRu,
      tags: ["A1"],
      sentences: GENERIC_SENTENCES,
    });
  }
  return list;
}

export const FULL_SEED = buildFullSeed();

export function wordsToDbWords(seed: SeedWord[]): Word[] {
  return seed.map((w) => ({
    id: w.id,
    lemma: w.lemma,
    partOfSpeech: w.partOfSpeech,
    translationRu: w.translationRu,
    frequency: undefined,
    tags: w.tags,
    source: "core" as const,
    cardType: "word" as const,
  }));
}

export function wordsToSentences(seed: SeedWord[]): Omit<GeneratedSentence, "id">[] {
  const out: Omit<GeneratedSentence, "id">[] = [];
  for (const w of seed) {
    for (const s of w.sentences) {
      out.push({ wordId: w.id, textEn: s.textEn, translationRu: s.translationRu, difficultyLevel: "A2" });
    }
  }
  return out;
}
