import { createContext, useContext } from 'react'
export type Lang = 'zh' | 'en'
export const LangCtx = createContext<Lang>('zh')
export const useLang = () => useContext(LangCtx)

const S = {
  home: ['首页', 'Home'], review: ['复习', 'Review'], glossary: ['词汇表', 'Glossary'], grammarRef: ['语法', 'Grammar'],
  conj: ['动词变位', 'Conjugation'], verbChart: ['动词总表', 'Verb chart'], signOut: ['退出', 'Sign out'], signIn: ['登录', 'Sign in'], email: ['邮箱', 'Email'],
  password: ['密码', 'Password'], unit: ['单元', 'Unit'], lesson: ['第{n}课', 'Lesson {n}'], dialogues: ['课文', 'Texts'],
  vocabulary: ['词汇', 'Vocabulary'], grammar: ['语法', 'Grammar'], notes: ['注释', 'Notes'], savoirDire: ['学会说', 'Phrases'],
  exercises: ['练习', 'Exercises'], culture: ['文化', 'Culture'], check: ['检查', 'Check'], showAnswer: ['看答案', 'Show answer'],
  retry: ['重做', 'Try again'], correct: ['正确！', 'Correct!'], wrong: ['再想想', 'Not quite'], answer: ['答案', 'Answer'],
  iWasRight: ['我答对了', 'I was right'], done: ['完成', 'Done'], markDone: ['标记完成', 'Mark as done'],
  dueCards: ['张卡片待复习', 'cards to review'], startReview: ['开始复习', 'Start review'], again: ['忘了', 'Again'],
  hard: ['困难', 'Hard'], good: ['记得', 'Good'], easy: ['简单', 'Easy'], reveal: ['翻面', 'Show'],
  noDue: ['今天没有待复习的卡片。可以学习新单词：', 'Nothing due today. Learn new words from:'],
  addCards: ['加入复习', 'Add to review'], added: ['已加入', 'Added'], search: ['搜索…', 'Search…'],
  workbook: ['练习册', 'Workbook'], student: ['课本', 'Student book'], model: ['示例', 'Model'], transcript: ['听力文本', 'Transcript'],
  yourTurn: ['口头或书面练习，可对照示例。', 'Practise aloud or in writing; compare with the model.'],
  unofficial: ['答案非官方', 'unofficial answer'], progress: ['进度', 'Progress'], who: ['你是谁？', "Who's learning?"],
  newProfile: ['新名字', 'New name'], go: ['开始', 'Start'], loading: ['加载中…', 'Loading…'], score: ['得分', 'Score'],
  notebook: ['我的笔记', 'My notes'], byDay: ['按日期', 'By day'], myWords: ['我的单词', 'Vocabulary'], reviewAll: ['复习全部 {n} 个单词', 'Review all {n} words'],
  practiseAgain: ['再来一遍', 'Go again'], backToWords: ['返回我的单词', 'Back to Vocabulary'], left: ['张剩余', 'left'], corrections: ['改正', 'Corrections'],
  sentences: ['句子', 'Sentences'], noFixes: ['没有错误，太棒了！', 'No mistakes so far. Bravo !'],
  more: ['详情', 'More'], less: ['收起', 'Less'], showTips: ['显示所有提示和例句', 'Show all tips and examples'],
  order: ['顺序', 'Order'], oldestFirst: ['从旧到新', 'Oldest first'], latestFirst: ['从新到旧', 'Latest first'],
  noNotes: ['还没有笔记。把今天的笔记拍照发给 Claude，检查后会显示在这里。', 'No notes yet. Send Claude a photo of today\'s notes and they will appear here once checked.'],
  learnNew: ['学新词', 'Learn new'], streak: ['连续天数', 'Day streak'], wordsKnown: ['已掌握单词', 'Words learned'],
  exDone: ['完成练习', 'Exercises done'], continue: ['继续学习', 'Continue'], all: ['全部', 'All'],
} as const
export function t(lang: Lang, k: keyof typeof S, vars: Record<string, any> = {}) {
  let s: string = S[k][lang === 'zh' ? 0 : 1]
  for (const [a, b] of Object.entries(vars)) s = s.replace(`{${a}}`, String(b))
  return s
}
export const tx = (lang: Lang, o: any): string => (o ? o[lang] || o.en || o.zh || o.fr || '' : '')
