// Word entries with Russian translation and example sentences.
// Later: sentences will come from Deepseek API.
export interface SentencePair {
  english: string;
  russian: string;
}

export interface WordEntry {
  id: string;
  english: string;
  russian: string;
  sentences: SentencePair[];
}

export const VOCABULARY: WordEntry[] = [
  {
    id: "1",
    english: "hello",
    russian: "привет",
    sentences: [
      { english: "She said hello to me.", russian: "Она поздоровалась со мной." },
      { english: "Hello, how are you today?", russian: "Привет, как ты сегодня?" },
      { english: "I just wanted to say hello.", russian: "Я просто хотел поздороваться." },
    ],
  },
  {
    id: "2",
    english: "world",
    russian: "мир",
    sentences: [
      { english: "The world is full of surprises.", russian: "Мир полон сюрпризов." },
      { english: "She travels around the world.", russian: "Она путешествует по всему миру." },
      { english: "It is a small world after all.", russian: "Ведь мир такой маленький." },
    ],
  },
  {
    id: "3",
    english: "language",
    russian: "язык",
    sentences: [
      { english: "English is a global language.", russian: "Английский — мировой язык." },
      { english: "She is learning a new language.", russian: "Она учит новый язык." },
      { english: "Body language can say a lot.", russian: "Язык тела может многое сказать." },
    ],
  },
  {
    id: "4",
    english: "practice",
    russian: "практика / практиковаться",
    sentences: [
      { english: "Practice makes perfect.", russian: "Повторение — мать учения." },
      { english: "I need to practice more often.", russian: "Мне нужно практиковаться чаще." },
      { english: "She has a lot of practice in teaching.", russian: "У неё большой опыт преподавания." },
    ],
  },
  {
    id: "5",
    english: "beautiful",
    russian: "красивый",
    sentences: [
      { english: "It is a beautiful day today.", russian: "Сегодня прекрасный день." },
      { english: "She has a beautiful voice.", russian: "У неё красивый голос." },
      { english: "The view from here is beautiful.", russian: "Вид отсюда прекрасный." },
    ],
  },
  {
    id: "6",
    english: "remember",
    russian: "помнить",
    sentences: [
      { english: "I cannot remember his name.", russian: "Я не могу вспомнить его имя." },
      { english: "Remember to call me tomorrow.", russian: "Не забудь позвонить мне завтра." },
      { english: "She always remembers my birthday.", russian: "Она всегда помнит мой день рождения." },
    ],
  },
];

export function getRandomWordEntry(): WordEntry {
  return VOCABULARY[Math.floor(Math.random() * VOCABULARY.length)];
}

export function getWordEntryById(id: string): WordEntry | undefined {
  return VOCABULARY.find((w) => w.id === id);
}
