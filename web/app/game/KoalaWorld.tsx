"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";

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
const CAMPUS_MAP = `${CAMPUS_ROOT}/campus-map.png`;
const charSrc = (index: number) => `${CAMPUS_ROOT}/campus-characters/campus_char_${String(index).padStart(2, "0")}.png`;

type Facing = "sw" | "se" | "nw" | "ne";
type Emote = "greet" | "talk" | "read" | "sit";
type WalkZone = { x1: number; x2: number; y1: number; y2: number };

const WALK_FRAMES: Record<Facing, number> = { ne: 12, nw: 11, se: 10, sw: 9 };
const EMOTE_FRAMES: Record<Emote, number> = { greet: 15, read: 13, sit: 14, talk: 16 };

const WALK_ZONES: WalkZone[] = [
  { x1: 32, x2: 59, y1: 42, y2: 67 },
  { x1: 17, x2: 35, y1: 34, y2: 52 },
  { x1: 26, x2: 36, y1: 43, y2: 60 },
  { x1: 57, x2: 72, y1: 32, y2: 48 },
  { x1: 74, x2: 87, y1: 33, y2: 44 },
  { x1: 58, x2: 75, y1: 58, y2: 83 },
  { x1: 29, x2: 44, y1: 58, y2: 82 },
  { x1: 14, x2: 32, y1: 68, y2: 85 },
  { x1: 40, x2: 60, y1: 59, y2: 80 },
  { x1: 61, x2: 84, y1: 66, y2: 85 }
];

const ENTRANCES: Array<{ subject: SubjectId; x: number; y: number }> = [
  { subject: "math", x: 34.2, y: 38.5 },
  { subject: "english", x: 70, y: 38.5 },
  { subject: "chinese", x: 34.2, y: 76.5 },
  { subject: "science", x: 70, y: 77.5 }
];

const BUILDING_ANCHORS: Record<SubjectId, WalkerPoint> = {
  chinese: { x: 27, y: 58 },
  english: { x: 70, y: 21 },
  math: { x: 30, y: 22 },
  science: { x: 71, y: 58 }
};

const BUILDING_HOTSPOTS: Record<SubjectId, { height: number; left: number; top: number; width: number }> = {
  chinese: { height: 34, left: 4, top: 50, width: 40 },
  english: { height: 33, left: 57, top: 7, width: 30 },
  math: { height: 38, left: 8, top: 7, width: 35 },
  science: { height: 34, left: 59, top: 49, width: 32 }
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
    x: 51.3,
    y: 50.3
  },
  {
    emote: "sit",
    id: "bench-left",
    labelEn: "Garden bench",
    labelZh: "花园长椅",
    textEn: "Sit down, breathe, and watch the fountain.",
    textZh: "坐下来休息，看看喷泉。",
    x: 45,
    y: 60.5
  },
  {
    emote: "sit",
    id: "bench-right",
    labelEn: "Sunny bench",
    labelZh: "向阳长椅",
    textEn: "A quiet spot for a short break.",
    textZh: "安静的角落，可以短暂休息。",
    x: 57,
    y: 61
  },
  {
    emote: "read",
    id: "bridge",
    labelEn: "Stone bridge",
    labelZh: "石桥竹林",
    textEn: "Read quietly beside the koi pond.",
    textZh: "在锦鲤池边安静看书。",
    x: 23,
    y: 81
  },
  {
    emote: "talk",
    id: "cafe",
    labelEn: "Cafe corner",
    labelZh: "英语角咖啡座",
    textEn: "Practice English with a friend over a drink.",
    textZh: "和朋友喝点东西，顺便练练英文。",
    x: 84,
    y: 37
  },
  {
    emote: "talk",
    id: "bus-stop",
    labelEn: "School bus stop",
    labelZh: "校车站",
    textEn: "Wait for the bus and greet classmates.",
    textZh: "等校车的时候和同学打招呼。",
    x: 57.3,
    y: 33
  },
  {
    emote: "talk",
    id: "robot",
    labelEn: "Robot lab",
    labelZh: "机器人展示区",
    textEn: "Watch the robot demo and share ideas.",
    textZh: "看看机器人演示，交流新点子。",
    x: 61,
    y: 75.4
  },
  {
    emote: "read",
    id: "observatory",
    labelEn: "Observatory",
    labelZh: "天文观测台",
    textEn: "Look up at the sky and think about stars.",
    textZh: "抬头看看星空，思考宇宙的奥秘。",
    x: 77.5,
    y: 84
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
  { bubble: 33, bubbleSide: "right", height: 64, id: "chat-pair", src: 27, x: 45.5, y: 45 },
  { bubble: 35, bubbleSide: "left", height: 60, id: "greeter", src: 8, x: 76.5, y: 41 },
  { bubble: 34, bubbleSide: "right", height: 58, id: "teacher", src: 21, x: 32, y: 45 },
  { height: 58, id: "sitter", kind: "idle", src: 30, x: 28.5, y: 73 },
  { height: 56, id: "scooter", kind: "patrol", range: 150, src: 26, x: 63, y: 35 },
  { height: 54, id: "walker", kind: "patrol", range: 110, src: 18, x: 53, y: 78 },
  { height: 56, id: "patrol-teacher", kind: "patrol", range: 90, src: 17, x: 38, y: 48 }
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
  if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) return fallback;
  if (dy < 0) return dx < 0 ? "nw" : "ne";
  return dx < 0 ? "sw" : "se";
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
  options: { onMoveStart?: () => void; step?: number; zones?: WalkZone[] } = {}
) {
  const { onMoveStart, step = 1.4, zones } = options;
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

    const timer = window.setInterval(() => {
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
          x: posRef.current.x + (dx / length) * step,
          y: posRef.current.y + (dy / length) * step
        });
        commitFacing(facingFor(dx, dy, facingRef.current));
        setWalking(true);
        return;
      }

      const goal = target.current;
      if (!goal) {
        setWalking(false);
        return;
      }

      const current = posRef.current;
      const goalDx = goal.x - current.x;
      const goalDy = goal.y - current.y;
      const distance = Math.hypot(goalDx, goalDy);
      if (distance <= step) {
        applyPos(goal);
        target.current = null;
        setWalking(false);
        return;
      }

      applyPos({
        x: current.x + (goalDx / distance) * step,
        y: current.y + (goalDy / distance) * step
      });
      commitFacing(facingFor(goalDx, goalDy, facingRef.current));
      setWalking(true);
    }, 40);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", clear);
      window.clearInterval(timer);
    };
  }, [applyPos, commitFacing, step]);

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
  onOpenTask,
  onOpenTasks,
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
  onOpenTask: (missionId: string) => void;
  onOpenTasks: () => void;
  totalEnergy: number;
}) {
  const [room, setRoom] = useState<SubjectId | null>(null);
  const [sitting, setSitting] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [emote, setEmote] = useState<Emote | null>(null);
  const [pendingEmote, setPendingEmote] = useState<Emote | null>(null);
  const [socialNotice, setSocialNotice] = useState<{ text: string; title: string } | null>(null);
  const worldWalker = useWalker(
    { x: 51, y: 58 },
    { onMoveStart: () => setEmote(null), step: 1, zones: WALK_ZONES }
  );
  const roomWalker = useWalker(
    { x: 50, y: 76 },
    { onMoveStart: () => setSitting(false), step: 1.5 }
  );
  const isChinese = language === "zh";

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

  const classmates = useMemo(() => {
    const map: Record<SubjectId, WorldChild[]> = { chinese: [], english: [], math: [], science: [] };
    const siblings = children.filter((child) => child.id !== activeChild.id);
    siblings.forEach((child, index) => {
      const subject = SUBJECTS[index % SUBJECTS.length].subject;
      map[subject].push(child);
    });
    return map;
  }, [activeChild.id, children]);

  const presence = useMemo(() => {
    const map: Record<SubjectId, WorldChild[]> = { chinese: [], english: [], math: [], science: [] };
    SUBJECTS.forEach((subject) => {
      map[subject.subject] = [...classmates[subject.subject]];
    });
    if (room) {
      map[room] = [activeChild, ...map[room]];
    }
    return map;
  }, [activeChild, classmates, room]);

  const subjectMissions = room ? missions.filter((mission) => subjectForMission(mission) === room) : [];
  const doneCount = missions.filter((mission) => mission.status === "done").length;
  const activeSubject = room ? SUBJECT_BY_ID[room] : null;
  const nearbyEntrance = room ? null : ENTRANCES.find((entrance) => sceneDistance(worldWalker.pos, entrance) < 62);

  const enterRoom = (subject: SubjectId) => {
    setRoom(subject);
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
          onOpenTasks={onOpenTasks}
          onRoomBack={leaveRoom}
          roomLabel={isChinese ? activeSubject.nameZh : activeSubject.nameEn}
          totalEnergy={totalEnergy}
        />

        <section
          className="kw-roomStage"
          onPointerDown={(event) => {
            const target = event.target as HTMLElement;
            if (target.closest("button")) return;
            handleStageClick(event, roomWalker);
          }}
        >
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

          <button
            className="kw-board"
            type="button"
            onClick={() => setScheduleOpen(true)}
            onPointerDown={(event) => event.stopPropagation()}
          >
            <span className="kw-boardKicker">{isChinese ? "今日安排" : "TODAY"}</span>
            <strong>{isChinese ? "日程看板" : "Schedule board"}</strong>
            <span className="kw-boardCount">{missions.length}</span>
            <span className="kw-boardDot" aria-hidden />
          </button>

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

          <div className="kw-roomMembers">
            {presence[room].map((child) => (
              <span key={child.id} className="kw-memberChip">
                <Avatar child={child} size="small" />
                {child.name}
              </span>
            ))}
          </div>

          <Player child={activeChild} facing={roomWalker.facing} pos={roomWalker.pos} sitting={sitting} walking={roomWalker.walking} />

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
            onOpenTask={(missionId) => {
              setScheduleOpen(false);
              onOpenTask(missionId);
            }}
          />
        ) : null}

        {menuOpen ? (
          <InteractionMenu
            isChinese={isChinese}
            missions={subjectMissions}
            onClose={() => setMenuOpen(false)}
            onOpenTask={(missionId) => {
              setMenuOpen(false);
              onOpenTask(missionId);
            }}
            onOpenTasks={() => {
              setMenuOpen(false);
              onOpenTasks();
            }}
            subject={activeSubject}
          />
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
        onOpenTasks={onOpenTasks}
        totalEnergy={totalEnergy}
      />

      <section className="kw-worldStage">
        <div
          className="kw-worldMap"
          onPointerDown={(event) => {
            const target = event.target as HTMLElement;
            if (target.closest("button")) return;
            handleStageClick(event, worldWalker);
          }}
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
                    <Avatar child={child} key={child.id} size="tiny" />
                  ))}
                </div>
                <span className="kw-buildingBadgeLabel">{isChinese ? subject.nameZh : subject.nameEn}</span>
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
                <span className="kw-entryRing" aria-hidden />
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
            <span>{isChinese ? "点击建筑或发光门进入教室" : "Tap a building or glowing door to enter"}</span>
            <span>{isChinese ? "方向键或点击地面行走，试试社交动作" : "Arrow keys or tap the ground to walk, then try an emote"}</span>
          </div>
        </div>
      </section>
    </main>
  );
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
  return (
    <header className="kw-header">
      <div className="kw-profile">
        {onRoomBack ? (
          <button className="kw-backButton" type="button" onClick={onRoomBack}>
            <span aria-hidden>←</span>
            {isChinese ? "回主地图" : "Map"}
          </button>
        ) : null}
        <Avatar child={activeChild} size="large" />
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

      <div className="kw-headerActions">
        <button className="kw-primaryButton" type="button" onClick={onOpenTasks}>
          {isChinese ? "任务清单" : "Tasks"}
        </button>
        <button className="kw-ghostButton" type="button" onClick={() => onModeChange("parent")}>
          {isChinese ? "家长" : "Parent"}
        </button>
        <button className="kw-ghostButton" type="button" onClick={() => onLanguage(language === "zh" ? "en" : "zh")}>
          {language === "zh" ? "EN" : "中文"}
        </button>
        <button className="kw-ghostButton" type="button" onClick={onLogout}>
          {isChinese ? "退出" : "Log out"}
        </button>
      </div>
    </header>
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
      <span className={`kw-playerSprite ${emote === "sit" ? "withProp" : ""}`}>
        <img alt={child.name} draggable={false} src={charSrc(frame)} />
      </span>
      {walking ? (
        <span className="kw-dust" aria-hidden>
          <i />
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
      <img alt="" draggable={false} src={charSrc(npc.src)} />
      {npc.bubble ? (
        <span className={`kw-npcBubble ${npc.bubbleSide ?? "right"}`}>
          <img alt="" draggable={false} src={charSrc(npc.bubble)} />
        </span>
      ) : null}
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
  onOpenTask
}: {
  isChinese: boolean;
  missions: WorldMission[];
  onClose: () => void;
  onOpenTask: (missionId: string) => void;
}) {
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
              onClick={() => onOpenTask(mission.id)}
            >
              <span className="kw-taskTime">{missionDateLabel(mission, isChinese ? "zh" : "en")}</span>
              <span className="kw-taskBody">
                <strong>{mission.title}</strong>
                <em>{mission.target}</em>
              </span>
              <span className={`kw-statusPill ${mission.status}`}>{missionStatusLabel(mission.status, isChinese ? "zh" : "en")}</span>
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
  onOpenTask,
  onOpenTasks,
  subject
}: {
  isChinese: boolean;
  missions: WorldMission[];
  onClose: () => void;
  onOpenTask: (missionId: string) => void;
  onOpenTasks: () => void;
  subject: Subject;
}) {
  return (
    <div className="kw-overlay" role="presentation" onPointerDown={(event) => event.target === event.currentTarget && onClose()}>
      <section aria-modal="true" className="kw-dialog kw-menuDialog" role="dialog">
        <div className="kw-dialogHead">
          <div>
            <span>{isChinese ? subject.nameZh : subject.nameEn}</span>
            <h2>{isChinese ? "选择学习内容" : "Choose something to do"}</h2>
            <p>{isChinese ? "菜单内容来自现有任务，不会新建接口。" : "Menu items come from existing tasks. No new endpoints are created."}</p>
          </div>
          <button className="kw-closeButton" type="button" aria-label={isChinese ? "关闭" : "Close"} onClick={onClose}>×</button>
        </div>
        <div className="kw-subjectBanner" style={{ "--tone": subject.tone } as CSSProperties}>
          <span>{subject.letter}</span>
          <strong>{isChinese ? `${subject.nameZh}教室` : `${subject.nameEn} room`}</strong>
        </div>
        <div className="kw-taskList">
          {missions.map((mission) => (
            <button key={mission.id} className="kw-taskRow" type="button" onClick={() => onOpenTask(mission.id)}>
              <span className="kw-taskTime">{missionDateLabel(mission, isChinese ? "zh" : "en")}</span>
              <span className="kw-taskBody">
                <strong>{mission.title}</strong>
                <em>{mission.target}</em>
              </span>
              <span className={`kw-statusPill ${mission.status}`}>{missionStatusLabel(mission.status, isChinese ? "zh" : "en")}</span>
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