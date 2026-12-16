export type ResumeFormat = 'pdf' | 'docx'

export type AtsCategoryId =
  | 'readability'
  | 'layout'
  | 'structure'
  | 'impact'
  | 'keywords'

export type AtsCheckStatus = 'pass' | 'warn' | 'fail'

export type AtsTier = 'excellent' | 'good' | 'fair' | 'critical'

export interface ExtractedResume {
  fileName: string
  fileSize: number
  format: ResumeFormat
  text: string
  headerFooterText: string
  lines: string[]
  pageCount: number
  wordCount: number
  bulletCount: number
  tableCount: number
  textBoxCount: number
  imageCount: number
  hasMultiColumnLayout: boolean
  fonts: string[]
  hasMojibake: boolean
}

export interface AtsCheckItem {
  id: string
  category: AtsCategoryId
  status: AtsCheckStatus
  score: number
  maxScore: number
  title: string
  detail: string
  suggestion?: string
}

export interface AtsCategoryScore {
  id: AtsCategoryId
  label: string
  score: number
  maxScore: number
}

export interface AnalyzeOptions {
  searchKeywords: string[]
  jobDescription: string
}

export interface AtsReport {
  score: number
  tier: AtsTier
  tierLabel: string
  summary: string
  fileName: string
  format: ResumeFormat
  pageCount: number
  wordCount: number
  categories: AtsCategoryScore[]
  checks: AtsCheckItem[]
  matchedKeywords: string[]
  missingKeywords: string[]
  hasTargetKeywords: boolean
}
