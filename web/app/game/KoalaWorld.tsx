"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";

export type WorldLanguage = "en" | "zh";

export type WorldChild = {
  avatarUri?: string;
  id: string;
  name: string;
};

export type WorldMission = {
  category: string;
  energy: number;
  id: string;
  scheduledTime?: string;
  source?: string;
  status: "cancelled" | "done" | "todo" | "in_progress" | "expired";
  target: string;
  timeLimitMinutes?: number;
  title: string;
};

type SubjectId = "math" | "english" | "chinese" | "science";

type Subject = {
  accent: string;
  letter: string;
  matches: string[];
  nameEn: string;
  nameZh: string;
  short: string;
  subject: SubjectId;
  tone: string;
  x: number;
  y: number;
};

type WalkerPoint = { x: number; y: number };

const SUBJECTS: Subject[] = [
  {
    accent: "#e7ecf9",
    letter: "M",
    matches: ["math"],
    nameEn: "Math",
    nameZh: "数学",
    short: "MAT",
    subject: "math",
    tone: "#4b6fa8",
    x: 23,
    y: 45
  },
  {
    accent: "#f7e8df",
    letter: "E",
    matches: ["eng", "english", "reading"],
    nameEn: "English",
    nameZh: "英文",
    short: "ENG",
    subject: "english",
    tone: "#b3614a",
    x: 77,
    y: 43
  },
  {
    accent: "#f8edd4",
    letter: "中",
    matches: ["chinese", "中文", "language"],
    nameEn: "Chinese",
    nameZh: "中文",
    short: "CHN",
    subject: "chinese",
    tone: "#c48a2c",
    x: 25,
    y: 80
  },
  {
    accent: "#e3f0e5",
    letter: "S",
    matches: ["science"],
    nameEn: "Science",
    nameZh: "科学",
    short: "SCI",
    subject: "science",
    tone: "#4f8a63",
    x: 75,
    y: 78
  }
];

const SUBJECT_BY_ID = Object.fromEntries(SUBJECTS.map((subject) => [subject.subject, subject])) as Record<SubjectId, Subject>;

const CHAIRS: WalkerPoint[] = [
  { x: 38, y: 63 },
  { x: 62, y: 65 },
  { x: 50, y: 82 }
];

type PresenceStatus = "learning";
type PresenceEntry = { subject: SubjectId; status: PresenceStatus; at: number };

const PRESENCE_STATUS_ICON: Record<PresenceStatus, string> = { learning: "📖" };

const POLLEN_SPOTS = Array.from({ length: 12 }, (_, index) => ({
  delay: (index * 0.7) % 6,
  duration: 7 + (index % 5),
  scale: 0.4 + (index % 4) * 0.14,
  x: (index * 37 + 9) % 100,
  y: 22 + ((index * 53) % 68)
}));

const ROOM_MOTES = Array.from({ length: 9 }, (_, index) => ({
  delay: (index * 0.9) % 5,
  left: 12 + ((index * 31) % 74),
  top: 16 + ((index * 19) % 58)
}));

const CAMPUS_ROOT = "/koala-academy";
const ACADEMY_ORIGIN = "https://koala-academy-five.vercel.app";
const ACADEMY_FEATURES: Array<{ icon: string; labelEn: string; labelZh: string; path: string }> = [
  { icon: "📖", labelEn: "Learn", labelZh: "学习", path: "/learn" },
  { icon: "✏️", labelEn: "Practice", labelZh: "练习", path: "/practice/daily" },
  { icon: "📝", labelEn: "Test", labelZh: "测试", path: "/tests" },
  { icon: "🔁", labelEn: "Review", labelZh: "复习", path: "/review" }
];
const CAMPUS_MAP = `${CAMPUS_ROOT}/campus-main-scene.png`;
const SHADOW_SM = `${CAMPUS_ROOT}/shadows/shadow_character_sm.png`;
const SHADOW_MD = `${CAMPUS_ROOT}/shadows/shadow_character_md.png`;
const charSrc = (index: number) => `${CAMPUS_ROOT}/campus-characters/campus_char_${String(index).padStart(2, "0")}.png`;

type Facing = "sw" | "se" | "nw" | "ne";
type Emote = "greet" | "talk" | "read" | "sit";
type WalkZone = { x1: number; x2: number; y1: number; y2: number };

const WALK_FRAMES: Record<Facing, number> = { ne: 12, nw: 11, se: 10, sw: 9 };
const EMOTE_FRAMES: Record<Emote, number> = { greet: 15, read: 13, sit: 14, talk: 16 };

const WALK_ZONES: WalkZone[] = [
  { x1: 34, x2: 66, y1: 36, y2: 68 },
  { x1: 39, x2: 51, y1: 8, y2: 40 },
  { x1: 39, x2: 51, y1: 64, y2: 96 },
  { x1: 3, x2: 39, y1: 39, y2: 52 },
  { x1: 61, x2: 97, y1: 39, y2: 52 },
  { x1: 19, x2: 40, y1: 30, y2: 43 },
  { x1: 60, x2: 83, y1: 30, y2: 43 },
  { x1: 26, x2: 43, y1: 68, y2: 90 },
  { x1: 65, x2: 84, y1: 67, y2: 90 },
  { x1: 29, x2: 72, y1: 76, y2: 94 },
  { x1: 59, x2: 72, y1: 20, y2: 42 }
];

const ENTRANCES: Array<{ subject: SubjectId; x: number; y: number }> = [
  { subject: "math", x: 31.5, y: 38.5 },
  { subject: "english", x: 74, y: 39 },
  { subject: "chinese", x: 34, y: 81 },
  { subject: "science", x: 74.5, y: 79 }
];

const BUILDING_ANCHORS: Record<SubjectId, WalkerPoint> = {
  chinese: { x: 14, y: 60 },
  english: { x: 79, y: 14 },
  math: { x: 20, y: 18 },
  science: { x: 84, y: 62 }
};

const BUILDING_HOTSPOTS: Record<SubjectId, { height: number; left: number; top: number; width: number }> = {
  chinese: { height: 42, left: 3, top: 50, width: 35 },
  english: { height: 39, left: 66, top: 3, width: 28 },
  math: { height: 37, left: 5, top: 6, width: 31 },
  science: { height: 42, left: 69, top: 49, width: 27 }
};

type SocialPoint = {
  emote?: Emote;
  id: string;
  labelEn: string;
  labelZh: string;
  textEn: string;
  textZh: string;
  x: number;
  y: number;
};

const SOCIAL_POINTS: SocialPoint[] = [
  {
    emote: "talk",
    id: "fountain",
    labelEn: "Wisdom fountain",
    labelZh: "知识喷泉",
    textEn: "A good place to meet friends and chat.",
    textZh: "适合和朋友见面聊天的广场中心。",
    x: 50,
    y: 49
  },
  {
    emote: "sit",
    id: "bench-left",
    labelEn: "Garden bench",
    labelZh: "花园长椅",
    textEn: "Sit down, breathe, and watch the fountain.",
    textZh: "坐下来休息，看看喷泉。",
    x: 44,
    y: 55
  },
  {
    emote: "sit",
    id: "bench-right",
    labelEn: "Sunny bench",
    labelZh: "向阳长椅",
    textEn: "A quiet spot for a short break.",
    textZh: "安静的角落，可以短暂休息。",
    x: 63.5,
    y: 49
  },
  {
    emote: "read",
    id: "bridge",
    labelEn: "Stone bridge",
    labelZh: "石桥竹林",
    textEn: "Read quietly beside the koi pond.",
    textZh: "在锦鲤池边安静看书。",
    x: 15,
    y: 83
  },
  {
    emote: "talk",
    id: "cafe",
    labelEn: "Cafe corner",
    labelZh: "英语角咖啡座",
    textEn: "Practice English with a friend over a drink.",
    textZh: "和朋友喝点东西，顺便练练英文。",
    x: 65,
    y: 27
  },
  {
    emote: "talk",
    id: "bus-stop",
    labelEn: "School bus stop",
    labelZh: "校车站",
    textEn: "Wait for the bus and greet classmates.",
    textZh: "等校车的时候和同学打招呼。",
    x: 89,
    y: 46
  },
  {
    emote: "talk",
    id: "robot",
    labelEn: "Robot lab",
    labelZh: "机器人展示区",
    textEn: "Watch the robot demo and share ideas.",
    textZh: "看看机器人演示，交流新点子。",
    x: 65.5,
    y: 76.5
  },
  {
    emote: "read",
    id: "observatory",
    labelEn: "Observatory",
    labelZh: "天文观测台",
    textEn: "Look up at the sky and think about stars.",
    textZh: "抬头看看星空，思考宇宙的奥秘。",
    x: 80,
    y: 83
  }
];

type CampusNpc = {
  bubble?: number;
  bubbleSide?: "left" | "right";
  height: number;
  id: string;
  kind?: "patrol" | "idle";
  range?: number;
  src: number;
  x: number;
  y: number;
};

const CAMPUS_NPCS: CampusNpc[] = [
  { bubble: 33, bubbleSide: "right", height: 64, id: "chat-pair", src: 27, x: 45.5, y: 44 },
  { bubble: 35, bubbleSide: "left", height: 60, id: "greeter", src: 8, x: 70, y: 41 },
  { bubble: 34, bubbleSide: "right", height: 58, id: "teacher", src: 21, x: 32, y: 43 },
  { height: 58, id: "sitter", kind: "idle", src: 30, x: 55, y: 62 },
  { height: 56, id: "scooter", kind: "patrol", range: 150, src: 26, x: 55, y: 38 },
  { height: 54, id: "walker", kind: "patrol", range: 110, src: 18, x: 52, y: 72 },
  { height: 56, id: "patrol-teacher", kind: "patrol", range: 90, src: 17, x: 40, y: 47 }
];

const MATH_ROOM_BG = `${CAMPUS_ROOT}/math-room/interior-empty.png`;
const MATH_ROOM_SHADOW_SM = `${CAMPUS_ROOT}/math-room/shadows/shadow_character_sm.png`;
const MATH_ROOM_SHADOW_MD = `${CAMPUS_ROOT}/math-room/shadows/shadow_character_md.png`;
const MATH_ROOM_PROP_SHADOW_MD = `${CAMPUS_ROOT}/math-room/shadows/shadow_prop_md.png`;
const MATH_ROOM_PROP_SHADOW_LG = `${CAMPUS_ROOT}/math-room/shadows/shadow_prop_lg.png`;
const mathRoomPropSrc = (name: string) => `${CAMPUS_ROOT}/math-room/props/${name}.png`;
const mathRoomNpcSrc = (role: string, facing: string, mode: string) =>
  `${CAMPUS_ROOT}/math-room/npcs/${role}/${role}_${facing}_${mode}.png`;

const MATH_ROOM_WALK_ZONES: WalkZone[] = [
  { x1: 16, x2: 84, y1: 50, y2: 91 },
  { x1: 23, x2: 77, y1: 41, y2: 70 },
  { x1: 57, x2: 80, y1: 35, y2: 58 },
  { x1: 36, x2: 44, y1: 78, y2: 92 },
  { x1: 60, x2: 68, y1: 78, y2: 92 }
];

type EditCoord = { x: number; y: number };

type InteriorProp = {
  desk?: boolean;
  height: number;
  id: string;
  name: string;
  shadow?: "lg" | "md";
  x: number;
  y: number;
};

const MATH_ROOM_PROPS: InteriorProp[] = [
  { id: "shelf", name: "prop_01_cube_display_shelf", x: 17.9, y: 66.8, height: 196, shadow: "lg" },
  { id: "blocks", name: "prop_09_cube_blocks_cluster", x: 67.1, y: 42, height: 86, shadow: "md" },
  { id: "abacus", name: "prop_02_wooden_abacus", x: 23.5, y: 71.8, height: 118, shadow: "md" },
  { id: "tangram", name: "prop_03_tangram_table", x: 35.1, y: 85.6, height: 100, shadow: "md" },
  { id: "yellow", name: "prop_04_pedestal_yellow_sphere", x: 41, y: 53, height: 72, shadow: "md" },
  { id: "red", name: "prop_05_pedestal_red_sphere", x: 48.3, y: 48.4, height: 74, shadow: "md" },
  { id: "cone", name: "prop_06_pedestal_gold_cone", x: 55.7, y: 62.6, height: 76, shadow: "md" },
  { id: "purple", name: "prop_07_pedestal_purple_icosahedron", x: 47.9, y: 59.8, height: 78, shadow: "md" },
  { id: "pink", name: "prop_08_pedestal_pink_polyhedron", x: 54.6, y: 54.4, height: 74, shadow: "md" },
  { id: "shelf-a", name: "prop_11_low_bookshelf", x: 84.7, y: 65.5, height: 92, shadow: "md" },
  { id: "shelf-b", name: "prop_11_low_bookshelf", x: 77.8, y: 59.9, height: 96, shadow: "md" },
  { id: "desk-r1", name: "prop_10_study_desk_stool", x: 76.6, y: 78, height: 92, shadow: "md", desk: true },
  { id: "desk-r2", name: "prop_10_study_desk_stool", x: 70.9, y: 71.9, height: 94, shadow: "md", desk: true },
  { id: "desk-r3", name: "prop_10_study_desk_stool", x: 63.1, y: 79.5, height: 96, shadow: "md", desk: true },
  { id: "desk-r4", name: "prop_10_study_desk_stool", x: 67.5, y: 86.5, height: 96, shadow: "md", desk: true },
  { id: "blocks-loft", name: "prop_09_cube_blocks_cluster", x: 58.5, y: 35.8, height: 70, shadow: "md" },
  { id: "plant-a", name: "prop_12_potted_plant", x: 8.2, y: 70.5, height: 96, shadow: "md" },
  { id: "plant-b", name: "prop_12_potted_plant", x: 93.9, y: 68.3, height: 90, shadow: "md" },
  { id: "plant-c", name: "prop_12_potted_plant", x: 57.2, y: 28.8, height: 96, shadow: "md" },
  { id: "plant-d", name: "prop_12_potted_plant", x: 70, y: 90, height: 96, shadow: "md" }
];

type InteriorNpcSpec = {
  facing: "back_left" | "back_right" | "front_left" | "front_right";
  height: number;
  id: string;
  kind: "idle" | "patrol";
  mode: "idle" | "walk";
  range?: number;
  role: "boy_student" | "girl_student" | "math_teacher";
  x: number;
  y: number;
};

const MATH_ROOM_NPCS: InteriorNpcSpec[] = [
  { id: "teacher-board", role: "math_teacher", facing: "front_right", mode: "idle", kind: "idle", x: 15.9, y: 75.1, height: 150 },
  { id: "girl-board", role: "girl_student", facing: "front_left", mode: "idle", kind: "idle", x: 44.7, y: 50.3, height: 126 },
  { id: "boy-yellow", role: "boy_student", facing: "front_left", mode: "idle", kind: "idle", x: 89, y: 70.7, height: 120 },
  { id: "girl-red", role: "girl_student", facing: "front_left", mode: "idle", kind: "idle", x: 55.9, y: 46.9, height: 120 },
  { id: "boy-blocks", role: "boy_student", facing: "front_left", mode: "idle", kind: "idle", x: 26.4, y: 60.6, height: 118 },
  { id: "boy-cube", role: "boy_student", facing: "front_right", mode: "idle", kind: "idle", x: 46.4, y: 70, height: 110 },
  { id: "girl-cube", role: "girl_student", facing: "front_left", mode: "idle", kind: "idle", x: 22.5, y: 67, height: 110 },
  { id: "boy-abacus", role: "boy_student", facing: "front_left", mode: "idle", kind: "idle", x: 31, y: 66.5, height: 118 },
  { id: "girl-tangram", role: "girl_student", facing: "front_right", mode: "idle", kind: "idle", x: 42, y: 67, height: 116 },
  { id: "boy-walk", role: "boy_student", facing: "front_left", mode: "walk", kind: "patrol", x: 35, y: 58.3, height: 118, range: 26 },
  { id: "teacher-walk", role: "math_teacher", facing: "front_left", mode: "walk", kind: "patrol", x: 46.6, y: 46.6, height: 150, range: 34 },
  { id: "boy-desk-r1", role: "boy_student", facing: "back_left", mode: "idle", kind: "idle", x: 59.1, y: 58, height: 118 },
  { id: "boy-desk-r2", role: "boy_student", facing: "back_left", mode: "idle", kind: "idle", x: 29.3, y: 77.9, height: 118 },
  { id: "boy-desk-r3", role: "boy_student", facing: "back_left", mode: "idle", kind: "idle", x: 45.7, y: 73.4, height: 118 },
  { id: "girl-desk-r4", role: "girl_student", facing: "back_left", mode: "idle", kind: "idle", x: 70.1, y: 78.8, height: 118 }
];

const CHINESE_ROOM_BG = `${CAMPUS_ROOT}/chinese-room/interior-empty.png`;
const CHINESE_ROOM_SHADOW_SM = `${CAMPUS_ROOT}/chinese-room/shadows/shadow_character_sm.png`;
const CHINESE_ROOM_SHADOW_MD = `${CAMPUS_ROOT}/chinese-room/shadows/shadow_character_md.png`;
const CHINESE_ROOM_PROP_SHADOW_MD = `${CAMPUS_ROOT}/chinese-room/shadows/shadow_prop_md.png`;
const CHINESE_ROOM_PROP_SHADOW_LG = `${CAMPUS_ROOT}/chinese-room/shadows/shadow_prop_lg.png`;
const chineseRoomPropSrc = (name: string) => `${CAMPUS_ROOT}/chinese-room/props/${name}.png`;
const chineseRoomNpcSrc = (role: string, facing: string, mode: string) =>
  `${CAMPUS_ROOT}/chinese-room/npcs/${role}/${role}_${facing}_${mode}.png`;

const CHINESE_ROOM_WALK_ZONES: WalkZone[] = [
  { x1: 16, x2: 84, y1: 50, y2: 91 },
  { x1: 23, x2: 77, y1: 41, y2: 70 },
  { x1: 57, x2: 80, y1: 35, y2: 58 },
  { x1: 36, x2: 44, y1: 78, y2: 92 },
  { x1: 60, x2: 68, y1: 78, y2: 92 }
];

const CHINESE_ROOM_PROPS: InteriorProp[] = [
  { id: "bamboo-a", name: "prop_08_bamboo_planter", x: 7.3, y: 69.6, height: 108, shadow: "md" },
  { id: "shelf-a", name: "prop_05_carved_wooden_bookshelf", x: 64.1, y: 68.7, height: 116, shadow: "lg" },
  { id: "brush", name: "prop_01_calligraphy_brush_rack", x: 12.2, y: 70.3, height: 108, shadow: "md" },
  { id: "desk-a", name: "prop_02_calligraphy_desk_stool", x: 80, y: 76.9, height: 92, shadow: "md", desk: true },
  { id: "screen-left", name: "prop_09_landscape_folding_screen", x: 42.2, y: 67.6, height: 116, shadow: "lg" },
  { id: "guqin", name: "prop_04_guqin_zither_table", x: 51.3, y: 52.1, height: 78, shadow: "md" },
  { id: "screen-right", name: "prop_09_landscape_folding_screen", x: 47.7, y: 72.8, height: 114, shadow: "lg" },
  { id: "tea-upper1", name: "prop_06_round_tea_table_stools", x: 60.3, y: 34.5, height: 84, shadow: "md" },
  { id: "tea-upper2", name: "prop_06_round_tea_table_stools", x: 67.8, y: 40.5, height: 84, shadow: "md" },
  { id: "vase", name: "prop_07_porcelain_vase_stand", x: 93, y: 68.7, height: 100, shadow: "md" },
  { id: "bamboo-b", name: "prop_08_bamboo_planter", x: 25.2, y: 56.1, height: 104, shadow: "md" },
  { id: "shelf-b", name: "prop_05_carved_wooden_bookshelf", x: 68.3, y: 65.6, height: 116, shadow: "md" },
  { id: "desk-r1", name: "prop_02_calligraphy_desk_stool", x: 73.7, y: 69.5, height: 92, shadow: "md", desk: true },
  { id: "desk-r2", name: "prop_02_calligraphy_desk_stool", x: 63.3, y: 77.9, height: 96, shadow: "md", desk: true },
  { id: "desk-r3", name: "prop_02_calligraphy_desk_stool", x: 69.4, y: 86.2, height: 94, shadow: "md", desk: true }
];

const CHINESE_ROOM_NPCS: InteriorNpcSpec[] = [
  { id: "teacher-board", role: "math_teacher", facing: "front_right", mode: "idle", kind: "idle", x: 36.5, y: 55.8, height: 150 },
  { id: "girl-board", role: "girl_student", facing: "front_left", mode: "idle", kind: "idle", x: 45.6, y: 53.5, height: 126 },
  { id: "boy-desk-r1", role: "boy_student", facing: "back_left", mode: "idle", kind: "idle", x: 75.5, y: 58.5, height: 120 },
  { id: "boy-desk-r2", role: "boy_student", facing: "back_left", mode: "idle", kind: "idle", x: 72, y: 71.5, height: 120 },
  { id: "girl-desk-r3", role: "girl_student", facing: "back_left", mode: "idle", kind: "idle", x: 43.5, y: 61.7, height: 118 }
];

const EMOTES: Array<{ emote: Emote; labelEn: string; labelZh: string }> = [
  { emote: "greet", labelEn: "Wave", labelZh: "挥手" },
  { emote: "talk", labelEn: "Talk", labelZh: "聊天" },
  { emote: "read", labelEn: "Read", labelZh: "看书" },
  { emote: "sit", labelEn: "Sit", labelZh: "坐下" }
];

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function nearestWalkable(point: WalkerPoint, zones: WalkZone[]) {
  if (zones.some((zone) => point.x >= zone.x1 && point.x <= zone.x2 && point.y >= zone.y1 && point.y <= zone.y2)) {
    return point;
  }

  let best = point;
  let bestDistance = Number.POSITIVE_INFINITY;

  zones.forEach((zone) => {
    const x = clamp(point.x, zone.x1, zone.x2);
    const y = clamp(point.y, zone.y1, zone.y2);
    const distance = (point.x - x) ** 2 + (point.y - y) ** 2;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = { x, y };
    }
  });

  return best;
}

function facingFor(dx: number, dy: number, fallback: Facing): Facing {
  const horizontal = Math.abs(dx) < 0.01 ? (fallback === "nw" || fallback === "sw" ? -1 : 1) : Math.sign(dx);
  const vertical = Math.abs(dy) < 0.01 ? (fallback === "nw" || fallback === "ne" ? -1 : 1) : Math.sign(dy);
  if (vertical < 0) return horizontal < 0 ? "nw" : "ne";
  return horizontal < 0 ? "sw" : "se";
}

function sceneDistance(a: WalkerPoint, b: WalkerPoint) {
  return Math.hypot((a.x - b.x) * 13.44, (a.y - b.y) * 7.56);
}

function initials(value: string) {
  return value
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function missionDateLabel(mission: WorldMission, language: WorldLanguage) {
  if (mission.scheduledTime) {
    return mission.scheduledTime;
  }

  if (mission.timeLimitMinutes) {
    return language === "zh" ? `${mission.timeLimitMinutes} 分钟` : `${mission.timeLimitMinutes} min`;
  }

  return language === "zh" ? "任意时间" : "Any time";
}

function missionStatusLabel(status: WorldMission["status"], language: WorldLanguage) {
  const labels: Record<WorldMission["status"], [string, string]> = {
    cancelled: ["已取消", "Cancelled"],
    done: ["已完成", "Done"],
    expired: ["已过期", "Expired"],
    in_progress: ["进行中", "In progress"],
    todo: ["未完成", "To do"]
  };
  return language === "zh" ? labels[status][0] : labels[status][1];
}

function subjectForMission(mission: WorldMission) {
  const raw = `${mission.category ?? ""} ${mission.source ?? ""}`.toLowerCase();
  const match = SUBJECTS.find((subject) => subject.matches.some((token) => raw.includes(token)));
  return match?.subject ?? null;
}

function avatarText(child: WorldChild) {
  return child.avatarUri ? null : initials(child.name) || "?";
}

function useWalker(
  initial: WalkerPoint,
  options: { onMoveStart?: () => void; speed?: number; zones?: WalkZone[] } = {}
) {
  const { onMoveStart, speed = 24, zones } = options;
  const [pos, setPos] = useState<WalkerPoint>(initial);
  const [facing, setFacing] = useState<Facing>("se");
  const [walking, setWalking] = useState(false);
  const posRef = useRef(initial);
  const facingRef = useRef<Facing>("se");
  const pressed = useRef(new Set<string>());
  const target = useRef<WalkerPoint | null>(null);
  const moveStartRef = useRef(onMoveStart);

  useEffect(() => {
    moveStartRef.current = onMoveStart;
  }, [onMoveStart]);

  const commitFacing = useCallback((next: Facing) => {
    if (facingRef.current === next) return;
    facingRef.current = next;
    setFacing(next);
  }, []);

  const applyPos = useCallback((next: WalkerPoint) => {
    const clamped = zones ? nearestWalkable(next, zones) : { x: clamp(next.x, 5, 95), y: clamp(next.y, 10, 93) };
    posRef.current = clamped;
    setPos(clamped);
    return clamped;
  }, [zones]);

  useEffect(() => {
    if (!zones) return;
    applyPos(posRef.current);
  }, [applyPos, zones]);

  useEffect(() => {
    const normalize = (key: string) => {
      const value = key.toLowerCase();
      if (value === "arrowleft" || value === "a") return "left";
      if (value === "arrowright" || value === "d") return "right";
      if (value === "arrowup" || value === "w") return "up";
      if (value === "arrowdown" || value === "s") return "down";
      return null;
    };

    const onKeyDown = (event: KeyboardEvent) => {
      const element = event.target as HTMLElement | null;
      if (element && ["INPUT", "TEXTAREA", "SELECT"].includes(element.tagName)) return;
      const direction = normalize(event.key);
      if (!direction) return;
      event.preventDefault();
      if (!pressed.current.size) moveStartRef.current?.();
      pressed.current.add(direction);
    };

    const onKeyUp = (event: KeyboardEvent) => {
      const direction = normalize(event.key);
      if (direction) pressed.current.delete(direction);
    };

    const clear = () => pressed.current.clear();

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", clear);

    let frame = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const delta = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      const amount = speed * delta;
      const keys = pressed.current;
      let dx = 0;
      let dy = 0;
      if (keys.has("left")) dx -= 1;
      if (keys.has("right")) dx += 1;
      if (keys.has("up")) dy -= 1;
      if (keys.has("down")) dy += 1;

      if (dx || dy) {
        target.current = null;
        const length = Math.hypot(dx, dy) || 1;
        applyPos({
          x: posRef.current.x + (dx / length) * amount,
          y: posRef.current.y + (dy / length) * amount
        });
        commitFacing(facingFor(dx, dy, facingRef.current));
        setWalking(true);
      } else {
        const goal = target.current;
        if (!goal) {
          setWalking(false);
        } else {
          const current = posRef.current;
          const goalDx = goal.x - current.x;
          const goalDy = goal.y - current.y;
          const distance = Math.hypot(goalDx, goalDy);
          if (distance <= amount) {
            applyPos(goal);
            target.current = null;
            setWalking(false);
          } else {
            applyPos({
              x: current.x + (goalDx / distance) * amount,
              y: current.y + (goalDy / distance) * amount
            });
            commitFacing(facingFor(goalDx, goalDy, facingRef.current));
            setWalking(true);
          }
        }
      }

      frame = window.requestAnimationFrame(tick);
    };

    frame = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", clear);
      window.cancelAnimationFrame(frame);
    };
  }, [applyPos, commitFacing, speed]);

  const moveTo = useCallback((x: number, y: number) => {
    const goal = zones ? nearestWalkable({ x, y }, zones) : { x: clamp(x, 5, 95), y: clamp(y, 10, 93) };
    const current = posRef.current;
    const dx = goal.x - current.x;
    const dy = goal.y - current.y;
    commitFacing(facingFor(dx, dy, facingRef.current));
    moveStartRef.current?.();
    if (Math.hypot(dx, dy) < 0.2) {
      target.current = null;
      setWalking(false);
      return;
    }
    target.current = goal;
    setWalking(true);
  }, [commitFacing, zones]);

  return { facing, moveTo, pos, walking };
}

export function KoalaWorld({
  activeChild,
  children,
  familyName,
  language,
  missions,
  onLanguage,
  onLogout,
  onModeChange,
  onCompleteMission,
  onLaunchMission,
  totalEnergy
}: {
  activeChild: WorldChild;
  children: WorldChild[];
  familyName?: string;
  language: WorldLanguage;
  missions: WorldMission[];
  onLanguage: (language: WorldLanguage) => void;
  onLogout: () => void;
  onModeChange: (mode: "child" | "parent") => void;
  onCompleteMission?: (missionId: string, note?: string) => void | Promise<void>;
  onLaunchMission?: (missionId: string) => void | Promise<void>;
  totalEnergy: number;
}) {
  const [room, setRoom] = useState<SubjectId | null>(null);
  const [sitting, setSitting] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [tasksOpen, setTasksOpen] = useState(false);
  const [tasksMissionId, setTasksMissionId] = useState<string | null>(null);
  const [mathScale, setMathScale] = useState(1);
  const [emote, setEmote] = useState<Emote | null>(null);
  const [pendingEmote, setPendingEmote] = useState<Emote | null>(null);
  const [socialNotice, setSocialNotice] = useState<{ text: string; title: string } | null>(null);
  const presenceKey = `koala-world-presence:${familyName ?? "family"}`;
  const [presenceMap, setPresenceMap] = useState<Record<string, PresenceEntry>>({});
  const [presenceLoaded, setPresenceLoaded] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editCoords, setEditCoords] = useState<Record<string, EditCoord>>({});
  const [editOutput, setEditOutput] = useState("");
  const [editCopied, setEditCopied] = useState(false);
  const editDragRef = useRef<{ key: string; offsetX: number; offsetY: number; rect: DOMRect } | null>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const pointerStartRef = useRef<{ dragging: boolean; id: number; scrollLeft: number; scrollTop: number; type: string; x: number; y: number } | null>(null);
  const panningRef = useRef(false);
  const worldWalker = useWalker(
    { x: 51, y: 58 },
    { onMoveStart: () => setEmote(null), speed: 23, zones: WALK_ZONES }
  );
  const roomWalker = useWalker(
    { x: 50, y: 76 },
    {
      onMoveStart: () => setSitting(false),
      speed: 34,
      zones: room === "math" ? MATH_ROOM_WALK_ZONES : room === "chinese" ? CHINESE_ROOM_WALK_ZONES : undefined
    }
  );
  const isChinese = language === "zh";

  useEffect(() => {
    const updateScale = () => {
      setMathScale(Math.max(window.innerWidth / 1344, window.innerHeight / 756));
    };
    updateScale();
    window.addEventListener("resize", updateScale);
    return () => window.removeEventListener("resize", updateScale);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (new URLSearchParams(window.location.search).get("edit") === "1") {
      setEditMode(true);
    }
  }, []);

  useEffect(() => {
    if (!worldWalker.walking && pendingEmote) {
      setEmote(pendingEmote);
      setPendingEmote(null);
    }
  }, [pendingEmote, worldWalker.walking]);

  useEffect(() => {
    if (!socialNotice) return;
    const timer = window.setTimeout(() => setSocialNotice(null), 3600);
    return () => window.clearTimeout(timer);
  }, [socialNotice]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(presenceKey);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, PresenceEntry>;
        setPresenceMap(parsed);
      }
    } catch {
      // Ignore malformed or unavailable storage.
    }
    setPresenceLoaded(true);
  }, [presenceKey]);

  useEffect(() => {
    if (typeof window === "undefined" || !presenceLoaded) return;
    try {
      window.localStorage.setItem(presenceKey, JSON.stringify(presenceMap));
    } catch {
      // Storage can be unavailable in private browsing.
    }
  }, [presenceKey, presenceLoaded, presenceMap]);

  const presence = useMemo(() => {
    const map: Record<SubjectId, WorldChild[]> = { chinese: [], english: [], math: [], science: [] };
    children.forEach((child) => {
      const entry = presenceMap[child.id];
      if (entry) map[entry.subject].push(child);
    });
    if (room && !map[room].some((child) => child.id === activeChild.id)) {
      map[room] = [activeChild, ...map[room]];
    }
    return map;
  }, [activeChild, children, presenceMap, room]);

  const subjectMissions = room ? missions.filter((mission) => subjectForMission(mission) === room) : [];
  const doneCount = missions.filter((mission) => mission.status === "done").length;
  const activeSubject = room ? SUBJECT_BY_ID[room] : null;
  const nearbyEntrance = room ? null : ENTRANCES.find((entrance) => sceneDistance(worldWalker.pos, entrance) < 62);

  const enterRoom = (subject: SubjectId) => {
    setRoom(subject);
    setPresenceMap((previous) => ({
      ...previous,
      [activeChild.id]: { subject, status: "learning", at: Date.now() }
    }));
    setSitting(false);
    setScheduleOpen(false);
    setMenuOpen(false);
    setEmote(null);
    setPendingEmote(null);
    setSocialNotice(null);
    roomWalker.moveTo(50, 76);
  };

  const leaveRoom = () => {
    setRoom(null);
    setSitting(false);
    setScheduleOpen(false);
    setMenuOpen(false);
    setEmote(null);
    setPendingEmote(null);
    setSocialNotice(null);
  };

  const handleStageClick = (event: React.PointerEvent<HTMLElement>, walker: ReturnType<typeof useWalker>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    walker.moveTo(x, y);
    if (walker === roomWalker) setSitting(false);
  };

  const sitOnChair = (chair: WalkerPoint) => {
    roomWalker.moveTo(chair.x, chair.y);
    setSitting(true);
    setMenuOpen(true);
  };

  const sitAtDesk = (prop: InteriorProp) => {
    roomWalker.moveTo(Math.min(prop.x + 3, 92), Math.min(prop.y + 2, 92));
    setSitting(true);
    setMenuOpen(true);
  };

  const openAcademyFeature = (path: string) => {
    const url = new URL(path, ACADEMY_ORIGIN);
    url.searchParams.set("focus", "1");
    url.searchParams.set("returnTo", window.location.href);
    if (activeSubject) {
      const academySubject = activeSubject.subject === "english" ? "reading" : activeSubject.subject;
      url.searchParams.set("subject", academySubject);
      if (path === "/practice/daily") {
        url.searchParams.set("autostart", "1");
      }
    }
    window.open(url.toString(), "_blank");
  };

  const visitSocial = (point: SocialPoint) => {
    setSocialNotice({
      text: isChinese ? point.textZh : point.textEn,
      title: isChinese ? point.labelZh : point.labelEn
    });
    if (!point.emote) return;
    worldWalker.moveTo(point.x, Math.min(point.y + 2, 88));
    setPendingEmote(point.emote);
  };

  const activateEmote = (next: Emote) => {
    setPendingEmote(null);
    setEmote((current) => (current === next ? null : next));
  };

  const openTaskPanel = (missionId: string | null = null) => {
    setScheduleOpen(false);
    setMenuOpen(false);
    setTasksMissionId(missionId);
    setTasksOpen(true);
  };

  const beginMapPointer = (event: React.PointerEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    if (target.closest("button")) return;
    const viewport = viewportRef.current;
    pointerStartRef.current = {
      dragging: false,
      id: event.pointerId,
      scrollLeft: viewport?.scrollLeft ?? 0,
      scrollTop: viewport?.scrollTop ?? 0,
      type: event.pointerType,
      x: event.clientX,
      y: event.clientY
    };
    panningRef.current = false;
    if (event.pointerType === "mouse") {
      event.currentTarget.setPointerCapture(event.pointerId);
    }
  };

  const moveMapPointer = (event: React.PointerEvent<HTMLDivElement>) => {
    const start = pointerStartRef.current;
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (!start.dragging && Math.hypot(dx, dy) > 7) {
      start.dragging = true;
      panningRef.current = true;
    }
    if (!start.dragging || event.pointerType !== "mouse") return;
    const viewport = viewportRef.current;
    if (!viewport) return;
    viewport.scrollLeft = start.scrollLeft - dx;
    viewport.scrollTop = start.scrollTop - dy;
    event.preventDefault();
  };

  const endMapPointer = (event: React.PointerEvent<HTMLDivElement>) => {
    const start = pointerStartRef.current;
    if (!start || start.id !== event.pointerId) return;
    pointerStartRef.current = null;
    panningRef.current = false;
    if (start.dragging) return;
    handleStageClick(event, worldWalker);
  };

  const cancelMapPointer = () => {
    pointerStartRef.current = null;
    panningRef.current = false;
  };

  const handleViewportScroll = () => {
    const start = pointerStartRef.current;
    if (!start || start.type !== "touch") return;
    start.dragging = true;
    panningRef.current = true;
  };

  useEffect(() => {
    if (room) return;
    const viewport = viewportRef.current;
    const map = viewport?.querySelector<HTMLElement>(".kw-worldMap");
    if (!viewport || !map) return;
    const frame = window.requestAnimationFrame(() => {
      const x = (worldWalker.pos.x / 100) * map.clientWidth;
      const y = (worldWalker.pos.y / 100) * map.clientHeight;
      viewport.scrollLeft = x - viewport.clientWidth / 2;
      viewport.scrollTop = y - viewport.clientHeight / 2;
    });
    return () => window.cancelAnimationFrame(frame);
  }, [room]);

  useEffect(() => {
    if (room || panningRef.current) return;
    const viewport = viewportRef.current;
    const map = viewport?.querySelector<HTMLElement>(".kw-worldMap");
    if (!viewport || !map) return;
    const x = (worldWalker.pos.x / 100) * map.clientWidth;
    const y = (worldWalker.pos.y / 100) * map.clientHeight;
    const marginX = viewport.clientWidth * 0.28;
    const marginY = viewport.clientHeight * 0.28;
    let left = viewport.scrollLeft;
    let top = viewport.scrollTop;
    if (x < left + marginX) left = x - marginX;
    else if (x > left + viewport.clientWidth - marginX) left = x - viewport.clientWidth + marginX;
    if (y < top + marginY) top = y - marginY;
    else if (y > top + viewport.clientHeight - marginY) top = y - viewport.clientHeight + marginY;
    if (left !== viewport.scrollLeft || top !== viewport.scrollTop) {
      viewport.scrollTo({ left, top, behavior: "auto" });
    }
  }, [room, worldWalker.pos.x, worldWalker.pos.y]);

  const scheduleBoardButton = (
    <button
      className={`kw-board ${room === "math" ? "kw-mathBoard" : room === "chinese" ? "kw-chineseBoard" : ""}`}
      type="button"
      onClick={() => setScheduleOpen(true)}
      onPointerDown={(event) => event.stopPropagation()}
    >
      <span className="kw-boardKicker">{isChinese ? "今日安排" : "TODAY"}</span>
      <strong>{isChinese ? "日程看板" : "Schedule board"}</strong>
      <span className="kw-boardCount">{missions.length}</span>
      <span className="kw-boardDot" aria-hidden />
    </button>
  );

  const roomPlayerView = (
    <Player child={activeChild} facing={roomWalker.facing} pos={roomWalker.pos} sitting={sitting} walking={roomWalker.walking} />
  );

  const interiorRoom = room === "math" || room === "chinese";
  const interiorProps = useMemo(() => {
    const base = room === "chinese" ? CHINESE_ROOM_PROPS : MATH_ROOM_PROPS;
    return base.map((prop) => {
      const coord = editCoords[`${room}:prop:${prop.id}`];
      return coord ? { ...prop, x: coord.x, y: coord.y } : prop;
    });
  }, [editCoords, room]);
  const interiorNpcs = useMemo(() => {
    const base = room === "chinese" ? CHINESE_ROOM_NPCS : MATH_ROOM_NPCS;
    return base.map((npc) => {
      const coord = editCoords[`${room}:npc:${npc.id}`];
      return coord ? { ...npc, x: coord.x, y: coord.y } : npc;
    });
  }, [editCoords, room]);
  const interiorBg = room === "chinese" ? CHINESE_ROOM_BG : MATH_ROOM_BG;
  const interiorPropSrc = room === "chinese" ? chineseRoomPropSrc : mathRoomPropSrc;
  const interiorNpcSrc = room === "chinese" ? chineseRoomNpcSrc : mathRoomNpcSrc;
  const interiorPropShadowMd = room === "chinese" ? CHINESE_ROOM_PROP_SHADOW_MD : MATH_ROOM_PROP_SHADOW_MD;
  const interiorPropShadowLg = room === "chinese" ? CHINESE_ROOM_PROP_SHADOW_LG : MATH_ROOM_PROP_SHADOW_LG;
  const interiorShadowSm = room === "chinese" ? CHINESE_ROOM_SHADOW_SM : MATH_ROOM_SHADOW_SM;
  const interiorShadowMd = room === "chinese" ? CHINESE_ROOM_SHADOW_MD : MATH_ROOM_SHADOW_MD;

  const beginEditDrag = useCallback((event: ReactPointerEvent, key: string) => {
    if (!editMode) return;
    event.preventDefault();
    event.stopPropagation();
    const item = event.currentTarget as HTMLElement;
    const scene = item.closest<HTMLElement>(".kw-mathScene");
    if (!scene) return;
    const rect = scene.getBoundingClientRect();
    const itemRect = item.getBoundingClientRect();
    editDragRef.current = {
      key,
      rect,
      offsetX: event.clientX - (itemRect.left + itemRect.width / 2),
      offsetY: event.clientY - itemRect.bottom
    };
    const move = (moveEvent: PointerEvent) => {
      const drag = editDragRef.current;
      if (!drag) return;
      const x = clamp(((moveEvent.clientX - drag.offsetX - drag.rect.left) / drag.rect.width) * 100, 0, 100);
      const y = clamp(((moveEvent.clientY - drag.offsetY - drag.rect.top) / drag.rect.height) * 100, 0, 100);
      setEditCoords((prev) => ({
        ...prev,
        [drag.key]: { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 }
      }));
    };
    const end = () => {
      editDragRef.current = null;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  }, [editMode]);

  const buildEditOutput = useCallback(() => {
    if (!interiorRoom) return "";
    const propBase = room === "chinese" ? CHINESE_ROOM_PROPS : MATH_ROOM_PROPS;
    const npcBase = room === "chinese" ? CHINESE_ROOM_NPCS : MATH_ROOM_NPCS;
    const propLines = propBase.map((prop) => {
      const coord = editCoords[`${room}:prop:${prop.id}`] ?? { x: prop.x, y: prop.y };
      const fields = [
        `id: "${prop.id}"`,
        `name: "${prop.name}"`,
        `x: ${coord.x}`,
        `y: ${coord.y}`,
        `height: ${prop.height}`
      ];
      if (prop.shadow) fields.push(`shadow: "${prop.shadow}"`);
      if (prop.desk) fields.push("desk: true");
      return `  { ${fields.join(", ")} },`;
    });
    const npcLines = npcBase.map((npc) => {
      const coord = editCoords[`${room}:npc:${npc.id}`] ?? { x: npc.x, y: npc.y };
      const fields = [
        `id: "${npc.id}"`,
        `role: "${npc.role}"`,
        `facing: "${npc.facing}"`,
        `mode: "${npc.mode}"`,
        `kind: "${npc.kind}"`,
        `x: ${coord.x}`,
        `y: ${coord.y}`,
        `height: ${npc.height}`
      ];
      if (typeof npc.range === "number") fields.push(`range: ${npc.range}`);
      return `  { ${fields.join(", ")} },`;
    });
    const prefix = room === "chinese" ? "CHINESE_ROOM" : "MATH_ROOM";
    return `const ${prefix}_PROPS: InteriorProp[] = [\n${propLines.join("\n")}\n];\n\nconst ${prefix}_NPCS: InteriorNpcSpec[] = [\n${npcLines.join("\n")}\n];`;
  }, [editCoords, interiorRoom, room]);

  const saveEditCoords = useCallback(async () => {
    const code = buildEditOutput();
    setEditOutput(code);
    try {
      await navigator.clipboard.writeText(code);
      setEditCopied(true);
      window.setTimeout(() => setEditCopied(false), 1800);
    } catch {
      setEditCopied(false);
    }
  }, [buildEditOutput]);

  const downloadEditCoords = useCallback(() => {
    const code = editOutput || buildEditOutput();
    if (!code) return;
    const blob = new Blob([code], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${room ?? "room"}-coords.txt`;
    link.click();
    URL.revokeObjectURL(url);
  }, [buildEditOutput, editOutput, room]);

  const resetEditCoords = useCallback(() => {
    setEditCoords((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((key) => {
        if (key.startsWith(`${room}:`)) delete next[key];
      });
      return next;
    });
    setEditOutput("");
  }, [room]);


  if (room && activeSubject) {
    return (
      <main className="kw-shell kw-roomShell">
        <WorldHeader
          activeChild={activeChild}
          doneCount={doneCount}
          familyName={familyName}
          isChinese={isChinese}
          language={language}
          missionCount={missions.length}
          onLanguage={onLanguage}
          onLogout={onLogout}
          onModeChange={onModeChange}
          onOpenTasks={() => openTaskPanel(null)}
          onRoomBack={leaveRoom}
          roomLabel={isChinese ? activeSubject.nameZh : activeSubject.nameEn}
          totalEnergy={totalEnergy}
        />

        <section
          className={`kw-roomStage ${room === "math" ? "kw-mathRoom" : room === "chinese" ? "kw-chineseRoom" : ""}`}
          onPointerDown={interiorRoom ? undefined : (event) => {
            const target = event.target as HTMLElement;
            if (target.closest("button")) return;
            handleStageClick(event, roomWalker);
          }}
        >
          {interiorRoom ? (
            <div
              className="kw-mathScene"
              onPointerDown={(event) => {
                if (editMode) return;
                const target = event.target as HTMLElement;
                if (target.closest("button")) return;
                handleStageClick(event, roomWalker);
              }}
              style={{ "--math-scale": mathScale } as CSSProperties}
            >
              <img alt="" className="kw-mathBackdrop" draggable={false} src={interiorBg} />
              {interiorProps.map((prop) => (
                <InteriorPropView
                  deskLabel={isChinese ? "使用这张书桌" : "Use this desk"}
                  editKey={`${room}:prop:${prop.id}`}
                  editing={editMode}
                  key={prop.id}
                  onDesk={() => sitAtDesk(prop)}
                  onEditPointerDown={beginEditDrag}
                  prop={prop}
                  propSrc={interiorPropSrc}
                  shadowLg={interiorPropShadowLg}
                  shadowMd={interiorPropShadowMd}
                />
              ))}
              {interiorNpcs.map((npc) => (
                <InteriorNpcView
                  editKey={`${room}:npc:${npc.id}`}
                  editing={editMode}
                  key={npc.id}
                  npc={npc}
                  npcSrc={interiorNpcSrc}
                  onEditPointerDown={beginEditDrag}
                  shadowMd={interiorShadowMd}
                  shadowSm={interiorShadowSm}
                />
              ))}
              {scheduleBoardButton}
              {roomPlayerView}
            </div>
          ) : (
            <>
              <div className="kw-roomCeiling" aria-hidden />
              <div className="kw-roomWall" aria-hidden>
                <div className="kw-roomWindow"><i /><i /><i /><i /></div>
                <div className="kw-roomPoster">{activeSubject.letter}</div>
              </div>
              <div className="kw-roomSunbeam" aria-hidden />
              <div className="kw-roomFloor" aria-hidden>
                <div className="kw-roomRug" />
              </div>
              <div className="kw-roomMotes" aria-hidden>
                {ROOM_MOTES.map((mote, index) => (
                  <span
                    key={index}
                    style={{ left: `${mote.left}%`, top: `${mote.top}%`, animationDelay: `${mote.delay}s` } as CSSProperties}
                  />
                ))}
              </div>
              {scheduleBoardButton}
              <div className="kw-roomDesks" aria-label={isChinese ? "可交互桌椅" : "Interactive desks"}>
            {[
              { x: 32, y: 66 },
              { x: 56, y: 69 },
              { x: 44, y: 84 }
            ].map((desk, index) => (
              <button
                key={desk.x}
                className="kw-desk"
                style={{ left: `${desk.x}%`, top: `${desk.y}%`, zIndex: 40 + desk.y } as CSSProperties}
                type="button"
                onPointerDown={(event) => event.stopPropagation()}
                onClick={() => setMenuOpen(true)}
              >
                <span className="kw-deskTop" />
                <span className="kw-deskLegs" />
                <span className="kw-deskItem">{["A", "B", "C"][index]}</span>
              </button>
            ))}
            {CHAIRS.map((chair) => (
              <button
                key={chair.x}
                className="kw-chair"
                style={{ left: `${chair.x}%`, top: `${chair.y + 5}%`, zIndex: 30 + chair.y } as CSSProperties}
                type="button"
                onPointerDown={(event) => event.stopPropagation()}
                onClick={() => sitOnChair(chair)}
              >
                <span />
              </button>
            ))}
          </div>
          {roomPlayerView}
            </>
          )}

          <div className="kw-roomMembers">
            {presence[room].map((child) => (
              <span key={child.id} className="kw-memberChip">
                <Avatar child={child} size="small" />
                {child.name}
              </span>
            ))}
          </div>

          <div className="kw-roomActions">
            <button className="kw-ghostButton" type="button" onClick={() => setScheduleOpen(true)}>
              {isChinese ? "打开日程看板" : "Open schedule"}
            </button>
            <button className="kw-primaryButton" type="button" onClick={() => setMenuOpen(true)}>
              {isChinese ? "点击桌子交互" : "Use a desk"}
            </button>
            {sitting ? (
              <button className="kw-ghostButton" type="button" onClick={() => setSitting(false)}>
                {isChinese ? "站起" : "Stand up"}
              </button>
            ) : null}
          </div>
        </section>

        {scheduleOpen ? (
          <ScheduleDialog
            isChinese={isChinese}
            missions={missions}
            onClose={() => setScheduleOpen(false)}
            onLaunchMission={onLaunchMission}
            onOpenTask={(missionId) => {
              openTaskPanel(missionId);
            }}
          />
        ) : null}

        {menuOpen ? (
          <InteractionMenu
            isChinese={isChinese}
            missions={subjectMissions}
            onClose={() => setMenuOpen(false)}
            onLaunchMission={onLaunchMission}
            onOpenAcademy={openAcademyFeature}
            onOpenReading={() => {
              setMenuOpen(false);
              openAcademyFeature("/learn");
            }}
            onOpenTask={(missionId) => openTaskPanel(missionId)}
            onOpenTasks={() => openTaskPanel(null)}
            subject={activeSubject}
          />
        ) : null}

        {tasksOpen ? (
          <TasksOverlay
            activeChild={activeChild}
            doneCount={doneCount}
            initialMissionId={tasksMissionId}
            isChinese={isChinese}
            missions={missions}
            onClose={() => setTasksOpen(false)}
            onCompleteMission={onCompleteMission}
            onLaunchMission={onLaunchMission}
            onEnterRoom={(subject) => {
              setTasksOpen(false);
              enterRoom(subject);
            }}
            totalEnergy={totalEnergy}
          />
        ) : null}

        {editMode && interiorRoom ? (
          <div className="kw-editBar">
            <strong>{isChinese ? "布局编辑模式" : "Layout edit mode"}</strong>
            <p>
              {isChinese
                ? "拖动家具或人物调整位置，完成后点「保存坐标」。"
                : "Drag furniture or characters to reposition, then tap Save coords."}
            </p>
            <div className="kw-editActions">
              <button type="button" onClick={() => void saveEditCoords()}>
                {editCopied ? (isChinese ? "已复制" : "Copied") : isChinese ? "保存坐标" : "Save coords"}
              </button>
              <button type="button" onClick={downloadEditCoords}>
                {isChinese ? "下载" : "Download"}
              </button>
              <button type="button" onClick={resetEditCoords}>
                {isChinese ? "重置" : "Reset"}
              </button>
              <button type="button" onClick={() => setEditMode(false)}>
                {isChinese ? "退出" : "Exit"}
              </button>
            </div>
            {editOutput ? (
              <textarea
                className="kw-editOutput"
                readOnly
                value={editOutput}
                onFocus={(event) => event.currentTarget.select()}
              />
            ) : null}
          </div>
        ) : null}
      </main>
    );
  }

  return (
    <main className="kw-shell">
      <WorldHeader
        activeChild={activeChild}
        doneCount={doneCount}
        familyName={familyName}
        isChinese={isChinese}
        language={language}
        missionCount={missions.length}
        onLanguage={onLanguage}
        onLogout={onLogout}
        onModeChange={onModeChange}
        onOpenTasks={() => openTaskPanel(null)}
        totalEnergy={totalEnergy}
      />

      <section className="kw-worldStage">
        <div className="kw-worldViewport" onScroll={handleViewportScroll} ref={viewportRef}>
          <div
            className="kw-worldMap"
            onPointerCancel={cancelMapPointer}
            onPointerDown={beginMapPointer}
            onPointerMove={moveMapPointer}
            onPointerUp={endMapPointer}
          >
          <img alt="" className="kw-worldBackdrop" draggable={false} src={CAMPUS_MAP} />
          <div className="kw-worldTint" aria-hidden />

          <div className="kw-pollenField" aria-hidden>
            {POLLEN_SPOTS.map((mote, index) => (
              <span
                key={index}
                className="kw-pollen"
                style={{ left: `${mote.x}%`, top: `${mote.y}%`, animationDelay: `${mote.delay}s`, animationDuration: `${mote.duration}s`, scale: `${mote.scale}` } as CSSProperties}
              />
            ))}
          </div>

          {SUBJECTS.map((subject) => {
            const hotspot = BUILDING_HOTSPOTS[subject.subject];
            return (
              <button
                key={`hotspot-${subject.subject}`}
                aria-label={isChinese ? `进入${subject.nameZh}` : `Enter ${subject.nameEn}`}
                className="kw-buildingHotspot"
                style={{ height: `${hotspot.height}%`, left: `${hotspot.left}%`, top: `${hotspot.top}%`, width: `${hotspot.width}%` } as CSSProperties}
                type="button"
                onClick={() => enterRoom(subject.subject)}
                onPointerDown={(event) => event.stopPropagation()}
              >
                <span className="kw-hotspotGlow" aria-hidden />
                <span className="kw-hotspotLabel">{isChinese ? `进入${subject.nameZh}` : `Enter ${subject.nameEn}`}</span>
              </button>
            );
          })}

          {SUBJECTS.map((subject) => {
            const anchor = BUILDING_ANCHORS[subject.subject];
            const members = presence[subject.subject];
            if (!members.length) return null;
            return (
              <div
                key={`badges-${subject.subject}`}
                className="kw-buildingBadgeStack"
                style={{ left: `${anchor.x}%`, top: `${anchor.y}%`, zIndex: 220 } as CSSProperties}
              >
                <div className="kw-buildingBadgeAvatars">
                  {members.slice(0, 4).map((child) => (
                    <span className="kw-buildingBadgeMember" key={child.id}>
                      <span className="kw-avatarBadge">
                        <Avatar child={child} size="tiny" />
                        <span className="kw-avatarStatus" aria-hidden>
                          {PRESENCE_STATUS_ICON[presenceMap[child.id]?.status ?? "learning"]}
                        </span>
                      </span>
                      <span className="kw-buildingBadgeLabel">{child.name}</span>
                    </span>
                  ))}
                  {members.length > 4 ? (
                    <span className="kw-buildingBadgeMember">
                      <span className="kw-buildingMore">+{members.length - 4}</span>
                    </span>
                  ) : null}
                </div>
              </div>
            );
          })}

          {ENTRANCES.map((entrance) => {
            const subject = SUBJECT_BY_ID[entrance.subject];
            const near = nearbyEntrance?.subject === entrance.subject;
            return (
              <button
                key={entrance.subject}
                className={`kw-entry ${near ? "near" : ""}`}
                style={{ left: `${entrance.x}%`, top: `${entrance.y}%`, zIndex: 130 } as CSSProperties}
                type="button"
                onClick={() => enterRoom(entrance.subject)}
                onPointerDown={(event) => event.stopPropagation()}
              >
                <span className="kw-entryBubble">
                  {isChinese ? `进入${subject.nameZh}` : `Enter ${subject.nameEn}`}
                </span>
              </button>
            );
          })}

          {SOCIAL_POINTS.map((point, index) => (
            <button
              key={point.id}
              className="kw-socialPoint"
              style={{ left: `${point.x}%`, top: `${point.y}%`, zIndex: 120, animationDelay: `${index * 0.25}s` } as CSSProperties}
              type="button"
              onClick={() => visitSocial(point)}
              onPointerDown={(event) => event.stopPropagation()}
            >
              <span className="kw-socialDot" aria-hidden />
              <span className="kw-socialLabel">{isChinese ? point.labelZh : point.labelEn}</span>
            </button>
          ))}

          {CAMPUS_NPCS.map((npc) => (
            <CampusNpcView key={npc.id} npc={npc} />
          ))}

          <Player
            child={activeChild}
            facing={worldWalker.facing}
            pos={worldWalker.pos}
            sitting={false}
            walking={worldWalker.walking}
            emote={emote}
          />
          </div>
        </div>

        {socialNotice ? (
          <div className="kw-socialNotice" role="status">
            <strong>{socialNotice.title}</strong>
            <span>{socialNotice.text}</span>
          </div>
        ) : null}

        <div className="kw-emoteBar" aria-label={isChinese ? "社交动作" : "Social actions"}>
          {EMOTES.map((item) => (
            <button
              key={item.emote}
              className={emote === item.emote ? "active" : ""}
              type="button"
              onClick={() => activateEmote(item.emote)}
            >
              {isChinese ? item.labelZh : item.labelEn}
            </button>
          ))}
          {emote === "sit" ? (
            <button type="button" onClick={() => setEmote(null)}>
              {isChinese ? "站起" : "Stand up"}
            </button>
          ) : null}
        </div>

        <div className="kw-hint">
          <span>{isChinese ? "拖动或滚动地图浏览，点击建筑进入教室" : "Drag or scroll to explore, tap a building to enter"}</span>
          <span>{isChinese ? "方向键或点击地面行走，试试社交动作" : "Arrow keys or tap the ground to walk, then try an emote"}</span>
        </div>
      </section>

      {tasksOpen ? (
        <TasksOverlay
          activeChild={activeChild}
          doneCount={doneCount}
          initialMissionId={tasksMissionId}
          isChinese={isChinese}
          missions={missions}
          onClose={() => setTasksOpen(false)}
          onCompleteMission={onCompleteMission}
          onLaunchMission={onLaunchMission}
          onEnterRoom={(subject) => {
            setTasksOpen(false);
            enterRoom(subject);
          }}
          totalEnergy={totalEnergy}
        />
      ) : null}
    </main>
  );
}

type TaskFilter = "all" | "done" | "todo";

function TasksOverlay({
  activeChild,
  doneCount,
  initialMissionId,
  isChinese,
  missions,
  onClose,
  onCompleteMission,
  onEnterRoom,
  onLaunchMission,
  totalEnergy
}: {
  activeChild: WorldChild;
  doneCount: number;
  initialMissionId: string | null;
  isChinese: boolean;
  missions: WorldMission[];
  onClose: () => void;
  onCompleteMission?: (missionId: string, note?: string) => void | Promise<void>;
  onEnterRoom: (subject: SubjectId) => void;
  onLaunchMission?: (missionId: string) => void | Promise<void>;
  totalEnergy: number;
}) {
  const initialSelectedId =
    (initialMissionId && missions.some((mission) => mission.id === initialMissionId) ? initialMissionId : null) ??
    missions.find((mission) => mission.status === "todo")?.id ??
    missions[0]?.id ??
    null;
  const [filter, setFilter] = useState<TaskFilter>(initialMissionId ? "all" : "todo");
  const [selectedId, setSelectedId] = useState<string | null>(initialSelectedId);
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [launching, setLaunching] = useState(false);

  const visibleMissions = missions.filter((mission) => {
    if (filter === "all") return true;
    if (filter === "done") return mission.status === "done";
    return mission.status === "todo" || mission.status === "in_progress";
  });
  const selectedMission = visibleMissions.find((mission) => mission.id === selectedId) ?? visibleMissions[0] ?? null;

  useEffect(() => {
    if (visibleMissions.length && !visibleMissions.some((mission) => mission.id === selectedId)) {
      setSelectedId(visibleMissions[0].id);
    }
  }, [selectedId, visibleMissions]);

  useEffect(() => {
    setNote("");
  }, [selectedId]);

  const selectedSubject = selectedMission ? subjectForMission(selectedMission) : null;
  const isAcademyTask = selectedMission?.source === "koala_academy";
  const canConfirm =
    Boolean(selectedMission) &&
    Boolean(onCompleteMission) &&
    !isAcademyTask &&
    selectedMission?.status !== "cancelled" &&
    selectedMission?.status !== "expired";
  const showNote = Boolean(selectedMission) && canConfirm;

  const handleComplete = async () => {
    if (!selectedMission || !onCompleteMission || submitting) return;
    setSubmitting(true);
    try {
      await onCompleteMission(selectedMission.id, note);
      setNote("");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLaunch = async () => {
    if (!selectedMission || !onLaunchMission || launching) return;
    setLaunching(true);
    try {
      await onLaunchMission(selectedMission.id);
    } finally {
      setLaunching(false);
    }
  };

  const filterLabels: Record<TaskFilter, [string, string]> = {
    all: ["全部", "All"],
    done: ["已完成", "Done"],
    todo: ["待完成", "To do"]
  };

  return (
    <div aria-modal="true" className="kw-tasksOverlay" role="dialog">
      <header className="kw-tasksHeader">
        <div className="kw-tasksIdentity">
          <Avatar child={activeChild} size="large" />
          <div>
            <span>{isChinese ? "任务清单" : "TASKS"}</span>
            <h2>{isChinese ? `${activeChild.name} 的今日任务` : `${activeChild.name}'s missions`}</h2>
            <p>
              {isChinese ? `已完成 ${doneCount}/${missions.length}` : `${doneCount}/${missions.length} done`}
              <span aria-hidden> · </span>
              {isChinese ? `能量 ${totalEnergy}` : `Energy ${totalEnergy}`}
            </p>
          </div>
        </div>
        <button aria-label={isChinese ? "关闭" : "Close"} className="kw-closeButton" type="button" onClick={onClose}>×</button>
      </header>

      <div className="kw-taskFilters" role="tablist">
        {(["todo", "done", "all"] as TaskFilter[]).map((item) => (
          <button
            aria-selected={filter === item}
            className={filter === item ? "active" : ""}
            key={item}
            role="tab"
            type="button"
            onClick={() => setFilter(item)}
          >
            {isChinese ? filterLabels[item][0] : filterLabels[item][1]}
          </button>
        ))}
      </div>

      <div className="kw-tasksBody">
        <div className="kw-tasksList">
          {visibleMissions.length ? (
            visibleMissions.map((mission) => {
              const subject = subjectForMission(mission);
              const subjectLabel = subject
                ? isChinese
                  ? SUBJECT_BY_ID[subject].nameZh
                  : SUBJECT_BY_ID[subject].nameEn
                : mission.category;
              return (
                <button
                  className={`kw-taskCard ${selectedMission?.id === mission.id ? "selected" : ""}`}
                  key={mission.id}
                  type="button"
                  onClick={() => setSelectedId(mission.id)}
                >
                  <span className="kw-taskCardTop">
                    <span className={`kw-taskStatusDot ${mission.status}`} aria-hidden />
                    <span>{subjectLabel}</span>
                    <span>{missionDateLabel(mission, isChinese ? "zh" : "en")}</span>
                  </span>
                  <strong>{mission.title}</strong>
                  <small>{mission.target}</small>
                  <span className="kw-taskCardMeta">
                    {missionStatusLabel(mission.status, isChinese ? "zh" : "en")}
                    <span aria-hidden> · </span>
                    +{mission.energy}
                  </span>
                </button>
              );
            })
          ) : (
            <p className="kw-taskEmpty">{isChinese ? "这里还没有任务。" : "No missions here yet."}</p>
          )}
        </div>

        <section className="kw-taskDetail">
          {selectedMission ? (
            <>
              <div className="kw-taskDetailHead">
                <span className={`kw-taskStatusDot ${selectedMission.status}`} aria-hidden />
                <div>
                  <span>{subjecLabelFor(selectedMission, isChinese)}</span>
                  <h3>{selectedMission.title}</h3>
                </div>
              </div>
              <p className="kw-taskTarget">{selectedMission.target}</p>
              <dl className="kw-taskFacts">
                <div>
                  <dt>{isChinese ? "时间" : "Time"}</dt>
                  <dd>{missionDateLabel(selectedMission, isChinese ? "zh" : "en")}</dd>
                </div>
                <div>
                  <dt>{isChinese ? "状态" : "Status"}</dt>
                  <dd>{missionStatusLabel(selectedMission.status, isChinese ? "zh" : "en")}</dd>
                </div>
                <div>
                  <dt>{isChinese ? "奖励" : "Reward"}</dt>
                  <dd>+{selectedMission.energy}</dd>
                </div>
              </dl>

              {isAcademyTask && selectedMission.status === "todo" ? (
                <div className="kw-taskActionBox">
                  <p>
                    {isChinese
                      ? "开始测试会打开对应的练习页面。"
                      : "Starting the test opens the matching practice screen."}
                  </p>
                  <div className="kw-taskActionRow">
                    <button className="kw-primaryButton" disabled={!onLaunchMission || launching} type="button" onClick={() => void handleLaunch()}>
                      {launching
                        ? isChinese ? "正在打开…" : "Opening…"
                        : isChinese ? "开始测试" : "Start test"}
                    </button>
                    <button
                      className="kw-ghostButton"
                      disabled={!selectedSubject}
                      type="button"
                      onClick={() => selectedSubject && onEnterRoom(selectedSubject)}
                    >
                      {isChinese ? "进入教室" : "Enter room"}
                    </button>
                  </div>
                </div>
              ) : null}

              {showNote ? (
                <div className="kw-taskActionBox">
                  <label htmlFor="kw-task-note">{isChinese ? "完成备注（可选）" : "Completion note (optional)"}</label>
                  <textarea
                    id="kw-task-note"
                    rows={3}
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    placeholder={isChinese ? "写点什么给家长看…" : "Add a note for your family…"}
                  />
                  <button className="kw-primaryButton" disabled={submitting} type="button" onClick={() => void handleComplete()}>
                    {submitting
                      ? isChinese ? "提交中…" : "Saving…"
                      : selectedMission.status === "done"
                        ? isChinese ? "补充备注" : "Save note"
                        : isChinese ? "完成任务" : "Complete task"}
                  </button>
                </div>
              ) : null}

              {selectedMission.status === "done" && !showNote ? (
                <p className="kw-taskDoneNote">{isChinese ? "任务已完成。" : "This mission is complete."}</p>
              ) : null}
              {selectedMission.status === "cancelled" || selectedMission.status === "expired" ? (
                <p className="kw-taskDoneNote">
                  {isChinese ? "该任务已结束，无法再执行。" : "This mission is closed."}
                </p>
              ) : null}
            </>
          ) : (
            <p className="kw-taskEmpty">{isChinese ? "选择一个任务查看详情。" : "Select a mission to see details."}</p>
          )}
        </section>
      </div>
    </div>
  );
}

function subjecLabelFor(mission: WorldMission, isChinese: boolean) {
  const subject = subjectForMission(mission);
  if (!subject) return mission.category;
  return isChinese ? SUBJECT_BY_ID[subject].nameZh : SUBJECT_BY_ID[subject].nameEn;
}

function WorldHeader({
  activeChild,
  doneCount,
  familyName,
  isChinese,
  language,
  missionCount,
  onLanguage,
  onLogout,
  onModeChange,
  onOpenTasks,
  onRoomBack,
  roomLabel,
  totalEnergy
}: {
  activeChild: WorldChild;
  doneCount: number;
  familyName?: string;
  isChinese: boolean;
  language: WorldLanguage;
  missionCount: number;
  onLanguage: (language: WorldLanguage) => void;
  onLogout: () => void;
  onModeChange: (mode: "child" | "parent") => void;
  onOpenTasks: () => void;
  onRoomBack?: () => void;
  roomLabel?: string;
  totalEnergy: number;
}) {
  const [profileOpen, setProfileOpen] = useState(false);
  const runProfileAction = (action: () => void) => {
    setProfileOpen(false);
    action();
  };

  return (
    <>
      <header className="kw-header">
        <div className="kw-profile">
          {onRoomBack ? (
            <button className="kw-backButton" type="button" onClick={onRoomBack}>
              <span aria-hidden>←</span>
              {isChinese ? "回主地图" : "Map"}
            </button>
          ) : null}
          <button
            aria-label={isChinese ? "打开个人信息" : "Open profile"}
            className="kw-avatarButton"
            type="button"
            onClick={() => setProfileOpen(true)}
          >
            <Avatar child={activeChild} size="large" />
          </button>
          <div className="kw-profileText">
            <span>{familyName ?? "Koala Academy"}</span>
            <h1>{activeChild.name}</h1>
            <p>{roomLabel ?? (isChinese ? "成长树" : "Growth Tree")}</p>
          </div>
        </div>

        <div className="kw-stats">
          <div>
            <span>{isChinese ? "能量" : "Energy"}</span>
            <strong>{totalEnergy}</strong>
          </div>
          <div>
            <span>{isChinese ? "今日完成" : "Done"}</span>
            <strong>{doneCount}/{missionCount}</strong>
          </div>
        </div>
      </header>

      {profileOpen ? (
        <div
          className="kw-overlay kw-profileOverlay"
          role="presentation"
          onPointerDown={(event) => event.target === event.currentTarget && setProfileOpen(false)}
        >
          <section aria-modal="true" className="kw-dialog kw-profileDialog" role="dialog">
            <div className="kw-dialogHead">
              <div className="kw-profileDialogIdentity">
                <Avatar child={activeChild} size="large" />
                <div>
                  <span className="kw-profileDialogFamily">{familyName ?? "Koala Academy"}</span>
                  <h2>{activeChild.name}</h2>
                  <p>{roomLabel ?? (isChinese ? "成长树" : "Growth Tree")}</p>
                </div>
              </div>
              <button className="kw-closeButton" type="button" aria-label={isChinese ? "关闭" : "Close"} onClick={() => setProfileOpen(false)}>×</button>
            </div>

            <div className="kw-profileDialogStats">
              <div>
                <span>{isChinese ? "能量" : "Energy"}</span>
                <strong>{totalEnergy}</strong>
              </div>
              <div>
                <span>{isChinese ? "今日完成" : "Done"}</span>
                <strong>{doneCount}/{missionCount}</strong>
              </div>
            </div>

            <div className="kw-profileDialogActions">
              <button className="kw-primaryButton" type="button" onClick={() => runProfileAction(onOpenTasks)}>
                {isChinese ? "任务清单" : "Tasks"}
              </button>
              <button className="kw-ghostButton" type="button" onClick={() => runProfileAction(() => onModeChange("parent"))}>
                {isChinese ? "家长模式" : "Parent"}
              </button>
              <button className="kw-ghostButton" type="button" onClick={() => runProfileAction(() => onLanguage(language === "zh" ? "en" : "zh"))}>
                {language === "zh" ? "EN" : "中文"}
              </button>
              <button className="kw-ghostButton kw-profileLogout" type="button" onClick={() => runProfileAction(onLogout)}>
                {isChinese ? "退出登录" : "Log out"}
              </button>
            </div>
          </section>
        </div>
      ) : null}
    </>
  );
}

function Player({
  child,
  emote = null,
  facing,
  pos,
  sitting,
  walking
}: {
  child: WorldChild;
  emote?: Emote | null;
  facing: Facing;
  pos: WalkerPoint;
  sitting: boolean;
  walking: boolean;
}) {
  const frame = emote ? EMOTE_FRAMES[emote] : WALK_FRAMES[facing];

  return (
    <div
      className={`kw-player ${sitting ? "sitting" : ""} ${walking ? "walking" : ""} ${emote ? `emote-${emote}` : ""}`}
      style={{ left: `${pos.x}%`, top: `${pos.y}%`, zIndex: 100 + Math.round(pos.y) } as CSSProperties}
    >
      <span className="kw-playerName">{child.name}</span>
      <span className="kw-playerShadow" aria-hidden>
        <img alt="" draggable={false} src={SHADOW_MD} />
      </span>
      <span className={`kw-playerSprite ${emote === "sit" ? "withProp" : ""}`}>
        <img alt={child.name} draggable={false} src={charSrc(frame)} />
      </span>
      {walking ? (
        <span className="kw-dust" aria-hidden>
          <i />
          <i />
        </span>
      ) : null}
    </div>
  );
}

function CampusNpcView({ npc }: { npc: CampusNpc }) {
  return (
    <div
      className={`kw-npc ${npc.kind === "patrol" ? "patrol" : "idle"}`}
      style={{
        left: `${npc.x}%`,
        top: `${npc.y}%`,
        zIndex: 100 + Math.round(npc.y),
        "--npc-height": `${npc.height}px`,
        "--range": `${npc.range ?? 110}px`
      } as CSSProperties}
    >
      <span className="kw-npcShadow" aria-hidden>
        <img alt="" draggable={false} src={SHADOW_SM} />
      </span>
      <img alt="" draggable={false} src={charSrc(npc.src)} />
      {npc.bubble ? (
        <span className={`kw-npcBubble ${npc.bubbleSide ?? "right"}`}>
          <img alt="" draggable={false} src={charSrc(npc.bubble)} />
        </span>
      ) : null}
    </div>
  );
}

function InteriorPropView({
  deskLabel,
  editKey,
  editing = false,
  onDesk,
  onEditPointerDown,
  prop,
  propSrc,
  shadowLg,
  shadowMd
}: {
  deskLabel: string;
  editKey: string;
  editing?: boolean;
  onDesk: () => void;
  onEditPointerDown: (event: ReactPointerEvent, key: string) => void;
  prop: InteriorProp;
  propSrc: (name: string) => string;
  shadowLg: string;
  shadowMd: string;
}) {
  const shadowSrc = prop.shadow === "lg" ? shadowLg : shadowMd;
  const body = (
    <>
      <span className="kw-mathPropShadow" aria-hidden>
        <img alt="" draggable={false} src={shadowSrc} />
      </span>
      <img
        alt=""
        className="kw-mathPropImg"
        draggable={false}
        src={propSrc(prop.name)}
      />
    </>
  );
  const style = {
    left: `${prop.x}%`,
    top: `${prop.y}%`,
    zIndex: 100 + Math.round(prop.y),
    "--math-prop-h": `${prop.height}px`
  } as CSSProperties;

  if (prop.desk && !editing) {
    return (
      <button
        aria-label={deskLabel}
        className="kw-mathProp kw-mathDesk"
        onClick={onDesk}
        onPointerDown={(event) => event.stopPropagation()}
        style={style}
        type="button"
      >
        {body}
      </button>
    );
  }

  return (
    <span
      aria-hidden={!editing}
      className={`kw-mathProp ${prop.desk ? "kw-mathDesk" : ""} ${editing ? "kw-editItem" : ""}`}
      data-edit-key={editing ? editKey : undefined}
      onPointerDown={editing ? (event) => onEditPointerDown(event, editKey) : undefined}
      style={style}
    >
      {body}
    </span>
  );
}

function InteriorNpcView({
  editKey,
  editing = false,
  npc,
  npcSrc,
  onEditPointerDown,
  shadowMd,
  shadowSm
}: {
  editKey: string;
  editing?: boolean;
  npc: InteriorNpcSpec;
  npcSrc: (role: string, facing: string, mode: string) => string;
  onEditPointerDown: (event: ReactPointerEvent, key: string) => void;
  shadowMd: string;
  shadowSm: string;
}) {
  return (
    <div
      aria-hidden={!editing}
      className={`kw-npc ${npc.kind === "patrol" ? "patrol" : "idle"} ${editing ? "kw-editItem" : ""}`}
      data-edit-key={editing ? editKey : undefined}
      onPointerDown={editing ? (event) => onEditPointerDown(event, editKey) : undefined}
      style={{
        left: `${npc.x}%`,
        top: `${npc.y}%`,
        zIndex: 100 + Math.round(npc.y),
        "--npc-height": `${npc.height}px`,
        "--range": `${npc.range ?? 0}px`
      } as CSSProperties}
    >
      <span className="kw-npcShadow" aria-hidden>
        <img alt="" draggable={false} src={npc.role === "math_teacher" ? shadowMd : shadowSm} />
      </span>
      <img alt="" draggable={false} src={npcSrc(npc.role, npc.facing, npc.mode)} />
    </div>
  );
}

function Avatar({ child, size }: { child: WorldChild; size: "tiny" | "small" | "large" }) {
  return (
    <span className={`kw-avatar ${size}`}>
      {child.avatarUri ? <img alt="" src={child.avatarUri} /> : <span>{avatarText(child)}</span>}
    </span>
  );
}

function ScheduleDialog({
  isChinese,
  missions,
  onClose,
  onLaunchMission,
  onOpenTask
}: {
  isChinese: boolean;
  missions: WorldMission[];
  onClose: () => void;
  onLaunchMission?: (missionId: string) => void | Promise<void>;
  onOpenTask: (missionId: string) => void;
}) {
  const openMission = (mission: WorldMission) => {
    if (mission.source === "koala_academy" && mission.status === "todo" && onLaunchMission) {
      onClose();
      void onLaunchMission(mission.id);
      return;
    }
    onOpenTask(mission.id);
  };
  return (
    <div className="kw-overlay" role="presentation" onPointerDown={(event) => event.target === event.currentTarget && onClose()}>
      <section aria-modal="true" className="kw-dialog" role="dialog">
        <div className="kw-dialogHead">
          <div>
            <span>{isChinese ? "今日安排" : "Today"}</span>
            <h2>{isChinese ? "日程看板" : "Schedule board"}</h2>
            <p>{isChinese ? "点击任务进入现有学习页面。" : "Tap a task to open the existing learning page."}</p>
          </div>
          <button className="kw-closeButton" type="button" aria-label={isChinese ? "关闭" : "Close"} onClick={onClose}>×</button>
        </div>
        <div className="kw-taskList">
          {missions.map((mission) => (
            <button
              key={mission.id}
              className="kw-taskRow"
              type="button"
              onClick={() => openMission(mission)}
            >
              <span className="kw-taskTime">{missionDateLabel(mission, isChinese ? "zh" : "en")}</span>
              <span className="kw-taskBody">
                <strong>{mission.title}</strong>
                <em>{mission.target}</em>
              </span>
              <span className={`kw-statusPill ${mission.status}`}>{missionStatusLabel(mission.status, isChinese ? "zh" : "en")}</span>
              {mission.source === "koala_academy" && mission.status === "todo" ? (
                <span className="kw-taskStart">{isChinese ? "开始" : "Start"}</span>
              ) : null}
            </button>
          ))}
          {!missions.length ? (
            <div className="kw-empty">
              <strong>{isChinese ? "今天没有安排" : "No plans today"}</strong>
              <span>{isChinese ? "请家长添加任务，或稍后再来。" : "Ask a parent to add tasks, or check back later."}</span>
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}

function InteractionMenu({
  isChinese,
  missions,
  onClose,
  onLaunchMission,
  onOpenAcademy,
  onOpenReading,
  onOpenTask,
  onOpenTasks,
  subject
}: {
  isChinese: boolean;
  missions: WorldMission[];
  onClose: () => void;
  onLaunchMission?: (missionId: string) => void | Promise<void>;
  onOpenAcademy: (path: string) => void;
  onOpenReading?: () => void;
  onOpenTask: (missionId: string) => void;
  onOpenTasks: () => void;
  subject: Subject;
}) {
  const openMission = (mission: WorldMission) => {
    if (mission.source === "koala_academy" && mission.status === "todo" && onLaunchMission) {
      onClose();
      void onLaunchMission(mission.id);
      return;
    }
    onOpenTask(mission.id);
  };
  return (
    <div className="kw-overlay" role="presentation" onPointerDown={(event) => event.target === event.currentTarget && onClose()}>
      <section aria-modal="true" className="kw-dialog kw-menuDialog" role="dialog">
        <div className="kw-dialogHead">
          <div>
            <span>{isChinese ? subject.nameZh : subject.nameEn}</span>
            <h2>{isChinese ? "坐下来开始学习" : "Take a seat and start learning"}</h2>
            <p>{isChinese ? "选择 Academy 的学习方式。" : "Choose an Academy activity."}</p>
          </div>
          <button className="kw-closeButton" type="button" aria-label={isChinese ? "关闭" : "Close"} onClick={onClose}>×</button>
        </div>
        <div className="kw-subjectBanner" style={{ "--tone": subject.tone } as CSSProperties}>
          <span>{subject.letter}</span>
          <strong>{isChinese ? `${subject.nameZh}教室` : `${subject.nameEn} room`}</strong>
        </div>
        <div className="kw-academyGrid">
          {ACADEMY_FEATURES.map((feature) => (
            <button
              key={feature.path}
              className="kw-academyButton"
              type="button"
              onClick={() => {
                onClose();
                onOpenAcademy(feature.path);
              }}
            >
              <span className="kw-academyIcon" aria-hidden>{feature.icon}</span>
              <span>{isChinese ? feature.labelZh : feature.labelEn}</span>
            </button>
          ))}
        </div>
        {subject.subject === "chinese" && onOpenReading ? (
          <div className="kw-readingCard">
            <span className="kw-readingIcon">阅</span>
            <div>
              <strong>{isChinese ? "中文阅读" : "Chinese reading"}</strong>
              <em>{isChinese ? "打开中文阅读界面" : "Open the Chinese reading screen"}</em>
            </div>
            <button className="kw-primaryButton" type="button" onClick={onOpenReading}>
              {isChinese ? "阅读" : "Read"}
            </button>
          </div>
        ) : null}
        <div className="kw-taskList">
          {missions.map((mission) => (
            <button key={mission.id} className="kw-taskRow" type="button" onClick={() => openMission(mission)}>
              <span className="kw-taskTime">{missionDateLabel(mission, isChinese ? "zh" : "en")}</span>
              <span className="kw-taskBody">
                <strong>{mission.title}</strong>
                <em>{mission.target}</em>
              </span>
              <span className={`kw-statusPill ${mission.status}`}>{missionStatusLabel(mission.status, isChinese ? "zh" : "en")}</span>
              {mission.source === "koala_academy" && mission.status === "todo" ? (
                <span className="kw-taskStart">{isChinese ? "开始" : "Start"}</span>
              ) : null}
            </button>
          ))}
          {!missions.length ? (
            <div className="kw-empty">
              <strong>{isChinese ? "本科目暂无任务" : "No tasks for this subject"}</strong>
              <span>{isChinese ? "可以打开全部任务清单查看今天的安排。" : "Open the full task list to see today's plan."}</span>
            </div>
          ) : null}
        </div>
        <div className="kw-dialogActions">
          <button className="kw-ghostButton" type="button" onClick={onOpenTasks}>
            {isChinese ? "打开全部任务" : "Open all tasks"}
          </button>
          <button className="kw-primaryButton" type="button" onClick={onClose}>
            {isChinese ? "继续在教室逛逛" : "Keep exploring"}
          </button>
        </div>
      </section>
    </div>
  );
}