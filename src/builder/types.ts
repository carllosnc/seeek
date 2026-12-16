export interface ExperienceEntry {
  id: string
  role: string
  company: string
  period: string
  bullets: string[]
}

export interface EducationEntry {
  id: string
  degree: string
  institution: string
  period: string
}

export interface ResumeDraft {
  fullName: string
  targetTitle: string
  email: string
  phone: string
  location: string
  links: string
  summary: string
  skills: string[]
  experience: ExperienceEntry[]
  education: EducationEntry[]
}

export function createEmptyDraft(targetTitle = ''): ResumeDraft {
  return {
    fullName: '',
    targetTitle,
    email: '',
    phone: '',
    location: '',
    links: '',
    summary: '',
    skills: [],
    experience: [
      {
        id: 'exp-1',
        role: '',
        company: '',
        period: '',
        bullets: [''],
      },
    ],
    education: [
      {
        id: 'edu-1',
        degree: '',
        institution: '',
        period: '',
      },
    ],
  }
}
