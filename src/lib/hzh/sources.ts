export type SourceKind = 'author' | 'bibliography' | 'tradition' | 'program' | 'unverified'

export const SOURCE_LABEL: Record<SourceKind, string> = {
  author: '作者专栏原论',
  bibliography: '书目',
  tradition: '传统通例',
  program: '程序推演（仅供参考）',
  unverified: '原书目录条目（公式未公开/未核实）',
}

export const DISCLAIMER =
  '依据黄智华自然节律派理论整理，仅供文化与历史研究及个人记录，不构成投资建议。'

export const PROGRAM_NOTE =
  '程序依据黄智华立春四柱思路自动生成，非作者原文，不构成投资建议。'
