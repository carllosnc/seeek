import { beforeEach, describe, expect, it } from 'vitest'
import { PROVIDERS_META } from '../../providers/brazilProviders'
import type { SearchQuery } from '../../providers/types'
import {
  deletePreset,
  loadPresets,
  loadSelectedProviders,
  savePreset,
  saveSelectedProviders,
} from '../storage'

const sampleQuery: SearchQuery = {
  terms: ['React', 'TypeScript'],
  draftTerm: '',
  excludeTerms: ['Estagio'],
  draftExclude: '',
  combineMode: 'or',
  workMode: 'remote',
  location: 'Brasil',
  freshness: '7d',
  includeHiringPosts: true,
}

describe('storage helpers', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('defaults to all providers when localStorage is empty', () => {
    expect(loadSelectedProviders()).toEqual(PROVIDERS_META.map((p) => p.id))
  })

  it('saves and reloads selected providers while filtering unknown IDs', () => {
    saveSelectedProviders(['linkedin_jobs', 'gupy'])
    expect(loadSelectedProviders()).toEqual(['linkedin_jobs', 'gupy'])

    window.localStorage.setItem(
      'jobseek.selectedProviders.v1',
      JSON.stringify(['linkedin_jobs', 'invalid_provider']),
    )
    expect(loadSelectedProviders()).toEqual(['linkedin_jobs'])
  })

  it('recovers safely from corrupted JSON in localStorage', () => {
    window.localStorage.setItem('jobseek.selectedProviders.v1', '{broken json')
    window.localStorage.setItem('jobseek.presets.v1', 'not valid json')

    expect(loadSelectedProviders()).toEqual(PROVIDERS_META.map((p) => p.id))
    expect(loadPresets()).toEqual([])
  })

  it('saves presets newest-first and deletes by id', () => {
    const first = savePreset('  Vagas React  ', sampleQuery)
    expect(first).toHaveLength(1)
    expect(first[0].name).toBe('Vagas React')

    const second = savePreset('Vagas Node', {
      ...sampleQuery,
      terms: ['Node.js'],
    })
    expect(second).toHaveLength(2)
    expect(second[0].name).toBe('Vagas Node')
    expect(loadPresets()).toHaveLength(2)

    const afterDelete = deletePreset(second[0].id)
    expect(afterDelete).toHaveLength(1)
    expect(afterDelete[0].name).toBe('Vagas React')
  })
})
