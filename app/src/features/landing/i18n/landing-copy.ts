export type Locale = 'vi' | 'en'

export interface PipelineStageCopy {
  id: string
  step: string
  badge: string
  title: string
  subtitle: string
  summary: string
  contract: string
  metricLabel: string
  metricTarget: number
  metricSuffix: string
}

export interface LandingDictionary {
  metaTitle: string
  nav: {
    overview: string
    pipeline: string
    capabilities: string
    guarantees: string
    replayIntro: string
    startWorkspace: string
    openMenu: string
    closeMenu: string
    switchThemeLight: string
    switchThemeDark: string
    languageLabel: string
  }
  preloader: {
    ariaLabel: string
    stages: readonly [string, string, string, string]
  }
  hero: {
    headlineTop: string
    headlineAmp: string
    headlineBottom: string
    subtext: string
    primaryCta: string
    secondaryCta: string
    scrollCue: string
    cardLineageTag: string
    cardLineageTitle: string
    cardAiTitle: string
    cardAiDesc: string
    medallionPill: string
    cardSpeedValue: string
    cardSpeedDesc: string
  }
  pipeline: {
    eyebrow: string
    heading: string
    subheading: string
    rebuildBtn: string
    scrollHint: string
    contractTitle: string
    activeThroughputLabel: string
    stages: readonly PipelineStageCopy[]
    sources: readonly [string, string, string]
    outputs: readonly [string, string]
  }
  capabilities: {
    heading: string
    subheading: string
    semanticBadge: string
    semanticTitle: string
    semanticDesc: string
    semanticPreviewLabel: string
    semanticMetrics: readonly [
      { key: string; label: string; formula: string; consumers: string },
      { key: string; label: string; formula: string; consumers: string },
      { key: string; label: string; formula: string; consumers: string },
    ]
    aiTag: string
    aiTitle: string
    aiDesc: string
    engineTag: string
    engineTitle: string
    engineDesc: string
    enginePills: readonly [string, string, string]
  }
  guarantees: {
    heading: string
    items: readonly [
      { value: string; label: string; detail: string },
      { value: string; label: string; detail: string },
      { value: string; label: string; detail: string },
      { value: string; label: string; detail: string },
    ]
    closingTitle: string
    closingDesc: string
    footerTagline: string
  }
  workspace: {
    backToLanding: string
    title: string
    subtitle: string
    cards: readonly [
      { title: string; detail: string },
      { title: string; detail: string },
      { title: string; detail: string },
    ]
  }
}

export const LANDING_COPY: Record<Locale, LandingDictionary> = {
  vi: {
    metaTitle: 'KData · Nền tảng Dữ liệu & Trí tuệ Quản trị',
    nav: {
      overview: 'Tổng quan',
      pipeline: 'Pipeline',
      capabilities: 'Kiến trúc',
      guarantees: 'Cam kết',
      replayIntro: 'Xem lại Intro',
      startWorkspace: 'Mở Workspace',
      openMenu: 'Mở trình đơn điều hướng',
      closeMenu: 'Đóng trình đơn điều hướng',
      switchThemeLight: 'Chuyển sang giao diện sáng',
      switchThemeDark: 'Chuyển sang giao diện tối',
      languageLabel: 'Chuyển đổi ngôn ngữ',
    },
    preloader: {
      ariaLabel: 'Đang khởi tạo nền tảng KData',
      stages: [
        'Kết nối danh mục dữ liệu',
        'Đồng bộ tầng Bronze · Silver · Gold',
        'Xác thực lớp ngữ nghĩa & quyền truy cập',
        'Không gian làm việc sẵn sàng',
      ],
    },
    hero: {
      headlineTop: 'Dữ liệu chuẩn trị',
      headlineAmp: '&',
      headlineBottom: 'trí tuệ tin cậy',
      subtext:
        'Một trục kho dữ liệu thống nhất từ nguồn kết nối thô đến chỉ số ngữ nghĩa và AI tuân thủ phân quyền.',
      primaryCta: 'Mở Workspace',
      secondaryCta: 'Khám phá Pipeline',
      scrollCue: 'Cuộn để dựng Pipeline',
      cardLineageTag: 'Truy vết toàn trình',
      cardLineageTitle: 'Mọi chỉ số đều truy ngược về tận bảng gốc',
      cardAiTitle: 'Trợ lý AI Có Kiểm Soát',
      cardAiDesc: 'Bám sát mô hình ngữ nghĩa. Mọi kết quả đều ở dạng bản nháp chờ bạn phê duyệt.',
      medallionPill: 'Bronze · Silver · Gold',
      cardSpeedValue: '<30p',
      cardSpeedDesc: 'Từ nguồn dữ liệu đầu tiên đến dashboard chuẩn trị trực quan.',
    },
    pipeline: {
      eyebrow: 'Trục Medallion Thống Nhất',
      heading: 'Dựng trọn vẹn dòng chảy dữ liệu trên một mặt phẳng.',
      subheading:
        'Cuộn trang hoặc chọn từng chặng để quan sát kiến trúc KData tự động lắp ghép từ nguồn thô đến dashboard và AI.',
      rebuildBtn: 'Tái dựng Pipeline',
      scrollHint: 'Tiến độ lắp ghép theo cuộn trang',
      contractTitle: 'Giao ước quản trị bắt buộc',
      activeThroughputLabel: 'Độ phủ kiểm chứng tầng',
      stages: [
        {
          id: 'connectors',
          step: '01',
          badge: 'Ingest',
          title: 'Kết nối nguồn an toàn',
          subtitle: 'PostgreSQL · S3 Files · REST APIs',
          summary:
            'Thu thập dữ liệu từ cơ sở dữ liệu, tệp tin và dịch vụ SaaS với kho bí mật tách biệt theo từng workspace.',
          contract:
            'Thông tin xác thực chỉ xử lý tại backend, tuyệt đối không lộ trên trình duyệt.',
          metricLabel: 'Nguồn đồng bộ chuẩn hóa',
          metricTarget: 100,
          metricSuffix: '%',
        },
        {
          id: 'bronze',
          step: '02',
          badge: 'Bronze',
          title: 'Vùng hạ cánh nguyên bản',
          subtitle: 'Immutable Raw Snapshots',
          summary:
            'Lưu trữ nguyên vẹn bản ghi gốc kèm lịch sử lược đồ và phiên chạy để phục hồi bất kỳ lúc nào chỉ với một thao tác.',
          contract: 'Mỗi lần chạy gắn chặt với một phiên bản pipeline đã xuất bản.',
          metricLabel: 'Khả năng chạy lại tự động',
          metricTarget: 100,
          metricSuffix: '%',
        },
        {
          id: 'silver',
          step: '03',
          badge: 'Silver',
          title: 'Làm sạch & kiểm định chất lượng',
          subtitle: 'Typed Models & Quality Gates',
          summary:
            'Khử trùng lặp, chuẩn hóa kiểu dữ liệu và chặn tự động các lô dữ liệu vi phạm ràng buộc độ mới hoặc giá trị rỗng.',
          contract: 'Hợp đồng chất lượng ngăn sai lệch lan sang báo cáo điều hành.',
          metricLabel: 'Ràng buộc schema trực tuyến',
          metricTarget: 100,
          metricSuffix: '%',
        },
        {
          id: 'gold',
          step: '04',
          badge: 'Gold',
          title: 'Mô hình nghiệp vụ tinh tuyển',
          subtitle: 'Domain Marts & Column Lineage',
          summary:
            'Các bảng chiều phục vụ phân tích với chủ sở hữu rõ ràng, đồ thị truy vết cấp cột và cô lập đa thuê bao.',
          contract: 'Mỗi tập dữ liệu Gold đều có người chịu trách nhiệm và SLA minh bạch.',
          metricLabel: 'Truy vết dòng chảy cấp cột',
          metricTarget: 100,
          metricSuffix: '%',
        },
        {
          id: 'semantic',
          step: '05',
          badge: 'Semantic & AI',
          title: 'Một định nghĩa cho cả BI & AI',
          subtitle: 'Certified Metrics & Draft-Only AI',
          summary:
            'Định nghĩa doanh thu hay tỷ lệ giữ chân một lần duy nhất; cả canvas biểu đồ và trợ lý AI đều truy vấn cùng một nguồn chuẩn.',
          contract: 'Không còn cảnh ba báo cáo ra ba con số doanh thu khác nhau.',
          metricLabel: 'Độ lệch chỉ số giữa BI và AI',
          metricTarget: 0,
          metricSuffix: '%',
        },
      ],
      sources: ['PostgreSQL', 'Parquet & CSV', 'REST Streams'],
      outputs: ['Interactive BI', 'Governed AI'],
    },
    capabilities: {
      heading: 'Kiến trúc tinh gọn để mọi con số đều đáng tin.',
      subheading: 'Ba trụ cột cốt lõi thay thế hàng loạt công cụ rời rạc.',
      semanticBadge: 'Ưu tiên lớp ngữ nghĩa',
      semanticTitle: 'Định nghĩa chỉ số một lần, dùng xuyên suốt mọi nơi.',
      semanticDesc:
        'Dashboard tương tác, báo cáo định kỳ và câu trả lời AI đều đi qua mô hình ngữ nghĩa được chứng thực thay vì SQL tự phát.',
      semanticPreviewLabel: 'Chỉ số chứng thực mẫu',
      semanticMetrics: [
        {
          key: 'nrr',
          label: 'Net Revenue Retention',
          formula: 'SUM(gold.subscription_mrr_retained) / SUM(gold.subscription_mrr_prior)',
          consumers: '14 Dashboards · AI Copilot',
        },
        {
          key: 'ltv',
          label: 'Verified Gross Margin',
          formula:
            '(SUM(gold.recognized_revenue) - SUM(gold.direct_cogs)) / SUM(gold.recognized_revenue)',
          consumers: '9 Dashboards · Board Digest',
        },
        {
          key: 'sla',
          label: 'Pipeline Freshness SLA',
          formula: 'COUNT_IF(silver.freshness_lag_minutes <= 15) / COUNT(*)',
          consumers: 'Ops Monitor · Quality Gate',
        },
      ],
      aiTag: 'Con người phê duyệt cuối',
      aiTitle: 'AI không bao giờ vượt quyền của người gọi.',
      aiDesc:
        'Mọi truy vấn AI chạy đúng dưới quyền RBAC hiện hành của bạn. Mô hình và biểu đồ do AI đề xuất luôn giữ trạng thái bản nháp cho tới khi được duyệt.',
      engineTag: 'Hạ tầng tự chủ',
      engineTitle: 'PostgreSQL, Redis và Blood. Không phụ thuộc đám mây độc quyền.',
      engineDesc:
        'Workspace cá nhân và doanh nghiệp vận hành trên cùng một nhân đa thuê bao với cô lập dữ liệu cấp dòng và hạn ngạch minh bạch.',
      enginePills: ['Cô lập thuê bao RLS', 'Pipeline định danh phiên bản', 'Blood Native Runtime'],
    },
    guarantees: {
      heading: 'Thiết kế xoay quanh những cam kết đo đếm được.',
      items: [
        {
          value: '<30p',
          label: 'Dashboard sống đầu tiên',
          detail:
            'Mục tiêu từ lúc đăng ký tới dashboard chuẩn trị đầu tiên trên nguồn dữ liệu thật.',
        },
        {
          value: '0',
          label: 'Rò rỉ chéo giữa các thuê bao',
          detail: 'Cổng kiểm thử cô lập đa thuê bao bắt buộc vượt qua 100% trước khi phát hành.',
        },
        {
          value: '100%',
          label: 'Biểu đồ truy ngược được nguồn',
          detail: 'Mọi con số trên widget đều dẫn thẳng về tập dữ liệu và phiên chạy tạo ra nó.',
        },
        {
          value: '0',
          label: 'Ghi đè âm thầm từ AI',
          detail:
            'Không một tài sản nào do AI sinh ra được lưu chính thức nếu thiếu phê duyệt của con người.',
        },
      ],
      closingTitle: 'Khởi tạo kho dữ liệu chuẩn trị của bạn.',
      closingDesc:
        'Kết nối nguồn dữ liệu đầu tiên, xuất bản chỉ số ngữ nghĩa và khai thác phân tích cùng AI an toàn.',
      footerTagline: 'Nền tảng Kho dữ liệu & Phân tích AI tự chủ',
    },
    workspace: {
      backToLanding: 'Quay lại trang chủ',
      title: 'Không gian làm việc KData',
      subtitle:
        'Nền tảng workspace khách hàng. Kết nối nguồn dữ liệu, vận hành chuỗi Bronze · Silver · Gold và xuất bản chỉ số ngữ nghĩa chuẩn trị.',
      cards: [
        { title: 'Nguồn dữ liệu', detail: 'PostgreSQL, tệp Parquet/CSV, SaaS APIs' },
        { title: 'Chuỗi Medallion', detail: 'Phiên chạy Bronze, Silver, Gold có thể phục hồi' },
        { title: 'Ngữ nghĩa & AI', detail: 'Chỉ số chứng thực & bản nháp AI chờ duyệt' },
      ],
    },
  },
  en: {
    metaTitle: 'KData · Governed Data & Intelligence Platform',
    nav: {
      overview: 'Overview',
      pipeline: 'Pipeline',
      capabilities: 'Architecture',
      guarantees: 'Guarantees',
      replayIntro: 'Replay Intro',
      startWorkspace: 'Start Workspace',
      openMenu: 'Open navigation menu',
      closeMenu: 'Close navigation menu',
      switchThemeLight: 'Switch to light theme',
      switchThemeDark: 'Switch to dark theme',
      languageLabel: 'Switch language',
    },
    preloader: {
      ariaLabel: 'Loading KData platform',
      stages: [
        'Connecting metadata catalog',
        'Syncing Bronze · Silver · Gold strata',
        'Verifying semantic layer & permissions',
        'Workspace ready',
      ],
    },
    hero: {
      headlineTop: 'Governed data',
      headlineAmp: '&',
      headlineBottom: 'intelligence',
      subtext:
        'One unified warehouse spine from raw connectors to certified semantic metrics and permission-safe AI.',
      primaryCta: 'Start Workspace',
      secondaryCta: 'Explore Pipeline',
      scrollCue: 'Scroll to build pipeline',
      cardLineageTag: 'End-to-end Lineage',
      cardLineageTitle: 'Every metric traced directly to raw source',
      cardAiTitle: 'Governed AI Agent',
      cardAiDesc: 'Grounded in semantic models. Every output stays a draft until you approve.',
      medallionPill: 'Bronze · Silver · Gold',
      cardSpeedValue: '<30m',
      cardSpeedDesc: 'From first connected source to a governed live dashboard.',
    },
    pipeline: {
      eyebrow: 'Unified Medallion Spine',
      heading: 'Watch your entire data spine assemble on one plane.',
      subheading:
        'Scroll or select any stage to inspect how KData connects ingestion, medallion transformations, semantic metrics, and governed AI.',
      rebuildBtn: 'Rebuild Pipeline',
      scrollHint: 'Scroll-linked assembly progress',
      contractTitle: 'Enforced governance contract',
      activeThroughputLabel: 'Stage verification coverage',
      stages: [
        {
          id: 'connectors',
          step: '01',
          badge: 'Ingest',
          title: 'Secure source connectors',
          subtitle: 'PostgreSQL · S3 Files · REST APIs',
          summary:
            'Ingest operational databases, files, and SaaS streams using workspace-scoped secrets and retryable schedules.',
          contract: 'Backend-held credentials never enter browser memory.',
          metricLabel: 'Normalized connector health',
          metricTarget: 100,
          metricSuffix: '%',
        },
        {
          id: 'bronze',
          step: '02',
          badge: 'Bronze',
          title: 'Immutable raw landing zone',
          subtitle: 'Immutable Raw Snapshots',
          summary:
            'Capture raw records verbatim with schema history and run snapshots so failed jobs recover cleanly from the UI.',
          contract: 'Every run executes an explicit published pipeline version.',
          metricLabel: 'Recoverable run determinism',
          metricTarget: 100,
          metricSuffix: '%',
        },
        {
          id: 'silver',
          step: '03',
          badge: 'Silver',
          title: 'Conformed & quality-gated models',
          subtitle: 'Typed Models & Quality Gates',
          summary:
            'Deduplicate records, enforce column types, and halt stale or null-corrupted batches before analysts query them.',
          contract: 'Inline quality contracts stop silent downstream drift.',
          metricLabel: 'Inline schema & null checks',
          metricTarget: 100,
          metricSuffix: '%',
        },
        {
          id: 'gold',
          step: '04',
          badge: 'Gold',
          title: 'Curated business domain marts',
          subtitle: 'Domain Marts & Column Lineage',
          summary:
            'Dimensional datasets with explicit ownership, column-level upstream lineage, and row-level tenant boundaries.',
          contract: 'Every Gold dataset carries a verified owner and freshness SLA.',
          metricLabel: 'Column-level lineage graph',
          metricTarget: 100,
          metricSuffix: '%',
        },
        {
          id: 'semantic',
          step: '05',
          badge: 'Semantic & AI',
          title: 'Defined once for BI & AI',
          subtitle: 'Certified Metrics & Draft-Only AI',
          summary:
            'Publish certified business metrics once; interactive dashboards and permission-bounded AI query the exact same truth.',
          contract: 'Zero definition drift between SQL, dashboards, and chat answers.',
          metricLabel: 'Metric drift across BI & AI',
          metricTarget: 0,
          metricSuffix: '%',
        },
      ],
      sources: ['PostgreSQL', 'Parquet & CSV', 'REST Streams'],
      outputs: ['Interactive BI', 'Governed AI'],
    },
    capabilities: {
      heading: 'Engineered so teams trust every number they share.',
      subheading: 'Three architectural pillars replacing fragmented data stacks.',
      semanticBadge: 'Semantic Layer First',
      semanticTitle: 'Define revenue once. Query it everywhere.',
      semanticDesc:
        'Interactive dashboards, scheduled digests, and AI prompts resolve through certified semantic models rather than drifting SQL.',
      semanticPreviewLabel: 'Certified metric inspector',
      semanticMetrics: [
        {
          key: 'nrr',
          label: 'Net Revenue Retention',
          formula: 'SUM(gold.subscription_mrr_retained) / SUM(gold.subscription_mrr_prior)',
          consumers: '14 Dashboards · AI Copilot',
        },
        {
          key: 'ltv',
          label: 'Verified Gross Margin',
          formula:
            '(SUM(gold.recognized_revenue) - SUM(gold.direct_cogs)) / SUM(gold.recognized_revenue)',
          consumers: '9 Dashboards · Board Digest',
        },
        {
          key: 'sla',
          label: 'Pipeline Freshness SLA',
          formula: 'COUNT_IF(silver.freshness_lag_minutes <= 15) / COUNT(*)',
          consumers: 'Ops Monitor · Quality Gate',
        },
      ],
      aiTag: 'Human-in-the-loop AI',
      aiTitle: 'AI that never exceeds your permissions.',
      aiDesc:
        'Every assistant action runs through the caller role and governed metadata. Proposed models and charts remain drafts until approved.',
      engineTag: 'Self-contained stack',
      engineTitle: 'PostgreSQL, Redis, and Blood. Zero cloud lock-in.',
      engineDesc:
        'Personal and organization workspaces share the exact same multi-tenant engine with row-level isolation and auditable quotas.',
      enginePills: ['Tenant-isolated RLS', 'Versioned pipelines', 'Blood Native Runtime'],
    },
    guarantees: {
      heading: 'Designed around measurable guarantees.',
      items: [
        {
          value: '<30m',
          label: 'First live dashboard',
          detail:
            'Target time from workspace sign-up to a governed dashboard on a connected source.',
        },
        {
          value: '0',
          label: 'Cross-tenant exposure',
          detail: 'Release-gated tenant isolation ensures workspaces never leak rows or metadata.',
        },
        {
          value: '100%',
          label: 'Widget traceability',
          detail: 'Every dashboard figure links directly back to its source dataset and run.',
        },
        {
          value: '0',
          label: 'Silent AI writes',
          detail: 'AI-proposed SQL, models, and charts require explicit human approval to publish.',
        },
      ],
      closingTitle: 'Launch your governed warehouse.',
      closingDesc:
        'Connect your first source, publish semantic metrics, and explore data with human-approved AI.',
      footerTagline: 'Self-contained AI-native data warehouse',
    },
    workspace: {
      backToLanding: 'Back to Landing',
      title: 'KData workspace',
      subtitle:
        'Customer workspace foundation. Connect data sources, orchestrate Bronze, Silver, and Gold pipelines, and publish governed semantic metrics.',
      cards: [
        { title: 'Data Sources', detail: 'PostgreSQL, Parquet/CSV files, SaaS APIs' },
        { title: 'Medallion Pipeline', detail: 'Retryable Bronze, Silver, Gold runs' },
        { title: 'Semantic & AI', detail: 'Certified metrics & human-approved AI drafts' },
      ],
    },
  },
}
