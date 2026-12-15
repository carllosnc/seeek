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

  it('falls back to default providers when non-empty array contains only invalid ids and deduplicates valid ones', () => {
    window.localStorage.setItem(
      'jobseek.selectedProviders.v1',
      JSON.stringify(['invalid_provider', 123]),
    )
    expect(loadSelectedProviders()).toEqual(PROVIDERS_META.map((p) => p.id))

    window.localStorage.setItem(
      'jobseek.selectedProviders.v1',
      JSON.stringify(['gupy', 'gupy', 'linkedin_jobs']),
    )
    expect(loadSelectedProviders()).toEqual(['gupy', 'linkedin_jobs'])

    window.localStorage.setItem('jobseek.selectedProviders.v1', JSON.stringify([]))
    expect(loadSelectedProviders()).toEqual([])
  })

  it('rejects wrong-shape presets such as non-string terms or blank names', () => {
    window.localStorage.setItem(
      'jobseek.presets.v1',
      JSON.stringify([
        {
          id: 'bad-terms',
          name: 'Corrupted',
          createdAt: 1000,
          query: { ...sampleQuery, terms: [123, null] },
        },
        {
          id: 'bad-name',
          name: '   ',
          createdAt: 1000,
          query: sampleQuery,
        },
        {
          id: 'good-preset',
          name: 'Valid Preset',
          createdAt: 2000,
          query: { ...sampleQuery, terms: ['React', 'react'] },
        },
      ]),
    )

    const loaded = loadPresets()
    expect(loaded).toHaveLength(1)
    expect(loaded[0].id).toBe('good-preset')
    expect(loaded[0].query.terms).toEqual(['React'])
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
