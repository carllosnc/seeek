import { extractTargetKeywords, matchResumeKeywords, normalizeForMatch } from './keywords'
import type {
  AnalyzeOptions,
  AtsCategoryId,
  AtsCategoryScore,
  AtsCheckItem,
  AtsReport,
  AtsTier,
  ExtractedResume,
} from './types'

const CATEGORY_META: Array<{ id: AtsCategoryId; label: string; maxScore: number }> = [
  { id: 'readability', label: 'Leitura do arquivo', maxScore: 25 },
  { id: 'layout', label: 'Layout para ATS', maxScore: 20 },
  { id: 'structure', label: 'Contato e seções', maxScore: 20 },
  { id: 'impact', label: 'Impacto e clareza', maxScore: 15 },
  { id: 'keywords', label: 'Palavras-chave', maxScore: 20 },
]

const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i
const PHONE_RE = /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{2}\)?[\s.-]?)?\d{4,5}[-\s.]\d{4}/
const LINK_RE = /(?:linkedin\.com|github\.com|gitlab\.com|behance\.net|https?:\/\/)/i

const SECTION_GROUPS: Array<{ key: string; label: string; patterns: RegExp[] }> = [
  {
    key: 'summary',
    label: 'Resumo / Objetivo',
    patterns: [/^(resumo|resumo profissional|sobre|perfil|objetivo|summary|professional summary|profile|about)$/],
  },
  {
    key: 'experience',
    label: 'Experiência',
    patterns: [/^(experiencia|experiencia profissional|historico profissional|experiencias|experience|work experience|employment)$/],
  },
  {
    key: 'education',
    label: 'Formação',
    patterns: [/^(formacao|formacao academica|educacao|escolaridade|education|academic)$/],
  },
  {
    key: 'skills',
    label: 'Habilidades',
    patterns: [/^(habilidades|competencias|conhecimentos|tecnologias|skills|technical skills|core competencies)$/],
  },
]

const FULL_MONTH_DATE_RE =
  /(?:jan(?:eiro)?|fev(?:ereiro)?|mar(?:co)?|abr(?:il)?|mai(?:o)?|jun(?:ho)?|jul(?:ho)?|ago(?:sto)?|set(?:embro)?|out(?:ubro)?|nov(?:embro)?|dez(?:embro)?|feb|apr|may|aug|sep|oct|dec)\s*[/. -]?\s*(?:19|20)\d{2}|(?:0?[1-9]|1[0-2])\/(?:19|20)\d{2}/gi

const YEAR_RANGE_RE = /\b(?:19|20)\d{2}\s*[-–a]\s*(?:(?:19|20)\d{2}|atual|presente|present)\b/gi

const METRIC_RE =
  /(?:R\$\s?\d+(?:[.,]\d+)?|\$\s?\d+(?:[.,]\d+)?|\b\d+(?:[.,]\d+)?\s?%|\b\d+(?:[.,]\d+)?x\b|\b\d+\s*(?:mil|milhoes|k|m|clientes|usuarios|usuários|pessoas|projetos|horas|dias|meses)\b)/gi

const ACTION_VERB_RE =
  /\b(?:desenvolvi|liderei|implementei|reduzi|aumentei|gerenciei|otimizei|arquitetei|criei|coordenei|automatizei|estruturei|entreguei|conduzi|melhorei|construi|built|led|developed|implemented|reduced|increased|managed|optimized|designed|launched|automated)\b/i

const PASSIVE_PHRASE_RE = /\b(?:responsavel por|auxiliava|responsible for|duties included)\b/i

const CPF_RE = /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/
const SENSITIVE_BR_DOC_RE = /\b(?:cpf|rg|cnh|titulo de eleitor)\b/i
const SYMBOL_TRAP_RE = /[★☆▪▫➤➢✓✔✖✗❤🔥🚀💼📌📞✉]/u

const GENERAL_SKILL_TERMS = [
  'react',
  'typescript',
  'javascript',
  'node.js',
  'python',
  'java',
  'c#',
  '.net',
  'sql',
  'postgresql',
  'docker',
  'aws',
  'git',
  'excel',
  'power bi',
  'scrum',
  'kanban',
  'api',
  'gestao',
  'lideranca',
  'analise',
  'vendas',
  'marketing',
  'financeiro',
  'ingles',
]

function scoreTier(score: number): { tier: AtsTier; label: string; summary: string } {
  if (score >= 85) {
    return {
      tier: 'excellent',
      label: 'Excelente',
      summary: 'Seu currículo está bem estruturado para leitura automática por robôs ATS.',
    }
  }
  if (score >= 70) {
    return {
      tier: 'good',
      label: 'Bom',
      summary: 'Boa base para ATS, com alguns pontos fáceis de ajustar para subir sua nota.',
    }
  }
  if (score >= 50) {
    return {
      tier: 'fair',
      label: 'Regular',
      summary: 'O robô lê parte do currículo, mas há riscos de perda de dados ou baixa aderência.',
    }
  }
  return {
    tier: 'critical',
    label: 'Crítico',
    summary: 'Alto risco de rejeição ou leitura incorreta pelo ATS. Corrija os bloqueios abaixo primeiro.',
  }
}

function detectStandardSections(lines: string[]): { found: string[]; missing: string[] } {
  const normalizedLines = lines.map((line) => normalizeForMatch(line))
  const found: string[] = []
  const missing: string[] = []

  for (const group of SECTION_GROUPS) {
    const matched = normalizedLines.some((line) => {
      if (group.patterns.some((re) => re.test(line))) return true
      // Also match headings like "Experiência Profissional:" or short header lines
      const trimmed = line.replace(/:$/, '').trim()
      return trimmed.length <= 36 && group.patterns.some((re) => re.test(trimmed))
    })
    if (matched) found.push(group.label)
    else missing.push(group.label)
  }

  return { found, missing }
}

/**
 * Evaluates an extracted PDF or DOCX resume against real ATS parsing and content best practices.
 */
export function analyzeResume(
  extracted: ExtractedResume,
  options: AnalyzeOptions,
): AtsReport {
  const checks: AtsCheckItem[] = []
  const bodyText = extracted.text
  const allText = [bodyText, extracted.headerFooterText].filter(Boolean).join('\n')

  // 1. Leitura do arquivo (25 pts)
  const cleanFileName = /^[a-zA-Z0-9._-]+$/.test(extracted.fileName) && !/(?:final|v\d+|copia|copy)/i.test(extracted.fileName)
  const formatTip =
    extracted.format === 'pdf'
      ? 'Prefira .docx como arquivo principal quando a vaga não exigir PDF.'
      : ''
  const nameTip = !cleanFileName
    ? 'Renomeie o arquivo sem espaços ou sufixos como "_final" (ex: Nome-Sobrenome-Curriculo.docx).'
    : ''
  const fileSuggestion = [nameTip, formatTip].filter(Boolean).join(' ') || undefined

  checks.push({
    id: 'valid_file',
    category: 'readability',
    status: 'pass',
    score: 5,
    maxScore: 5,
    title: `Formato ${extracted.format.toUpperCase()} válido`,
    detail: `Arquivo ${extracted.fileName} dentro do limite de tamanho e aceito pelos principais ATS.`,
    ...(fileSuggestion ? { suggestion: fileSuggestion } : {}),
  })

  if (extracted.wordCount >= 80) {
    checks.push({
      id: 'selectable_text',
      category: 'readability',
      status: 'pass',
      score: 12,
      maxScore: 12,
      title: 'Texto selecionável detectado',
      detail: `Foram extraídas ${extracted.wordCount} palavras de texto real.`,
    })
  } else if (extracted.wordCount >= 30) {
    checks.push({
      id: 'selectable_text',
      category: 'readability',
      status: 'warn',
      score: 5,
      maxScore: 12,
      title: 'Pouco texto legível encontrado',
      detail: `Apenas ${extracted.wordCount} palavras foram extraídas pelo leitor automático.`,
      suggestion:
        'Evite exportar o currículo como imagem ou pelo Canva sem camada de texto. Gere o PDF direto do Word ou Google Docs.',
    })
  } else {
    checks.push({
      id: 'selectable_text',
      category: 'readability',
      status: 'fail',
      score: 0,
      maxScore: 12,
      title: 'Currículo sem texto selecionável (imagem ou escaneado)',
      detail: 'O robô ATS enxerga este arquivo quase em branco.',
      suggestion:
        'Exporte novamente como PDF com texto real ou DOCX direto do Microsoft Word, Google Docs ou LibreOffice.',
    })
  }

  if (extracted.wordCount < 30) {
    checks.push({
      id: 'ideal_length',
      category: 'readability',
      status: 'fail',
      score: 0,
      maxScore: 5,
      title: 'Extensão não pôde ser validada',
      detail: 'Sem texto suficiente para medir o tamanho do currículo.',
      suggestion: 'Mantenha o currículo entre 1 e 2 páginas (cerca de 250 a 900 palavras).',
    })
  } else if (extracted.format === 'pdf') {
    if (extracted.pageCount <= 2) {
      checks.push({
        id: 'ideal_length',
        category: 'readability',
        status: 'pass',
        score: 5,
        maxScore: 5,
        title: `Extensão ideal (${extracted.pageCount} ${extracted.pageCount === 1 ? 'página' : 'páginas'})`,
        detail: 'Tamanho enxuto para triagem automática e leitura rápida por recrutadores.',
      })
    } else if (extracted.pageCount === 3) {
      checks.push({
        id: 'ideal_length',
        category: 'readability',
        status: 'warn',
        score: 3,
        maxScore: 5,
        title: 'Currículo com 3 páginas',
        detail: 'Currículos longos demais diluem palavras-chave e cansam a leitura.',
        suggestion: 'Tente resumir experiências antigas para fechar em 1 ou 2 páginas.',
      })
    } else {
      checks.push({
        id: 'ideal_length',
        category: 'readability',
        status: 'fail',
        score: 1,
        maxScore: 5,
        title: `Currículo longo (${extracted.pageCount} páginas)`,
        detail: 'Acima de 3 páginas costuma prejudicar a triagem e a objetividade.',
        suggestion: 'Foque nos últimos 8 a 10 anos de experiência e reduza para no máximo 2 páginas.',
      })
    }
  } else {
    if (extracted.wordCount >= 220 && extracted.wordCount <= 1050) {
      checks.push({
        id: 'ideal_length',
        category: 'readability',
        status: 'pass',
        score: 5,
        maxScore: 5,
        title: `Extensão equilibrada (${extracted.wordCount} palavras)`,
        detail: 'Volume adequado para caber em 1 a 2 páginas sem excesso.',
      })
    } else {
      checks.push({
        id: 'ideal_length',
        category: 'readability',
        status: 'warn',
        score: 3,
        maxScore: 5,
        title:
          extracted.wordCount < 220
            ? `Currículo curto (${extracted.wordCount} palavras)`
            : `Currículo extenso (${extracted.wordCount} palavras)`,
        detail:
          extracted.wordCount < 220
            ? 'Poucos detalhes podem reduzir seu match em filtros de habilidades.'
            : 'Textos muito longos podem passar de 2 páginas e diluir palavras-chave.',
        suggestion: 'Mire entre 250 e 900 palavras com foco em entregas recentes.',
      })
    }
  }

  checks.push(
    extracted.hasMojibake
      ? {
          id: 'encoding_clean',
          category: 'readability',
          status: 'fail',
          score: 0,
          maxScore: 3,
          title: 'Caracteres corrompidos na leitura',
          detail: 'Algumas fontes geraram símbolos ilegíveis durante a extração.',
          suggestion: 'Troque para fontes padrão (Arial, Calibri, Helvetica ou Georgia).',
        }
      : {
          id: 'encoding_clean',
          category: 'readability',
          status: 'pass',
          score: 3,
          maxScore: 3,
          title: 'Codificação de texto limpa',
          detail: 'Nenhum caractere corrompido detectado na leitura.',
        },
  )

  // 2. Layout seguro para ATS (20 pts)
  checks.push(
    extracted.hasMultiColumnLayout
      ? {
          id: 'single_column',
          category: 'layout',
          status: 'fail',
          score: 0,
          maxScore: 7,
          title: 'Layout em múltiplas colunas detectado',
          detail:
            'Robôs como a Gupy leem da esquerda para a direita e podem misturar textos de colunas vizinhas.',
          suggestion: 'Use layout de coluna única, de cima para baixo.',
        }
      : {
          id: 'single_column',
          category: 'layout',
          status: 'pass',
          score: 7,
          maxScore: 7,
          title: 'Fluxo em coluna única',
          detail: 'A ordem de leitura segue de cima para baixo sem barras laterais concorrentes.',
        },
  )

  if (extracted.format === 'docx') {
    const traps = extracted.tableCount + extracted.textBoxCount
    if (traps > 0) {
      checks.push({
        id: 'no_tables_or_textboxes',
        category: 'layout',
        status: 'fail',
        score: 0,
        maxScore: 7,
        title: `Tabelas (${extracted.tableCount}) ou caixas de texto (${extracted.textBoxCount}) no DOCX`,
        detail:
          'Tabelas e caixas de texto fragmentam cargos e datas ou são ignoradas por parsers ATS.',
        suggestion:
          'Remova tabelas e caixas de texto e alinhe datas usando tabulação ou texto simples.',
      })
    } else {
      checks.push({
        id: 'no_tables_or_textboxes',
        category: 'layout',
        status: 'pass',
        score: 7,
        maxScore: 7,
        title: 'Sem tabelas ou caixas de texto',
        detail: 'O conteúdo está em parágrafos normais fáceis de extrair.',
      })
    }
  } else {
    if (extracted.imageCount > 2) {
      checks.push({
        id: 'no_tables_or_textboxes',
        category: 'layout',
        status: 'warn',
        score: 4,
        maxScore: 7,
        title: `Muitos elementos gráficos no PDF (${extracted.imageCount})`,
        detail: 'Ícones, gráficos ou barras de habilidade visuais não são lidos pelo ATS.',
        suggestion:
          'Substitua gráficos de nível (ex.: barrinhas de Inglês/Python) por texto simples.',
      })
    } else {
      checks.push({
        id: 'no_tables_or_textboxes',
        category: 'layout',
        status: 'pass',
        score: 7,
        maxScore: 7,
        title: 'PDF sem excesso de elementos visuais',
        detail: 'Sem gráficos ou imagens atrapalhando a leitura.',
      })
    }
  }

  const contactInBody = EMAIL_RE.test(bodyText) || PHONE_RE.test(bodyText)
  const contactInHeaderOnly =
    !contactInBody &&
    (EMAIL_RE.test(extracted.headerFooterText) ||
      PHONE_RE.test(extracted.headerFooterText) ||
      LINK_RE.test(extracted.headerFooterText))

  if (contactInHeaderOnly) {
    checks.push({
      id: 'no_header_footer_trap',
      category: 'layout',
      status: 'fail',
      score: 0,
      maxScore: 6,
      title: 'Contato preso no cabeçalho ou rodapé',
      detail: 'Vários sistemas ATS ignoram texto colocado dentro do cabeçalho/rodapé do documento.',
      suggestion: 'Mova nome, e-mail, telefone e LinkedIn para as primeiras linhas do corpo principal.',
    })
  } else {
    checks.push({
      id: 'no_header_footer_trap',
      category: 'layout',
      status: 'pass',
      score: 6,
      maxScore: 6,
      title: 'Contato no corpo principal do texto',
      detail: 'Dados de contato não dependem de cabeçalho ou rodapé oculto.',
    })
  }

  // 3. Contato e seções padrão (20 pts)
  const hasEmail = EMAIL_RE.test(allText)
  const hasPhone = PHONE_RE.test(allText)
  const hasLink = LINK_RE.test(allText)
  const contactScore = (hasEmail ? 3 : 0) + (hasPhone ? 3 : 0) + (hasLink ? 2 : 0)
  const missingContacts = [
    !hasEmail ? 'e-mail' : null,
    !hasPhone ? 'telefone' : null,
    !hasLink ? 'LinkedIn ou portfólio' : null,
  ].filter(Boolean)

  checks.push({
    id: 'contact_info',
    category: 'structure',
    status: contactScore === 8 ? 'pass' : contactScore >= 6 ? 'warn' : 'fail',
    score: contactScore,
    maxScore: 8,
    title:
      missingContacts.length === 0
        ? 'Dados de contato completos'
        : `Faltando contato: ${missingContacts.join(', ')}`,
    detail:
      missingContacts.length === 0
        ? 'E-mail, telefone e link profissional encontrados.'
        : 'Recrutadores e parsers precisam desses campos logo no topo.',
    suggestion:
      missingContacts.length > 0
        ? `Inclua ${missingContacts.join(', ')} em texto simples no topo do currículo.`
        : undefined,
  })

  const sections = detectStandardSections(extracted.lines)
  const sectionsScore = sections.found.length * 2
  checks.push({
    id: 'standard_headings',
    category: 'structure',
    status:
      sections.found.length >= 4
        ? 'pass'
        : sections.found.length >= 2
          ? 'warn'
          : 'fail',
    score: sectionsScore,
    maxScore: 8,
    title:
      sections.found.length >= 4
        ? 'Seções padrão reconhecidas (4/4)'
        : `Seções padrão encontradas: ${sections.found.length}/4`,
    detail:
      sections.found.length > 0
        ? `Detectadas: ${sections.found.join(', ')}.`
        : 'Nenhuma seção padrão reconhecida.',
    suggestion:
      sections.missing.length > 0
        ? `Use títulos tradicionais para: ${sections.missing.join(', ')}. Evite títulos criativos como "Minha Jornada".`
        : undefined,
  })

  const fullMonthDates = bodyText.match(FULL_MONTH_DATE_RE) ?? []
  const yearOnlyRanges = bodyText.match(YEAR_RANGE_RE) ?? []

  if (fullMonthDates.length >= 2) {
    checks.push({
      id: 'consistent_dates',
      category: 'structure',
      status: 'pass',
      score: 4,
      maxScore: 4,
      title: 'Datas padronizadas com mês e ano',
      detail: 'Ajuda o ATS a calcular com precisão o tempo total de experiência.',
    })
  } else if (yearOnlyRanges.length >= 1 || fullMonthDates.length === 1) {
    checks.push({
      id: 'consistent_dates',
      category: 'structure',
      status: 'warn',
      score: 2,
      maxScore: 4,
      title: 'Datas sem mês ou pouco consistentes',
      detail: 'Intervalos apenas com anos (ex.: 2022 - 2024) podem distorcer o cálculo de tempo.',
      suggestion: 'Padronize como "Jan 2022 - Atual" ou "01/2022 - 03/2024" em todas as experiências.',
    })
  } else {
    checks.push({
      id: 'consistent_dates',
      category: 'structure',
      status: 'fail',
      score: 0,
      maxScore: 4,
      title: 'Datas de experiência não detectadas',
      detail: 'O ATS precisa de períodos de início e fim para preencher sua linha do tempo.',
      suggestion: 'Adicione mês e ano em cada cargo e formação.',
    })
  }

  // 4. Conteúdo, impacto e clareza (15 pts)
  const metrics = bodyText.match(METRIC_RE) ?? []
  if (metrics.length >= 3) {
    checks.push({
      id: 'quantifiable_metrics',
      category: 'impact',
      status: 'pass',
      score: 6,
      maxScore: 6,
      title: `Resultados mensuráveis encontrados (${metrics.length})`,
      detail: 'Números, percentuais ou métricas reforçam o impacto das entregas.',
    })
  } else if (metrics.length >= 1) {
    checks.push({
      id: 'quantifiable_metrics',
      category: 'impact',
      status: 'warn',
      score: 3,
      maxScore: 6,
      title: `Poucos números de resultado (${metrics.length})`,
      detail: 'Há algum dado numérico, mas ainda faltam métricas em outras experiências.',
      suggestion: 'Inclua mais resultados concretos (ex.: "Reduzi custos em 20%", "Atendi 150 clientes/mês").',
    })
  } else {
    checks.push({
      id: 'quantifiable_metrics',
      category: 'impact',
      status: 'fail',
      score: 0,
      maxScore: 6,
      title: 'Sem resultados mensuráveis (números ou %)',
      detail: 'Descrições só com tarefas reduzem o peso para recrutadores e modelos de triagem.',
      suggestion: 'Mostre quanto melhorou, economizou ou entregou usando %, R$, prazos ou volume.',
    })
  }

  const hasActionVerb = ACTION_VERB_RE.test(bodyText)
  const hasPassive = PASSIVE_PHRASE_RE.test(bodyText)
  if (extracted.bulletCount >= 3 && hasActionVerb && !hasPassive) {
    checks.push({
      id: 'action_verbs_and_bullets',
      category: 'impact',
      status: 'pass',
      score: 6,
      maxScore: 6,
      title: 'Tópicos com verbos de ação',
      detail: 'Experiências organizadas em tópicos diretos e fáceis de escanear.',
    })
  } else if (extracted.bulletCount >= 1 || hasActionVerb) {
    checks.push({
      id: 'action_verbs_and_bullets',
      category: 'impact',
      status: 'warn',
      score: 3,
      maxScore: 6,
      title: hasPassive
        ? 'Evite expressões passivas como "Responsável por"'
        : 'Poucos tópicos estruturados (bullet points)',
      detail: 'Parágrafos longos ou frases passivas dificultam a leitura rápida.',
      suggestion:
        'Use listas com marcadores simples (• ou -) começando por verbos de ação (Desenvolvi, Liderei, Reduzi).',
    })
  } else {
    checks.push({
      id: 'action_verbs_and_bullets',
      category: 'impact',
      status: 'fail',
      score: 0,
      maxScore: 6,
      title: 'Faltam tópicos com verbos de ação',
      detail: 'Sem listas de realizações fica difícil destacar suas entregas.',
      suggestion: 'Quebre blocos longos em 3 a 5 tópicos por cargo começando com verbos de ação.',
    })
  }

  const hasSensitiveId = CPF_RE.test(allText) || SENSITIVE_BR_DOC_RE.test(allText)
  const hasWeirdSymbols = SYMBOL_TRAP_RE.test(allText)
  if (hasSensitiveId || hasWeirdSymbols) {
    const reasons: string[] = []
    if (hasSensitiveId) reasons.push('documentos pessoais (CPF/RG/CNH)')
    if (hasWeirdSymbols) reasons.push('ícones ou símbolos decorativos')
    checks.push({
      id: 'no_ats_traps',
      category: 'impact',
      status: 'fail',
      score: 0,
      maxScore: 3,
      title: `Itens a remover: ${reasons.join(' e ')}`,
      detail:
        'Dados como CPF/RG não devem ir no currículo, e emojis/ícones viram caracteres estranhos em parsers ATS.',
      suggestion: 'Remova CPF/RG e troque símbolos decorativos por marcadores simples (• ou -).',
    })
  } else {
    checks.push({
      id: 'no_ats_traps',
      category: 'impact',
      status: 'pass',
      score: 3,
      maxScore: 3,
      title: 'Sem dados sensíveis ou símbolos problemáticos',
      detail: 'Livre de CPF/RG expostos e livre de ícones decorativos.',
    })
  }

  // 5. Palavras-chave (20 pts)
  const targets = extractTargetKeywords(options.searchKeywords, options.jobDescription)
  let matchedKeywords: string[] = []
  let missingKeywords: string[] = []
  const hasTargetKeywords = targets.length > 0

  if (hasTargetKeywords) {
    const matchRes = matchResumeKeywords(allText, targets)
    matchedKeywords = matchRes.matched
    missingKeywords = matchRes.missing

    const ratio = targets.length > 0 ? matchedKeywords.length / targets.length : 0
    const kwScore = Math.min(20, Math.round((ratio / 0.75) * 20))
    const isStuffed = matchedKeywords.length > 35
    const status = isStuffed ? 'warn' : ratio >= 0.75 ? 'pass' : ratio >= 0.4 ? 'warn' : 'fail'

    checks.push({
      id: 'keyword_match',
      category: 'keywords',
      status,
      score: kwScore,
      maxScore: 20,
      title: `Aderência às palavras-chave: ${matchedKeywords.length}/${targets.length}`,
      detail: isStuffed
        ? `Encontradas ${matchedKeywords.length} palavras-chave (acima da faixa ideal de 25–35). Excesso pode parecer keyword stuffing.`
        :
        missingKeywords.length === 0
          ? 'Todas as palavras-chave alvo aparecem no currículo.'
          : `Termos ausentes no texto: ${missingKeywords.slice(0, 6).join(', ')}.`,
      suggestion:
        missingKeywords.length > 0
          ? 'Inclua os termos faltantes que você realmente domina dentro das experiências e habilidades.'
          : undefined,
    })
  } else {
    const generalMatches = matchResumeKeywords(allText, GENERAL_SKILL_TERMS).matched
    const kwScore = Math.min(12, Math.round((generalMatches.length / 6) * 12))
    checks.push({
      id: 'keyword_match',
      category: 'keywords',
      status: 'warn',
      score: kwScore,
      maxScore: 20,
      title: 'Sem vaga ou palavras-chave alvo definidas',
      detail: `Nota parcial baseada em competências gerais (${generalMatches.length} termos identificados).`,
      suggestion:
        'Adicione Palavras-chave na aba Buscar vagas ou cole a descrição da vaga aqui para liberar até 20/20 pontos de aderência.',
    })
  }

  // Advisory ATS-adapter checks (0 pts so 100-pt category budget stays intact)
  const targetTitle = options.searchKeywords[0]?.trim()
  if (targetTitle) {
    const headerSlice = normalizeForMatch(bodyText.slice(0, 600))
    const hasExactTitle = headerSlice.includes(normalizeForMatch(targetTitle))
    checks.push({
      id: 'exact_job_title',
      category: 'keywords',
      status: hasExactTitle ? 'pass' : 'warn',
      score: 0,
      maxScore: 0,
      title: hasExactTitle
        ? `Título exato "${targetTitle}" encontrado no topo`
        : `Título exato "${targetTitle}" ausente no topo`,
      detail: hasExactTitle
        ? 'O título da vaga aparece logo no início do currículo, o que aumenta a relevância em buscas ATS.'
        : 'Recrutadores filtram pelo título exato da vaga no cabeçalho ou resumo.',
      ...(hasExactTitle
        ? {}
        : { suggestion: `Inclua "${targetTitle}" exatamente como na vaga no cabeçalho ou resumo.` }),
    })
  }

  const standaloneAcronyms = ['AWS', 'SEO', 'CRM', 'ERP', 'KPI', 'ROI'].filter(
    (acr) => new RegExp(`\\b${acr}\\b`).test(bodyText) && !new RegExp(`\\(${acr}\\)`).test(bodyText),
  )
  if (standaloneAcronyms.length > 0) {
    checks.push({
      id: 'acronym_pairing',
      category: 'keywords',
      status: 'warn',
      score: 0,
      maxScore: 0,
      title: `Siglas sem termo completo: ${standaloneAcronyms.slice(0, 4).join(', ')}`,
      detail: 'Alguns ATS buscam pelo termo por extenso na primeira menção.',
      suggestion: 'Na primeira vez, escreva "Termo Completo (SIGLA)" (ex: Amazon Web Services (AWS)).',
    })
  }

  const categories: AtsCategoryScore[] = CATEGORY_META.map((cat) => {
    const catScore = checks
      .filter((item) => item.category === cat.id)
      .reduce((sum, item) => sum + item.score, 0)
    return {
      id: cat.id,
      label: cat.label,
      score: Math.min(cat.maxScore, catScore),
      maxScore: cat.maxScore,
    }
  })

  const totalScore = categories.reduce((sum, cat) => sum + cat.score, 0)
  const tierInfo = scoreTier(totalScore)

  return {
    score: totalScore,
    tier: tierInfo.tier,
    tierLabel: tierInfo.label,
    summary: tierInfo.summary,
    fileName: extracted.fileName,
    format: extracted.format,
    pageCount: extracted.pageCount,
    wordCount: extracted.wordCount,
    categories,
    checks,
    matchedKeywords,
    missingKeywords,
    hasTargetKeywords,
  }
}
