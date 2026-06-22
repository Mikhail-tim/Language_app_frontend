// Phrasal verbs and collocations for the app (same repetition flow as words).

import type { Word } from "@/lib/db/schema";
import type { GeneratedSentence } from "@/lib/db/schema";

export interface SeedPhrase {
  id: string;
  expression: string;
  translationRu: string;
  sentences: { textEn: string; translationRu: string }[];
}

export const SEED_PHRASES: SeedPhrase[] = [
  {
    id: "ph_1",
    expression: "look after",
    translationRu: "заботиться, присматривать",
    sentences: [
      { textEn: "Can you look after my dog this weekend?", translationRu: "Можешь присмотреть за моей собакой в эти выходные?" },
      { textEn: "She looks after her younger brother.", translationRu: "Она присматривает за младшим братом." },
      { textEn: "I need someone to look after my plants.", translationRu: "Мне нужен кто-то, кто присмотрит за моими растениями." },
    ],
  },
  {
    id: "ph_2",
    expression: "give up",
    translationRu: "сдаваться, бросать",
    sentences: [
      { textEn: "Don't give up! Keep trying.", translationRu: "Не сдавайся! Продолжай пытаться." },
      { textEn: "He gave up smoking last year.", translationRu: "Он бросил курить в прошлом году." },
      { textEn: "I will never give up on you.", translationRu: "Я никогда не сдамся и не откажусь от тебя." },
    ],
  },
  {
    id: "ph_3",
    expression: "find out",
    translationRu: "узнавать, выяснять",
    sentences: [
      { textEn: "I need to find out the truth.", translationRu: "Мне нужно узнать правду." },
      { textEn: "Did you find out what time the train leaves?", translationRu: "Ты выяснил, во сколько уезжает поезд?" },
      { textEn: "We found out that he was right.", translationRu: "Мы узнали, что он был прав." },
    ],
  },
  {
    id: "ph_4",
    expression: "take care",
    translationRu: "беречься, заботиться",
    sentences: [
      { textEn: "Take care of yourself.", translationRu: "Береги себя." },
      { textEn: "She takes care of the children.", translationRu: "Она заботится о детях." },
      { textEn: "Take care when you cross the road.", translationRu: "Осторожнее при переходе дороги." },
    ],
  },
  {
    id: "ph_5",
    expression: "get up",
    translationRu: "вставать",
    sentences: [
      { textEn: "I get up at seven every day.", translationRu: "Я встаю в семь каждый день." },
      { textEn: "Get up from the chair.", translationRu: "Встань со стула." },
      { textEn: "She got up and left the room.", translationRu: "Она встала и вышла из комнаты." },
    ],
  },
  {
    id: "ph_6",
    expression: "turn on",
    translationRu: "включать",
    sentences: [
      { textEn: "Turn on the light, please.", translationRu: "Включи свет, пожалуйста." },
      { textEn: "She turned on the TV.", translationRu: "Она включила телевизор." },
      { textEn: "Can you turn on the heating?", translationRu: "Можешь включить отопление?" },
    ],
  },
  {
    id: "ph_7",
    expression: "turn off",
    translationRu: "выключать",
    sentences: [
      { textEn: "Turn off your phone in class.", translationRu: "Выключи телефон на уроке." },
      { textEn: "He turned off the computer.", translationRu: "Он выключил компьютер." },
      { textEn: "Don't forget to turn off the lights.", translationRu: "Не забудь выключить свет." },
    ],
  },
  {
    id: "ph_8",
    expression: "look for",
    translationRu: "искать",
    sentences: [
      { textEn: "I am looking for my keys.", translationRu: "Я ищу свои ключи." },
      { textEn: "She looked for a new job.", translationRu: "Она искала новую работу." },
      { textEn: "What are you looking for?", translationRu: "Что ты ищешь?" },
    ],
  },
  {
    id: "ph_9",
    expression: "wake up",
    translationRu: "просыпаться",
    sentences: [
      { textEn: "I wake up at six.", translationRu: "Я просыпаюсь в шесть." },
      { textEn: "Wake up! We are late.", translationRu: "Просыпайся! Мы опаздываем." },
      { textEn: "She woke up early today.", translationRu: "Она проснулась рано сегодня." },
    ],
  },
  {
    id: "ph_10",
    expression: "sit down",
    translationRu: "садиться",
    sentences: [
      { textEn: "Please sit down.", translationRu: "Пожалуйста, садитесь." },
      { textEn: "He sat down on the sofa.", translationRu: "Он сел на диван." },
      { textEn: "Sit down and relax.", translationRu: "Сядь и расслабься." },
    ],
  },
];

export function phrasesToDbWords(): Word[] {
  return SEED_PHRASES.map((p) => ({
    id: p.id,
    lemma: p.expression,
    translationRu: p.translationRu,
    tags: ["phrasal", "A2"],
    source: "core",
    expression: p.expression,
    cardType: "phrase",
  }));
}

export function phrasesToSentences(): Omit<GeneratedSentence, "id">[] {
  const out: Omit<GeneratedSentence, "id">[] = [];
  for (const p of SEED_PHRASES) {
    for (const s of p.sentences) {
      out.push({
        wordId: p.id,
        textEn: s.textEn,
        translationRu: s.translationRu,
        difficultyLevel: "A2",
      });
    }
  }
  return out;
}
