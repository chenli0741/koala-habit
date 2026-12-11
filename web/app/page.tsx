"use client";

import { FormEvent, useEffect, useId, useMemo, useRef, useState } from "react";
import type { BookRecord } from "./data/bookCatalog";
import { KoalaWorld } from "./game/KoalaWorld";

type Child = {
  id: string;
  name: string;
  age: number;
  avatarUri?: string;
  grade: number;
  pinLength?: number;
};

type ParentAccount = {
  id?: string;
  name: string;
  email: string;
  provider: string;
};

type Mission = {
  id: string;
  childId?: string;
  icon?: string;
  title: string;
  category: string;
  executionType?: "completion" | "submission" | "timed" | "schedule";
  target: string;
  targetApp?: string;
  detail?: string;
  activeRun?: {
    actualDurationMinutes?: number;
    completedAt?: string;
    endAt?: string;
    overdue?: boolean;
    overdueMinutes?: number;
    plannedDurationMinutes?: number;
    startAt?: string;
    status?: string;
    targetApp?: string;
  } | null;
  completionRecord?: {
    actualMinutes?: number;
    aiScore?: number;
    audioUri?: string;
    completedAt?: string;
    endedAt?: string;
    note?: string;
    parentConfirmed?: boolean;
    photoUri?: string;
    startedAt?: string;
  };
  eventRecords?: Array<{
    content?: string;
    eventType?: string;
    id?: string;
    metadata?: Record<string, unknown>;
    recordedAt?: string;
    title?: string;
  }>;
  goals?: string[];
  energy: number;
  occurrenceDate?: string;
  progress?: number;
  repeatRule?: string;
  rewardRecords?: Array<{
    id: string;
    points: number;
    reason: string;
    source: string;
  }>;
  rewardMinutes?: number;
  scheduledTime?: string;
  source?: string;
  timeLimitMinutes?: number;
  total?: number;
  status: "cancelled" | "done" | "todo" | "in_progress" | "expired";
  tone?: string;
  planDetail?: {
    attachments?: TaskAttachment[];
    materials?: string[];
    notes?: string;
    summary?: string;
    vocabulary?: string[];
  };
};

type TaskAttachment = {
  id: string;
  mimeType?: string;
  name: string;
  size?: number;
  uri: string;
};

type Family = {
  id: string;
  language?: string;
  name: string;
  parent: ParentAccount | null;
  timeZone?: string;
  children: Child[];
};

type TaskTemplate = {
  active: boolean;
  category: string;
  childId: string;
  energy: number;
  goals: string[];
  icon: string;
  id: string;
  repeatRule: string;
  rewardMinutes: number;
  scheduledTime?: string;
  source?: string;
  timeLimitMinutes?: number;
  targetApp?: string;
  target: string;
  title: string;
  tone: string;
  total: number;
};

type AuthMode = "login" | "register";
type AdminView = "overview" | "tasks" | "templates" | "family" | "rules" | "history" | "books";
type AppMode = "child" | "parent";
type ChildView = "world" | "tasks";
type CalendarView = "day" | "week" | "month";
type TaskLayout = "left" | "split" | "right";
type TaskKind = "completion" | "timed" | "schedule";
type Language = "en" | "zh";
type RepeatUpdateScope = "single" | "future";

type TaskForm = {
  academy?: {
    subject: "math" | "reading" | "chinese" | "science";
    grade: string;
    topicIds: string;
    questionCount: string;
    difficulty: string;
    mode: string;
  };
  assessment: string;
  attachments: TaskAttachment[];
  category: string;
  detail: string;
  energy: string;
  endDate: string;
  endTime: string;
  goals: string;
  icon: string;
  materials: string;
  notes: string;
  occurrenceDate: string;
  repeatRule: string;
  scheduledTime: string;
  source: string;
  suggestedMinutes: string;
  target: string;
  targetApp: string;
  timeLimitMinutes: string;
  title: string;
  tone: string;
  total: string;
  vocabulary: string;
};

type BookForm = {
  category: string;
  content: string;
  id: string;
  title: string;
};

type TemplateForm = {
  active: boolean;
  category: string;
  energy: string;
  goals: string;
  icon: string;
  repeatRule: string;
  scheduledTime: string;
  source: string;
  target: string;
  targetApp: string;
  timeLimitMinutes: string;
  title: string;
  tone: string;
  total: string;
};

type RepeatDraft = {
  byDay: string[];
  frequency: "daily" | "workDaily" | "weekly" | "weeklyCustom" | "monthly" | "none";
  interval: number;
};

type TaskFilters = {
  categories: string[];
  dateFrom: string;
  dateTo: string;
  sources: string[];
  statuses: Mission["status"][];
  timeFrom: string;
  timeTo: string;
};

const configuredApiBaseUrl = process.env.NEXT_PUBLIC_API_URL;
type WebSession = {
  academyToken?: string;
  appMode?: AppMode;
  familyId: string;
};

function apiBaseUrl() {
  if (configuredApiBaseUrl) {
    return configuredApiBaseUrl;
  }

  if (typeof window !== "undefined") {
    return `${window.location.protocol}//${window.location.hostname}:8787`;
  }

  return "http://localhost:8787";
}

const zh: Record<string, string> = {
  academyPractice: "Koala Academy 练习",
  academyLaunch: "开始 Academy 练习",
  academyGrade: "年级（3–6，留空使用 Academy 学生年级）",
  academySubject: "科目",
  academyTopics: "知识点 ID（逗号分隔，可留空）",
  academyQuestionCount: "题数",
  academyDifficulty: "难度",
  academyMode: "练习模式",
  academyFirstTry: "首次独立答对",
  academyHints: "使用提示",
  academyCancel: "取消 Academy 任务",
  account: "账号",
  accountRegistered: "家长账号已注册。",
  confirmPassword: "确认密码",
  addTask: "新增任务",
  assessmentMethod: "评价方式",
  attachments: "附件",
  bookCatalog: "内容目录",
  bookCatalogEndpoint: "目录接口",
  bookContentEndpoint: "内容详情",
  books: "Books",
  calendar: "日历",
  calendarTasks: "日历任务",
  categoryCalendar: "日程",
  categoryChinese: "中文",
  categoryEng: "英文",
  categoryGame: "娱乐",
  categoryMath: "数学",
  categoryOther: "其他",
  categorySports: "运动",
  category: "分类",
  childName: "孩子姓名",
  childProfile: "孩子资料",
  children: "孩子",
  createAccount: "创建账号",
  createChild: "创建孩子",
  createTask: "创建任务",
  dailyTarget: "每日目标",
  date: "日期",
  delete: "删除",
  detailedContent: "详细内容",
  actualMinutes: "实际用时",
  discardTaskEditPrompt: "任务编辑中，放弃修改吗？",
  done: "已完成",
  editFutureRepeatTasks: "修改今天及以后所有任务",
  editTask: "编辑任务",
  expandEditor: "...",
  edit: "编辑",
  family: "家庭",
  goals: "目标清单",
  googleSaved: "Google 登录已保存。",
  goalsCardHint: "建议 2-3 行。",
  history: "历史",
  imported: "导入",
  layout: "布局",
  leftPanel: "左侧",
  login: "登录",
  locationNotes: "地点 / 备注",
  logout: "退出登录",
  materials: "材料",
  newTemplate: "新模板",
  newChild: "新增孩子",
  newTask: "新任务",
  noTasks: "这个视图没有任务",
  cancelled: "已取消",
  overview: "概览",
  parentAdmin: "家长后台",
  parentName: "家长姓名",
  parentNameRequired: "家长姓名不能为空。",
  password: "密码",
  passwordsDoNotMatch: "两次输入的密码不一致。",
  passwordTooShort: "密码至少需要 8 位。",
  register: "注册",
  repeat: "重复",
  repeatEditPrompt: "这次修改要应用到哪些任务？",
  repeatEditTitle: "修改重复任务",
  resetTimedTask: "重置限时状态",
  executionContent: "执行内容",
  executionLog: "执行记录",
  executionStatus: "执行情况",
  elapsedTime: "已计时",
  proof: "证明",
  rewardEnergy: "奖励能量",
  rules: "规则",
  saveChanges: "保存修改",
  signedIn: "已登录。",
  stableId: "稳定 ID",
  singleRepeatTask: "只修改这一天",
  supplementCompletionNote: "补充完成情况",
  taskContent: "任务内容",
  onlineContentDownload: "在线内容下载",
  templateCreated: "模板已创建。",
  templateDeleted: "模板已删除。",
  templateGenerated: "已从模板生成任务。",
  templates: "模板",
  templateUpdated: "模板已更新。",
  taskList: "任务列表",
  taskName: "任务名称",
  tasks: "任务",
  themeColor: "主题颜色",
  time: "时间",
  startDate: "开始日期",
  startTime: "开始时间",
  endDate: "结束日期",
  endTime: "结束时间",
  suggestedDuration: "建议时长",
  timeLimit: "限时分钟",
  targetApp: "目标 App",
  totalSteps: "步骤数",
  uploadFile: "上传文件",
  vocabulary: "词汇",
  anyTime: "任意时间",
  cancel: "取消",
  childProfileCreated: "孩子资料已创建。",
  childRequired: "请先创建孩子资料再添加任务。",
  completion: "完成率",
  completionNote: "完成情况",
  completionNoteOptional: "补充完成情况，可留空。",
  completionRate: "完成率",
  confirmComplete: "确认完成",
  confirmTaskCompletion: "确认任务完成",
  continueGoogle: "继续使用 Google",
  close: "关闭",
  createFirstTask: "创建第一个任务，包含内容、清单、时间、奖励规则和附件。",
  daily: "每天",
  dateLabel: "日期",
  doesNotRepeat: "不重复",
  familyRoles: "成员和角色",
  from: "从",
  grade: "年级",
  instructions: "说明",
  noChecklist: "还没有清单。",
  noDetail: "还没有详细内容。",
  noExecutionRecords: "还没有执行记录。",
  monthly: "每月",
  every: "每",
  ok: "好",
  open: "未完成",
  parentNotes: "家长备注",
  parentSource: "家长创建",
  progress: "进度",
  review: "审核",
  reminderNotes: "提醒 / 备注",
  rightPanel: "右侧",
  rewardRules: "奖励与权限",
  shared: "他人发送",
  source: "来源",
  filters: "过滤",
  clearFilters: "清空过滤",
  dateRange: "日期段",
  timeRange: "时间段",
  to: "到",
  today: "今天",
  serverUnreachable: "无法连接 API。请先运行 npm run server。",
  emailInvalid: "请输入正确的邮箱地址。",
  status: "状态",
  statusCancelled: "已取消",
  statusDone: "已完成",
  statusExpired: "已过期",
  statusInProgress: "进行中",
  statusTodo: "未完成",
  taskConfirmed: "任务已确认。",
  taskCreated: "任务已创建。",
  taskDeleted: "任务已删除。",
  taskKindCompletion: "柔性完成",
  taskKindSchedule: "日程提醒",
  taskKindTimed: "限时执行",
  timedTaskReset: "限时任务状态已重置。",
  taskUpdated: "任务已更新。",
  splitView: "分屏",
  weekly: "每周",
  weeklyCustom: "每周自定义",
  workDaily: "每工作日",
  week: "周"
};

const en: Record<string, string> = {
  academyPractice: "Koala Academy practice",
  academyLaunch: "Start Academy practice",
  academyGrade: "Grade (3–6, blank uses the Academy student’s grade)",
  academySubject: "Subject",
  academyTopics: "Topic IDs (comma-separated, optional)",
  academyQuestionCount: "Question count",
  academyDifficulty: "Difficulty",
  academyMode: "Practice mode",
  academyFirstTry: "First-try correct",
  academyHints: "Hints used",
  academyCancel: "Cancel Academy task",
  actualMinutes: "Actual time",
  bookCatalog: "Content catalog",
  bookCatalogEndpoint: "Catalog endpoint",
  bookContentEndpoint: "Content detail",
  books: "Books",
  completionNote: "Completion note",
  completionNoteOptional: "Add completion details, optional.",
  confirmTaskCompletion: "Confirm task completion",
  editFutureRepeatTasks: "Edit today and future tasks",
  executionContent: "Execution",
  executionLog: "Execution log",
  executionStatus: "Execution status",
  elapsedTime: "Elapsed time",
  goalsCardHint: "Recommended: 2-3 lines.",
  noExecutionRecords: "No execution records yet.",
  onlineContentDownload: "Online content download",
  proof: "Proof",
  repeatEditPrompt: "Which tasks should this change apply to?",
  repeatEditTitle: "Edit repeating task",
  singleRepeatTask: "Edit only this day",
  stableId: "Stable ID",
  supplementCompletionNote: "Add completion note"
};

function tr(language: Language, key: string) {
  if (language === "zh") {
    return zh[key] ?? key;
  }

  return en[key] ?? key
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (letter) => letter.toUpperCase());
}

function validateRegister(account: { confirmPassword: string; email: string; name: string; password: string }, t: (key: string) => string) {
  if (!account.name.trim()) {
    return t("parentNameRequired");
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(account.email.trim())) {
    return t("emailInvalid");
  }

  if (account.password.length < 8) {
    return t("passwordTooShort");
  }

  if (account.password !== account.confirmPassword) {
    return t("passwordsDoNotMatch");
  }

  return "";
}

const webSessionKey = "koala.web.parent.session";

function readWebSession() {
  if (typeof window === "undefined") {
    return null;
  }

  const value = window.localStorage.getItem(webSessionKey);

  if (!value) {
    return null;
  }

  try {
    const session = JSON.parse(value) as Partial<WebSession>;
    return session.familyId ? { academyToken: session.academyToken, appMode: session.appMode, familyId: session.familyId } : null;
  } catch {
    window.localStorage.removeItem(webSessionKey);
    return null;
  }
}

function saveWebSession(familyId: string, appMode?: AppMode, academyToken?: string | null) {
  const previous = readWebSession();
  const token = academyToken === undefined && previous?.familyId === familyId ? previous.academyToken : academyToken;
  window.localStorage.setItem(webSessionKey, JSON.stringify({ academyToken: token, appMode: appMode ?? previous?.appMode, familyId }));
}

function clearWebSession() {
  window.localStorage.removeItem(webSessionKey);
}

function isAcademyTokenExpired(token?: string) {
  if (!token) return false;
  try {
    const payload = token.split(".")[0] ?? "";
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
    const data = JSON.parse(atob(padded)) as { exp?: number };
    return typeof data.exp !== "number" || data.exp <= Date.now();
  } catch {
    return true;
  }
}

const starterTemplates = [
  { title: "English Reading", category: "Eng", icon: "📘", target: "Read 20 min", energy: "10", tone: "#3F7D58" },
  { title: "Math Practice", category: "Math", icon: "➕", target: "10 questions", energy: "10", tone: "#4B6FA8" },
  { title: "Piano Practice", category: "Other", icon: "🎹", target: "Practice 20 min", energy: "10", tone: "#8B5E83" }
];

const categoryOptions = [
  { labelKey: "categoryMath", value: "Math" },
  { labelKey: "categoryChinese", value: "Chinese" },
  { labelKey: "categoryEng", value: "Eng" },
  { labelKey: "categorySports", value: "Sports" },
  { labelKey: "categoryGame", value: "Game" },
  { labelKey: "categoryCalendar", value: "calendar" },
  { labelKey: "categoryOther", value: "Other" }
];

const sourceOptions = [
  { label: "Parent", value: "parent" },
  { label: "Calendar", value: "calendar" },
  { label: "Imported", value: "import" },
  { label: "Shared", value: "shared" }
];

const statusOptions: Array<{ labelKey: string; value: Mission["status"] }> = [
  { labelKey: "statusTodo", value: "todo" },
  { labelKey: "statusInProgress", value: "in_progress" },
  { labelKey: "statusDone", value: "done" },
  { labelKey: "statusExpired", value: "expired" },
  { labelKey: "statusCancelled", value: "cancelled" }
];

const emptyFilters: TaskFilters = {
  categories: [],
  dateFrom: "",
  dateTo: "",
  sources: [],
  statuses: [],
  timeFrom: "",
  timeTo: ""
};

const emptyBookForm: BookForm = {
  category: "英语",
  content: "",
  id: "",
  title: ""
};

const weekDayOptions = [
  { code: "SU", label: "日" },
  { code: "MO", label: "一" },
  { code: "TU", label: "二" },
  { code: "WE", label: "三" },
  { code: "TH", label: "四" },
  { code: "FR", label: "五" },
  { code: "SA", label: "六" }
];
const workDailyRepeatRule = "FREQ=DAILY;BYDAY=MO,TU,WE,TH,FR";
const noRepeatRule = "FREQ=NONE";

const emptyTaskForm: TaskForm = {
  assessment: "Parent confirmation with optional photo or audio proof",
  attachments: [],
  category: "Math",
  detail: "What should the child do? Add steps, examples, and quality expectations.",
  energy: "10",
  endDate: "",
  endTime: "",
  goals: "Finish the task\nSubmit proof\nTell one reflection",
  icon: "📌",
  materials: "Book, worksheet, pencil",
  notes: "Parent review notes and reminders",
  occurrenceDate: "",
  repeatRule: "",
  scheduledTime: "",
  source: "parent",
  suggestedMinutes: "",
  target: "Daily goal",
  targetApp: "",
  timeLimitMinutes: "",
  title: "",
  tone: "#3F7D58",
  total: "1",
  vocabulary: "new word, sentence, example"
};

const taskKindOptions: Array<{ kind: TaskKind; labelKey: string }> = [
  { kind: "completion", labelKey: "taskKindCompletion" },
  { kind: "timed", labelKey: "taskKindTimed" },
  { kind: "schedule", labelKey: "taskKindSchedule" }
];

const taskKindDefaults: Record<TaskKind, Partial<TaskForm>> = {
  completion: {
    assessment: "Parent confirmation with optional photo, audio, or note",
    category: "Other",
    detail: "",
    goals: "Mark complete\nSubmit note or proof if needed",
    icon: "📌",
    materials: "",
    notes: "",
    repeatRule: "",
    source: "parent",
    suggestedMinutes: "",
    target: "Mark complete",
    targetApp: "",
    timeLimitMinutes: "",
    tone: "#3F7D58",
    total: "1",
    vocabulary: ""
  },
  timed: {
    assessment: "Timed execution record with parent review",
    category: "Game",
    detail: "",
    goals: "Start\nPause or resume if needed\nEnd on time",
    icon: "⏱️",
    materials: "",
    notes: "",
    repeatRule: "",
    source: "parent",
    suggestedMinutes: "",
    target: "Use within the time limit",
    timeLimitMinutes: "",
    tone: "#B75F4A",
    total: "1",
    vocabulary: ""
  },
  schedule: {
    assessment: "Calendar reminder",
    category: "calendar",
    detail: "",
    energy: "0",
    goals: "Attend",
    icon: "📅",
    materials: "",
    notes: "",
    repeatRule: "",
    source: "calendar",
    suggestedMinutes: "",
    target: "Scheduled event",
    targetApp: "",
    timeLimitMinutes: "",
    tone: "#4B6FA8",
    total: "1",
    vocabulary: ""
  }
};

const emptyTemplateForm: TemplateForm = {
  active: true,
  category: "Math",
  energy: "10",
  goals: "Finish the task\nSubmit proof\nTell one reflection",
  icon: "📌",
  repeatRule: noRepeatRule,
  scheduledTime: "16:00",
  source: "parent",
  target: "Daily goal",
  targetApp: "",
  timeLimitMinutes: "20",
  title: "",
  tone: "#3F7D58",
  total: "1"
};

export default function Page() {
  const [authMode, setAuthMode] = useState<AuthMode>("login");
  const [language, setLanguage] = useState<Language>("en");
  const [booting, setBooting] = useState(true);
  const [gameNotice, setGameNotice] = useState<string | null>(null);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [appMode, setAppMode] = useState<AppMode>("child");
  const [childView, setChildView] = useState<ChildView>("world");
  const [adminView, setAdminView] = useState<AdminView>("overview");
  const [family, setFamily] = useState<Family | null>(null);
  const [missions, setMissions] = useState<Mission[]>([]);
  const [templates, setTemplates] = useState<TaskTemplate[]>([]);
  const [books, setBooks] = useState<BookRecord[]>([]);
  const [bookCategories, setBookCategories] = useState<string[]>(["圣经", "英语", "新闻", "AI"]);
  const [bookForm, setBookForm] = useState<BookForm>(emptyBookForm);
  const [bookCategoryName, setBookCategoryName] = useState("");
  const [selectedBookCategory, setSelectedBookCategory] = useState("圣经");
  const [bookPage, setBookPage] = useState(1);
  const [isBookCategoryDialogOpen, setIsBookCategoryDialogOpen] = useState(false);
  const [isBookDialogOpen, setIsBookDialogOpen] = useState(false);
  const [editingBookId, setEditingBookId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [account, setAccount] = useState({
    confirmPassword: "",
    email: "parent@example.com",
    name: "Chen",
    password: "secret123"
  });
  const [childForm, setChildForm] = useState({
    avatarUri: "",
    grade: "3",
    name: "",
    pin: "1234"
  });
  const [editingChildId, setEditingChildId] = useState<string | null>(null);
  const [taskForm, setTaskForm] = useState<TaskForm>(emptyTaskForm);
  const [taskKind, setTaskKind] = useState<TaskKind>("completion");
  const academyRequest = useRef<{ body: string; id: string } | null>(null);
  const savingAcademy = useRef(false);
  const launchingAcademy = useRef(false);
  const [templateForm, setTemplateForm] = useState<TemplateForm>(emptyTemplateForm);
  const [editingMissionId, setEditingMissionId] = useState<string | null>(null);
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(null);
  const [repeatUpdateRequest, setRepeatUpdateRequest] = useState<{ resolve: (scope: RepeatUpdateScope) => void } | null>(null);
  const [completionDialogMissionId, setCompletionDialogMissionId] = useState<string | null>(null);
  const [completionDialogNote, setCompletionDialogNote] = useState("");
  const [selectedMissionId, setSelectedMissionId] = useState<string | null>(null);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [calendarView, setCalendarView] = useState<CalendarView>("day");
  const [calendarAnchorDate, setCalendarAnchorDate] = useState(todayKey());
  const [taskLayout, setTaskLayout] = useState<TaskLayout>("split");
  const [filters, setFilters] = useState<TaskFilters>(emptyFilters);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const isPhoneViewport = useIsPhoneViewport();
  const t = (key: string) => tr(language, key);

  const activeChild = family?.children[0];
  const filteredMissions = useMemo(() => applyTaskFilters(missions, filters), [filters, missions]);
  const visibleMissions = useMemo(
    () => filteredMissions.filter((mission) => missionDateKey(mission) === calendarAnchorDate),
    [calendarAnchorDate, filteredMissions]
  );
  const selectedMission = visibleMissions.find((mission) => mission.id === selectedMissionId) ?? visibleMissions[0] ?? filteredMissions[0];
  const completionDialogMission = missions.find((mission) => mission.id === completionDialogMissionId);
  const filteredBooks = books.filter((book) => book.content.category === selectedBookCategory);
  const bookPageSize = 30;
  const bookPageCount = Math.max(1, Math.ceil(filteredBooks.length / bookPageSize));
  const visibleBooks = filteredBooks.slice((bookPage - 1) * bookPageSize, bookPage * bookPageSize);
  const completed = missions.filter((mission) => mission.status === "done").length;
  const totalEnergy = missions.reduce((sum, mission) => sum + (mission.status === "done" ? mission.energy : 0), 0);
  const completionRate = missions.length ? Math.round((completed / missions.length) * 100) : 0;

  const metrics = useMemo(
    () => [
      [t("children"), `${family?.children.length ?? 0}`],
      [t("open"), `${missions.length - completed}`],
      [t("completion"), `${completionRate}%`],
      [t("rewardEnergy"), `${totalEnergy}`]
    ],
    [completed, completionRate, family?.children.length, missions.length, totalEnergy]
  );

  useEffect(() => {
    const storedSession = readWebSession();

    if (storedSession) {
      setIsSignedIn(true);
      setAppMode("child");
      if (isAcademyTokenExpired(storedSession.academyToken)) {
        setSessionExpired(true);
      }
      void loadFamily(storedSession.familyId).finally(() => setBooting(false));
    } else {
      setBooting(false);
    }
  }, []);

  useEffect(() => {
    if (!gameNotice) return;
    const timer = window.setTimeout(() => setGameNotice(null), 6000);
    return () => window.clearTimeout(timer);
  }, [gameNotice]);

  useEffect(() => {
    if (activeChild) {
      void loadChildData(activeChild.id);
    }
  }, [activeChild?.id, calendarAnchorDate, calendarView, filters.dateFrom, filters.dateTo]);

  useEffect(() => {
    if (!activeChild || !missions.some((mission) => mission.source === "koala_academy" && mission.status === "todo")) return;
    const refresh = () => void loadChildData(activeChild.id);
    window.addEventListener("focus", refresh);
    window.addEventListener("pageshow", refresh);
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") refresh();
    }, 15000);
    return () => {
      window.removeEventListener("focus", refresh);
      window.removeEventListener("pageshow", refresh);
      window.clearInterval(timer);
    };
  }, [activeChild?.id, missions, calendarAnchorDate, calendarView, filters.dateFrom, filters.dateTo]);

  useEffect(() => {
    if (isSignedIn) {
      void loadBooks();
    }
  }, [isSignedIn]);

  useEffect(() => {
    setBookPage(1);
  }, [selectedBookCategory]);

  async function loadFamily(familyId = family?.id ?? "demo") {
    try {
      const data = await request<{ family: Family | null }>(`/families/${encodeURIComponent(familyId)}`);
      setFamily(data.family);

      const child = data.family?.children[0];
      if (child) {
        await loadChildData(child.id);
      } else {
        setMissions([]);
        setTemplates([]);
      }
    } catch {
      setMessage(t("serverUnreachable"));
    }
  }

  async function loadChildData(childId: string) {
    try {
      const visibleRange = calendarRange(calendarAnchorDate, calendarView);
      const startDate = filters.dateFrom && filters.dateFrom < visibleRange.startDate ? filters.dateFrom : visibleRange.startDate;
      const endDate = filters.dateTo && filters.dateTo > visibleRange.endDate ? filters.dateTo : visibleRange.endDate;
      const missionData = await request<{ missions: Mission[] }>(
        `/families/demo/missions?childId=${childId}&startDate=${startDate}&endDate=${endDate}`
      );
      const templateData = await request<{ templates: TaskTemplate[] }>(`/families/demo/templates?childId=${childId}`);
      setMissions(missionData.missions);
      setTemplates(templateData.templates);
      setSelectedMissionId((current) => current ?? missionData.missions[0]?.id ?? null);
      setSelectedTemplateId((current) => current ?? templateData.templates[0]?.id ?? null);
    } catch (error) {
      setMessage(readableRequestError(error, t));
    }
  }

  async function loadBooks() {
    try {
      const response = await fetch("/api/books");

      if (!response.ok) {
        throw new Error(`Books request failed: ${response.status}`);
      }

      const data = (await response.json()) as { books: BookRecord[]; categories?: string[] };
      const categories = data.categories?.length ? data.categories : ["圣经", "英语", "新闻", "AI"];
      setBooks(data.books);
      setBookCategories(categories);
      setSelectedBookCategory((current) => (categories.includes(current) ? current : categories[0] ?? "圣经"));
    } catch (error) {
      setMessage(readableRequestError(error, t));
    }
  }

  function openBookDialog(book?: BookRecord) {
    if (book) {
      setEditingBookId(book.content.id);
      setBookForm({
        category: book.content.category,
        content: book.content.content,
        id: book.content.id,
        title: book.content.title
      });
    } else {
      setEditingBookId(null);
      setBookForm({ ...emptyBookForm, category: selectedBookCategory });
    }

    setIsBookDialogOpen(true);
  }

  function closeBookDialog() {
    setEditingBookId(null);
    setBookForm({ ...emptyBookForm, category: selectedBookCategory });
    setIsBookDialogOpen(false);
  }

  async function submitBook(event: FormEvent) {
    event.preventDefault();
    setMessage("");

    try {
      const response = await fetch("/api/books", {
        body: JSON.stringify(bookForm),
        headers: {
          "Content-Type": "application/json"
        },
        method: editingBookId ? "PATCH" : "POST"
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? `Books request failed: ${response.status}`);
      }

      setBookForm({ ...emptyBookForm, category: bookForm.category });
      setSelectedBookCategory(bookForm.category);
      setEditingBookId(null);
      setIsBookDialogOpen(false);
      await loadBooks();
      setMessage(language === "zh" ? (editingBookId ? "内容已更新。" : "内容已创建。") : (editingBookId ? "Content updated." : "Content created."));
    } catch (error) {
      setMessage(readableRequestError(error, t));
    }
  }

  async function submitBookCategory(event: FormEvent) {
    event.preventDefault();
    setMessage("");

    try {
      const response = await fetch("/api/book-categories", {
        body: JSON.stringify({ name: bookCategoryName }),
        headers: {
          "Content-Type": "application/json"
        },
        method: "POST"
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? `Category request failed: ${response.status}`);
      }

      const data = (await response.json()) as { category: string };
      setBookCategoryName("");
      setBookForm((current) => ({ ...current, category: data.category }));
      setSelectedBookCategory(data.category);
      setIsBookCategoryDialogOpen(false);
      await loadBooks();
    } catch (error) {
      setMessage(readableRequestError(error, t));
    }
  }

  async function submitAuth(event: FormEvent) {
    event.preventDefault();
    setMessage("");

    if (authMode === "register") {
      const validationMessage = validateRegister(account, t);

      if (validationMessage) {
        setMessage(validationMessage);
        return;
      }
    }

    const path = authMode === "login" ? "/auth/login/parent" : "/auth/register/parent";
    const payload =
      authMode === "login"
        ? { email: account.email, password: account.password }
        : { email: account.email, name: account.name, password: account.password };

    try {
      const data = await request<{ family: Family; session?: { familyId?: string; academyToken?: string } }>(path, {
        body: JSON.stringify(payload),
        method: "POST"
      });

      setFamily(data.family);
      setIsSignedIn(true);
      setMessage(authMode === "login" ? "" : t("accountRegistered"));
      const nextAppMode = data.family.children.length > 0 ? "child" : "parent";
      saveWebSession(data.session?.familyId ?? data.family.id, nextAppMode, data.session?.academyToken ?? null);
      setAppMode(nextAppMode);
      setAdminView(authMode === "login" && data.family.children.length > 0 ? "overview" : "family");

      const child = data.family.children[0];
      if (child) {
        await loadChildData(child.id);
      } else {
        setMissions([]);
        setTemplates([]);
      }
    } catch (error) {
      setMessage(readableRequestError(error, t));
    }
  }

  async function googleLogin() {
    const data = await request<{ family: Family; session?: { familyId?: string; token?: string } }>("/auth/google/parent", {
      body: JSON.stringify({
        email: account.email,
        idToken: "web-admin-google-demo",
        name: account.name || "Parent"
      }),
      method: "POST"
    });

    setFamily(data.family);
    setIsSignedIn(true);
    const nextAppMode = data.family.children.length > 0 ? "child" : "parent";
    setAppMode(nextAppMode);
    setMessage(t("googleSaved"));
    saveWebSession(data.session?.familyId ?? data.family.id, nextAppMode, null);
    await loadFamily(data.session?.familyId ?? data.family.id);
  }

  async function createChild(event: FormEvent) {
    event.preventDefault();

    if (!family) {
      setMessage(t("childRequired"));
      return;
    }

    try {
      await request(`/families/${encodeURIComponent(family.id)}/children`, {
        body: JSON.stringify({
          avatarUri: childForm.avatarUri || undefined,
          grade: Number(childForm.grade),
          name: childForm.name,
          pin: childForm.pin
        }),
        method: "POST"
      });
      setMessage(t("childProfileCreated"));
      setChildForm({ avatarUri: "", grade: "3", name: "", pin: "1234" });
      setEditingChildId(null);
      await loadFamily(family.id);
    } catch (error) {
      setMessage(readableRequestError(error, t));
    }
  }

  async function saveChildProfile(event: FormEvent) {
    event.preventDefault();

    if (!family || !editingChildId) {
      await createChild(event);
      return;
    }

    try {
      await request(`/families/${encodeURIComponent(family.id)}/children/${encodeURIComponent(editingChildId)}`, {
        body: JSON.stringify({
          avatarUri: childForm.avatarUri || undefined,
          grade: Number(childForm.grade),
          name: childForm.name,
          pin: childForm.pin || undefined
        }),
        method: "PATCH"
      });
      setMessage(t("saveChanges"));
      setEditingChildId(null);
      setChildForm({ avatarUri: "", grade: "3", name: "", pin: "1234" });
      await loadFamily(family.id);
    } catch (error) {
      setMessage(readableRequestError(error, t));
    }
  }

  function startEditChild(child: Child) {
    setEditingChildId(child.id);
    setChildForm({
      avatarUri: child.avatarUri ?? "",
      grade: String(child.grade),
      name: child.name,
      pin: ""
    });
  }

  function startCreateChild() {
    setEditingChildId(null);
    setChildForm({ avatarUri: "", grade: "3", name: "", pin: "1234" });
  }

  async function submitTask(event: FormEvent) {
    event.preventDefault();

    if (!activeChild) {
      setMessage(t("childRequired"));
      setAdminView("family");
      return;
    }

    const normalizedForm = normalizeTaskFormForKind(taskForm, taskKind);
    const payload: Record<string, unknown> = {
      category: normalizeCategory(normalizedForm.category),
      childId: activeChild.id,
      attachments: normalizedForm.attachments,
      detail: buildTaskDetail(normalizedForm),
      energy: Number(normalizedForm.energy),
      goals: toList(normalizedForm.goals),
      icon: normalizedForm.icon,
      progress: 0,
      repeatRule: normalizedForm.repeatRule || noRepeatRule,
      rewardMinutes: Number(normalizedForm.energy),
      source: normalizedForm.source,
      status: "todo",
      target: normalizedForm.target,
      targetApp: normalizeTargetApps(normalizedForm.targetApp) || undefined,
      timeLimitMinutes: taskKind === "timed" && (normalizedForm.suggestedMinutes || normalizedForm.timeLimitMinutes) ? Number(normalizedForm.suggestedMinutes || normalizedForm.timeLimitMinutes) : undefined,
      title: normalizedForm.title || t("newTask"),
      tone: normalizedForm.tone,
      total: Math.max(1, Number(normalizedForm.total))
    };

    if (normalizedForm.occurrenceDate) {
      payload.occurrenceDate = normalizedForm.occurrenceDate;
    }

    if (normalizedForm.scheduledTime) {
      payload.scheduledTime = normalizedForm.scheduledTime;
    }

    if (!editingMissionId && taskKind === "completion" && taskForm.academy) {
      if (savingAcademy.current) return;
      savingAcademy.current = true;
      const settings = taskForm.academy;
      const body = JSON.stringify({
        ...payload,
        occurrenceDate: normalizedForm.occurrenceDate || todayKey(),
        academy: {
          subject: settings.subject,
          grade: settings.grade ? Number(settings.grade) : undefined,
          questionCount: Number(settings.questionCount),
          difficulty: settings.difficulty,
          mode: settings.mode,
          topicIds: settings.topicIds.split(",").map((topic) => topic.trim()).filter(Boolean)
        }
      });
      try {
        if (academyRequest.current?.body !== body) {
          academyRequest.current = { body, id: academyRequestId() };
        }
        const result = await request<{ id: string; setupError?: string }>("/academy/missions", {
          method: "POST",
          headers: academyHeaders(),
          body: JSON.stringify({ ...JSON.parse(body), requestId: academyRequest.current.id })
        });
        academyRequest.current = null;
        setSelectedMissionId(result.id);
        setMessage(result.setupError ? `${t("taskCreated")} ${result.setupError}` : t("taskCreated"));
      } catch (error) {
        setMessage(readableRequestError(error, t));
        return;
      } finally {
        savingAcademy.current = false;
      }
    } else if (editingMissionId) {
      const editingMission = missions.find((mission) => mission.id === editingMissionId);

      if (editingMission && isRepeatMission(editingMission)) {
        payload.updateScope = await chooseRepeatUpdateScope();
      }

      const body = JSON.stringify(payload);
      await request(`/families/demo/missions/${editingMissionId}`, { body, method: "PATCH" });
      setMessage(t("taskUpdated"));
    } else {
      const body = JSON.stringify(payload);
      await request("/families/demo/missions", { body, method: "POST" });
      setMessage(t("taskCreated"));
    }

    setTaskForm(emptyTaskForm);
    setTaskKind("completion");
    setEditingMissionId(null);
    setShowTaskForm(false);
    await loadFamily();
  }

  async function completeTask(missionId: string, note = "") {
    const mission = missions.find((item) => item.id === missionId);
    const body = JSON.stringify({ note: note.trim() || undefined });

    if (mission?.status === "done" || mission?.completionRecord) {
      await request(`/families/demo/missions/${missionId}/completion-note`, {
        body,
        method: "PATCH"
      });
    } else {
      await request(`/families/demo/missions/${missionId}/complete`, {
        body,
        method: "POST"
      });
    }

    setMessage(t("taskConfirmed"));
    setCompletionDialogMissionId(null);
    setCompletionDialogNote("");
    await loadFamily();
  }

  function startCompleteTask(mission: Mission) {
    if (mission.source === "koala_academy") {
      if (mission.status === "todo") void startAcademyPractice(mission.id);
      return;
    }
    setCompletionDialogMissionId(mission.id);
    setCompletionDialogNote(latestCompletionNote(mission) ?? "");
  }

  async function startAcademyPractice(id: string) {
    if (launchingAcademy.current) return;
    const token = readWebSession()?.academyToken;
    if (!token || isAcademyTokenExpired(token)) {
      setSessionExpired(true);
      return;
    }
    launchingAcademy.current = true;
    const popup = window.open("about:blank", "_blank");
    try {
      const { launchUrl } = await request<{ launchUrl: string }>(`/academy/missions/${encodeURIComponent(id)}/launch`, {
        method: "POST",
        headers: academyHeaders()
      });
      const target = new URL(launchUrl);
      target.searchParams.set("focus", "1");
      target.searchParams.set("returnTo", window.location.href);
      if (popup && !popup.closed) {
        popup.location.replace(target.toString());
      } else {
        window.location.assign(target.toString());
      }
    } catch (error) {
      if (popup && !popup.closed) popup.close();
      if (error instanceof RequestError && error.status === 401) {
        setSessionExpired(true);
        return;
      }
      setGameNotice(readableRequestError(error, t));
    } finally {
      launchingAcademy.current = false;
    }
  }

  async function deleteTask(missionId: string) {
    if (missions.some((mission) => mission.id === missionId && mission.source === "koala_academy")) {
      try {
        await request(`/academy/missions/${encodeURIComponent(missionId)}/cancel`, {
          method: "POST", headers: academyHeaders()
        });
        await loadFamily();
      } catch (error) {
        setMessage(readableRequestError(error, t));
      }
      return;
    }
    await request(`/families/demo/missions/${missionId}`, { method: "DELETE" });
    setMessage(t("taskDeleted"));
    setSelectedMissionId(null);
    await loadFamily();
  }

  async function resetTimedTask(missionId: string) {
    await request(`/families/demo/missions/${missionId}/reset-timer`, { method: "POST" });
    setMessage(t("timedTaskReset"));
    await loadFamily();
  }

  async function submitTemplate(event: FormEvent) {
    event.preventDefault();
    await saveTemplateForm(templateForm, true);
  }

  async function saveTemplateForm(form: TemplateForm, resetAfterSave: boolean) {
    if (!activeChild) {
      setMessage(t("childRequired"));
      setAdminView("family");
      return;
    }

    const body = JSON.stringify(templatePayload(activeChild.id, form));

    if (editingTemplateId) {
      await request(`/families/demo/templates/${editingTemplateId}`, { body, method: "PATCH" });
      setMessage(t("templateUpdated"));
    } else {
      await request("/families/demo/templates", { body, method: "POST" });
      setMessage(t("templateCreated"));
    }

    if (resetAfterSave) {
      setTemplateForm(emptyTemplateForm);
      setEditingTemplateId(null);
    }

    await loadFamily();
  }

  async function commitTemplateRepeatRule(repeatRule: string) {
    const nextForm = { ...templateForm, repeatRule };
    setTemplateForm(nextForm);

    if (editingTemplateId) {
      await saveTemplateForm(nextForm, false);
    }
  }

  async function toggleTemplate(template: TaskTemplate) {
    await request(`/families/demo/templates/${template.id}`, {
      body: JSON.stringify({ ...template, active: !template.active }),
      method: "PATCH"
    });
    setMessage(t("templateUpdated"));
    await loadFamily();
  }

  async function deleteTemplate(templateId: string) {
    await request(`/families/demo/templates/${templateId}`, { method: "DELETE" });
    setMessage(t("templateDeleted"));
    setSelectedTemplateId(null);
    setEditingTemplateId(null);
    await loadFamily();
  }

  async function generateFromTemplate(templateId: string) {
    const data = await request<{ mission: Mission }>(`/families/demo/templates/${templateId}/occurrences`, {
      body: JSON.stringify({ occurrenceDate: calendarAnchorDate }),
      method: "POST"
    });
    setMessage(t("templateGenerated"));
    setSelectedMissionId(data.mission.id);
    setAdminView("tasks");
    await loadFamily();
  }

  function startNewTask() {
    setTaskKind("completion");
    setTaskForm(taskFormForKind("completion", emptyTaskForm));
    setEditingMissionId(null);
    setShowTaskForm(true);
    setAdminView("tasks");
  }

  function startNewTemplate() {
    setTemplateForm(emptyTemplateForm);
    setEditingTemplateId(null);
    setAdminView("templates");
  }

  function startEditTask(mission: Mission) {
    const structuredMaterials = (mission.planDetail?.materials ?? []).join(", ");
    const structuredNotes = mission.planDetail?.notes ?? "";
    const structuredVocabulary = (mission.planDetail?.vocabulary ?? []).join(", ");
    const detailParts = splitTaskDetail(mission.detail ?? "", {
      assessment: emptyTaskForm.assessment,
      endDate: "",
      endTime: "",
      materials: structuredMaterials,
      notes: structuredNotes,
      suggestedMinutes: mission.timeLimitMinutes ? String(mission.timeLimitMinutes) : "",
      vocabulary: structuredVocabulary
    });

    setTaskForm({
      ...emptyTaskForm,
      assessment: detailParts.assessment,
      attachments: mission.planDetail?.attachments ?? [],
      category: normalizeCategory(mission.category),
      detail: detailParts.detail,
      energy: String(mission.energy),
      endDate: detailParts.endDate,
      endTime: detailParts.endTime,
      goals: (mission.goals ?? []).join("\n"),
      icon: mission.icon ?? "📌",
      materials: detailParts.materials,
      notes: detailParts.notes,
      occurrenceDate: mission.occurrenceDate?.slice(0, 10) ?? "",
      repeatRule: mission.repeatRule ?? "",
      scheduledTime: mission.scheduledTime ?? "",
      source: mission.source ?? "parent",
      suggestedMinutes: detailParts.suggestedMinutes,
      target: mission.target,
      targetApp: mission.targetApp ?? "",
      timeLimitMinutes: mission.timeLimitMinutes ? String(mission.timeLimitMinutes) : "",
      title: mission.title,
      tone: mission.tone ?? "#3F7D58",
      total: String(mission.total ?? 1),
      vocabulary: detailParts.vocabulary
    });
    setTaskKind(kindForMission(mission));
    setEditingMissionId(mission.id);
    setSelectedMissionId(mission.id);
    setShowTaskForm(true);
    setAdminView("tasks");
  }

  function changeTaskKind(kind: TaskKind) {
    setTaskKind(kind);
    setTaskForm((current) => taskFormForKind(kind, current));
  }

  function shouldLeaveTaskEdit(nextMissionId?: string) {
    if (!showTaskForm || !editingMissionId || nextMissionId === editingMissionId) {
      return true;
    }

    return window.confirm(t("discardTaskEditPrompt"));
  }

  function chooseRepeatUpdateScope() {
    return new Promise<RepeatUpdateScope>((resolve) => {
      setRepeatUpdateRequest({ resolve });
    });
  }

  function finishRepeatUpdateScope(scope: RepeatUpdateScope) {
    repeatUpdateRequest?.resolve(scope);
    setRepeatUpdateRequest(null);
  }

  function leaveTaskEdit() {
    setEditingMissionId(null);
    setShowTaskForm(false);
  }

  function selectMissionSafely(missionId: string) {
    if (!shouldLeaveTaskEdit(missionId)) {
      return;
    }

    if (showTaskForm && editingMissionId && missionId !== editingMissionId) {
      leaveTaskEdit();
    }

    setSelectedMissionId(missionId);
  }

  function openMissionDetail(missionId: string) {
    if (!shouldLeaveTaskEdit(missionId)) {
      return;
    }

    setEditingMissionId(null);
    setShowTaskForm(false);
    setSelectedMissionId(missionId);

    if (taskLayout === "left") {
      setTaskLayout("split");
    }
  }

  function selectDateSafely(date: string) {
    if (date !== calendarAnchorDate && !shouldLeaveTaskEdit()) {
      return false;
    }

    if (date !== calendarAnchorDate && showTaskForm && editingMissionId) {
      leaveTaskEdit();
    }

    setCalendarAnchorDate(date);
    setTaskForm((current) => ({ ...current, occurrenceDate: date }));
    setSelectedMissionId(filteredMissions.find((mission) => missionDateKey(mission) === date)?.id ?? null);
    return true;
  }

  function startEditTemplate(template: TaskTemplate) {
    setTemplateForm(templateToForm(template));
    setEditingTemplateId(template.id);
    setSelectedTemplateId(template.id);
    setAdminView("templates");
  }

  function logout() {
    setIsSignedIn(false);
    setFamily(null);
    setMissions([]);
    setTemplates([]);
    setAdminView("overview");
    setChildView("world");
    setMessage("");
    clearWebSession();
  }

  function selectAuthMode(mode: AuthMode) {
    setAuthMode(mode);
  }

  function selectAdminView(view: AdminView) {
    setAppMode("parent");
    if (family) {
      saveWebSession(family.id, "parent");
    }
    setAdminView(view);
  }

  function switchAppMode(mode: AppMode) {
    setAppMode(mode);
    if (mode === "child") {
      setChildView("world");
    }
    if (family) {
      saveWebSession(family.id, mode);
    }
  }

  if (booting) {
    return (
      <main className="kw-boot">
        <div className="kw-bootCard">
          <span className="kw-bootLogo">Koala Academy</span>
          <span className="kw-bootDot" aria-hidden />
        </div>
      </main>
    );
  }

  if (!isSignedIn) {
    return (
      <main className="authPage">
        <div className="authCornerActions">
          <LanguageMenu language={language} onLanguage={setLanguage} />
          <AccountMenu
            account={account}
            family={family}
            isSignedIn={isSignedIn}
            t={t}
            onAuthMode={selectAuthMode}
            onNavigate={selectAdminView}
            onLogout={logout}
          />
        </div>
        <section className="authPanel">
          <div className="brandBlock">
            <p className="kicker">Koala Habit Admin</p>
            <h1>{language === "zh" ? "家长管理网站" : "Parent management website"}</h1>
            <p>{language === "zh" ? "注册、登录、管理孩子资料，配置任务内容，并查看日常执行。" : "Register, sign in, manage children, configure rich task content, and review daily execution from one web workspace."}</p>
          </div>
          <form className="authCard" onSubmit={submitAuth}>
            <div className="modeSwitch" role="tablist" aria-label="Authentication mode">
              <button className={authMode === "login" ? "active" : ""} type="button" onClick={() => setAuthMode("login")}>{t("login")}</button>
              <button className={authMode === "register" ? "active" : ""} type="button" onClick={() => setAuthMode("register")}>{t("register")}</button>
            </div>
            <div className="authField">
              <label htmlFor="parent-name">{t("parentName")}</label>
              <input id="parent-name" value={account.name} disabled={authMode === "login"} onChange={(event) => setAccount({ ...account, name: event.target.value })} />
            </div>
            <div className="authField">
              <label htmlFor="parent-email">Email</label>
              <input id="parent-email" type="email" value={account.email} onChange={(event) => setAccount({ ...account, email: event.target.value })} />
            </div>
            <div className="authField">
              <label htmlFor="parent-password">{t("password")}</label>
              <input id="parent-password" type="password" value={account.password} onChange={(event) => setAccount({ ...account, password: event.target.value })} />
            </div>
            {authMode === "register" ? (
              <div className="authField">
                <label htmlFor="parent-confirm-password">{t("confirmPassword")}</label>
                <input id="parent-confirm-password" type="password" value={account.confirmPassword} onChange={(event) => setAccount({ ...account, confirmPassword: event.target.value })} />
              </div>
            ) : null}
            <button type="submit">{authMode === "login" ? t("login") : t("createAccount")}</button>
            <button className="secondary" type="button" onClick={googleLogin}>{t("continueGoogle")}</button>
            {message ? <p className="message inline">{message}</p> : null}
          </form>
        </section>
      </main>
    );
  }

  if (appMode === "child" && activeChild) {
    if (childView === "world") {
      return (
        <>
          <KoalaWorld
            activeChild={activeChild}
            children={family?.children ?? [activeChild]}
            familyName={family?.name}
            language={language}
            missions={missions}
            totalEnergy={totalEnergy}
            onLanguage={setLanguage}
            onLogout={logout}
            onModeChange={switchAppMode}
            onCompleteMission={(missionId, note) => completeTask(missionId, note)}
            onLaunchMission={(missionId) => startAcademyPractice(missionId)}
          />
          {gameNotice ? (
            <div className="kw-worldToast" role="status">
              {gameNotice}
            </div>
          ) : null}
          {sessionExpired ? (
            <div className="kw-sessionOverlay" role="presentation">
              <div aria-modal="true" className="kw-sessionDialog" role="dialog">
                <h2>{language === "zh" ? "登录已过期" : "Session expired"}</h2>
                <p>
                  {language === "zh"
                    ? "Academy 登录已失效，请重新登录后继续打开题目。"
                    : "Your Academy session has expired. Please sign in again to open the practice."}
                </p>
                <div className="kw-sessionActions">
                  <button className="secondary" type="button" onClick={() => setSessionExpired(false)}>
                    {language === "zh" ? "稍后" : "Later"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSessionExpired(false);
                      logout();
                      setMessage(language === "zh" ? "请重新登录以继续。" : "Please sign in to continue.");
                    }}
                  >
                    {language === "zh" ? "重新登录" : "Sign in"}
                  </button>
                </div>
              </div>
            </div>
          ) : null}
        </>
      );
    }

    if (isPhoneViewport) {
      return (
        <ChildPhoneAppPage
          activeChild={activeChild}
          calendarAnchorDate={calendarAnchorDate}
          calendarView={calendarView === "month" ? "week" : calendarView}
          family={family}
          language={language}
          message={message}
          missions={missions}
          selectedMissionId={selectedMissionId}
          t={t}
          totalEnergy={totalEnergy}
          onComplete={startCompleteTask}
          onDateChange={(date) => {
            setCalendarAnchorDate(date);
            setSelectedMissionId(null);
          }}
          onLanguage={setLanguage}
          onLogout={logout}
          onModeChange={switchAppMode}
          onOpenWorld={() => setChildView("world")}
          onSelectMission={(mission) => {
            setCalendarAnchorDate(missionDateKey(mission));
            setSelectedMissionId(mission.id);
          }}
          onViewChange={setCalendarView}
          onCloseMission={() => setSelectedMissionId(null)}
        />
      );
    }

    return (
      <ChildAppPage
        activeChild={activeChild}
        calendarAnchorDate={calendarAnchorDate}
        calendarView={calendarView === "month" ? "week" : calendarView}
        family={family}
        language={language}
        message={message}
        missions={missions}
        selectedMissionId={selectedMissionId}
        t={t}
        totalEnergy={totalEnergy}
        onComplete={startCompleteTask}
        onDateChange={(date) => {
          setCalendarAnchorDate(date);
          setSelectedMissionId(null);
        }}
        onLanguage={setLanguage}
        onLogout={logout}
        onModeChange={switchAppMode}
        onOpenWorld={() => setChildView("world")}
        onSelectMission={(mission) => {
          setCalendarAnchorDate(missionDateKey(mission));
          setSelectedMissionId(mission.id);
        }}
        onViewChange={setCalendarView}
      />
    );
  }

  return (
    <main className="siteShell">
      <header className="siteHeader">
        <div>
          <p className="kicker">{t("parentAdmin")}</p>
          <h1>Koala Habit</h1>
        </div>
        <nav className="topNav">
          {[
            ["overview", t("overview")],
            ["tasks", t("tasks")],
            ["history", t("history")],
            ["books", t("books")]
          ].map(([key, label]) => (
            <button key={key} className={adminView === key ? "active" : ""} type="button" onClick={() => setAdminView(key as AdminView)}>
              {label}
            </button>
          ))}
        </nav>
        <div className="headerActions">
          {activeChild ? <button className="secondary" type="button" onClick={() => switchAppMode("child")}>Switch Child</button> : null}
          <button className="iconButton" type="button" aria-label="Help">?</button>
          <button className="iconButton" type="button" aria-label="Settings">⚙</button>
          <LanguageMenu language={language} onLanguage={setLanguage} />
          <AccountMenu
            account={account}
            family={family}
            isSignedIn={isSignedIn}
            t={t}
            onAuthMode={selectAuthMode}
            onNavigate={selectAdminView}
            onLogout={logout}
          />
        </div>
      </header>

      {message ? <p className="message toast">{message}</p> : null}

      {adminView === "overview" ? (
        <OverviewPage
          activeChild={activeChild}
          family={family}
          metrics={metrics}
          missions={missions}
          onAddChild={() => setAdminView("family")}
          onNewTask={startNewTask}
          onOpenTasks={() => setAdminView("tasks")}
          t={t}
        />
      ) : null}

      {adminView === "tasks" ? (
        <section className={`taskWorkspace ${taskLayout}`}>
          {taskLayout !== "right" ? (
          <div className="panel taskPrimaryPanel">
            <div className="sectionHead">
              <div>
                <p className="kicker">{t("calendarTasks")}</p>
                <h2>{formatDateTitle(calendarAnchorDate, calendarView)} · {activeChild?.name ?? "child"}</h2>
              </div>
              <button type="button" onClick={startNewTask}>{t("newTask")}</button>
            </div>
            <div className="calendarToolbar">
              <div className="modeSwitch">
                {(["day", "week", "month"] as CalendarView[]).map((view) => (
                  <button key={view} className={calendarView === view ? "active" : ""} type="button" onClick={() => setCalendarView(view)}>
                    {view}
                  </button>
                ))}
              </div>
              <input
                type="date"
                value={calendarAnchorDate}
                onChange={(event) => {
                  setCalendarAnchorDate(event.target.value);
                  setTaskForm((current) => ({ ...current, occurrenceDate: event.target.value }));
                }}
              />
              <button className="secondary" type="button" onClick={() => setIsFilterOpen(true)}>
                {t("filters")}{activeFilterCount(filters) ? ` (${activeFilterCount(filters)})` : ""}
              </button>
            </div>
            <div className="templateRow">
              {starterTemplates.map((template) => (
                <button
                  key={template.title}
                  className="chip"
                  type="button"
                  onClick={() => {
                    setTaskForm((current) => ({ ...current, ...template, attachments: [], detail: `${template.target} every day.`, occurrenceDate: calendarAnchorDate }));
                    setTaskKind("completion");
                    setEditingMissionId(null);
                    setShowTaskForm(true);
                  }}
                >
                  {template.icon} {template.title}
                </button>
              ))}
            </div>
            <CalendarBoard
              anchorDate={calendarAnchorDate}
              missions={filteredMissions}
              selectedMissionId={selectedMission?.id}
              selectedDate={calendarAnchorDate}
              t={t}
              view={calendarView}
              onDateSelect={selectDateSafely}
              onSelect={selectMissionSafely}
            />
            <div className="taskList">
              {visibleMissions.map((mission) => (
                <article
                  key={mission.id}
                  className={selectedMission?.id === mission.id ? "selected" : ""}
                  onClick={() => selectMissionSafely(mission.id)}
                  onDoubleClick={() => openMissionDetail(mission.id)}
                >
                  <div className="taskIcon" style={{ background: mission.tone ?? "#3F7D58" }}>{mission.icon}</div>
                  <div>
                    <strong>{mission.title}</strong>
                    <span>{formatMissionTime(mission)} · {formatCategory(mission.category, t)} · {formatSource(mission.source, t)} · {mission.target}</span>
                    <p>{mission.detail ?? mission.target}</p>
                  </div>
                  <span className={`status ${mission.status}`}>{formatMissionStatus(mission.status, t)}</span>
                </article>
              ))}
              {!visibleMissions.length ? (
                <div className="emptySlot">
                  <strong>{t("noTasks")}</strong>
                  <span>{language === "zh" ? "请选择其他日期，或为当前日历格创建任务。" : "Pick another date or create a task for this calendar slot."}</span>
                </div>
              ) : null}
            </div>
          </div>
          ) : null}

          <LayoutRail layout={taskLayout} onChange={setTaskLayout} t={t} />

          {taskLayout !== "left" ? (
          <aside className="panel detailPanel">
            {showTaskForm ? (
              <TaskFormView
                editing={Boolean(editingMissionId)}
                form={taskForm}
                onCancel={() => {
                  setEditingMissionId(null);
                  setShowTaskForm(false);
                }}
                onChange={setTaskForm}
                onKindChange={changeTaskKind}
                onError={(error) => setMessage(readableRequestError(error, t))}
                onResetTimedTask={editingMissionId ? () => resetTimedTask(editingMissionId) : undefined}
                onSubmit={submitTask}
                t={t}
                taskKind={taskKind}
              />
            ) : selectedMission ? (
              <TaskDetail mission={selectedMission} onComplete={startCompleteTask} onDelete={deleteTask} onEdit={startEditTask} onResetTimedTask={resetTimedTask} t={t} />
            ) : (
              <div className="emptyState">
                <h2>{t("noTasks")}</h2>
                <p>{t("createFirstTask")}</p>
                <button type="button" onClick={startNewTask}>{t("newTask")}</button>
              </div>
            )}
          </aside>
          ) : null}
          {isFilterOpen ? (
            <TaskFilterDialog
              filters={filters}
              t={t}
              onChange={setFilters}
              onClose={() => setIsFilterOpen(false)}
              onReset={() => setFilters(emptyFilters)}
            />
          ) : null}
        </section>
      ) : null}

      {adminView === "templates" ? (
        <section className="templateWorkspace">
          <div className="panel">
            <div className="sectionHead">
              <div>
                <p className="kicker">{t("templates")}</p>
                <h2>{activeChild?.name ?? "child"}</h2>
              </div>
              <button type="button" onClick={startNewTemplate}>{t("newTemplate")}</button>
            </div>
            <div className="templateList">
              {templates.map((template) => (
                <article
                  key={template.id}
                  className={selectedTemplateId === template.id ? "selected" : ""}
                  onClick={() => setSelectedTemplateId(template.id)}
                >
                  <div className="taskIcon" style={{ background: template.tone }}>{template.icon}</div>
                  <div>
                    <strong>{template.title}</strong>
                    <span>{formatRepeatRule(template.repeatRule, t)} · {template.scheduledTime || t("anyTime")} · {formatCategory(template.category, t)}</span>
                    <p>{template.target}</p>
                  </div>
                  <span className={`status ${template.active ? "done" : "todo"}`}>{template.active ? "active" : "paused"}</span>
                </article>
              ))}
              {!templates.length ? (
                <div className="emptySlot">
                  <strong>{t("templates")}</strong>
                  <span>{t("createFirstTask")}</span>
                </div>
              ) : null}
            </div>
          </div>

          <aside className="panel detailPanel">
            <TemplateFormView
              editing={Boolean(editingTemplateId)}
              form={templateForm}
              selectedTemplate={templates.find((template) => template.id === selectedTemplateId)}
              onCancel={() => {
                setEditingTemplateId(null);
                setTemplateForm(emptyTemplateForm);
              }}
              onChange={setTemplateForm}
              onDelete={deleteTemplate}
              onEdit={startEditTemplate}
              onGenerate={generateFromTemplate}
              onRepeatCommit={commitTemplateRepeatRule}
              onSubmit={submitTemplate}
              onToggle={toggleTemplate}
              t={t}
            />
          </aside>
        </section>
      ) : null}

      {adminView === "family" ? (
        <section className="gridTwo">
          <div className="panel">
            <p className="kicker">{t("family")}</p>
            <div className="panelTitleRow">
              <h2>{t("familyRoles")}</h2>
              <button className="secondary" type="button" onClick={startCreateChild}>{t("newChild")}</button>
            </div>
            <div className="memberList">
              {family?.parent ? (
                <article>
                  <div className="memberAvatar"><span>{initials(family.parent.name)}</span></div>
                  <div>
                    <strong>{family.parent.name}</strong>
                    <span>{family.parent.email} · {family.parent.provider} · Parent admin</span>
                  </div>
                </article>
              ) : null}
              {family?.children.map((child) => (
                <article key={child.id}>
                  <div className="memberAvatar">
                    {child.avatarUri ? <img alt="" src={child.avatarUri} /> : <span>{initials(child.name)}</span>}
                  </div>
                  <div>
                    <strong>{child.name}</strong>
                    <span>Grade {child.grade} · Child executor · PIN length {child.pinLength ?? 4}</span>
                  </div>
                  <button className="secondary" type="button" onClick={() => startEditChild(child)}>{t("edit")}</button>
                </article>
              ))}
            </div>
          </div>
          <form className="panel formStack" onSubmit={saveChildProfile}>
            <p className="kicker">{t("childProfile")}</p>
            <h2>{editingChildId ? t("saveChanges") : t("createChild")}</h2>
            <div className="childAvatarEditor">
              <div className="memberAvatar large">
                {childForm.avatarUri ? <img alt="" src={childForm.avatarUri} /> : <span>{initials(childForm.name || "K")}</span>}
              </div>
              <label className="secondary fileButton">
                {language === "zh" ? "上传头像" : "Upload avatar"}
                <input accept="image/*" type="file" onChange={(event) => void readChildAvatarFile(event.currentTarget.files?.[0], (avatarUri) => setChildForm((current) => ({ ...current, avatarUri })), (error) => setMessage(readableRequestError(error, t)))} />
              </label>
            </div>
            <label>{t("childName")}<input value={childForm.name} onChange={(event) => setChildForm({ ...childForm, name: event.target.value })} /></label>
            <label>{t("grade")}<input inputMode="numeric" max="12" min="0" type="number" value={childForm.grade} onChange={(event) => setChildForm({ ...childForm, grade: event.target.value })} /></label>
            <label>PIN<input placeholder={editingChildId ? (language === "zh" ? "留空则不修改" : "Leave blank to keep current PIN") : "1234"} value={childForm.pin} onChange={(event) => setChildForm({ ...childForm, pin: event.target.value.replace(/\D/g, "") })} /></label>
            <button type="submit">{editingChildId ? t("saveChanges") : t("createChild")}</button>
            {editingChildId ? <button className="secondary" type="button" onClick={() => { setEditingChildId(null); setChildForm({ avatarUri: "", grade: "3", name: "", pin: "1234" }); }}>{t("cancel")}</button> : null}
          </form>
        </section>
      ) : null}

      {adminView === "rules" ? (
        <section className="gridTwo">
          <div className="panel">
            <p className="kicker">{t("rules")}</p>
            <h2>{t("rewardRules")}</h2>
            <div className="ruleGrid">
              <article><strong>{language === "zh" ? "任务完成" : "Task completion"}</strong><span>{language === "zh" ? "家长确认后解锁能量和娱乐时间。" : "Unlock energy and play minutes after parent confirmation."}</span></article>
              <article><strong>{language === "zh" ? "孩子角色" : "Child role"}</strong><span>{language === "zh" ? "可以查看、提交、拍照、录音并查看进度。" : "Can view, submit, photograph, record, and check progress."}</span></article>
              <article><strong>{language === "zh" ? "家长角色" : "Parent role"}</strong><span>{language === "zh" ? "可以配置日程、编辑模板、查看历史并确认奖励。" : "Can configure schedules, edit templates, review history, and confirm rewards."}</span></article>
            </div>
          </div>
          <div className="panel progressCard">
            <span>{t("completionRate")}</span>
            <strong>{completionRate}%</strong>
            <div><i style={{ width: `${completionRate}%` }} /></div>
          </div>
        </section>
      ) : null}

      {adminView === "history" ? (
        <section className="panel">
          <p className="kicker">{t("history")}</p>
          <h2>{t("history")}</h2>
          <div className="historyList">
            {missions.map((mission) => (
              <article key={`history-${mission.id}`}>
                <span>{formatMissionStatus(mission.status, t)}</span>
                <strong>{mission.title}</strong>
                <em>{mission.detail ?? mission.target}</em>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {adminView === "books" ? (
        <section className="booksPage">
          <div className="panel booksIntro">
            <div>
              <p className="kicker">{t("onlineContentDownload")}</p>
              <h2>{t("books")}</h2>
              <p>
                {language === "zh"
                  ? "为 KoalaStudy 提供可选在线内容目录。App 可按分类浏览，单篇或整类下载，并用稳定 id 更新本地 JSON 内容。"
                  : "Optional KoalaStudy content source for category browsing, single-item downloads, and stable-id local JSON updates."}
              </p>
            </div>
            <div className="endpointStack">
              <span>{t("bookCatalogEndpoint")}</span>
              <code>/koala-study/catalog.json</code>
              <span>{t("bookContentEndpoint")}</span>
              <code>/koala-study/english/morning-focus.json</code>
            </div>
          </div>

          <div className="bookWorkspace">
            <aside className="panel bookSidebar">
              <div className="sectionHead">
                <div>
                  <p className="kicker">{t("category")}</p>
                  <h3>{language === "zh" ? "分类管理" : "Category management"}</h3>
                </div>
                <button className="iconButton addButton" type="button" aria-label={language === "zh" ? "新增分类" : "Add category"} onClick={() => setIsBookCategoryDialogOpen(true)}>+</button>
              </div>
              <div className="bookCategoryFilter">
                {bookCategories.map((category) => (
                  <button
                    className={selectedBookCategory === category ? "active" : ""}
                    key={category}
                    type="button"
                    onClick={() => setSelectedBookCategory(category)}
                  >
                    {category}
                    <span>{books.filter((book) => book.content.category === category).length}</span>
                  </button>
                ))}
              </div>
            </aside>

            <div className="panel bookMainPanel">
              <div className="sectionHead">
                <div>
                  <p className="kicker">{t("bookCatalog")}</p>
                  <h3>{selectedBookCategory}</h3>
                </div>
                <div className="bookPager">
                  <button className="iconButton addButton" type="button" aria-label={language === "zh" ? "新增内容" : "Add content"} onClick={() => openBookDialog()}>+</button>
                  <button className="secondary" disabled={bookPage <= 1} type="button" onClick={() => setBookPage((current) => Math.max(1, current - 1))}>
                    {language === "zh" ? "上一页" : "Prev"}
                  </button>
                  <span>{bookPage} / {bookPageCount}</span>
                  <button className="secondary" disabled={bookPage >= bookPageCount} type="button" onClick={() => setBookPage((current) => Math.min(bookPageCount, current + 1))}>
                    {language === "zh" ? "下一页" : "Next"}
                  </button>
                </div>
              </div>
              <div className="bookList">
                {visibleBooks.map((book) => (
                  <button className="bookListItem" key={book.path} type="button" onClick={() => openBookDialog(book)}>
                    <strong>{book.content.title}</strong>
                    <span>{book.path}</span>
                    <em>{t("stableId")}: {book.content.id}</em>
                    <p>{book.content.content.split("\n").filter(Boolean).slice(0, 3).join(" ")}</p>
                    <span className="bookItemAction">{language === "zh" ? "查看 / 编辑" : "View / Edit"}</span>
                  </button>
                ))}
                {!visibleBooks.length ? (
                  <div>
                    <strong>{language === "zh" ? "当前分类还没有内容" : "No content in this category"}</strong>
                    <span>{language === "zh" ? "使用右侧表单新增 Books 内容。" : "Use the form to add Books content."}</span>
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {isBookCategoryDialogOpen ? (
        <div className="modalBackdrop" role="presentation">
          <form aria-modal="true" className="largeTextDialog bookDialog" role="dialog" onSubmit={submitBookCategory}>
            <div className="sectionHead">
              <div>
                <p className="kicker">{t("category")}</p>
                <h2>{language === "zh" ? "新增分类" : "Add category"}</h2>
              </div>
            </div>
            <label>
              {language === "zh" ? "分类名称" : "Category name"}
              <input value={bookCategoryName} onChange={(event) => setBookCategoryName(event.target.value)} />
            </label>
            <div className="actionRow">
              <button className="secondary" type="button" onClick={() => {
                setBookCategoryName("");
                setIsBookCategoryDialogOpen(false);
              }}>{t("cancel")}</button>
              <button type="submit">{language === "zh" ? "保存分类" : "Save category"}</button>
            </div>
          </form>
        </div>
      ) : null}

      {isBookDialogOpen ? (
        <div className="modalBackdrop" role="presentation">
          <form aria-modal="true" className="largeTextDialog bookDialog" role="dialog" onSubmit={submitBook}>
            <div className="sectionHead">
              <div>
                <p className="kicker">{editingBookId ? (language === "zh" ? "内容明细" : "Content detail") : (language === "zh" ? "新增内容" : "New content")}</p>
                <h2>{editingBookId ? (language === "zh" ? "查看与编辑" : "View and edit") : t("books")}</h2>
              </div>
            </div>
            <label>
              {t("category")}
              <select value={bookForm.category} onChange={(event) => setBookForm({ ...bookForm, category: event.target.value })}>
                {bookCategories.map((category) => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
            </label>
            <label>
              {language === "zh" ? "标题" : "Title"}
              <input value={bookForm.title} onChange={(event) => setBookForm({ ...bookForm, title: event.target.value })} />
            </label>
            <label>
              {t("stableId")}
              <input readOnly={Boolean(editingBookId)} placeholder={language === "zh" ? "留空自动生成 UUID" : "Leave blank to auto-generate UUID"} value={bookForm.id} onChange={(event) => setBookForm({ ...bookForm, id: event.target.value })} />
            </label>
            <label>
              {language === "zh" ? "正文" : "Content"}
              <textarea className={editingBookId ? "bookContentEditor" : undefined} rows={editingBookId ? 18 : 10} value={bookForm.content} onChange={(event) => setBookForm({ ...bookForm, content: event.target.value })} />
            </label>
            <div className="actionRow">
              <button className="secondary" type="button" onClick={closeBookDialog}>{t("cancel")}</button>
              <button type="submit">{editingBookId ? (language === "zh" ? "保存修改" : "Save changes") : (language === "zh" ? "保存内容" : "Save content")}</button>
            </div>
          </form>
        </div>
      ) : null}

      {completionDialogMissionId ? (
        <div className="modalBackdrop" role="presentation">
          <section aria-modal="true" className="largeTextDialog completionConfirmDialog" role="dialog">
            <div className="sectionHead">
              <div>
                <p className="kicker">{t("completionNote")}</p>
                <h2>{completionDialogMission?.status === "done" ? t("supplementCompletionNote") : t("confirmTaskCompletion")}</h2>
              </div>
            </div>
            <label>
              {t("completionNote")}
              <textarea
                className="completionNoteTextarea"
                rows={4}
                value={completionDialogNote}
                onChange={(event) => setCompletionDialogNote(event.target.value)}
                placeholder={t("completionNoteOptional")}
              />
            </label>
            <div className="actionRow">
              <button className="secondary" type="button" onClick={() => setCompletionDialogMissionId(null)}>{t("cancel")}</button>
              <button type="button" onClick={() => void completeTask(completionDialogMissionId, completionDialogNote)}>
                {completionDialogMission?.status === "done" ? t("saveChanges") : t("confirmComplete")}
              </button>
            </div>
          </section>
        </div>
      ) : null}

      {repeatUpdateRequest ? (
        <div className="modalBackdrop" role="presentation">
          <section aria-modal="true" className="largeTextDialog repeatScopeDialog" role="dialog">
            <div className="sectionHead">
              <div>
                <p className="kicker">{t("repeat")}</p>
                <h2>{t("repeatEditTitle")}</h2>
              </div>
            </div>
            <p>{t("repeatEditPrompt")}</p>
            <div className="actionRow">
              <button type="button" onClick={() => finishRepeatUpdateScope("single")}>{t("singleRepeatTask")}</button>
              <button className="secondary" type="button" onClick={() => finishRepeatUpdateScope("future")}>{t("editFutureRepeatTasks")}</button>
            </div>
          </section>
        </div>
      ) : null}
    </main>
  );
}

function useIsPhoneViewport() {
  const [isPhone, setIsPhone] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(max-width: 700px)");
    const update = () => setIsPhone(query.matches);

    update();
    query.addEventListener("change", update);

    return () => query.removeEventListener("change", update);
  }, []);

  return isPhone;
}

function ChildAppPage({
  activeChild,
  calendarAnchorDate,
  calendarView,
  family,
  language,
  message,
  missions,
  onComplete,
  onDateChange,
  onLanguage,
  onLogout,
  onModeChange,
  onOpenWorld,
  onSelectMission,
  onViewChange,
  selectedMissionId,
  t,
  totalEnergy
}: {
  activeChild: Child;
  calendarAnchorDate: string;
  calendarView: "day" | "week";
  family: Family | null;
  language: Language;
  message: string;
  missions: Mission[];
  onComplete: (mission: Mission) => void;
  onDateChange: (date: string) => void;
  onLanguage: (language: Language) => void;
  onLogout: () => void;
  onModeChange: (mode: AppMode) => void;
  onOpenWorld: () => void;
  onSelectMission: (mission: Mission) => void;
  onViewChange: (view: CalendarView) => void;
  selectedMissionId: string | null;
  t: (key: string) => string;
  totalEnergy: number;
}) {
  const today = todayKey();
  const viewDays = calendarView === "day" ? [calendarAnchorDate] : weekDays(calendarAnchorDate);
  const visibleMissions = missions.filter((mission) => viewDays.includes(missionDateKey(mission)));
  const dayMissions = visibleMissions.filter((mission) => missionDateKey(mission) === calendarAnchorDate);
  const selectedMission =
    visibleMissions.find((mission) => mission.id === selectedMissionId) ??
    dayMissions[0] ??
    visibleMissions[0] ??
    null;
  const completedToday = dayMissions.filter((mission) => mission.status === "done").length;
  const completionPercent = dayMissions.length ? Math.round((completedToday / dayMissions.length) * 100) : 0;
  const childInitial = initials(activeChild.name);

  return (
    <main className="childShell">
      <aside className="childSidebar">
        <div className="childBrand">Koala Habit</div>
        <section className="childProfileCard">
          <div className="childPhoto">
            {activeChild.avatarUri ? <img alt="" src={activeChild.avatarUri} /> : <span>{childInitial}</span>}
          </div>
          <h2>{activeChild.name}</h2>
          <p>{family?.name ?? "Growth Tree"}</p>
        </section>
        <section className="childEnergyCard">
          <span>{language === "zh" ? "今日能量" : "Today Energy"}</span>
          <strong>⭐ {totalEnergy}</strong>
          <p>{language === "zh" ? `今日完成 ${completedToday}/${dayMissions.length}` : `${completedToday}/${dayMissions.length} complete today`}</p>
        </section>
        <section className="childTreeCard">
          <div className="treeFace"><span /></div>
          <strong>Lv3 Young Tree</strong>
          <p>{completionPercent}% Today complete</p>
          <div className="childProgress"><i style={{ width: `${completionPercent}%` }} /></div>
        </section>
      </aside>

      <section className="childMain">
        <header className="childHeader">
          <div>
            <p className="kicker">{calendarAnchorDate === today ? "TODAY" : shortDateLabel(calendarAnchorDate)}</p>
            <h1>{greetingForChild(language, activeChild.name)}</h1>
            <p>{language === "zh" ? "阅读、数学、音乐、中文、运动和生活习惯。" : "Summer habits: reading, math, music, Chinese, and soccer."}</p>
          </div>
          <div className="childHeaderActions">
            <button className="secondary" type="button" onClick={onOpenWorld}>{language === "zh" ? "主地图" : "World"}</button>
            <LanguageMenu language={language} onLanguage={onLanguage} />
            <button className="secondary" type="button" onClick={() => onModeChange("parent")}>Parent</button>
            <button className="iconButton" type="button" aria-label="Logout" onClick={onLogout}>☰</button>
          </div>
        </header>

        {message ? <p className="message toast">{message}</p> : null}

        <div className="childWorkspace">
          <section className="childTasksPanel">
            <div className="childPanelHead">
              <div>
                <h2>{calendarAnchorDate === today ? "Today Tasks" : "Tasks"} ({formatShortMonthDay(calendarAnchorDate)})</h2>
                <div className="modeSwitch childModeSwitch">
                  <button className={calendarView === "day" ? "active" : ""} type="button" onClick={() => onViewChange("day")}>Day</button>
                  <button className={calendarView === "week" ? "active" : ""} type="button" onClick={() => onViewChange("week")}>Week</button>
                </div>
              </div>
              <input aria-label="Task date" type="date" value={calendarAnchorDate} onChange={(event) => onDateChange(event.target.value)} />
            </div>

            {calendarView === "week" ? (
              <div className="childWeekStrip">
                {viewDays.map((date) => {
                  const count = missions.filter((mission) => missionDateKey(mission) === date).length;
                  return (
                    <button key={date} className={date === calendarAnchorDate ? "active" : ""} type="button" onClick={() => onDateChange(date)}>
                      <strong>{shortDateLabel(date)}</strong>
                      <span>{count}</span>
                    </button>
                  );
                })}
              </div>
            ) : null}

            <div className="childTaskGrid">
              {(calendarView === "day" ? dayMissions : visibleMissions).map((mission) => (
                <ChildTaskCard
                  key={mission.id}
                  mission={mission}
                  selected={selectedMission?.id === mission.id}
                  t={t}
                  onClick={() => onSelectMission(mission)}
                />
              ))}
              {!(calendarView === "day" ? dayMissions : visibleMissions).length ? (
                <div className="childEmpty">
                  <strong>{t("noTasks")}</strong>
                  <span>{language === "zh" ? "今天可以休息，或者请家长添加任务。" : "Nothing here yet. Ask parent to add a task."}</span>
                </div>
              ) : null}
            </div>
          </section>

          <aside className="childDetailPanel">
            {selectedMission ? (
              <ChildMissionDetail mission={selectedMission} onComplete={onComplete} t={t} />
            ) : (
              <div className="childEmpty detailEmpty">
                <strong>{language === "zh" ? "选择一个任务" : "Select a task"}</strong>
                <span>{language === "zh" ? "任务详情会显示在这里。" : "Task details will appear here."}</span>
              </div>
            )}
          </aside>
        </div>
      </section>
    </main>
  );
}

function ChildPhoneAppPage({
  activeChild,
  calendarAnchorDate,
  calendarView,
  family,
  language,
  message,
  missions,
  onCloseMission,
  onComplete,
  onDateChange,
  onLanguage,
  onLogout,
  onModeChange,
  onOpenWorld,
  onSelectMission,
  onViewChange,
  selectedMissionId,
  t,
  totalEnergy
}: {
  activeChild: Child;
  calendarAnchorDate: string;
  calendarView: "day" | "week";
  family: Family | null;
  language: Language;
  message: string;
  missions: Mission[];
  onCloseMission: () => void;
  onComplete: (mission: Mission) => void;
  onDateChange: (date: string) => void;
  onLanguage: (language: Language) => void;
  onLogout: () => void;
  onModeChange: (mode: AppMode) => void;
  onOpenWorld: () => void;
  onSelectMission: (mission: Mission) => void;
  onViewChange: (view: CalendarView) => void;
  selectedMissionId: string | null;
  t: (key: string) => string;
  totalEnergy: number;
}) {
  const today = todayKey();
  const week = weekDays(calendarAnchorDate);
  const viewDays = calendarView === "day" ? [calendarAnchorDate] : week;
  const visibleMissions = missions.filter((mission) => viewDays.includes(missionDateKey(mission)));
  const dayMissions = missions.filter((mission) => missionDateKey(mission) === calendarAnchorDate);
  const selectedMission = selectedMissionId ? missions.find((mission) => mission.id === selectedMissionId) ?? null : null;
  const completedToday = dayMissions.filter((mission) => mission.status === "done").length;
  const openCount = dayMissions.filter((mission) => mission.status !== "done").length;
  const completionPercent = dayMissions.length ? Math.round((completedToday / dayMissions.length) * 100) : 0;
  const taskList = calendarView === "day" ? dayMissions : visibleMissions;
  const isChinese = language === "zh";

  return (
    <main className="phoneShell">
      <header className="phoneHero">
        <div className="phoneTopBar">
          <button className="phoneIconButton" type="button" aria-label={isChinese ? "退出" : "Logout"} onClick={onLogout}>☰</button>
          <button className="phoneIconButton" type="button" aria-label={isChinese ? "主地图" : "World"} onClick={onOpenWorld}>{isChinese ? "图" : "W"}</button>
          <LanguageMenu language={language} onLanguage={onLanguage} />
        </div>
        <div className="phoneProfileRow">
          <div className="phoneAvatar">
            {activeChild.avatarUri ? <img alt="" src={activeChild.avatarUri} /> : <span>{initials(activeChild.name)}</span>}
          </div>
          <div>
            <span>{calendarAnchorDate === today ? t("today") : shortDateLabel(calendarAnchorDate)}</span>
            <h1>{activeChild.name}</h1>
            <p>{family?.name ?? "Growth Tree"}</p>
          </div>
        </div>
        <section className="phoneStats">
          <div>
            <span>{isChinese ? "能量" : "Energy"}</span>
            <strong>⭐ {totalEnergy}</strong>
          </div>
          <div>
            <span>{isChinese ? "待完成" : "Open"}</span>
            <strong>{openCount}</strong>
          </div>
          <div>
            <span>{isChinese ? "进度" : "Done"}</span>
            <strong>{completionPercent}%</strong>
          </div>
        </section>
      </header>

      {message ? <p className="phoneToast">{message}</p> : null}

      <section className="phoneTreeStrip">
        <div className="phoneTreeFace"><span /></div>
        <div>
          <strong>Lv3 Young Tree</strong>
          <span>{completedToday}/{dayMissions.length} {isChinese ? "今日完成" : "today complete"}</span>
          <div className="phoneProgress"><i style={{ width: `${completionPercent}%` }} /></div>
        </div>
      </section>

      <section className="phoneSchedule">
        <div className="phoneSectionHead">
          <div>
            <span>{calendarView === "day" ? (isChinese ? "今日任务" : "Today Tasks") : (isChinese ? "本周任务" : "Week Tasks")}</span>
            <h2>{formatShortMonthDay(calendarAnchorDate)}</h2>
          </div>
          <input aria-label="Task date" type="date" value={calendarAnchorDate} onChange={(event) => onDateChange(event.target.value)} />
        </div>

        <div className="phoneDayScroller" aria-label={isChinese ? "选择日期" : "Choose day"}>
          {week.map((date) => {
            const count = missions.filter((mission) => missionDateKey(mission) === date).length;
            return (
              <button key={date} className={date === calendarAnchorDate ? "active" : ""} type="button" onClick={() => onDateChange(date)}>
                <span>{shortDateLabel(date).split(" ")[0]}</span>
                <strong>{formatShortMonthDay(date).slice(3)}</strong>
                <em>{count}</em>
              </button>
            );
          })}
        </div>

        <div className="phoneTaskList">
          {taskList.map((mission) => (
            <PhoneTaskCard key={mission.id} mission={mission} selected={selectedMissionId === mission.id} t={t} onClick={() => onSelectMission(mission)} />
          ))}
          {!taskList.length ? (
            <div className="phoneEmpty">
              <strong>{t("noTasks")}</strong>
              <span>{isChinese ? "这一天没有任务。" : "No tasks for this day."}</span>
            </div>
          ) : null}
        </div>
      </section>

      <nav className="phoneTabBar" aria-label={isChinese ? "孩子导航" : "Child navigation"}>
        <button className={calendarView === "day" ? "active" : ""} type="button" onClick={() => onViewChange("day")}>
          <span>●</span>{isChinese ? "今天" : "Today"}
        </button>
        <button className={calendarView === "week" ? "active" : ""} type="button" onClick={() => onViewChange("week")}>
          <span>▦</span>{isChinese ? "本周" : "Week"}
        </button>
        <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
          <span>◌</span>{isChinese ? "树" : "Tree"}
        </button>
        <button type="button" onClick={() => onModeChange("parent")}>
          <span>☰</span>{isChinese ? "家长" : "Parent"}
        </button>
      </nav>

      {selectedMission ? (
        <PhoneMissionSheet mission={selectedMission} t={t} onClose={onCloseMission} onComplete={onComplete} />
      ) : null}
    </main>
  );
}

function PhoneTaskCard({ mission, onClick, selected, t }: { mission: Mission; onClick: () => void; selected: boolean; t: (key: string) => string }) {
  const progressPercent = Math.min(100, Math.round(((mission.progress ?? 0) / Math.max(1, mission.total ?? 1)) * 100));

  return (
    <button className={`phoneTaskCard ${selected ? "selected" : ""}`} type="button" onClick={onClick}>
      <span className="phoneTaskIcon">{mission.icon}</span>
      <span className="phoneTaskMain">
        <strong>{mission.title}</strong>
        <em>{mission.target}</em>
        <span className="phoneTaskChips">
          <i>{formatMissionStatus(mission.status, t)}</i>
          {mission.timeLimitMinutes ? <i>{mission.timeLimitMinutes} min</i> : null}
          {mission.scheduledTime ? <i>{mission.scheduledTime}</i> : null}
        </span>
        <span className="phoneProgress small"><b style={{ width: `${progressPercent}%` }} /></span>
      </span>
      <span className="phoneReward">+{mission.energy}</span>
    </button>
  );
}

function PhoneMissionSheet({ mission, onClose, onComplete, t }: { mission: Mission; onClose: () => void; onComplete: (mission: Mission) => void; t: (key: string) => string }) {
  const progressPercent = Math.min(100, Math.round(((mission.progress ?? 0) / Math.max(1, mission.total ?? 1)) * 100));
  const note = latestCompletionNote(mission);

  return (
    <div className="phoneSheetBackdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget ? onClose() : undefined}>
      <section aria-modal="true" className="phoneMissionSheet" role="dialog">
        <div className="phoneSheetHandle" />
        <div className="phoneSheetTitle">
          <span className="phoneTaskIcon large">{mission.icon}</span>
          <div>
            <p>{formatCategory(mission.category, t)}</p>
            <h2>{mission.title}</h2>
            <em>{mission.target}</em>
          </div>
          <button className="phoneIconButton" type="button" aria-label={t("close")} onClick={onClose}>×</button>
        </div>
        <div className="phoneSheetProgress">
          <strong>{progressPercent}%</strong>
          <span className={`status ${mission.status}`}>{formatMissionStatus(mission.status, t)}</span>
          <div className="phoneProgress"><i style={{ width: `${progressPercent}%` }} /></div>
        </div>
        <section>
          <h3>{t("instructions")}</h3>
          <p>{mission.detail || mission.target}</p>
        </section>
        <section>
          <h3>{t("goals")}</h3>
          <ul>
            {(mission.goals?.length ? mission.goals : [mission.target]).map((goal) => <li key={goal}>{goal}</li>)}
          </ul>
        </section>
        {mission.planDetail?.attachments?.length ? (
          <section>
            <h3>{t("attachments")}</h3>
            <div className="detailAttachments">
              {mission.planDetail.attachments.map((attachment) => <TaskAttachmentCard key={attachment.id} attachment={attachment} />)}
            </div>
          </section>
        ) : null}
        {note ? (
          <section>
            <h3>{t("completionNote")}</h3>
            <p>{note}</p>
          </section>
        ) : null}
        <dl className="phoneFacts">
          <div><dt>{t("dateLabel")}</dt><dd>{formatDate(mission.occurrenceDate, t)}</dd></div>
          <div><dt>{t("timeLimit")}</dt><dd>{mission.timeLimitMinutes ? `${mission.timeLimitMinutes} min` : t("anyTime")}</dd></div>
          <div><dt>{t("reward")}</dt><dd>+{mission.energy}</dd></div>
        </dl>
        <MissionAction className="phoneCompleteButton" mission={mission} onClick={onComplete} t={t} />
      </section>
    </div>
  );
}

function ChildTaskCard({ mission, onClick, selected, t }: { mission: Mission; onClick: () => void; selected: boolean; t: (key: string) => string }) {
  const progressPercent = Math.min(100, Math.round(((mission.progress ?? 0) / Math.max(1, mission.total ?? 1)) * 100));

  return (
    <button className={`childTaskCard ${selected ? "selected" : ""}`} type="button" onClick={onClick}>
      <span className="childTaskIcon">{mission.icon}</span>
      <span className="childTaskBody">
        <strong>{mission.title}</strong>
        <em>{mission.target}</em>
        <span className="childTaskMeta">
          {mission.source ? <i>{formatSource(mission.source, t)}</i> : null}
          {mission.timeLimitMinutes ? <i>{mission.timeLimitMinutes} min</i> : null}
          {mission.scheduledTime ? <i>{mission.scheduledTime}</i> : null}
        </span>
        <span className="childCardProgress"><i style={{ width: `${progressPercent}%` }} /></span>
      </span>
      <span className="childTaskStatus">
        <i>{formatMissionStatus(mission.status, t)}</i>
        <strong>{mission.energy > 0 ? `+${mission.energy}` : "0"}</strong>
      </span>
    </button>
  );
}

function ChildMissionDetail({ mission, onComplete, t }: { mission: Mission; onComplete: (mission: Mission) => void; t: (key: string) => string }) {
  const progressPercent = Math.min(100, Math.round(((mission.progress ?? 0) / Math.max(1, mission.total ?? 1)) * 100));

  return (
    <div className="childMissionDetail">
      <div className="childDetailTitle">
        <span className="childTaskIcon large">{mission.icon}</span>
        <div>
          <p className="kicker">{formatCategory(mission.category, t)}</p>
          <h2>{mission.title}</h2>
          <span>{mission.target}</span>
        </div>
      </div>
      <div className="childBigProgress">
        <strong>{progressPercent}%</strong>
        <span className={`status ${mission.status}`}>{formatMissionStatus(mission.status, t)}</span>
        <div><i style={{ width: `${progressPercent}%` }} /></div>
      </div>
      <section>
        <h3>{t("instructions")}</h3>
        <p>{mission.detail || mission.target}</p>
      </section>
      <section>
        <h3>{t("goals")}</h3>
        <ul>
          {(mission.goals?.length ? mission.goals : [mission.target]).map((goal) => <li key={goal}>{goal}</li>)}
        </ul>
      </section>
      {mission.planDetail?.attachments?.length ? (
        <section>
          <h3>{t("attachments")}</h3>
          <div className="detailAttachments">
            {mission.planDetail.attachments.map((attachment) => <TaskAttachmentCard key={attachment.id} attachment={attachment} />)}
          </div>
        </section>
      ) : null}
      <dl className="childDetailFacts">
        <div><dt>{t("dateLabel")}</dt><dd>{formatDate(mission.occurrenceDate, t)}</dd></div>
        <div><dt>{t("timeLimit")}</dt><dd>{mission.timeLimitMinutes ? `${mission.timeLimitMinutes} min` : t("anyTime")}</dd></div>
        <div><dt>{t("reward")}</dt><dd>+{mission.energy}</dd></div>
      </dl>
      <MissionAction className="childCompleteButton" mission={mission} onClick={onComplete} t={t} />
    </div>
  );
}

function OverviewPage({
  activeChild,
  family,
  metrics,
  missions,
  onAddChild,
  onNewTask,
  onOpenTasks,
  t
}: {
  activeChild?: Child;
  family: Family | null;
  metrics: string[][];
  missions: Mission[];
  onAddChild: () => void;
  onNewTask: () => void;
  onOpenTasks: () => void;
  t: (key: string) => string;
}) {
  const today = todayKey();
  const todayMissions = missions.filter((mission) => missionDateKey(mission) === today);
  const openMissions = missions.filter((mission) => mission.status !== "done");
  const doneMissions = missions.filter((mission) => mission.status === "done");
  const sourceRows = sourceOptions.map((option) => ({
    count: missions.filter((mission) => (mission.source ?? "parent") === option.value).length,
    label: formatSource(option.value, t),
    value: option.value
  })).filter((row) => row.count > 0);
  const categoryRows = categoryOptions.map((option) => ({
    count: missions.filter((mission) => normalizeCategory(mission.category) === option.value).length,
    label: formatCategory(option.value, t),
    value: option.value
  })).filter((row) => row.count > 0);

  return (
    <section className="overviewPage">
      <div className="overviewHero">
        <div>
          <p className="kicker">{t("overview")}</p>
          <h2>{family?.name ?? "Koala Family"}</h2>
          <p>{activeChild ? `${activeChild.name} · Grade ${activeChild.grade}` : t("childRequired")}</p>
        </div>
        <div className="actionRow">
          <button type="button" onClick={onNewTask}>{t("newTask")}</button>
          <button className="secondary" type="button" onClick={activeChild ? onOpenTasks : onAddChild}>
            {activeChild ? t("tasks") : t("createChild")}
          </button>
        </div>
      </div>

      <section className="metrics">
        {metrics.map(([label, value]) => (
          <article key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
          </article>
        ))}
      </section>

      <div className="overviewGrid">
        <div className="panel overviewTaskPanel">
          <div className="sectionHead">
            <div>
              <p className="kicker">{t("today")}</p>
              <h2>{t("taskList")}</h2>
            </div>
            <button className="secondary" type="button" onClick={onOpenTasks}>{t("tasks")}</button>
          </div>
          <div className="overviewTaskList">
            {(todayMissions.length ? todayMissions : openMissions.slice(0, 5)).map((mission) => (
              <article key={`overview-${mission.id}`}>
                <div className="taskIcon" style={{ background: mission.tone ?? "#3F7D58" }}>{mission.icon}</div>
                <div>
                  <strong>{mission.title}</strong>
                  <span>{formatMissionTime(mission)} · {formatCategory(mission.category, t)} · {formatSource(mission.source, t)}</span>
                </div>
                <span className={`status ${mission.status}`}>{formatMissionStatus(mission.status, t)}</span>
              </article>
            ))}
            {!missions.length ? (
              <div className="emptySlot">
                <strong>{t("noTasks")}</strong>
                <span>{t("createFirstTask")}</span>
              </div>
            ) : null}
          </div>
        </div>

        <aside className="overviewSide">
          <div className="panel progressCard">
            <span>{t("completionRate")}</span>
            <strong>{missions.length ? Math.round((doneMissions.length / missions.length) * 100) : 0}%</strong>
            <div><i style={{ width: `${missions.length ? Math.round((doneMissions.length / missions.length) * 100) : 0}%` }} /></div>
          </div>
          <div className="panel overviewBreakdown">
            <p className="kicker">{t("source")}</p>
            {(sourceRows.length ? sourceRows : [{ count: 0, label: formatSource("parent", t), value: "parent" }]).map((row) => (
              <div key={row.value}>
                <span>{row.label}</span>
                <strong>{row.count}</strong>
              </div>
            ))}
          </div>
          <div className="panel overviewBreakdown">
            <p className="kicker">{t("category")}</p>
            {(categoryRows.length ? categoryRows : [{ count: 0, label: t("tasks"), value: "empty" }]).map((row) => (
              <div key={row.value}>
                <span>{row.label}</span>
                <strong>{row.count}</strong>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </section>
  );
}

function LayoutRail({ layout, onChange, t }: { layout: TaskLayout; onChange: (layout: TaskLayout) => void; t: (key: string) => string }) {
  const options: Array<{ label: string; title: string; value: TaskLayout }> = [
    { label: "‹", title: t("leftPanel"), value: "left" },
    { label: "Ⅱ", title: t("splitView"), value: "split" },
    { label: "›", title: t("rightPanel"), value: "right" }
  ];

  return (
    <div className="layoutRail" aria-label={t("layout")}>
      {options.map((option) => (
        <button
          key={option.value}
          aria-label={option.title}
          className={layout === option.value ? "active" : ""}
          title={option.title}
          type="button"
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function ExpandableTextarea({
  hint,
  label,
  onChange,
  t,
  value
}: {
  hint?: string;
  label: string;
  onChange: (value: string) => void;
  t: (key: string) => string;
  value: string;
}) {
  const textareaId = useId();
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className="textareaField wide">
      <div className="fieldHeader">
        <label htmlFor={textareaId}>{label}</label>
        <button aria-label={t("expandEditor")} className="miniButton" title={t("expandEditor")} type="button" onClick={() => setIsExpanded(true)}>⤢</button>
      </div>
      <textarea id={textareaId} value={value} onChange={(event) => onChange(event.target.value)} />
      {hint ? <span className="fieldHint">{hint}</span> : null}
      {isExpanded ? (
        <div
          className="modalBackdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setIsExpanded(false);
            }
          }}
        >
          <section aria-label={label} aria-modal="true" className="largeTextDialog" role="dialog">
            <div className="sectionHead">
              <div>
                <p className="kicker">{t("expandEditor")}</p>
                <h2>{label}</h2>
              </div>
              <button className="secondary" type="button" onClick={() => setIsExpanded(false)}>{t("close")}</button>
            </div>
            <textarea autoFocus className="largeTextArea" value={value} onChange={(event) => onChange(event.target.value)} />
            {hint ? <span className="fieldHint">{hint}</span> : null}
            <div className="actionRow">
              <button type="button" onClick={() => setIsExpanded(false)}>{t("ok")}</button>
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}

function TaskFormView({
  editing,
  form,
  onCancel,
  onChange,
  onError,
  onKindChange,
  onResetTimedTask,
  onSubmit,
  t,
  taskKind
}: {
  editing: boolean;
  form: TaskForm;
  onCancel: () => void;
  onChange: (form: TaskForm) => void;
  onError: (error: unknown) => void;
  onKindChange: (kind: TaskKind) => void;
  onResetTimedTask?: () => void;
  onSubmit: (event: FormEvent) => void;
  t: (key: string) => string;
  taskKind: TaskKind;
}) {
  const canResetTimedTask = editing && Boolean(onResetTimedTask) && Boolean(form.timeLimitMinutes || form.targetApp);
  const isFlexible = taskKind === "completion";
  const isTimed = taskKind === "timed";
  const isSchedule = taskKind === "schedule";
  const academy = isFlexible && !editing ? form.academy : undefined;

  return (
    <form className="taskForm" onSubmit={onSubmit}>
      <div className="sectionHead">
        <div>
          <p className="kicker">{editing ? t("editTask") : t("addTask")}</p>
          <h2>{t("taskContent")}</h2>
          <span className="formHint">
            {taskKindHint(taskKind, t)}
          </span>
        </div>
        <div className="formHeaderActions">
          {canResetTimedTask ? (
            <button className="secondary" type="button" onClick={onResetTimedTask}>{t("resetTimedTask")}</button>
          ) : null}
          <button className="secondary" type="button" onClick={onCancel}>{t("cancel")}</button>
        </div>
      </div>
      <div className="taskKindSwitch" aria-label="Task type">
        {taskKindOptions.map((option) => (
          <button
            key={option.kind}
            className={taskKind === option.kind ? "active" : ""}
            type="button"
            onClick={() => onKindChange(option.kind)}
          >
            {taskKindLabel(option.kind, t)}
          </button>
        ))}
      </div>
      <div className="formGrid">
        {isFlexible && !editing ? (
          <label>
            <span>{t("academyPractice")}</span>
            <input type="checkbox" checked={Boolean(academy)} onChange={(event) => onChange({
              ...form,
              academy: event.target.checked ? { subject: "math", grade: "", topicIds: "", questionCount: "10", difficulty: "adaptive", mode: "practice" } : undefined
            })} />
          </label>
        ) : null}
        {academy ? <>
          <label>{t("academySubject")}<select value={academy.subject} onChange={(event) => onChange({ ...form, academy: { ...academy, subject: event.target.value as typeof academy.subject } })}>
            <option value="math">Math</option><option value="reading">Reading</option><option value="chinese">中文</option><option value="science">Science</option>
          </select></label>
          <label>{t("academyGrade")}<input type="number" min="3" max="6" value={academy.grade} onChange={(event) => onChange({ ...form, academy: { ...academy, grade: event.target.value } })} /></label>
          <label>{t("academyQuestionCount")}<input type="number" required min="1" max="50" value={academy.questionCount} onChange={(event) => onChange({ ...form, academy: { ...academy, questionCount: event.target.value } })} /></label>
          <label>{t("academyDifficulty")}<select value={academy.difficulty} onChange={(event) => onChange({ ...form, academy: { ...academy, difficulty: event.target.value } })}>
            <option value="adaptive">Adaptive</option><option value="foundation">Foundation</option><option value="advanced">Advanced</option><option value="challenge">Challenge</option>
          </select></label>
          <label>{t("academyMode")}<select value={academy.mode} onChange={(event) => onChange({ ...form, academy: { ...academy, mode: event.target.value } })}>
            <option value="practice">Practice</option><option value="diagnostic">Diagnostic</option><option value="review">Review</option><option value="mistake_variant">Mistake variant</option>
          </select></label>
          <label>{t("academyTopics")}<input value={academy.topicIds} onChange={(event) => onChange({ ...form, academy: { ...academy, topicIds: event.target.value } })} /></label>
        </> : null}
        <label>Icon<input value={form.icon} onChange={(event) => onChange({ ...form, icon: event.target.value })} /></label>
        <label>{t("taskName")}<input value={form.title} onChange={(event) => onChange({ ...form, title: event.target.value })} /></label>
        {!isSchedule && !academy ? <label>{t("category")}<CategorySelect t={t} value={form.category} onChange={(category) => onChange({ ...form, category })} /></label> : null}
        <label>{t("themeColor")}<input type="color" value={form.tone} onChange={(event) => onChange({ ...form, tone: event.target.value })} /></label>
        <label className={isSchedule ? "wide" : ""}>{isSchedule ? t("locationNotes") : t("dailyTarget")}<input value={form.target} onChange={(event) => onChange({ ...form, target: event.target.value })} /></label>
        {isTimed ? <label>{t("targetApp")}<input placeholder="YouTube;Minecraft" value={form.targetApp} onChange={(event) => onChange({ ...form, targetApp: event.target.value })} /></label> : null}
        <label>{t("rewardEnergy")}<input type="number" value={form.energy} onChange={(event) => onChange({ ...form, energy: event.target.value })} /></label>
        {!isSchedule && !academy ? <label>{t("totalSteps")}<input type="number" min="1" value={form.total} onChange={(event) => onChange({ ...form, total: event.target.value })} /></label> : null}
        {!isSchedule && !academy ? <label>{t("source")}<SourceSelect t={t} value={form.source} onChange={(source) => onChange({ ...form, source })} /></label> : null}
        <label>{t("startDate")}<input type="date" value={form.occurrenceDate ?? ""} onChange={(event) => onChange({ ...form, occurrenceDate: event.target.value })} /></label>
        <label>{t("startTime")}<input type="time" value={form.scheduledTime ?? ""} onChange={(event) => onChange({ ...form, scheduledTime: event.target.value })} /></label>
        <label>{t("endDate")}<input type="date" value={form.endDate ?? ""} onChange={(event) => onChange({ ...form, endDate: event.target.value })} /></label>
        <label>{t("endTime")}<input type="time" value={form.endTime ?? ""} onChange={(event) => onChange({ ...form, endTime: event.target.value })} /></label>
        <label>{t("suggestedDuration")}<input type="number" min="0" value={form.suggestedMinutes ?? ""} onChange={(event) => onChange({ ...form, suggestedMinutes: event.target.value, timeLimitMinutes: isTimed ? event.target.value : form.timeLimitMinutes })} /></label>
        {!academy ? <RepeatRuleEditor value={form.repeatRule ?? ""} onChange={(repeatRule) => onChange({ ...form, repeatRule })} t={t} /> : null}
        {!isTimed ? <ExpandableTextarea label={isSchedule ? t("reminderNotes") : t("detailedContent")} t={t} value={form.detail} onChange={(detail) => onChange({ ...form, detail })} /> : null}
        {isFlexible ? <ExpandableTextarea hint={t("goalsCardHint")} label={t("goals")} t={t} value={form.goals} onChange={(goals) => onChange({ ...form, goals })} /> : null}
        {isFlexible ? <label>{t("materials")}<input value={form.materials} onChange={(event) => onChange({ ...form, materials: event.target.value })} /></label> : null}
        {isFlexible ? <label>{t("vocabulary")}<input value={form.vocabulary} onChange={(event) => onChange({ ...form, vocabulary: event.target.value })} /></label> : null}
        {!isSchedule ? <label className="wide">{t("assessmentMethod")}<input value={form.assessment} onChange={(event) => onChange({ ...form, assessment: event.target.value })} /></label> : null}
        {isFlexible ? <ExpandableTextarea label={t("parentNotes")} t={t} value={form.notes} onChange={(notes) => onChange({ ...form, notes })} /> : null}
        {isFlexible ? (
          <label className="wide fileInput">
            {t("uploadFile")}
            <input multiple type="file" onChange={(event) => void attachFiles(event.currentTarget.files, form, onChange, onError)} />
          </label>
        ) : null}
      </div>
      {form.attachments.length > 0 ? (
        <div className="attachmentEditor">
          {form.attachments.map((attachment) => (
            <article key={attachment.id}>
              <div>
                <strong>{attachment.name}</strong>
                <span>{attachmentLabel(attachment.mimeType, attachment.size)}</span>
              </div>
              <button
                className="danger"
                type="button"
                onClick={() => onChange({ ...form, attachments: form.attachments.filter((item) => item.id !== attachment.id) })}
              >
                Remove
              </button>
            </article>
          ))}
        </div>
      ) : null}
      <button type="submit">{editing ? t("saveChanges") : t("createTask")}</button>
    </form>
  );
}

function TaskFilterDialog({
  filters,
  onChange,
  onClose,
  onReset,
  t
}: {
  filters: TaskFilters;
  onChange: (filters: TaskFilters) => void;
  onClose: () => void;
  onReset: () => void;
  t: (key: string) => string;
}) {
  return (
    <div className="modalBackdrop" role="presentation">
      <section aria-label={t("filters")} className="filterDialog" role="dialog">
        <div className="sectionHead">
          <div>
            <p className="kicker">{t("calendarTasks")}</p>
            <h2>{t("filters")}</h2>
          </div>
          <button className="secondary" type="button" onClick={onClose}>{t("close")}</button>
        </div>
        <div className="formGrid compact">
          <label>{t("dateRange")} {t("from")}<input type="date" value={filters.dateFrom} onChange={(event) => onChange({ ...filters, dateFrom: event.target.value })} /></label>
          <label>{t("dateRange")} {t("to")}<input type="date" value={filters.dateTo} onChange={(event) => onChange({ ...filters, dateTo: event.target.value })} /></label>
          <label>{t("timeRange")} {t("from")}<input type="time" value={filters.timeFrom} onChange={(event) => onChange({ ...filters, timeFrom: event.target.value })} /></label>
          <label>{t("timeRange")} {t("to")}<input type="time" value={filters.timeTo} onChange={(event) => onChange({ ...filters, timeTo: event.target.value })} /></label>
        </div>
        <MultiSelectGroup
          label={t("category")}
          options={categoryOptions.map((option) => ({ label: formatCategory(option.value, t), value: option.value }))}
          values={filters.categories}
          onChange={(categories) => onChange({ ...filters, categories })}
        />
        <MultiSelectGroup
          label={t("source")}
          options={sourceOptions.map((option) => ({ ...option, label: formatSource(option.value, t) }))}
          values={filters.sources}
          onChange={(sources) => onChange({ ...filters, sources })}
        />
        <MultiSelectGroup
          label={t("status")}
          options={statusOptions.map((option) => ({ label: t(option.labelKey), value: option.value }))}
          values={filters.statuses}
          onChange={(statuses) => onChange({ ...filters, statuses: statuses as Mission["status"][] })}
        />
        <div className="actionRow">
          <button className="secondary" type="button" onClick={onReset}>{t("clearFilters")}</button>
          <button type="button" onClick={onClose}>{t("ok")}</button>
        </div>
      </section>
    </div>
  );
}

function MultiSelectGroup({
  label,
  onChange,
  options,
  values
}: {
  label: string;
  onChange: (values: string[]) => void;
  options: Array<{ label: string; value: string }>;
  values: string[];
}) {
  return (
    <fieldset className="multiSelectGroup">
      <legend>{label}</legend>
      <div>
        {options.map((option) => {
          const checked = values.includes(option.value);
          return (
            <label key={option.value} className={checked ? "active" : ""}>
              <input
                checked={checked}
                type="checkbox"
                onChange={() => onChange(checked ? values.filter((value) => value !== option.value) : [...values, option.value])}
              />
              {option.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function CategorySelect({ onChange, t, value }: { onChange: (value: string) => void; t: (key: string) => string; value: string }) {
  const normalizedValue = categoryOptions.some((option) => option.value === value) ? value : "Other";

  return (
    <select value={normalizedValue} onChange={(event) => onChange(event.target.value)}>
      {categoryOptions.map((option) => (
        <option key={option.value} value={option.value}>{formatCategory(option.value, t)}</option>
      ))}
    </select>
  );
}

function SourceSelect({ onChange, t, value }: { onChange: (value: string) => void; t: (key: string) => string; value: string }) {
  return (
    <select value={value || "parent"} onChange={(event) => onChange(event.target.value)}>
      {sourceOptions.map((option) => (
        <option key={option.value} value={option.value}>{formatSource(option.value, t)}</option>
      ))}
    </select>
  );
}

function TemplateFormView({
  editing,
  form,
  onCancel,
  onChange,
  onDelete,
  onEdit,
  onGenerate,
  onRepeatCommit,
  onSubmit,
  onToggle,
  selectedTemplate,
  t
}: {
  editing: boolean;
  form: TemplateForm;
  onCancel: () => void;
  onChange: (form: TemplateForm) => void;
  onDelete: (templateId: string) => void;
  onEdit: (template: TaskTemplate) => void;
  onGenerate: (templateId: string) => void;
  onRepeatCommit: (repeatRule: string) => Promise<void> | void;
  onSubmit: (event: FormEvent) => void;
  onToggle: (template: TaskTemplate) => void;
  selectedTemplate?: TaskTemplate;
  t: (key: string) => string;
}) {
  return (
    <div className="templateDetail">
      {selectedTemplate && !editing ? (
        <>
          <div className="detailHero">
            <div className="taskIcon large" style={{ background: selectedTemplate.tone }}>{selectedTemplate.icon}</div>
            <div>
              <p className="kicker">{t("templates")}</p>
              <h2>{selectedTemplate.title}</h2>
              <span>{formatRepeatRule(selectedTemplate.repeatRule, t)} · {selectedTemplate.scheduledTime || t("anyTime")}</span>
            </div>
          </div>
          <section>
            <h3>{t("dailyTarget")}</h3>
            <p>{selectedTemplate.target}</p>
          </section>
          <section>
            <h3>{t("goals")}</h3>
            <ul>
              {(selectedTemplate.goals.length ? selectedTemplate.goals : [t("noChecklist")]).map((goal) => <li key={goal}>{goal}</li>)}
            </ul>
          </section>
          <dl className="detailGrid">
            <div><dt>{t("status")}</dt><dd>{selectedTemplate.active ? "active" : "paused"}</dd></div>
            <div><dt>{t("category")}</dt><dd>{formatCategory(selectedTemplate.category, t)}</dd></div>
            <div><dt>{t("reward")}</dt><dd>{selectedTemplate.energy}</dd></div>
            <div><dt>{t("totalSteps")}</dt><dd>{selectedTemplate.total}</dd></div>
          </dl>
          <div className="actionRow">
            <button type="button" onClick={() => onEdit(selectedTemplate)}>{t("editTask")}</button>
            <button className="secondary" type="button" onClick={() => onGenerate(selectedTemplate.id)}>{t("createTask")}</button>
            <button className="secondary" type="button" onClick={() => onToggle(selectedTemplate)}>
              {selectedTemplate.active ? "Pause" : "Activate"}
            </button>
            <button className="danger" type="button" onClick={() => onDelete(selectedTemplate.id)}>{t("delete")}</button>
          </div>
        </>
      ) : (
        <form className="taskForm" onSubmit={onSubmit}>
          <div className="sectionHead">
            <div>
              <p className="kicker">{editing ? t("editTask") : t("newTemplate")}</p>
              <h2>{t("templates")}</h2>
            </div>
            <button className="secondary" type="button" onClick={onCancel}>{t("cancel")}</button>
          </div>
          <div className="formGrid compact">
            <label>Icon<input value={form.icon} onChange={(event) => onChange({ ...form, icon: event.target.value })} /></label>
            <label>{t("taskName")}<input value={form.title} onChange={(event) => onChange({ ...form, title: event.target.value })} /></label>
            <label>{t("category")}<CategorySelect t={t} value={form.category} onChange={(category) => onChange({ ...form, category })} /></label>
            <label>{t("themeColor")}<input type="color" value={form.tone} onChange={(event) => onChange({ ...form, tone: event.target.value })} /></label>
            <label className="wide">{t("dailyTarget")}<input value={form.target} onChange={(event) => onChange({ ...form, target: event.target.value })} /></label>
            <label>{t("targetApp")}<input placeholder="Maps;Youtobe" value={form.targetApp} onChange={(event) => onChange({ ...form, targetApp: event.target.value })} /></label>
            <label>{t("rewardEnergy")}<input type="number" value={form.energy} onChange={(event) => onChange({ ...form, energy: event.target.value })} /></label>
            <label>{t("totalSteps")}<input type="number" min="1" value={form.total} onChange={(event) => onChange({ ...form, total: event.target.value })} /></label>
            <label>{t("time")}<input type="time" value={form.scheduledTime} onChange={(event) => onChange({ ...form, scheduledTime: event.target.value })} /></label>
            <label>{t("timeLimit")}<input type="number" min="1" value={form.timeLimitMinutes} onChange={(event) => onChange({ ...form, timeLimitMinutes: event.target.value })} /></label>
            <RepeatRuleEditor
              value={form.repeatRule}
              onChange={(repeatRule) => onChange({ ...form, repeatRule })}
              onCommit={onRepeatCommit}
              t={t}
            />
            <ExpandableTextarea hint={t("goalsCardHint")} label={t("goals")} t={t} value={form.goals} onChange={(goals) => onChange({ ...form, goals })} />
            <label className="checkboxLine">
              <input checked={form.active} type="checkbox" onChange={(event) => onChange({ ...form, active: event.target.checked })} />
              {t("status")}
            </label>
          </div>
          <button type="submit">{editing ? t("saveChanges") : t("newTemplate")}</button>
        </form>
      )}
    </div>
  );
}

function AccountMenu({
  account,
  family,
  isSignedIn,
  t,
  onAuthMode,
  onLogout,
  onNavigate
}: {
  account: { confirmPassword: string; email: string; name: string; password: string };
  family: Family | null;
  isSignedIn: boolean;
  t: (key: string) => string;
  onAuthMode: (mode: AuthMode) => void;
  onLogout: () => void;
  onNavigate: (view: AdminView) => void;
}) {
  const parent = family?.parent;
  const name = parent?.name ?? account.name;
  const email = parent?.email ?? account.email;
  const menuRef = useCloseDetailsOnOutside<HTMLDetailsElement>();

  function closeMenu() {
    if (menuRef.current) {
      menuRef.current.open = false;
    }
  }

  return (
    <details className="accountMenu" ref={menuRef}>
      <summary className="avatarButton" aria-label={t("account")}>
        <span>{initials(name)}</span>
      </summary>
      <div className="accountPopover" role="menu">
        <div className="accountSummary">
          <div className="avatarLarge">{initials(name)}</div>
          <strong>{name || t("account")}</strong>
          <span>{email}</span>
        </div>
        <div className="menuGroup">
          {isSignedIn ? (
            <>
              <button type="button" role="menuitem" onClick={() => { onNavigate("family"); closeMenu(); }}>{t("familyRoles")}</button>
              <button type="button" role="menuitem" onClick={() => { onNavigate("templates"); closeMenu(); }}>{t("templates")}</button>
              <button type="button" role="menuitem" onClick={() => { onNavigate("rules"); closeMenu(); }}>{t("rules")}</button>
            </>
          ) : (
            <>
              <button type="button" role="menuitem" onClick={() => { onAuthMode("login"); closeMenu(); }}>{t("login")}</button>
              <button type="button" role="menuitem" onClick={() => { onAuthMode("register"); closeMenu(); }}>{t("register")}</button>
            </>
          )}
        </div>
        {isSignedIn ? (
          <div className="menuGroup">
            <button className="dangerText" type="button" role="menuitem" onClick={() => { onLogout(); closeMenu(); }}>{t("logout")}</button>
          </div>
        ) : null}
      </div>
    </details>
  );
}

function LanguageMenu({ language, onLanguage }: { language: Language; onLanguage: (language: Language) => void }) {
  const menuRef = useCloseDetailsOnOutside<HTMLDetailsElement>();

  function selectLanguage(nextLanguage: Language) {
    onLanguage(nextLanguage);

    if (menuRef.current) {
      menuRef.current.open = false;
    }
  }

  return (
    <details className="utilityMenu" ref={menuRef}>
      <summary className="iconButton" aria-label={language === "zh" ? "语种" : "Language"}>
        文
      </summary>
      <div className="utilityPopover">
        <span className="menuLabel">{language === "zh" ? "语种" : "Language"}</span>
        <div className="menuSwitch" aria-label="Language switch">
          <button className={language === "en" ? "active" : ""} type="button" onClick={() => selectLanguage("en")}>EN</button>
          <button className={language === "zh" ? "active" : ""} type="button" onClick={() => selectLanguage("zh")}>中文</button>
        </div>
      </div>
    </details>
  );
}

function useCloseDetailsOnOutside<T extends HTMLDetailsElement>() {
  const ref = useRef<T | null>(null);

  useEffect(() => {
    function closeIfOutside(event: PointerEvent) {
      const details = ref.current;

      if (!details?.open || !event.target || details.contains(event.target as Node)) {
        return;
      }

      details.open = false;
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape" && ref.current?.open) {
        ref.current.open = false;
      }
    }

    document.addEventListener("pointerdown", closeIfOutside);
    document.addEventListener("keydown", closeOnEscape);

    return () => {
      document.removeEventListener("pointerdown", closeIfOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  return ref;
}

function RepeatRuleEditor({
  onCommit,
  onChange,
  t,
  value
}: {
  onCommit?: (value: string) => Promise<void> | void;
  onChange: (value: string) => void;
  t: (key: string) => string;
  value: string;
}) {
  const [draft, setDraft] = useState(() => parseRepeatRule(value));

  useEffect(() => {
    setDraft(parseRepeatRule(value));
  }, [value]);

  async function commit(nextDraft = draft) {
    const repeatRule = buildRepeatRule(nextDraft);
    onChange(repeatRule);
    await onCommit?.(repeatRule);
  }

  function updateFrequency(frequency: RepeatDraft["frequency"]) {
    const nextDraft = {
      ...draft,
      byDay: frequency === "weeklyCustom" ? draft.byDay : [],
      frequency
    };
    setDraft(nextDraft);

    if (frequency !== "weeklyCustom") {
      void commit(nextDraft);
    }
  }

  function toggleDay(day: string) {
    const byDay = draft.byDay.includes(day) ? draft.byDay.filter((item) => item !== day) : [...draft.byDay, day];
    setDraft({ ...draft, byDay });
  }

  return (
    <div className="repeatEditor">
      <label className="repeatFrequency">
        <span>{t("repeat")}:</span>
        <select value={draft.frequency} onChange={(event) => updateFrequency(event.target.value as RepeatDraft["frequency"])}>
          <option value="daily">{t("daily")}</option>
          <option value="workDaily">{t("workDaily")}</option>
          <option value="weekly">{t("weekly")}</option>
          <option value="weeklyCustom">{t("weeklyCustom")}</option>
          <option value="monthly">{t("monthly")}</option>
          <option value="none">{t("doesNotRepeat")}</option>
        </select>
      </label>
      {draft.frequency === "weeklyCustom" ? (
        <div className="weeklyRepeatPanel">
          <div className="weeklyInterval">
            <span>{t("every")}</span>
            <input
              min="1"
              type="number"
              value={draft.interval}
              onChange={(event) => setDraft({ ...draft, interval: Math.max(1, Number(event.target.value) || 1) })}
            />
            <span>{t("week")}:</span>
          </div>
          <div className="weekdayPicker" aria-label="Weekdays">
            {weekDayOptions.map((day) => (
              <button
                key={day.code}
                className={draft.byDay.includes(day.code) ? "active" : ""}
                type="button"
                onClick={() => toggleDay(day.code)}
              >
                {day.label}
              </button>
            ))}
          </div>
          <div className="repeatActions">
            <button className="secondary" type="button" onClick={() => setDraft(parseRepeatRule(value))}>{t("cancel")}</button>
            <button type="button" onClick={() => void commit()}>{t("ok")}</button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function initials(value: string) {
  const trimmed = value.trim();
  return (trimmed ? trimmed.slice(0, 1) : "K").toUpperCase();
}

function isTimedMission(mission: Mission) {
  const knownTimedDemoTitles = new Set(["日常体能训练", "电视时间", "Soccer"]);
  const hasTimerEvent = mission.eventRecords?.some((event) => {
    const eventType = event.eventType ?? "";
    const title = event.title ?? "";
    return eventType.startsWith("timer_") || title.startsWith("App run ");
  });

  return Boolean(
    mission.executionType === "timed" ||
    mission.timeLimitMinutes ||
    mission.targetApp ||
    mission.activeRun ||
    hasTimerEvent ||
    mission.category === "entertainment" ||
    mission.category === "Movies" ||
    mission.category === "Game" ||
    knownTimedDemoTitles.has(mission.title)
  );
}

function MissionAction({ className, mission, onClick, t }: {
  className: string;
  mission: Mission;
  onClick: (mission: Mission) => void;
  t: (key: string) => string;
}) {
  const academy = mission.source === "koala_academy";
  if (academy && mission.status !== "todo") return null;
  const label = academy ? "academyLaunch" : mission.status === "done" ? "supplementCompletionNote" : "confirmComplete";
  return <button className={className} type="button" onClick={() => onClick(mission)}>{t(label)}</button>;
}

function TaskDetail({
  mission,
  onComplete,
  onDelete,
  onEdit,
  onResetTimedTask,
  t
}: {
  mission: Mission;
  onComplete: (mission: Mission) => void;
  onDelete: (missionId: string) => void;
  onEdit: (mission: Mission) => void;
  onResetTimedTask: (missionId: string) => void;
  t: (key: string) => string;
}) {
  const isTimedTask = isTimedMission(mission);
  const hasTimedSettings = Boolean(mission.timeLimitMinutes || mission.targetApp);
  const shouldShowTimedReset = hasTimedSettings || isTimedTask;
  const [activeTab, setActiveTab] = useState<"content" | "execution">("content");

  return (
    <div className="taskDetail">
      <div className="detailHero">
        <div className="taskIcon large" style={{ background: mission.tone ?? "#3F7D58" }}>{mission.icon}</div>
        <div>
          <p className="kicker">{t("taskContent")}</p>
          <h2>{mission.title}</h2>
          <span>{formatCategory(mission.category, t)} · {mission.target}</span>
        </div>
      </div>
      <div className="detailTabs" role="tablist" aria-label={mission.title}>
        <button className={activeTab === "content" ? "active" : ""} type="button" onClick={() => setActiveTab("content")}>{t("taskContent")}</button>
        <button className={activeTab === "execution" ? "active" : ""} type="button" onClick={() => setActiveTab("execution")}>{t("executionContent")}</button>
      </div>
      {activeTab === "content" ? (
        <>
          {shouldShowTimedReset ? (
            <div className="timedTaskControl">
              <div>
                <p className="kicker">{t("timeLimit")}</p>
                <strong>{mission.timeLimitMinutes ? `${mission.timeLimitMinutes} min` : t("anyTime")}</strong>
                <span>{mission.targetApp || t("targetApp")}</span>
              </div>
              <button className="secondary" type="button" onClick={() => onResetTimedTask(mission.id)}>{t("resetTimedTask")}</button>
            </div>
          ) : null}
          <section>
            <h3>{t("instructions")}</h3>
            <p>{mission.detail || t("noDetail")}</p>
          </section>
          <section>
            <h3>{t("goals")}</h3>
            <ul>
              {(mission.goals?.length ? mission.goals : [t("noChecklist")]).map((goal) => <li key={goal}>{goal}</li>)}
            </ul>
          </section>
          {mission.planDetail?.attachments?.length ? (
            <section>
              <h3>{t("attachments")}</h3>
              <div className="detailAttachments">
                {mission.planDetail.attachments.map((attachment) => (
                  <TaskAttachmentCard key={attachment.id} attachment={attachment} />
                ))}
              </div>
            </section>
          ) : null}
          <dl className="detailGrid">
            <div><dt>{t("dateLabel")}</dt><dd>{formatDate(mission.occurrenceDate, t)}</dd></div>
            <div><dt>{t("time")}</dt><dd>{mission.scheduledTime || t("anyTime")}</dd></div>
            <div><dt>{t("source")}</dt><dd>{formatSource(mission.source, t)}</dd></div>
            <div><dt>{t("timeLimit")}</dt><dd>{mission.timeLimitMinutes ? `${mission.timeLimitMinutes} min` : t("anyTime")}</dd></div>
            <div><dt>{t("targetApp")}</dt><dd>{mission.targetApp || t("anyTime")}</dd></div>
            <div><dt>{t("repeat")}</dt><dd>{formatRepeatRule(mission.repeatRule, t)}</dd></div>
            <div><dt>{t("progress")}</dt><dd>{mission.progress ?? 0}/{mission.total ?? 1}</dd></div>
            <div><dt>{t("reward")}</dt><dd>{mission.energy}</dd></div>
            <div><dt>{t("status")}</dt><dd>{formatMissionStatus(mission.status, t)}</dd></div>
            <div><dt>{t("review")}</dt><dd>{languageAwareReview(t)}</dd></div>
          </dl>
        </>
      ) : (
        <TaskExecutionSummary mission={mission} t={t} />
      )}
      <div className="actionRow">
        {mission.source !== "koala_academy" ? <button type="button" onClick={() => onEdit(mission)}>{t("editTask")}</button> : null}
        <MissionAction className={mission.status === "done" ? "successAction" : "secondary"} mission={mission} onClick={onComplete} t={t} />
        {mission.source === "koala_academy" && mission.status === "todo" ? <button className="danger" type="button" onClick={() => onDelete(mission.id)}>{t("academyCancel")}</button> : null}
        {mission.source !== "koala_academy" && mission.status !== "done" ? <button className="danger" type="button" onClick={() => onDelete(mission.id)}>{t("delete")}</button> : null}
      </div>
    </div>
  );
}

function TaskExecutionSummary({ mission, t }: { mission: Mission; t: (key: string) => string }) {
  const completion = mission.completionRecord;
  const academyReport = mission.eventRecords?.find((entry) => entry.metadata?.event === "session.completed")?.metadata;
  const activeRun = mission.activeRun;
  const recentEvents = [...(mission.eventRecords ?? [])].slice(-5).reverse();
  const timerSnapshot = latestTimerSnapshot(mission);
  const completionNote = latestCompletionNote(mission);
  const proofLinks = [
    completion?.photoUri ? { href: completion.photoUri, label: "Photo" } : null,
    completion?.audioUri ? { href: completion.audioUri, label: "Audio" } : null
  ].filter(Boolean) as Array<{ href: string; label: string }>;

  return (
    <section className="executionSummary">
      <div className="executionSummaryHead">
        <div>
          <h3>{t("executionStatus")}</h3>
          <p>{formatMissionStatus(mission.status, t)}</p>
        </div>
        {activeRun ? <span className={`status ${mission.status}`}>{activeRun.status ?? t("inProgress")}</span> : null}
      </div>
      {timerSnapshot ? (
        <div className="timerExecutionCard">
          <div>
            <span>{timerSnapshot.label}</span>
            <strong>{formatElapsedClock(timerSnapshot.elapsedSeconds)}</strong>
          </div>
          <p>{t("elapsedTime")} · {timerSnapshot.recordedAt ? formatDateTime(timerSnapshot.recordedAt) : formatMissionStatus(mission.status, t)}</p>
        </div>
      ) : null}
      {completionNote ? (
        <div className="completionNoteCard">
          <span>{t("completionNote")}</span>
          <p>{completionNote}</p>
        </div>
      ) : null}
      <dl className="executionGrid">
        {academyReport ? <>
          <div><dt>{t("academyFirstTry")}</dt><dd>{String(academyReport.firstTryCorrect)}</dd></div>
          <div><dt>{t("academyHints")}</dt><dd>{String(academyReport.hintCount)}</dd></div>
        </> : null}
        <div>
          <dt>{t("status")}</dt>
          <dd>{formatMissionStatus(mission.status, t)}</dd>
        </div>
        <div>
          <dt>{t("completedAt")}</dt>
          <dd>{formatDateTime(completion?.completedAt ?? completion?.endedAt)}</dd>
        </div>
        <div>
          <dt>{t("actualMinutes")}</dt>
          <dd>{timerSnapshot ? formatDurationMinutes(timerSnapshot.elapsedSeconds / 60) : formatDurationMinutes(completion?.actualMinutes ?? activeRun?.actualDurationMinutes)}</dd>
        </div>
        <div>
          <dt>{t("proof")}</dt>
          <dd>
            {proofLinks.length ? proofLinks.map((link) => (
              <a key={link.label} href={link.href} rel="noreferrer" target="_blank">{link.label}</a>
            )) : "—"}
          </dd>
        </div>
      </dl>
      {activeRun ? (
        <div className="activeRunSummary">
          <strong>{activeRun.targetApp || mission.target}</strong>
          <span>{activeRun.startAt ? `${formatDateTime(activeRun.startAt)} → ${formatDateTime(activeRun.endAt)}` : activeRun.status}</span>
        </div>
      ) : null}
      <div className="executionLog">
        <h4>{t("executionLog")}</h4>
        {recentEvents.length ? recentEvents.map((event, index) => (
          <article key={event.id ?? `${event.eventType}-${index}`}>
            <strong>{event.title || event.eventType || t("executionLog")}</strong>
            <span>{formatDateTime(event.recordedAt)}</span>
            {event.content ? <p>{event.content}</p> : null}
          </article>
        )) : <p>{t("noExecutionRecords")}</p>}
      </div>
    </section>
  );
}

function isImageAttachment(attachment: TaskAttachment) {
  return attachment.mimeType?.startsWith("image/") || /\.(jpg|jpeg|png|gif|webp)$/i.test(attachment.name) || /\.(jpg|jpeg|png|gif|webp)(\?|$)/i.test(attachment.uri);
}

function isAudioAttachment(attachment: TaskAttachment) {
  return attachment.mimeType?.startsWith("audio/") || /\.(m4a|mp3|wav|aac|caf|mp4)$/i.test(attachment.name) || /\.(m4a|mp3|wav|aac|caf|mp4)(\?|$)/i.test(attachment.uri);
}

function TaskAttachmentCard({ attachment }: { attachment: TaskAttachment }) {
  const label = attachmentLabel(attachment.mimeType, attachment.size);

  if (isImageAttachment(attachment)) {
    return (
      <a className="detailAttachmentCard image" href={attachment.uri} rel="noreferrer" target="_blank">
        <img alt="" src={attachment.uri} />
        <span className="attachmentShade">
          <strong>{attachment.name}</strong>
          <span>{label}</span>
        </span>
      </a>
    );
  }

  return (
    <a className="detailAttachmentCard file" href={attachment.uri} rel="noreferrer" target="_blank">
      <span className="attachmentIcon">{attachmentTypeIcon(attachment)}</span>
      <strong>{attachment.name}</strong>
      <span>{label}</span>
    </a>
  );
}

function CalendarBoard({
  anchorDate,
  missions,
  onDateSelect,
  onSelect,
  selectedDate,
  selectedMissionId,
  t,
  view
}: {
  anchorDate: string;
  missions: Mission[];
  onDateSelect: (date: string) => boolean;
  onSelect: (missionId: string) => void;
  selectedDate: string;
  selectedMissionId?: string;
  t: (key: string) => string;
  view: CalendarView;
}) {
  const days = view === "day" ? [anchorDate] : view === "week" ? weekDays(anchorDate) : monthDays(anchorDate);

  return (
    <div className={`calendarBoard ${view}`}>
      {days.map((date) => {
        const dayMissions = missions.filter((mission) => missionDateKey(mission) === date);

        return (
          <article
            key={date}
            className={[date === todayKey() ? "today" : "", date === selectedDate ? "selectedDate" : ""].filter(Boolean).join(" ")}
            onClick={() => {
              onDateSelect(date);
            }}
          >
            <header>
              <strong>{shortDateLabel(date)}</strong>
              <span>{dayMissions.length}</span>
            </header>
            <div className="calendarTasks">
              {dayMissions.map((mission) => (
                <button
                  key={mission.id}
                  className={selectedMissionId === mission.id ? "selected" : ""}
                  style={{ borderLeftColor: mission.tone ?? "#3F7D58" }}
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    if (!onDateSelect(date)) {
                      return;
                    }
                    onSelect(mission.id);
                  }}
                >
                  <span>{mission.scheduledTime || "Any time"}</span>
                  <strong>{mission.title}</strong>
                  <em>{formatSource(mission.source, t)}</em>
                </button>
              ))}
            </div>
          </article>
        );
      })}
    </div>
  );
}

function buildTaskDetail(form: TaskForm) {
  return [
    form.detail.trim(),
    labeledTaskDetail("End date", form.endDate),
    labeledTaskDetail("End time", form.endTime),
    labeledTaskDetail("Suggested duration", form.suggestedMinutes ? `${form.suggestedMinutes} min` : ""),
    labeledTaskDetail("Materials", form.materials),
    labeledTaskDetail("Vocabulary", form.vocabulary),
    labeledTaskDetail("Assessment", form.assessment),
    labeledTaskDetail("Parent notes", form.notes)
  ].filter(Boolean).join("\n\n");
}

function kindForMission(mission: Mission): TaskKind {
  if (mission.executionType === "schedule" || ["calendar", "schedule", "reminder"].includes(mission.category) || mission.source === "calendar") {
    return "schedule";
  }

  if (mission.executionType === "timed" || mission.timeLimitMinutes || mission.targetApp) {
    return "timed";
  }

  return "completion";
}

function taskFormForKind(kind: TaskKind, form: TaskForm): TaskForm {
  const defaults = taskKindDefaults[kind];
  const next = {
    ...form,
    ...defaults,
    attachments: kind === "completion" ? form.attachments : [],
    endDate: form.endDate,
    endTime: form.endTime,
    occurrenceDate: form.occurrenceDate,
    repeatRule: form.repeatRule,
    scheduledTime: form.scheduledTime,
    suggestedMinutes: form.suggestedMinutes
  };

  if (kind === "timed") {
    return {
      ...next,
      timeLimitMinutes: form.suggestedMinutes || form.timeLimitMinutes || "",
      targetApp: form.targetApp
    };
  }

  if (kind === "schedule") {
    return {
      ...next,
      energy: form.energy === emptyTaskForm.energy ? defaults.energy ?? "0" : form.energy,
      target: form.target && !isTaskKindDefaultTarget(form.target) ? form.target : defaults.target ?? "Scheduled event"
    };
  }

  return next;
}

function isTaskKindDefaultTarget(value: string) {
  return [emptyTaskForm.target, ...Object.values(taskKindDefaults).map((defaults) => defaults.target)]
    .filter(Boolean)
    .includes(value);
}

function normalizeTaskFormForKind(form: TaskForm, kind: TaskKind): TaskForm {
  if (kind === "schedule") {
    return {
      ...form,
      assessment: "Calendar reminder",
      attachments: [],
      category: "calendar",
      goals: form.goals.trim() || "Attend",
      materials: "",
      notes: "",
      repeatRule: form.repeatRule,
      source: "calendar",
      targetApp: "",
      timeLimitMinutes: "",
      total: "1",
      vocabulary: ""
    };
  }

  if (kind === "timed") {
    return {
      ...form,
      attachments: [],
      category: form.category === "calendar" ? "Game" : form.category,
      detail: form.detail || form.target,
      goals: form.goals.trim() || "Start\nPause or resume if needed\nEnd on time",
      materials: "",
      source: form.source || "parent",
      suggestedMinutes: form.suggestedMinutes || form.timeLimitMinutes,
      timeLimitMinutes: form.suggestedMinutes || form.timeLimitMinutes,
      total: "1",
      vocabulary: ""
    };
  }

  return {
    ...form,
    category: form.category === "calendar" ? "Other" : form.category,
    source: form.source || "parent",
    suggestedMinutes: form.suggestedMinutes,
    targetApp: "",
    timeLimitMinutes: ""
  };
}

function labeledTaskDetail(label: string, value: string) {
  const trimmed = value.trim();
  return trimmed ? `${label}: ${trimmed}` : "";
}

type SplitTaskDetailParts = Pick<TaskForm, "assessment" | "detail" | "endDate" | "endTime" | "materials" | "notes" | "suggestedMinutes" | "vocabulary">;

const taskDetailSectionPattern = /(?:^|\n)[ \t]*(End date|End time|Suggested duration|Materials|Vocabulary|Assessment|Parent notes):[ \t]*/gi;

function splitTaskDetail(detail: string, fallback: Partial<Omit<SplitTaskDetailParts, "detail">> = {}): SplitTaskDetailParts {
  const parts: SplitTaskDetailParts = {
    assessment: "",
    detail: detail.trim(),
    endDate: "",
    endTime: "",
    materials: "",
    notes: "",
    suggestedMinutes: "",
    vocabulary: ""
  };
  const matches: RegExpExecArray[] = [];
  taskDetailSectionPattern.lastIndex = 0;
  let match = taskDetailSectionPattern.exec(detail);

  while (match) {
    matches.push(match);
    match = taskDetailSectionPattern.exec(detail);
  }

  if (!matches.length) {
    parts.assessment = fallback.assessment ?? "";
    parts.endDate = fallback.endDate ?? "";
    parts.endTime = fallback.endTime ?? "";
    parts.materials = fallback.materials ?? "";
    parts.notes = fallback.notes ?? "";
    parts.suggestedMinutes = fallback.suggestedMinutes ?? "";
    parts.vocabulary = fallback.vocabulary ?? "";
    return parts;
  }

  const firstSectionIndex = matches[0].index ?? 0;
  parts.detail = detail.slice(0, firstSectionIndex).trim();

  matches.forEach((match, index) => {
    const key = match[1].toLowerCase();
    const sectionStart = (match.index ?? 0) + match[0].length;
    const nextSectionStart = index + 1 < matches.length ? matches[index + 1].index ?? detail.length : detail.length;
    const content = detail.slice(sectionStart, nextSectionStart).trim();

    if (!content) {
      return;
    }

    if (key === "materials" && !parts.materials) {
      parts.materials = content;
    }
    if (key === "end date" && !parts.endDate) {
      parts.endDate = content;
    }
    if (key === "end time" && !parts.endTime) {
      parts.endTime = content;
    }
    if (key === "suggested duration" && !parts.suggestedMinutes) {
      parts.suggestedMinutes = content.replace(/[^\d.]/g, "");
    }
    if (key === "vocabulary" && !parts.vocabulary) {
      parts.vocabulary = content;
    }
    if (key === "assessment" && !parts.assessment) {
      parts.assessment = content;
    }
    if (key === "parent notes" && !parts.notes) {
      parts.notes = content;
    }
  });

  parts.assessment = parts.assessment || fallback.assessment || "";
  parts.endDate = parts.endDate || fallback.endDate || "";
  parts.endTime = parts.endTime || fallback.endTime || "";
  parts.materials = parts.materials || fallback.materials || "";
  parts.notes = parts.notes || fallback.notes || "";
  parts.suggestedMinutes = parts.suggestedMinutes || fallback.suggestedMinutes || "";
  parts.vocabulary = parts.vocabulary || fallback.vocabulary || "";

  return parts;
}

function templatePayload(childId: string, form: TemplateForm) {
  return {
    active: form.active,
    category: normalizeCategory(form.category),
    childId,
    energy: Number(form.energy),
    goals: toList(form.goals),
    icon: form.icon,
    repeatRule: form.repeatRule,
    rewardMinutes: Number(form.energy),
    scheduledTime: form.scheduledTime,
    source: form.source,
    target: form.target,
    targetApp: normalizeTargetApps(form.targetApp) || undefined,
    timeLimitMinutes: form.timeLimitMinutes ? Number(form.timeLimitMinutes) : undefined,
    title: form.title || "New template",
    tone: form.tone,
    total: Math.max(1, Number(form.total))
  };
}

function normalizeTargetApps(value: string) {
  return value
    .split(";")
    .map((item) => item.trim())
    .filter(Boolean)
    .join(";");
}

function normalizeCategory(value: string) {
  if (categoryOptions.some((option) => option.value === value)) {
    return value;
  }

  if (value === "schedule" || value === "reminder" || value === "google_calendar") {
    return "calendar";
  }

  if (value === "reading" || value === "english") {
    return "Eng";
  }

  if (value === "language" || value === "chinese") {
    return "Chinese";
  }

  if (value === "math") {
    return "Math";
  }

  if (value === "sport") {
    return "Sports";
  }

  if (value === "entertainment" || value === "Movies") {
    return "Game";
  }

  if (value === "other" || value === "music") {
    return "Other";
  }

  return "Other";
}

function formatCategory(value: string, t: (key: string) => string) {
  const category = normalizeCategory(value);
  const option = categoryOptions.find((item) => item.value === category);
  const fallback = categoryFallbackLabel(category);

  if (!option) {
    return fallback;
  }

  const translated = t(option.labelKey);
  return translated === option.labelKey || translated.startsWith("Category ") ? fallback : translated;
}

function taskKindLabel(kind: TaskKind, t: (key: string) => string) {
  const option = taskKindOptions.find((item) => item.kind === kind);
  const fallback = kind === "schedule" ? "Schedule" : kind === "timed" ? "Timed" : "Flexible";

  if (!option) {
    return fallback;
  }

  const translated = t(option.labelKey);
  return translated === option.labelKey || translated.startsWith("Task Kind ") ? fallback : translated;
}

function taskKindHint(kind: TaskKind, t: (key: string) => string) {
  const isChinese = t("taskKindCompletion") === "柔性完成";

  if (kind === "schedule") {
    return isChinese ? "日程提醒：标题、孩子、日期、时间、地点/备注。" : "Schedule reminder: title, child, date, time, location or notes.";
  }

  if (kind === "timed") {
    return isChinese ? "限时执行：限时时长、目标 App、提醒和奖励。" : "Timed task: limit, target app, reminder, and reward.";
  }

  return isChinese ? "柔性完成：目标、说明、清单、提醒和奖励。" : "Flexible task: goal, instructions, checklist, reminder, and reward.";
}

function categoryFallbackLabel(value: string) {
  switch (value) {
    case "Math":
      return "Math";
    case "Chinese":
      return "Chinese";
    case "Eng":
      return "English";
    case "Sports":
      return "Sports";
    case "Game":
      return "Game";
    case "calendar":
      return "Calendar";
    default:
      return "Other";
  }
}

function formatSource(value: string | undefined, t: (key: string) => string) {
  switch (value) {
    case "koala_academy":
      return "Koala Academy";
    case "calendar":
      return t("calendar");
    case "import":
      return t("imported");
    case "shared":
      return t("shared");
    default:
      return t("parentSource");
  }
}

function formatMissionStatus(status: Mission["status"], t: (key: string) => string) {
  const option = statusOptions.find((item) => item.value === status);
  return option ? t(option.labelKey) : status;
}

function latestTimerSnapshot(mission: Mission) {
  if (mission.activeRun?.startAt && mission.activeRun.status === "running") {
    const elapsedSeconds = Math.max(0, Math.round((Date.now() - new Date(mission.activeRun.startAt).getTime()) / 1000));
    return {
      elapsedSeconds,
      label: "Timer running",
      recordedAt: mission.activeRun.startAt
    };
  }

  if (mission.activeRun?.actualDurationMinutes !== undefined) {
    return {
      elapsedSeconds: Math.round(mission.activeRun.actualDurationMinutes * 60),
      label: `Timer ${mission.activeRun.status ?? "active"}`,
      recordedAt: mission.activeRun.completedAt ?? mission.activeRun.startAt
    };
  }

  const event = [...(mission.eventRecords ?? [])].reverse().find((item) => item.eventType?.startsWith("timer_") || item.title?.startsWith("Timer "));

  if (!event) {
    return null;
  }

  const elapsedSeconds = elapsedSecondsForEvent(event);

  if (elapsedSeconds === undefined) {
    return null;
  }

  return {
    elapsedSeconds,
    label: event.title || timerEventLabel(event.eventType),
    recordedAt: event.recordedAt
  };
}

function latestCompletionNote(mission: Mission) {
  const event = [...(mission.eventRecords ?? [])].reverse().find((item) => item.eventType === "completion_note" || item.eventType === "completion");
  const note = event?.metadata?.note;

  if (typeof note === "string" && note.trim()) {
    return note.trim();
  }

  return mission.completionRecord?.note?.trim() || undefined;
}

function elapsedSecondsForEvent(event: NonNullable<Mission["eventRecords"]>[number]) {
  const metadataElapsed = event.metadata?.elapsedSeconds;

  if (typeof metadataElapsed === "number") {
    return metadataElapsed;
  }

  if (typeof metadataElapsed === "string" && metadataElapsed.trim()) {
    return Number(metadataElapsed);
  }

  const match = event.content?.match(/(\d+)\s+seconds elapsed/i);
  return match ? Number(match[1]) : undefined;
}

function timerEventLabel(eventType?: string) {
  switch (eventType) {
    case "timer_start":
      return "Timer started";
    case "timer_pause":
      return "Timer paused";
    case "timer_resume":
      return "Timer resumed";
    case "timer_end":
      return "Timer ended";
    default:
      return "Timer";
  }
}

function activeFilterCount(filters: TaskFilters) {
  return [
    filters.dateFrom,
    filters.dateTo,
    filters.timeFrom,
    filters.timeTo,
    ...filters.categories,
    ...filters.sources,
    ...filters.statuses
  ].filter(Boolean).length;
}

function applyTaskFilters(missions: Mission[], filters: TaskFilters) {
  return missions.filter((mission) => {
    const date = missionDateKey(mission);
    const time = mission.scheduledTime ?? "";
    const category = normalizeCategory(mission.category);
    const source = mission.source ?? "parent";

    if (filters.dateFrom && date < filters.dateFrom) {
      return false;
    }

    if (filters.dateTo && date > filters.dateTo) {
      return false;
    }

    if (filters.timeFrom && (!time || time < filters.timeFrom)) {
      return false;
    }

    if (filters.timeTo && (!time || time > filters.timeTo)) {
      return false;
    }

    if (filters.categories.length > 0 && !filters.categories.includes(category)) {
      return false;
    }

    if (filters.sources.length > 0 && !filters.sources.includes(source)) {
      return false;
    }

    if (filters.statuses.length > 0 && !filters.statuses.includes(mission.status)) {
      return false;
    }

    return true;
  });
}

function templateToForm(template: TaskTemplate): TemplateForm {
  return {
    active: template.active,
    category: normalizeCategory(template.category),
    energy: String(template.energy),
    goals: template.goals.join("\n"),
    icon: template.icon,
    repeatRule: template.repeatRule,
    scheduledTime: template.scheduledTime ?? "",
    source: template.source ?? "parent",
    target: template.target,
    targetApp: template.targetApp ?? "",
    timeLimitMinutes: template.timeLimitMinutes ? String(template.timeLimitMinutes) : "",
    title: template.title,
    tone: template.tone,
    total: String(template.total)
  };
}

async function attachFiles(files: FileList | null, form: TaskForm, onChange: (form: TaskForm) => void, onError: (error: unknown) => void) {
  if (!files?.length) {
    return;
  }

  try {
    const attachments = await Promise.all(
      Array.from(files).map(async (file) => ({
        id: `attachment-${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.]+/g, "-")}`,
        mimeType: file.type || undefined,
        name: file.name,
        size: file.size,
        uri: await uploadFile(file, "attachment", form.title || "task")
      }))
    );

    onChange({ ...form, attachments: [...form.attachments, ...attachments] });
  } catch (error) {
    onError(error);
  }
}

async function readChildAvatarFile(file: File | undefined, onChange: (avatarUri: string) => void, onError: (error: unknown) => void) {
  if (!file) {
    return;
  }

  try {
    onChange(await uploadFile(file, "avatar", "child"));
  } catch (error) {
    onError(error);
  }
}

async function uploadFile(file: File, kind: "attachment" | "avatar", missionId: string) {
  const formData = new FormData();
  formData.append("kind", kind);
  formData.append("missionId", missionId);
  formData.append("file", file);

  const response = await fetch(`${apiBaseUrl()}/uploads`, {
    body: formData,
    method: "POST"
  });

  if (!response.ok) {
    let message = `File upload failed: ${response.status}`;

    try {
      const data = (await response.json()) as { error?: string };
      message = data.error ?? message;
    } catch {
      // Keep the generic HTTP error when the response is not JSON.
    }

    throw new Error(message);
  }

  const data = (await response.json()) as { url: string };
  return data.url;
}

function attachmentLabel(mimeType?: string, size?: number) {
  const typeLabel = mimeType?.split("/").pop()?.toUpperCase() ?? "FILE";

  if (!size) {
    return typeLabel;
  }

  if (size < 1024 * 1024) {
    return `${typeLabel} · ${Math.max(1, Math.round(size / 1024))} KB`;
  }

  return `${typeLabel} · ${(size / 1024 / 1024).toFixed(1)} MB`;
}

function attachmentTypeIcon(attachment: TaskAttachment) {
  const lowerName = attachment.name.toLowerCase();

  if (isAudioAttachment(attachment)) {
    return "AUDIO";
  }

  if (attachment.mimeType === "application/pdf" || lowerName.endsWith(".pdf")) {
    return "PDF";
  }

  if (lowerName.endsWith(".doc") || lowerName.endsWith(".docx")) {
    return "DOC";
  }

  if (lowerName.endsWith(".ppt") || lowerName.endsWith(".pptx")) {
    return "PPT";
  }

  if (lowerName.endsWith(".xls") || lowerName.endsWith(".xlsx") || lowerName.endsWith(".csv")) {
    return "XLS";
  }

  if (lowerName.endsWith(".zip")) {
    return "ZIP";
  }

  return "FILE";
}

function toList(value: string) {
  return value.split(/\n|,/).map((item) => item.trim()).filter(Boolean);
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function missionDateKey(mission: Mission) {
  return mission.occurrenceDate?.slice(0, 10) ?? todayKey();
}

function isMissionInView(mission: Mission, anchorDate: string, view: CalendarView) {
  const date = missionDateKey(mission);

  if (view === "day") {
    return date === anchorDate;
  }

  const days = view === "week" ? weekDays(anchorDate) : monthDays(anchorDate);
  return days.includes(date);
}

function calendarRange(anchorDate: string, view: CalendarView) {
  const days = view === "day" ? [anchorDate] : view === "week" ? weekDays(anchorDate) : monthDays(anchorDate);

  return {
    startDate: days[0],
    endDate: days[days.length - 1]
  };
}

function weekDays(anchorDate: string) {
  const date = toLocalDate(anchorDate);
  const first = new Date(date);
  first.setDate(date.getDate() - date.getDay());
  return Array.from({ length: 7 }, (_, index) => addDays(first, index));
}

function monthDays(anchorDate: string) {
  const date = toLocalDate(anchorDate);
  const first = new Date(date.getFullYear(), date.getMonth(), 1);
  const start = new Date(first);
  start.setDate(first.getDate() - first.getDay());
  return Array.from({ length: 42 }, (_, index) => addDays(start, index));
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(date.getDate() + days);
  return toDateKey(next);
}

function toLocalDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function toDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDate(value?: string, t?: (key: string) => string) {
  return value ? value.slice(0, 10) : t ? t("today") : "Today";
}

function formatDateTime(value?: string) {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString(undefined, {
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    month: "short"
  });
}

function formatDurationMinutes(value?: number) {
  return typeof value === "number" ? `${Math.round(value)} min` : "—";
}

function formatElapsedClock(seconds: number) {
  const safeSeconds = Math.max(0, Math.round(seconds));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const remainder = safeSeconds % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
  }

  return `${minutes}:${String(remainder).padStart(2, "0")}`;
}

function isRepeatMission(mission: Mission) {
  const repeatRule = mission.repeatRule?.trim();

  if (!repeatRule || repeatRule === noRepeatRule) {
    return false;
  }

  return !/COUNT=1(?:;|$)/.test(repeatRule);
}

function formatDateTitle(anchorDate: string, view: CalendarView) {
  if (view === "day") {
    return formatDate(anchorDate);
  }

  if (view === "week") {
    const days = weekDays(anchorDate);
    return `${shortDateLabel(days[0])} - ${shortDateLabel(days[6])}`;
  }

  const date = toLocalDate(anchorDate);
  return date.toLocaleDateString(undefined, { month: "long", year: "numeric" });
}

function formatShortMonthDay(value: string) {
  const date = toLocalDate(value);
  return `${String(date.getMonth() + 1).padStart(2, "0")}/${String(date.getDate()).padStart(2, "0")}`;
}

function shortDateLabel(value: string) {
  return toLocalDate(value).toLocaleDateString(undefined, { day: "numeric", weekday: "short" });
}

function greetingForChild(language: Language, name: string) {
  const hour = new Date().getHours();
  const englishGreeting = hour < 12 ? "Good Morning" : hour < 18 ? "Good Afternoon" : "Good Evening";
  const chineseGreeting = hour < 12 ? "早上好" : hour < 18 ? "下午好" : "晚上好";

  return language === "zh" ? `🌞 ${chineseGreeting}，${name}!` : `🌞 ${englishGreeting}, ${name}!`;
}

function formatMissionTime(mission: Mission) {
  return `${formatDate(mission.occurrenceDate)} · ${mission.scheduledTime || "Any time"}`;
}

function formatRepeatRule(rule?: string, t?: (key: string) => string) {
  const repeat = parseRepeatRule(rule ?? "FREQ=DAILY");

  if (repeat.frequency === "none") {
    return t ? t("doesNotRepeat") : "Does not repeat";
  }

  if (repeat.frequency === "monthly") {
    return t ? t("monthly") : "Monthly";
  }

  if (repeat.frequency === "weekly") {
    return t ? t("weekly") : "Weekly";
  }

  if (repeat.frequency === "weeklyCustom") {
    const weekLabel = t ? t("weeklyCustom") : "WeeklyCustom";
    const days = repeat.byDay.length ? ` · ${repeat.byDay.map(dayLabel).join("/")}` : "";
    const interval = repeat.interval > 1 ? ` · every ${repeat.interval}` : "";
    return `${weekLabel}${interval}${days}`;
  }

  if (repeat.frequency === "workDaily") {
    return t ? t("workDaily") : "WorkDaily";
  }

  return t ? t("daily") : "Daily";
}

function parseRepeatRule(rule: string): RepeatDraft {
  if (!rule.trim()) {
    return {
      byDay: [],
      frequency: "none",
      interval: 1
    };
  }

  const parts = Object.fromEntries(
    rule.split(";").map((part) => {
      const [key, value] = part.split("=");
      return [key, value];
    })
  );
  const frequency = String(parts.FREQ ?? "DAILY").toLowerCase();
  const byDay = parts.BYDAY ? String(parts.BYDAY).split(",").filter(Boolean) : [];

  return {
    byDay,
    frequency:
      frequency === "weekly" && byDay.length
        ? "weeklyCustom"
        : frequency === "daily" && byDay.join(",") === "MO,TU,WE,TH,FR"
          ? "workDaily"
          : frequency === "weekly" || frequency === "monthly" || frequency === "none"
            ? frequency
            : "daily",
    interval: Math.max(1, Number(parts.INTERVAL ?? 1) || 1)
  };
}

function buildRepeatRule(draft: RepeatDraft) {
  if (draft.frequency === "none") {
    return "FREQ=NONE";
  }

  if (draft.frequency === "workDaily") {
    return workDailyRepeatRule;
  }

  const parts = [`FREQ=${draft.frequency === "weeklyCustom" ? "WEEKLY" : draft.frequency.toUpperCase()}`];

  if (draft.interval > 1) {
    parts.push(`INTERVAL=${draft.interval}`);
  }

  if (draft.frequency === "weeklyCustom" && draft.byDay.length) {
    parts.push(`BYDAY=${weekDayOptions.map((day) => day.code).filter((code) => draft.byDay.includes(code)).join(",")}`);
  }

  return parts.join(";");
}

function dayLabel(code: string) {
  return weekDayOptions.find((day) => day.code === code)?.label ?? code;
}

function languageAwareReview(t: (key: string) => string) {
  return `${t("photo")}, ${t("audio")}, ${t("confirm")}`;
}

function academyHeaders() {
  const token = readWebSession()?.academyToken;
  return token ? { Authorization: `Bearer ${token}` } : undefined;
}

function academyRequestId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join("-");
}

class RequestError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "RequestError";
    this.status = status;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${apiBaseUrl()}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers
    },
    signal: init?.signal ?? AbortSignal.timeout(20000)
  });

  if (!response.ok) {
    let message = `Request failed: ${response.status}`;

    try {
      const data = (await response.json()) as { error?: string; issues?: Array<{ field?: string; message?: string }> };
      const issue = data.issues?.[0];
      message = issue ? `${issue.field ? `${issue.field}: ` : ""}${issue.message ?? data.error ?? message}` : data.error ?? message;
    } catch {
      // Keep the generic HTTP error when the response is not JSON.
    }

    throw new RequestError(message, response.status);
  }

  return response.json() as Promise<T>;
}

function readableRequestError(error: unknown, t: (key: string) => string) {
  if (error instanceof Error) {
    if (error.message === "Failed to fetch" || error.name === "TypeError") {
      return t("serverUnreachable");
    }

    return error.message;
  }

  return t("serverUnreachable");
}
