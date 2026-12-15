import { beforeEach, describe, expect, it } from 'vitest'
import { PROVIDERS_META } from '../../providers/brazilProviders'
import { loadSelectedProviders, saveSelectedProviders } from '../storage'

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

  it('recovers safely from corrupted JSON in localStorage', () => {
    window.localStorage.setItem('jobseek.selectedProviders.v1', '{broken json')

    expect(loadSelectedProviders()).toEqual(PROVIDERS_META.map((p) => p.id))
  })
})
