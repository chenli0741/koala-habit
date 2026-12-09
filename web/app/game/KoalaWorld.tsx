"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState, type CSSProperties } from "react";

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

const TREE_SPOTS = [
  { scale: 1.1, x: 9, y: 24 },
  { scale: 0.85, x: 91, y: 21 },
  { scale: 0.95, x: 12, y: 66 },
  { scale: 1.2, x: 89, y: 62 },
  { scale: 0.75, x: 47, y: 15 },
  { scale: 0.8, x: 55, y: 92 }
];

const CHAIRS: WalkerPoint[] = [
  { x: 38, y: 63 },
  { x: 62, y: 65 },
  { x: 50, y: 82 }
];

const FLOWER_SPOTS = [
  { color: "#f2a6b8", x: 14, y: 53 },
  { color: "#f5c84c", x: 86, y: 50 },
  { color: "#c9a0dc", x: 33, y: 89 },
  { color: "#f2a6b8", x: 67, y: 91 },
  { color: "#f5c84c", x: 44, y: 34 },
  { color: "#c9a0dc", x: 58, y: 73 },
  { color: "#f2a6b8", x: 8, y: 76 },
  { color: "#f5c84c", x: 92, y: 82 }
];

const POLLEN_SPOTS = Array.from({ length: 16 }, (_, index) => ({
  delay: (index * 0.7) % 6,
  duration: 6 + (index % 5),
  scale: 0.45 + (index % 4) * 0.16,
  x: (index * 37 + 9) % 100,
  y: 22 + ((index * 53) % 68)
}));

const ROOM_MOTES = Array.from({ length: 9 }, (_, index) => ({
  delay: (index * 0.9) % 5,
  left: 12 + ((index * 31) % 74),
  top: 16 + ((index * 19) % 58)
}));

const SPRITE_PALETTE = ["#f5c84c", "#7fb4e8", "#ef9a76", "#9bd08a", "#c9a0dc", "#f2a6b8"];

function spriteShirt(id: string) {
  let hash = 0;
  for (let index = 0; index < id.length; index += 1) {
    hash = (hash * 31 + id.charCodeAt(index)) >>> 0;
  }
  return SPRITE_PALETTE[hash % SPRITE_PALETTE.length];
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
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

function useWalker(initial: WalkerPoint, step = 2.2) {
  const [pos, setPos] = useState<WalkerPoint>(initial);
  const [facing, setFacing] = useState<"left" | "right">("right");
  const [walking, setWalking] = useState(false);
  const pressed = useRef(new Set<string>());
  const lastX = useRef(initial.x);
  const walkTimeout = useRef<number | null>(null);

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
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      const direction = normalize(event.key);
      if (!direction) return;
      event.preventDefault();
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
      if (!pressed.current.size) {
        setWalking(false);
        return;
      }
      setWalking(true);
      if (pressed.current.has("left")) setFacing("left");
      if (pressed.current.has("right")) setFacing("right");
      setPos((current) => {
        let { x, y } = current;
        if (pressed.current.has("left")) x -= step;
        if (pressed.current.has("right")) x += step;
        if (pressed.current.has("up")) y -= step;
        if (pressed.current.has("down")) y += step;
        return { x: clamp(x, 5, 95), y: clamp(y, 10, 93) };
      });
    }, 45);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", clear);
      window.clearInterval(timer);
    };
  }, [step]);

  useEffect(() => () => {
    if (walkTimeout.current) window.clearTimeout(walkTimeout.current);
  }, []);

  const moveTo = useCallback((x: number, y: number) => {
    if (x < lastX.current - 0.5) setFacing("left");
    if (x > lastX.current + 0.5) setFacing("right");
    lastX.current = x;
    setPos({ x: clamp(x, 5, 95), y: clamp(y, 10, 93) });
    setWalking(true);
    if (walkTimeout.current) window.clearTimeout(walkTimeout.current);
    walkTimeout.current = window.setTimeout(() => setWalking(false), 260);
  }, []);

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
  const worldWalker = useWalker({ x: 50, y: 64 });
  const roomWalker = useWalker({ x: 50, y: 76 }, 1.8);
  const isChinese = language === "zh";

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

  const enterRoom = (subject: SubjectId) => {
    setRoom(subject);
    setSitting(false);
    setScheduleOpen(false);
    setMenuOpen(false);
    roomWalker.moveTo(50, 76);
  };

  const leaveRoom = () => {
    setRoom(null);
    setSitting(false);
    setScheduleOpen(false);
    setMenuOpen(false);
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

      <section
        className="kw-stage"
        onPointerDown={(event) => {
          const target = event.target as HTMLElement;
          if (target.closest(".kw-building")) return;
          handleStageClick(event, worldWalker);
        }}
      >
        <div className="kw-sky" aria-hidden>
          <span className="kw-sun" />
          <span className="kw-cloud one" />
          <span className="kw-cloud two" />
          <span className="kw-cloud three" />
          <span className="kw-bird one" />
          <span className="kw-bird two" />
          <span className="kw-bird three" />
        </div>
        <div className="kw-ground" aria-hidden>
          <span className="kw-road horizontal" />
          <span className="kw-road vertical" />
          <span className="kw-plaza" />
          {FLOWER_SPOTS.map((flower, index) => (
            <span
              key={index}
              className="kw-flower"
              style={{ left: `${flower.x}%`, top: `${flower.y}%`, "--petal": flower.color } as CSSProperties}
            >
              <i />
              <i />
              <i />
              <i />
            </span>
          ))}
        </div>

        <div className="kw-pollenField" aria-hidden>
          {POLLEN_SPOTS.map((mote, index) => (
            <span
              key={index}
              className="kw-pollen"
              style={{ left: `${mote.x}%`, top: `${mote.y}%`, animationDelay: `${mote.delay}s`, animationDuration: `${mote.duration}s`, scale: `${mote.scale}` } as CSSProperties}
            />
          ))}
        </div>

        {TREE_SPOTS.map((tree, index) => (
          <span
            key={index}
            className="kw-tree"
            aria-hidden
            style={{ left: `${tree.x}%`, top: `${tree.y}%`, transform: `translate(-50%, -100%) scale(${tree.scale})`, zIndex: Math.round(tree.y) } as CSSProperties}
          >
            <span className="kw-treeCrown" />
            <span className="kw-treeTrunk" />
          </span>
        ))}

        {SUBJECTS.map((subject, index) => (
          <button
            key={subject.subject}
            className={`kw-building kw-building-${subject.subject}`}
            style={{ left: `${subject.x}%`, top: `${subject.y}%`, zIndex: Math.round(subject.y), "--tone": subject.tone, "--accent": subject.accent, "--delay": `${index * 0.12}s` } as CSSProperties}
            type="button"
            onPointerDown={(event) => event.stopPropagation()}
            onClick={() => enterRoom(subject.subject)}
          >
            <span className="kw-buildingAvatars">
              {presence[subject.subject].slice(0, 3).map((child) => (
                <Avatar child={child} key={child.id} size="tiny" />
              ))}
              {presence[subject.subject].length > 3 ? (
                <span className="kw-buildingMore">+{presence[subject.subject].length - 3}</span>
              ) : null}
            </span>
            <span className="kw-buildingShadow" aria-hidden />
            <span className="kw-buildingBody">
              <span className="kw-buildingRoof" aria-hidden />
              <span className="kw-buildingChimney" aria-hidden>
                <i />
                <i />
                <i />
              </span>
              <span className="kw-buildingFlag" aria-hidden>
                <i />
              </span>
              <span className="kw-buildingFront">
                <span className="kw-buildingBadge">{subject.letter}</span>
                <span className="kw-buildingMeta">
                  <strong>{isChinese ? subject.nameZh : subject.nameEn}</strong>
                  <em>{subject.short}</em>
                </span>
                <span className="kw-buildingWindows" aria-hidden>
                  <i />
                  <i />
                </span>
                <span className="kw-buildingDoor" aria-hidden />
              </span>
            </span>
            <span className="kw-buildingHint">
              {isChinese ? "进入教室" : "Enter room"}
            </span>
          </button>
        ))}

        <Player child={activeChild} facing={worldWalker.facing} pos={worldWalker.pos} sitting={false} walking={worldWalker.walking} />

        <div className="kw-hint">
          <span>{isChinese ? "点击建筑直接进入教室" : "Tap a building to enter"}</span>
          <span>{isChinese ? "方向键或点击地面移动角色" : "Arrow keys or tap the ground to move"}</span>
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
  facing,
  pos,
  sitting,
  walking
}: {
  child: WorldChild;
  facing: "left" | "right";
  pos: WalkerPoint;
  sitting: boolean;
  walking: boolean;
}) {
  return (
    <div
      className={`kw-player ${facing === "left" ? "facingLeft" : ""} ${sitting ? "sitting" : ""} ${walking ? "walking" : ""}`}
      style={{ left: `${pos.x}%`, top: `${pos.y}%`, zIndex: 100 + Math.round(pos.y) } as CSSProperties}
    >
      <span className="kw-playerName">{child.name}</span>
      <span className="kw-playerSprite">
        <CharacterSprite child={child} walking={walking} />
      </span>
      {walking ? (
        <span className="kw-dust" aria-hidden>
          <i />
          <i />
          <i />
        </span>
      ) : null}
      <span className="kw-playerShadow" aria-hidden />
    </div>
  );
}

function CharacterSprite({ child, walking }: { child: WorldChild; walking: boolean }) {
  const uid = useId().replace(/:/g, "");
  const shirt = spriteShirt(child.id);

  return (
    <svg
      aria-label={child.name}
      className={`kw-sprite ${walking ? "walking" : ""}`}
      role="img"
      viewBox="0 0 120 168"
    >
      <defs>
        <linearGradient id={`kw-fur-${uid}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#d0dad6" />
          <stop offset="0.55" stopColor="#b3c0bb" />
          <stop offset="1" stopColor="#95a5a0" />
        </linearGradient>
        <linearGradient id={`kw-shirt-${uid}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={shirt} />
          <stop offset="1" stopColor="#2f4a3b" />
        </linearGradient>
      </defs>
      <g className="kw-spriteBody">
        <path className="kw-spriteTail" d="M84 116 q18 6 12 20" fill="none" stroke="#8fa09a" strokeLinecap="round" strokeWidth="9" />
        <g className="kw-leg kw-legLeft">
          <rect fill="#4b6b8a" height="30" rx="7" width="15" x="42" y="118" />
          <ellipse cx="49" cy="148" fill="#33485e" rx="10" ry="6" />
        </g>
        <g className="kw-leg kw-legRight">
          <rect fill="#4b6b8a" height="30" rx="7" width="15" x="63" y="118" />
          <ellipse cx="71" cy="148" fill="#33485e" rx="10" ry="6" />
        </g>
        <g className="kw-arm kw-armLeft">
          <rect fill={`url(#kw-fur-${uid})`} height="36" rx="6.5" width="13" x="26" y="88" />
        </g>
        <g className="kw-arm kw-armRight">
          <rect fill={`url(#kw-fur-${uid})`} height="36" rx="6.5" width="13" x="81" y="88" />
        </g>
        <rect fill={`url(#kw-shirt-${uid})`} height="50" rx="23" width="56" x="32" y="82" />
        <ellipse cx="60" cy="112" fill="#ffffff" opacity="0.24" rx="16" ry="13" />
        <g className="kw-spriteHead">
          <circle cx="26" cy="46" fill={`url(#kw-fur-${uid})`} r="17" />
          <circle cx="26" cy="46" fill="#efb7bb" r="9" />
          <circle cx="94" cy="46" fill={`url(#kw-fur-${uid})`} r="17" />
          <circle cx="94" cy="46" fill="#efb7bb" r="9" />
          <circle cx="60" cy="54" fill={`url(#kw-fur-${uid})`} r="35" />
          <ellipse cx="60" cy="66" fill="#f2f6f3" rx="23" ry="18" />
          <ellipse cx="60" cy="58" fill="#3b4a44" rx="8" ry="10" />
          <ellipse cx="57" cy="55" fill="#75847d" rx="2.4" ry="3" />
          <g className="kw-eye">
            <circle cx="47" cy="48" fill="#2f3d37" r="4.6" />
            <circle cx="45.8" cy="46.6" fill="#ffffff" r="1.4" />
          </g>
          <g className="kw-eye">
            <circle cx="73" cy="48" fill="#2f3d37" r="4.6" />
            <circle cx="71.8" cy="46.6" fill="#ffffff" r="1.4" />
          </g>
          <ellipse cx="40" cy="66" fill="#efb7bb" opacity="0.55" rx="6" ry="4" />
          <ellipse cx="80" cy="66" fill="#efb7bb" opacity="0.55" rx="6" ry="4" />
          <path d="M53 70 Q60 76 67 70" fill="none" stroke="#3b4a44" strokeLinecap="round" strokeWidth="2" />
        </g>
      </g>
    </svg>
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