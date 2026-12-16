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
  tabSearch: 'Buscar vagas',
  tabAts: 'Verificar currículo (ATS)',
  atsSetupTitle: 'Enviar currículo',
  atsResultsTitle: 'Diagnóstico ATS',
  atsDropzoneTitle: 'Arraste seu currículo em PDF ou DOCX',
  atsDropzoneHint: 'Ou clique para selecionar no computador (máx. 5 MB). Nada sai do seu navegador.',
  atsSelectFileButton: 'Escolher PDF ou DOCX',
  atsReplaceFileButton: 'Atualizar currículo',
  atsAnalyzing: 'Analisando currículo...',
  atsTargetTitle: 'Vaga e palavras-chave',
  atsActiveKeywordsLabel: 'Palavras-chave da busca:',
  atsNoActiveKeywords: 'Nenhuma palavra-chave ativa na aba Buscar vagas.',
  atsJobDescriptionLabel: 'Descrição da vaga (opcional)',
  atsJobDescriptionPlaceholder:
    'Cole os requisitos da vaga para comparar as palavras-chave com o seu currículo...',
  atsClearButton: 'Limpar análise',
  atsEmptyTitle: 'Envie um currículo em PDF ou DOCX para calcular sua nota ATS',
  atsEmptyHint:
    'O verificador avalia leitura do robô, layout sem tabelas/colunas, contato, seções padrão, métricas e aderência de palavras-chave.',
  atsImprovementsTitle: 'O que precisa melhorar',
  atsAllGoodTitle: 'Nenhum ponto crítico ou ajuste pendente encontrado.',
  atsPassedTitle: 'O que já está certo',
  atsKeywordsTitle: 'Palavras-chave analisadas',
  atsMatchedLabel: 'Encontradas',
  atsMissingLabel: 'Faltando',
  atsMetaPages: (pages: number, words: number, format: string) =>
    `${format.toUpperCase()} · ${pages} ${pages === 1 ? 'página' : 'páginas'} · ${words} palavras`,
} as const
