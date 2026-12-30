export type Locale = 'vi' | 'en'

export interface KwFeature {
  icon: 'database' | 'barChart2' | 'shield' | 'layers' | 'activity' | 'lock'
  title: string
  body: string
}

const vi = {
  metaTitle: 'KData by Kworks · Kho dữ liệu cho từng workspace',
  nav: {
    flow: 'Quy trình',
    features: 'Tính năng',
    ecosystem: 'Hệ sinh thái',
    login: 'Đăng nhập',
    start: 'Dùng thử',
    themeToDark: 'Chuyển sang giao diện tối',
    themeToLight: 'Chuyển sang giao diện sáng',
    language: 'Ngôn ngữ',
  },
  hero: {
    eyebrow: 'Kworks · KData Warehouse',
    lines: ['Mọi dữ liệu.', 'Một con số', 'đáng tin.'],
    body: 'Gom dữ liệu bán hàng, khách hàng hay vận hành của nhóm vào một chỗ. Định nghĩa chỉ số một lần, cả nhóm xem cùng một con số trên dashboard.',
    primary: 'Tạo workspace',
    secondary: 'Xem cách hoạt động',
    chipLabel: 'Doanh thu · sum(amount)',
    chipNote: 'Từ 2 dòng dữ liệu',
    signA: 'Bronze',
    signB: 'Silver',
    signC: 'Gold',
    slab: ['Thu thập', 'Quản trị', 'Quyết định'],
  },
  flow: {
    eyebrow: 'Cách dùng',
    title: 'Từ bảng tính rời rạc đến một con số cả nhóm tin dùng',
    steps: [
      {
        title: 'Tạo workspace cho nhóm',
        body: 'Mở một không gian riêng, ví dụ "Cửa hàng An". Bạn là chủ sở hữu và mời đồng nghiệp vào. Dữ liệu của nhóm khác không bao giờ lẫn vào.',
      },
      {
        title: 'Đưa dữ liệu vào dataset',
        body: 'Tạo bảng "orders" với các cột như order_id và amount, mỗi cột có kiểu rõ ràng. Rồi thêm từng dòng đơn hàng vào kho.',
      },
      {
        title: 'Định nghĩa chỉ số một lần',
        body: 'Chọn cột và phép tính: đếm, cộng, nhỏ nhất, lớn nhất hoặc trung bình. Ví dụ "Doanh thu = tổng cột amount". Cả nhóm dùng chung một cách tính.',
      },
      {
        title: 'Xem con số trên dashboard',
        body: 'Gom các chỉ số vào một dashboard và xem giá trị hiện tại. Thêm dòng mới là con số đổi theo, không phải viết lại công thức.',
      },
    ],
  },
  features: {
    eyebrow: 'Bạn làm được gì',
    title: 'Mỗi chức năng giải quyết một việc cụ thể',
    items: [
      {
        icon: 'database',
        title: 'Lưu dữ liệu có cấu trúc',
        body: 'Mỗi dataset là một bảng có cột và kiểu dữ liệu. Bạn đổi tên cột về sau mà không mất dữ liệu.',
      },
      {
        icon: 'barChart2',
        title: 'Tính chỉ số một lần',
        body: 'Viết công thức một lần, dùng ở nhiều dashboard, để mọi người nhìn cùng một con số.',
      },
      {
        icon: 'shield',
        title: 'Phân quyền cho từng người',
        body: 'Có bốn vai trò: chủ sở hữu, quản trị, biên tập, người xem. Cho kế toán chỉ xem dashboard, còn người nhập liệu mới được sửa dataset.',
      },
      {
        icon: 'layers',
        title: 'Dashboard theo chỉ số',
        body: 'Chọn chỉ số, đặt tên và xem giá trị hiện tại. Mọi con số truy ngược được về dataset nguồn.',
      },
      {
        icon: 'activity',
        title: 'Biết mình dùng bao nhiêu',
        body: 'Xem mức dùng so với hạn mức của gói. Khi vượt hạn mức, hệ thống báo lỗi rõ ràng thay vì lặng lẽ thất bại.',
      },
      {
        icon: 'lock',
        title: 'Truy lại ai đã làm gì',
        body: 'Thao tác quan trọng được ghi vào nhật ký. Khóa kết nối tới nguồn dữ liệu được mã hóa, không hiện lại dạng chữ rõ.',
      },
    ] satisfies KwFeature[],
  },
  ecosystem: {
    eyebrow: 'Hệ sinh thái Kworks',
    title: 'KData là một phần của bộ công cụ làm việc Kworks',
    body: 'Mỗi sản phẩm lo một việc, dùng chung tài khoản Kworks. Bốn sản phẩm đã mở, hai sản phẩm đang được xây.',
    live: 'Đã mở',
    soon: 'Sắp ra mắt',
    products: [
      {
        name: 'Ktask',
        body: 'Backlog, sprint, bảng việc, kiểm thử và wiki cho đội phần mềm.',
        live: true,
      },
      {
        name: 'KConnect',
        body: 'Web chat, email, Facebook và Zalo về chung một hộp thư.',
        live: true,
      },
      {
        name: 'KAuth',
        body: 'Đăng nhập một lần, xác thực hai lớp bằng passkey hoặc TOTP.',
        live: true,
      },
      {
        name: 'Kbog',
        body: 'Nền tảng blog mở: soạn nháp, xuất bản, theo dõi tác giả.',
        live: true,
      },
      { name: 'Kjobs', body: 'Việc làm và dự án hợp kỹ năng cho freelancer.', live: false },
      { name: 'Jobs', body: 'Tuyển dụng cho doanh nghiệp.', live: false },
    ],
  },
  closing: {
    title: 'Bắt đầu với một workspace trống.',
    body: 'Đăng ký, tạo dataset đầu tiên và có con số trên dashboard trong vài phút.',
    primary: 'Tạo workspace',
    secondary: 'Đã có tài khoản? Đăng nhập',
  },
  footer: 'KData là một sản phẩm của Kworks.',
}

export type KwCopy = typeof vi

const en: KwCopy = {
  metaTitle: 'KData by Kworks · A warehouse for every workspace',
  nav: {
    flow: 'How it works',
    features: 'Features',
    ecosystem: 'Ecosystem',
    login: 'Log in',
    start: 'Try it',
    themeToDark: 'Switch to dark theme',
    themeToLight: 'Switch to light theme',
    language: 'Language',
  },
  hero: {
    eyebrow: 'Kworks · KData Warehouse',
    lines: ['Every dataset.', 'One number', 'you can trust.'],
    body: 'Gather your sales, customer or operations data in one place. Define a metric once and the whole team reads the same number on a dashboard.',
    primary: 'Create workspace',
    secondary: 'See how it works',
    chipLabel: 'Revenue · sum(amount)',
    chipNote: 'From 2 rows of data',
    signA: 'Bronze',
    signB: 'Silver',
    signC: 'Gold',
    slab: ['Collect', 'Govern', 'Decide'],
  },
  flow: {
    eyebrow: 'How to use it',
    title: 'From scattered sheets to one number the team trusts',
    steps: [
      {
        title: 'Create a workspace for your team',
        body: 'Open a space of your own, such as "An\'s Shop". You own it and invite teammates. Other teams\' data never mixes in.',
      },
      {
        title: 'Put data into a dataset',
        body: 'Create an "orders" table with columns like order_id and amount, each with a clear type. Then add order rows to the warehouse.',
      },
      {
        title: 'Define a metric once',
        body: 'Pick a column and a calculation: count, sum, min, max or average. For example "Revenue = sum of amount". The whole team shares one way of counting.',
      },
      {
        title: 'See the number on a dashboard',
        body: 'Gather metrics on a dashboard and read their current values. Add a row and the number follows, with no formula to rewrite.',
      },
    ],
  },
  features: {
    eyebrow: 'What you can do',
    title: 'Each function solves one concrete job',
    items: [
      {
        icon: 'database',
        title: 'Store structured data',
        body: 'Each dataset is a table with columns and data types. Rename a column later without losing data.',
      },
      {
        icon: 'barChart2',
        title: 'Calculate a metric once',
        body: 'Write the formula once and reuse it on many dashboards, so everyone reads the same number.',
      },
      {
        icon: 'shield',
        title: 'Give each person the right access',
        body: 'Four roles: owner, admin, editor, viewer. Let accounting only view dashboards while data entry staff edit datasets.',
      },
      {
        icon: 'layers',
        title: 'Dashboards built on metrics',
        body: 'Pick metrics, name the board and read current values. Every number traces back to its source dataset.',
      },
      {
        icon: 'activity',
        title: 'Know how much you use',
        body: 'See usage against your plan limits. Past a limit, the system returns a clear error instead of failing silently.',
      },
      {
        icon: 'lock',
        title: 'Trace who did what',
        body: 'Important actions go into an audit log. Credentials for data sources are encrypted and never shown back in plain text.',
      },
    ] satisfies KwFeature[],
  },
  ecosystem: {
    eyebrow: 'Kworks ecosystem',
    title: 'KData is one part of the Kworks toolset',
    body: 'Each product does one job and shares one Kworks account. Four products are open and two are being built.',
    live: 'Open',
    soon: 'Coming soon',
    products: [
      {
        name: 'Ktask',
        body: 'Backlog, sprints, boards, testing and wiki for software teams.',
        live: true,
      },
      {
        name: 'KConnect',
        body: 'Web chat, email, Facebook and Zalo in one shared inbox.',
        live: true,
      },
      {
        name: 'KAuth',
        body: 'Single sign-on with passkey or TOTP two-step verification.',
        live: true,
      },
      {
        name: 'Kbog',
        body: 'An open blog platform: draft, publish and follow authors.',
        live: true,
      },
      { name: 'Kjobs', body: "Jobs and projects matched to a freelancer's skills.", live: false },
      { name: 'Jobs', body: 'Hiring for businesses.', live: false },
    ],
  },
  closing: {
    title: 'Start with an empty workspace.',
    body: 'Sign up, create your first dataset and have a number on a dashboard in minutes.',
    primary: 'Create workspace',
    secondary: 'Have an account? Log in',
  },
  footer: 'KData is a Kworks product.',
}

export const KW_COPY: Record<Locale, KwCopy> = { vi, en }
