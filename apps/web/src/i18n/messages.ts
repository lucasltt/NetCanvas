export type AppLocale = "pt-BR" | "en-US";

export type TranslationParams = Record<string, string | number>;

type MessageTree = {
  [key: string]: string | MessageTree;
};

const ptBRMessages: MessageTree = {
  common: {
    all: "Todos",
    active: "Ativo",
    inactive: "Inativo",
    warning: "Alerta",
    unknown: "Desconhecido",
    noIp: "Sem IP",
    noLocation: "Sem local",
    notSavedYet: "Ainda sem salvamento",
  },
  validation: {
    invalidIp: "Use um IPv4 válido, como 10.0.1.15.",
    duplicateIpSingle: "Este IP já está em uso por {name}.",
    duplicateIpMany: "Este IP já está em uso por {count} itens, incluindo {name}.",
    invalidMac: "Use um MAC válido, como AA:BB:CC:DD:EE:FF.",
    duplicateMacSingle: "Este MAC já está em uso por {name}.",
    duplicateMacMany: "Este MAC já está em uso por {count} itens, incluindo {name}.",
    invalidCidr: "Use um CIDR válido, como 10.0.1.0/24.",
    invalidVlan: "Use uma VLAN entre 1 e 4094.",
    invalidSubnetOrVlan: "Use um CIDR válido ou uma VLAN entre 1 e 4094.",
    invalidScannerCidr: "Defina um CIDR válido para executar a varredura.",
    applyBlocked: "Corrija os campos destacados antes de aplicar as alterações.",
  },
  toolbar: {
    projectName: "Nome do projeto",
    projectGroup: "Projeto",
    newProject: "Novo projeto",
    savingProject: "Salvando projeto",
    saveProject: "Salvar projeto",
    importJson: "Importar JSON",
    editingGroup: "Edição",
    undo: "Desfazer",
    redo: "Refazer",
    autoLayout: "Organizar automaticamente",
    exportGroup: "Exportação",
    exportPng: "Exportar PNG",
    exportSvg: "Exportar SVG",
    exportPdf: "Exportar PDF",
    exportJson: "Exportar JSON",
    viewGroup: "Visualização",
    toggleGrid: "Alternar grade",
    toggleSnap: "Alternar encaixe",
    toggleLegend: "Mostrar ou ocultar a legenda",
    switchToLight: "Trocar para tema claro",
    switchToDark: "Trocar para tema escuro",
    projectInfo: "Informações do projeto",
  },
  sidebar: {
    tabs: {
      library: "Biblioteca",
      scanner: "Scanner",
      insights: "Visão",
      projects: "Projetos",
    },
    library: {
      title: "Dispositivos",
      subtitle: "Arraste para o diagrama central.",
      customIcons: "Ícones personalizados",
      uploadTitle: "Enviar SVG ou PNG",
      chooseFiles: "Escolher arquivos",
      uploadHint: "Arquivos SVG ou PNG, múltiplos permitidos",
      noIcons: "Os ícones enviados ficam disponíveis no painel de propriedades.",
    },
    scanner: {
      title: "Descoberta de rede",
      subtitle: "Procure dispositivos com ping, ARP e mDNS/DNS-SD.",
      interfaces: "Interfaces detectadas",
      recommended: "recomendada",
      virtual: "virtual",
      suggestedNetwork: "Rede sugerida",
      targetCidr: "CIDR alvo",
      timeout: "Timeout (ms)",
      maxHosts: "Máx. de hosts",
      includeMdns: "Incluir descoberta mDNS / DNS-SD",
      monitoringTitle: "Monitoramento contínuo",
      enabled: "Ativo",
      disabled: "Desligado",
      updateStatus: "Atualizar status periodicamente",
      interval: "Intervalo (segundos)",
      syncIpByMac: "Atualizar IP automaticamente pelo MAC",
      lastRun: "Última rodada",
      scanning: "Escaneando...",
      run: "Executar varredura",
      noResults:
        "Nenhum resultado ainda. Os dispositivos encontrados poderão ser arrastados para o diagrama.",
      suggestedType: "Tipo sugerido",
      macUnknown: "MAC não identificado",
      confidence: "Confiança",
      openPorts: "Portas abertas",
      profile: "Perfil",
      services: "Serviços",
    },
    projects: {
      title: "Projetos salvos",
      subtitle: "Abra um projeto salvo ou recupere uma versão recente do seu trabalho.",
      draftTitle: "Rascunho automático",
      lastDraft: "Último rascunho: {date}",
      apiAccess: "Acesso à API",
      apiAccessHint: "Preencha esse campo apenas se a API estiver protegida por token.",
      accessKey: "Chave de acesso",
      optional: "Opcional",
      recentVersions: "Versões recentes",
      noVersions: "As últimas versões salvas aparecerão aqui automaticamente.",
      savedProjects: "Projetos guardados",
      noProjects: "Nenhum projeto salvo por enquanto.",
      devicesCount: "{count} dispositivos",
      restoreVersion: "Restaurar versão local",
      openProject: "Abrir projeto",
      copyViewLink: "Copiar link de visualização",
      deleteProject: "Excluir projeto",
      noDescription: "Sem descrição",
      workspaceCurrent: "Projeto atual: {name}",
      workspaceDraft: "Rascunho local: {name}",
    },
  },
  insights: {
    title: "Busca e resumo",
    subtitle: "Localize dispositivos e acompanhe um panorama rápido do diagrama.",
    search: "Busca geral",
    searchPlaceholder: "Nome, IP, MAC, marca, local...",
    type: "Tipo",
    status: "Status",
    location: "Localização",
    brand: "Marca",
    brandPlaceholder: "Ex.: Intelbras",
    clearFilters: "Limpar filtros",
    summary: "Resumo",
    items: "{count} itens",
    active: "Ativos",
    warnings: "Alertas",
    withIp: "Com IP",
    withoutLocation: "Sem local",
    byType: "Distribuição por tipo",
    results: "Resultados",
    inventory: "Inventário",
    inventorySubtitle: "Exporte os equipamentos visíveis em CSV ou PDF. Base atual: {count} itens.",
    exportCsv: "Exportar CSV",
    exportPdf: "Exportar PDF",
    noResults: "Nenhum dispositivo corresponde aos filtros atuais.",
    focusCanvas: "Focar no diagrama",
    focusNode: "Focar em {name}",
    noResponse: "Sem resposta",
  },
  bulk: {
    title: "Edição em lote",
    subtitle: "{count} itens selecionados",
    summary: "Resumo",
    deviceCount: "{count} dispositivos",
    groupCount: "{count} grupos",
    updates: "Alterações",
    type: "Tipo",
    keepCurrent: "Manter atual",
    status: "Status",
    showLabel: "Rótulo no canvas",
    keepVisibility: "Manter como está",
    showLabels: "Exibir em todos",
    hideLabels: "Ocultar em todos",
    location: "Localização",
    groupTag: "Grupo / Tag",
    applyField: "Aplicar",
    baseColor: "Cor base",
    accentColor: "Cor de destaque",
    applyChanges: "Aplicar em lote",
    removeSelected: "Remover selecionados",
    typeLocked: "Tipo bloqueado para seleção mista",
    typeLockedHint:
      "Para evitar conversões acidentais, o tipo só pode ser alterado quando todos os itens são do mesmo grupo visual.",
  },
  properties: {
    title: "Propriedades",
    subtitle: "Selecione um dispositivo ou grupo para editar os detalhes.",
    emptyTitle: "Nada selecionado",
    emptyDescription: "Escolha um item no diagrama para editar nome, rede, visual e observações.",
    device: "Dispositivo",
    group: "Grupo / VLAN",
    nodeId: "ID: {id}",
    identification: "Identificação",
    name: "Nome",
    type: "Tipo",
    location: "Localização",
    brand: "Marca",
    model: "Modelo",
    networkStatus: "Rede e status",
    ip: "IP",
    mac: "MAC",
    status: "Status",
    groupTag: "Grupo / Tag",
    subnet: "Subnet / VLAN",
    validationTitle: "Revisão de rede",
    accessSoftware: "Acesso e software",
    systemFirmware: "Sistema / firmware",
    version: "Versão",
    username: "Usuário",
    password: "Senha",
    visual: "Visual",
    icon: "Ícone",
    defaultIcon: "Padrão - {name}",
    customIcon: "Personalizado - {name}",
    baseColor: "Cor base",
    accentColor: "Cor de destaque",
    showLabel: "Exibir rótulo no diagrama",
    notesSection: "Observações",
    notes: "Notas",
    applyChanges: "Aplicar alterações",
    removeFromDiagram: "Remover do diagrama",
  },
  connection: {
    title: "Conexão",
    edgeId: "ID: {id}",
    summary: "Resumo",
    from: "Origem",
    to: "Destino",
    customLabel: "Rótulo personalizado",
    autoLabelHint: "Deixe em branco para montar o rótulo automaticamente",
    linkDetails: "Ligação",
    fromPort: "Porta de origem",
    toPort: "Porta de destino",
    linkType: "Tipo de link",
    cableType: "Cabo / meio",
    speed: "Velocidade",
    mode: "Modo",
    poe: "Fornece PoE",
    visual: "Visual",
    color: "Cor",
    animated: "Animação",
    notesSection: "Observações",
    notes: "Notas",
    applyChanges: "Aplicar alterações",
    removeFromDiagram: "Remover do diagrama",
    linkTypes: {
      ethernet: "Ethernet",
      fiber: "Fibra",
      wifi: "Wi-Fi",
      vpn: "VPN",
      serial: "Serial",
      power: "Energia",
    },
    modes: {
      lan: "LAN",
      wan: "WAN",
      access: "Access",
      trunk: "Trunk",
      uplink: "Uplink",
    },
  },
  canvas: {
    segment: "Segmento",
    groupHint: "Agrupe dispositivos desta zona visualmente.",
    devices: "dispositivos",
    links: "links",
    legendTitle: "Legenda",
    legendTypes: "Tipos",
    legendStatuses: "Status",
    legendLinks: "Links",
  },
  viewer: {
    mode: "Modo visualização",
    subtitle: "Este link mostra apenas o diagrama salvo, sem permitir edições.",
    loadingTitle: "Carregando diagrama",
    loadingDescription: "Buscando o projeto para visualização.",
    errorTitle: "Não foi possível abrir a visualização",
    loadError: "Falha ao carregar o projeto de visualização.",
    lastUpdated: "Última atualização: {date}",
    inspectorTitle: "Detalhes do item",
    selectHintTitle: "Selecione um item no diagrama",
    selectHintDescription: "Toque ou clique em um dispositivo ou link para ver as informações.",
    runtimeTitle: "Detecção e monitoramento",
    discoverySource: "Origem da detecção",
    lastSeen: "Última detecção",
  },
  inventory: {
    title: "Inventário da rede",
    generatedAt: "Gerado em {date}",
    columns: {
      name: "Nome",
      type: "Tipo",
      brand: "Marca",
      model: "Modelo",
      ip: "IP",
      mac: "MAC",
      location: "Localização",
      status: "Status",
      groupTag: "Grupo / Tag",
      subnet: "Subnet / VLAN",
      lastSeen: "Última detecção",
    },
  },
  app: {
    untitledProject: "Projeto sem título",
    newDiagram: "Novo diagrama de rede",
    autoSaveVersion: "Salvamento automático - {project} - {date}",
    manualSaveVersion: "Salvo - {project} - {date}",
    lastSaved: "Último salvamento: {date}",
    localDraft: "Rascunho local: {date}",
    listProjectsError: "Não foi possível listar os projetos.",
    interfacesDetectError: "As interfaces locais não puderam ser detectadas automaticamente.",
    linkLabel: "Link",
    deviceUpdated: "Dispositivo atualizado.",
    linkUpdated: "Conexão atualizada.",
    saveSuccess: "Projeto salvo com sucesso.",
    saveError: "Falha ao salvar o projeto.",
    newProjectCreated: "Novo projeto criado localmente.",
    projectLoaded: "Projeto \"{name}\" carregado.",
    projectRemoved: "Projeto \"{name}\" removido.",
    deleteError: "Não foi possível excluir.",
    exportNotReady: "A área do diagrama ainda não está pronta para exportação.",
    exportDone: "Exportação {kind} concluída.",
    importSuccess: "Projeto importado na memória. Salve quando quiser guardar.",
    importError: "Falha ao importar o JSON.",
    scanSuccess: "{count} dispositivos identificados na rede.",
    scanError: "Falha na varredura.",
    restoreSuccess: "Versão restaurada: {label}.",
    bulkUpdated: "{count} itens atualizados em lote.",
    bulkRemoved: "{count} itens removidos.",
    inventoryExportDone: "Inventário {kind} exportado com sucesso.",
    viewLinkCopied: "Link de visualização copiado para \"{name}\".",
    viewLinkCopyError: "Não foi possível copiar o link de visualização.",
  },
};

const messageCatalog: Partial<Record<AppLocale, MessageTree>> = {
  "pt-BR": ptBRMessages,
};

const fallbackLocale: AppLocale = "pt-BR";

function getMessage(tree: MessageTree | undefined, path: string) {
  if (!tree) {
    return undefined;
  }

  return path.split(".").reduce<string | MessageTree | undefined>((current, segment) => {
    if (!current || typeof current === "string") {
      return current;
    }

    return current[segment];
  }, tree);
}

export function translate(locale: AppLocale, key: string, params?: TranslationParams) {
  const localizedMessage = getMessage(messageCatalog[locale], key);
  const fallbackMessage = getMessage(messageCatalog[fallbackLocale], key);
  const template =
    (typeof localizedMessage === "string" ? localizedMessage : undefined) ??
    (typeof fallbackMessage === "string" ? fallbackMessage : undefined) ??
    key;

  if (!params) {
    return template;
  }

  return template.replace(/\{(\w+)\}/g, (_, name: string) => String(params[name] ?? `{${name}}`));
}

export function formatLocalizedDateTime(locale: AppLocale, value?: string) {
  if (!value) {
    return translate(locale, "common.notSavedYet");
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat(locale, {
    dateStyle: "short",
    timeStyle: "short",
  }).format(date);
}
