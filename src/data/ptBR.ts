import type { CombineMode, Freshness, WorkMode } from '../providers/types'

export const PT_BR = {
  appName: 'jobseek',
  appSubtitle:
    'Digite suas palavras-chave e gere links prontos para buscar vagas no Brasil.',
  keywordsLabel: 'Palavras-chave',
  keywordsPlaceholder: 'Ex.: React, Analista Financeiro, C#',
  keywordsHelper:
    'Pressione Enter ou vírgula para separar cada termo. Frases como "Analista Financeiro" ficam juntas.',
  addTermButton: 'Adicionar',
  removeTermPrefix: 'Remover',
  combineLabel: 'Combinar termos',
  combineOptions: [
    { value: 'or' as CombineMode, label: 'Qualquer um (OU)' },
    { value: 'and' as CombineMode, label: 'Todos (E)' },
  ],
  workModeLabel: 'Modalidade',
  workModeOptions: [
    { value: 'all' as WorkMode, label: 'Todas' },
    { value: 'remote' as WorkMode, label: 'Remoto' },
    { value: 'hybrid' as WorkMode, label: 'Híbrido' },
    { value: 'onsite' as WorkMode, label: 'Presencial' },
  ],
  locationLabel: 'Cidade ou estado',
  locationPlaceholder: 'Ex.: São Paulo (padrão: Brasil)',
  freshnessLabel: 'Publicação',
  freshnessOptions: [
    { value: 'any' as Freshness, label: 'Qualquer data' },
    { value: '24h' as Freshness, label: 'Últimas 24h' },
    { value: '7d' as Freshness, label: 'Últimos 7 dias' },
    { value: '30d' as Freshness, label: 'Últimos 30 dias' },
  ],
  setupTitle: 'Configurar busca',
  resultsTitle: 'Links gerados',
  resultsCount: (portals: number, links: number) =>
    `${portals} ${portals === 1 ? 'portal' : 'portais'} · ${links} ${links === 1 ? 'link' : 'links'}`,
  providersTitle: 'Portais ativos',
  openSelectedButton: 'Abrir selecionados',
  clearAllButton: 'Limpar filtros',
  emptyStateTitle: 'Adicione pelo menos uma palavra-chave para gerar os links',
  emptyStateHint:
    'Você pode digitar um cargo, tecnologia ou área acima. Os links aparecem na hora.',
  noProvidersSelected:
    'Nenhum portal ativo. Marque pelo menos um portal acima para ver os links.',
  openLinkButton: 'Abrir',
  copyLinkButton: 'Copiar',
  copiedLinkButton: 'Copiado!',
  popupBlockedNotice: (blockedCount: number) =>
    blockedCount === 1
      ? 'O navegador bloqueou 1 aba automática. Permita pop-ups para este site ou abra o link direto no cartão.'
      : `O navegador bloqueou ${blockedCount} abas automáticas. Permita pop-ups para este site ou abra os links pelos cartões abaixo.`,
} as const
