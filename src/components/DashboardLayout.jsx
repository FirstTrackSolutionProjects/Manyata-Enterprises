import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Home,
  LogOut,
  UserRoundX,
  User as UserIcon,
  Menu,
  X,
  KeyRound,
  LayoutDashboard,
  FileText,
  Users,
  Building2,
  Briefcase,
  Handshake,
  Wrench,
  ChevronDown,
  ChevronRight,
  Banknote,
  CalendarDays,
  Clock3,
  Trash2,
  PartyPopper,
  Cake,
  Sparkles,
  Heart,
  Gift,
  Star,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { assets } from "../assets/assets";
import { hasActionPermission } from "../utils/permissions";
import { isHrEmployee, isTejashHrEmployee } from "../utils/employeeRoles";
import { getAttendanceSettings, getTodaysEmployeeBirthdays } from "../services/api";
import { SERVICE_LOCATIONS } from "../constants/serviceLocations";

/* Sidebar navigation items — different for owner vs employee */
const OWNER_NAV = [
  { id: "overview", label: "Dashboard", icon: LayoutDashboard },
  { id: "applications", label: "Applications", icon: FileText, children: SERVICE_LOCATIONS.map(({ key, label }) => ({ id: `applications-${key}`, label })) },
  { id: "installations", label: "Installation", icon: Wrench, children: SERVICE_LOCATIONS.map(({ key, label }) => ({ id: `installations-${key}`, label })) },
  { id: "employees", label: "Employees", icon: Users },
  { id: "salary-management", label: "Salary Management", icon: Banknote },
  { id: "leave-requests", label: "Leave Requests", icon: CalendarDays },
  { id: "exit-requests", label: "Resignation Requests", icon: LogOut },
  { id: "employee-terminations", label: "Employee Terminations", icon: UserRoundX },
  { id: "emp-attendance", label: "Manage Attendance", icon: Clock3 },
  { id: "partners", label: "Partners", icon: Handshake },
  { id: "commission-payouts", label: "Commission Payouts", icon: Banknote },
  { id: "branches", label: "Branches", icon: Building2 },
  { id: "submissions", label: "Submissions", icon: Briefcase },
  { id: "owner-trash", label: "Trash / Restore", icon: Trash2 },
];

/* UI-only: shared sidebar styles */
const FOOT_LINK = "group flex w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left text-sm font-semibold text-white/80 transition-colors hover:bg-white/10 hover:text-white";
const FOOT_ICON = "grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/5 transition group-hover:bg-amber/20 group-hover:text-amber";

/* ═══════════════════════════════════════════════════════════
   Birthday banner (confetti, balloons, glow ring, wishes)
   ═══════════════════════════════════════════════════════════ */
const BIRTHDAY_WISHES = [
  "May every sunrise bring you new energy, new wins and endless reasons to smile.",
  "Your hard work lights up our team like sunshine lights up a rooftop. Keep shining!",
  "Wishing you a year full of growth, good health, big dreams and bigger celebrations.",
  "Thank you for being such a bright part of the Manyata family. Have a fantastic day!",
  "Today the spotlight is all yours. Enjoy every moment, you truly deserve it!",
];

const CONFETTI_COLORS = ["#fbbf24", "#f472b6", "#60a5fa", "#34d399", "#fb923c", "#ffffff", "#a78bfa"];

const BALLOONS = [
  { left: "4%", color: "#f472b6", delay: "0s", dur: "9s" },
  { left: "13%", color: "#fbbf24", delay: "2.2s", dur: "11s" },
  { left: "86%", color: "#60a5fa", delay: "1s", dur: "10s" },
  { left: "95%", color: "#34d399", delay: "3.4s", dur: "12s" },
];

function Balloon({ color }) {
  return (
    <svg width="34" height="54" viewBox="0 0 34 54" aria-hidden="true">
      <ellipse cx="17" cy="19" rx="14" ry="17" fill={color} />
      <ellipse cx="11" cy="12" rx="4" ry="6" fill="#fff" opacity="0.35" />
      <path d="M17 36 l-3 5 h6 z" fill={color} />
      <path d="M17 41 q-5 5 0 9 q5 3 0 4" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="1" fill="none" />
    </svg>
  );
}

function BirthdayBanner({ birthdays = [] }) {
  const [wishIndex, setWishIndex] = useState(0);

  // Rotate the wish text every 6 seconds
  useEffect(() => {
    const t = setInterval(() => setWishIndex((i) => (i + 1) % BIRTHDAY_WISHES.length), 6000);
    return () => clearInterval(t);
  }, []);

  // Confetti pieces — generated once
  const confetti = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => ({
        id: i,
        left: `${(i * 37) % 100}%`,
        size: 6 + ((i * 7) % 7),
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        delay: `${((i * 13) % 60) / 10}s`,
        dur: `${5 + ((i * 11) % 40) / 10}s`,
        round: i % 3 === 0,
      })),
    []
  );

  if (!birthdays.length) return null;

  const names = birthdays.map((p) => p.name);
  const nameText =
    names.length > 1 ? `${names.slice(0, -1).join(", ")} & ${names[names.length - 1]}` : names[0];

  return (
    <section
      aria-live="polite"
      className="bday-root relative mb-6 overflow-hidden rounded-3xl border border-amber-300/40 bg-gradient-to-br from-[#0b1d3a] via-[#14305c] to-[#3b1d5a] text-white shadow-[0_18px_50px_rgba(11,29,58,0.45)]"
    >
      <style>{`
        @keyframes bday-fall { 0% { transform: translateY(-20px) rotate(0deg); opacity: 0; } 10% { opacity: 1; } 100% { transform: translateY(300px) rotate(540deg); opacity: 0; } }
        @keyframes bday-rise { 0% { transform: translateY(260px) rotate(-4deg); opacity: 0; } 15% { opacity: .9; } 85% { opacity: .9; } 100% { transform: translateY(-120px) rotate(6deg); opacity: 0; } }
        @keyframes bday-shimmer { to { background-position: 200% center; } }
        @keyframes bday-spin { to { transform: rotate(360deg); } }
        @keyframes bday-pulse { 0%,100% { transform: scale(1); opacity: .55; } 50% { transform: scale(1.15); opacity: .9; } }
        @keyframes bday-twinkle { 0%,100% { transform: scale(.8) rotate(0); opacity: .5; } 50% { transform: scale(1.2) rotate(20deg); opacity: 1; } }
        @keyframes bday-wish { 0% { opacity: 0; transform: translateY(8px); } 100% { opacity: 1; transform: translateY(0); } }
        @keyframes bday-bounce { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }
        .bday-shimmer-text {
          background: linear-gradient(90deg, #fde68a, #ffffff, #fbbf24, #fde68a);
          background-size: 200% auto;
          -webkit-background-clip: text; background-clip: text;
          -webkit-text-fill-color: transparent; color: transparent;
          animation: bday-shimmer 4s linear infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .bday-root *, .bday-root *::before { animation: none !important; }
        }
      `}</style>

      {/* Glow blobs */}
      <div className="pointer-events-none absolute -left-16 -top-20 h-64 w-64 rounded-full bg-amber-400/25 blur-3xl" style={{ animation: "bday-pulse 5s ease-in-out infinite" }} />
      <div className="pointer-events-none absolute -bottom-24 right-1/4 h-60 w-60 rounded-full bg-fuchsia-500/25 blur-3xl" style={{ animation: "bday-pulse 6s ease-in-out infinite 1s" }} />

      {/* Confetti */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        {confetti.map((c) => (
          <span
            key={c.id}
            className="absolute top-0 block"
            style={{
              left: c.left,
              width: c.size,
              height: c.round ? c.size : c.size * 0.45,
              background: c.color,
              borderRadius: c.round ? "9999px" : "2px",
              animation: `bday-fall ${c.dur} linear ${c.delay} infinite`,
            }}
          />
        ))}
      </div>

      {/* Balloons */}
      <div className="pointer-events-none absolute inset-0 hidden sm:block" aria-hidden="true">
        {BALLOONS.map((b, i) => (
          <span
            key={i}
            className="absolute bottom-0"
            style={{ left: b.left, animation: `bday-rise ${b.dur} ease-in-out ${b.delay} infinite` }}
          >
            <Balloon color={b.color} />
          </span>
        ))}
      </div>

      {/* Twinkling stars */}
      <Star className="pointer-events-none absolute right-10 top-6 hidden h-5 w-5 fill-amber-300 text-amber-300 sm:block" style={{ animation: "bday-twinkle 2.4s ease-in-out infinite" }} aria-hidden="true" />
      <Sparkles className="pointer-events-none absolute right-24 top-14 hidden h-7 w-7 text-amber-200 sm:block" style={{ animation: "bday-twinkle 3s ease-in-out infinite .6s" }} aria-hidden="true" />
      <Star className="pointer-events-none absolute left-1/2 top-4 hidden h-4 w-4 fill-pink-300 text-pink-300 md:block" style={{ animation: "bday-twinkle 2.8s ease-in-out infinite 1.2s" }} aria-hidden="true" />

      {/* Content */}
      <div className="relative flex flex-col items-center gap-5 px-5 py-7 text-center sm:flex-row sm:gap-8 sm:px-10 sm:py-8 sm:text-left">
        {/* Photos with rotating gold ring */}
        <div className="flex shrink-0 items-center justify-center -space-x-5">
          {birthdays.map((person) => (
            <div key={person.id} className="relative h-[104px] w-[104px]">
              <span
                className="absolute -inset-1.5 rounded-full"
                style={{
                  background: "conic-gradient(from 0deg, #fbbf24, #f472b6, #60a5fa, #34d399, #fbbf24)",
                  animation: "bday-spin 6s linear infinite",
                }}
                aria-hidden="true"
              />
              <span className="absolute -inset-1.5 rounded-full bg-amber-300/30 blur-md" aria-hidden="true" />
              {person.photo ? (
                <img
                  src={person.photo}
                  alt={`${person.name}, birthday celebrant`}
                  className="relative h-full w-full rounded-full border-4 border-white object-cover shadow-xl"
                />
              ) : (
                <span
                  className="relative grid h-full w-full place-items-center rounded-full border-4 border-white bg-gradient-to-br from-amber-300 to-orange-400 text-navy shadow-xl"
                  aria-label={`${person.name}, birthday celebrant`}
                >
                  <Cake size={38} />
                </span>
              )}
              <span className="absolute -bottom-1 -right-1 grid h-9 w-9 place-items-center rounded-full bg-white text-lg shadow-lg ring-2 ring-amber-300" style={{ animation: "bday-bounce 2s ease-in-out infinite" }}>
                🎂
              </span>
            </div>
          ))}
        </div>

        <div className="min-w-0 flex-1">
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-amber-300/50 bg-white/10 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-amber-200 backdrop-blur">
            <PartyPopper size={13} aria-hidden="true" /> Today we celebrate
          </div>

          <h2 className="bday-shimmer-text text-3xl font-black tracking-tight sm:text-4xl">
            Happy Birthday! 🎉
          </h2>

          <p className="mt-1 text-lg font-extrabold text-white sm:text-2xl">{nameText}</p>

          {/* Rotating wish */}
          <p
            key={wishIndex}
            className="mt-2 min-h-[3rem] max-w-2xl text-sm leading-6 text-white/85 sm:text-base"
            style={{ animation: "bday-wish .7s ease-out" }}
          >
            {BIRTHDAY_WISHES[wishIndex]}
          </p>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/90 px-3.5 py-1.5 text-sm font-bold text-white shadow-lg shadow-rose-900/30">
              <Heart size={14} className="fill-white" aria-hidden="true" /> With love from the Manyata team
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-amber-100 ring-1 ring-white/20">
              <Gift size={13} aria-hidden="true" /> Make it a day to remember
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

/* Christmas celebration banner (compact + cute) */
function ChristmasBanner() {
  return (
    <section aria-live="polite" className="xmas-root relative mb-6 overflow-hidden rounded-3xl border border-amber-300/50 bg-gradient-to-r from-[#8f0f22] via-[#b91c3c] to-[#065f46] text-white shadow-[0_14px_36px_rgba(143,15,34,0.35)]">
      <style>{`
        @keyframes xmas-fall { 0% { top: -20%; opacity: 0; } 20% { opacity: 1; } 100% { top: 110%; opacity: 0; } }
        @keyframes xmas-blink { 0%,100% { opacity: 1; } 50% { opacity: .3; } }
        @keyframes xmas-santa { from { left: 105%; } to { left: -25%; } }
        @keyframes xmas-shine { to { background-position: 200% center; } }
        @keyframes xmas-wave { 0%,100% { transform: rotate(-4deg); } 50% { transform: rotate(4deg) translateY(-3px); } }
        @media (prefers-reduced-motion: reduce) { .xmas-root * { animation: none !important; } .xmas-flake { display: none; } }
      `}</style>

      {/* Fairy lights */}
      <div className="pointer-events-none absolute inset-x-5 top-0 flex justify-between border-t border-amber-200/50" aria-hidden="true">
        {Array.from({ length: 22 }, (_, i) => {
          const color = ["#fde047", "#f9a8d4", "#7dd3fc", "#86efac"][i % 4];
          return <span key={i} className="block h-2.5 w-2 rounded-b-full" style={{ background: color, boxShadow: `0 0 10px 3px ${color}`, animation: `xmas-blink 1.4s ease-in-out ${(i % 4) * 0.35}s infinite` }} />;
        })}
      </div>

      {/* Flying Santa + snow hills */}
      <div className="pointer-events-none absolute top-3 whitespace-nowrap text-xl" style={{ animation: "xmas-santa 12s linear infinite" }} aria-hidden="true">🦌🦌🛷🎅✨</div>
      <svg viewBox="0 0 1200 60" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-0 h-8 w-full" aria-hidden="true">
        <path d="M0 35 Q150 0 320 32 T650 32 T950 28 T1200 22 V60 H0Z" fill="#fff" opacity="0.25" />
        <path d="M0 48 Q200 22 420 48 T820 45 T1200 42 V60 H0Z" fill="#fff" opacity="0.9" />
      </svg>

      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        {Array.from({ length: 14 }, (_, i) => (
          <span key={i} className="xmas-flake absolute text-white/80" style={{ left: `${(i * 23) % 98}%`, top: "-20%", fontSize: 9 + (i % 3) * 3, animation: `xmas-fall ${5 + (i % 4)}s linear ${(i * 5) % 9 / 2}s infinite` }}>❄</span>
        ))}
      </div>

      <div className="relative flex items-center gap-4 px-4 pb-6 pt-8 sm:px-7">
        {/* Cute snowman with Santa cap */}
        <svg viewBox="0 0 80 90" className="h-20 w-[72px] shrink-0" style={{ animation: "xmas-wave 3s ease-in-out infinite", transformOrigin: "50% 100%" }} aria-hidden="true">
          <circle cx="40" cy="68" r="21" fill="#fff" stroke="#bae6fd" strokeWidth="2" />
          <circle cx="40" cy="38" r="18" fill="#fff" stroke="#bae6fd" strokeWidth="2" />
          <path d="M22 27 Q34 -4 62 10 L58 27 Z" fill="#e11d48" />
          <rect x="20" y="23" width="40" height="8" rx="4" fill="#fff" stroke="#fecdd3" />
          <circle cx="63" cy="11" r="6" fill="#fff" stroke="#fecdd3" />
          <circle cx="33" cy="38" r="2.6" fill="#1f2937" />
          <circle cx="47" cy="38" r="2.6" fill="#1f2937" />
          <circle cx="28" cy="44" r="3.5" fill="#fda4af" />
          <circle cx="52" cy="44" r="3.5" fill="#fda4af" />
          <path d="M40 41 L50 44 L40 46 Z" fill="#fb923c" />
          <path d="M34 48 Q40 53 46 48" stroke="#1f2937" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          <path d="M24 54 Q40 63 56 54 L55 61 Q40 69 25 61 Z" fill="#16a34a" />
          <circle cx="40" cy="73" r="2.5" fill="#e11d48" />
          <circle cx="40" cy="82" r="2.5" fill="#e11d48" />
        </svg>

        <div className="min-w-0 flex-1">
          <h2 className="text-2xl font-black tracking-tight sm:text-4xl" style={{ background: "linear-gradient(90deg,#fde68a,#fff,#fbbf24,#fde68a)", backgroundSize: "200% auto", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent", animation: "xmas-shine 4s linear infinite" }}>Merry Christmas!</h2>
          <p className="mt-1 text-sm font-medium text-white/90">Wishing you joy, warmth and lots of sweet moments. With love, Team Manyata 💛</p>
        </div>

        <div className="hidden shrink-0 items-end gap-1 md:flex" aria-hidden="true">
          {[["🎁", "text-3xl", "0s"], ["🎄", "text-6xl", ".4s"], ["🧸", "text-3xl", ".8s"], ["🍭", "text-3xl", "1.2s"]].map(([emoji, size, delay]) => (
            <span key={emoji} className={size} style={{ animation: `xmas-wave 2.6s ease-in-out ${delay} infinite` }}>{emoji}</span>
          ))}
        </div>
      </div>
    </section>
  );
}

/* New Year banner: fireworks, golden year, 31 Dec countdown */
const FIREWORKS = [
  { left: "8%", top: "30%", color: "#f9a8d4", delay: 0 },
  { left: "68%", top: "28%", color: "#7dd3fc", delay: 0.7 },
  { left: "86%", top: "62%", color: "#fde047", delay: 1.3 },
  { left: "52%", top: "74%", color: "#86efac", delay: 1.9 },
];

function NewYearBanner({ holiday, today }) {
  const year = holiday.holiday_date.slice(0, 4);
  const isToday = holiday.holiday_date === today;
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (isToday) return undefined;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [isToday]);

  const left = Math.max(0, Math.floor((new Date(`${holiday.holiday_date}T00:00:00+05:30`).getTime() - now) / 1000));
  const countdown = [["Hrs", Math.floor(left / 3600)], ["Min", Math.floor(left / 60) % 60], ["Sec", left % 60]];

  return (
    <section aria-live="polite" className="ny-root relative mb-6 overflow-hidden rounded-3xl border border-amber-300/40 bg-gradient-to-r from-[#050816] via-[#1e1b4b] to-[#581c87] text-white shadow-[0_16px_40px_rgba(30,27,75,0.45)]">
      <style>{`
        @keyframes ny-burst { 0% { transform: translateY(0) scale(.3); opacity: 0; } 20% { opacity: 1; } 100% { transform: translateY(-44px) scale(1); opacity: 0; } }
        @keyframes ny-shine { to { background-position: 200% center; } }
        @keyframes ny-swing { 0%,100% { transform: rotate(-8deg); } 50% { transform: rotate(8deg) translateY(-4px); } }
        @media (prefers-reduced-motion: reduce) { .ny-root * { animation: none !important; } .ny-spark { display: none; } }
      `}</style>

      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        {FIREWORKS.map((f) => (
          <span key={f.left} className="absolute" style={{ left: f.left, top: f.top }}>
            {Array.from({ length: 12 }, (_, i) => (
              <span key={i} className="absolute" style={{ transform: `rotate(${i * 30}deg)` }}>
                <span className="ny-spark block h-2.5 w-1 rounded-full" style={{ background: f.color, boxShadow: `0 0 8px 2px ${f.color}`, animation: `ny-burst 1.8s ease-out ${f.delay}s infinite` }} />
              </span>
            ))}
          </span>
        ))}
      </div>

      <div className="relative flex flex-col items-center gap-4 px-6 py-6 text-center sm:flex-row sm:text-left">
        <span className="text-5xl" style={{ animation: "ny-swing 2.4s ease-in-out infinite" }} aria-hidden="true">🥂</span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-amber-200">{isToday ? "New beginnings" : "Tomorrow is New Year"}</p>
          <h2 className="mt-1 text-2xl font-black tracking-tight sm:text-4xl" style={{ background: "linear-gradient(90deg,#fde68a,#fff,#f59e0b,#fde68a)", backgroundSize: "200% auto", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent", animation: "ny-shine 4s linear infinite" }}>
            {isToday ? "" : "Advance "}Happy New Year {year}
          </h2>
          <p className="mt-1 text-sm text-white/85">New goals, new energy and brighter rooftops. With warm wishes, Team Manyata ✨</p>
        </div>
        {isToday ? (
          <span className="text-5xl" style={{ animation: "ny-swing 2s ease-in-out infinite .5s" }} aria-hidden="true">🎉</span>
        ) : (
          <div className="flex gap-2">
            {countdown.map(([label, value]) => (
              <div key={label} className="w-14 rounded-xl bg-white/10 py-2 text-center ring-1 ring-white/20">
                <p className="text-xl font-black text-amber-200">{String(value).padStart(2, "0")}</p>
                <p className="text-[9px] font-bold uppercase tracking-widest text-white/60">{label}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/* Festival themes: title match hote hi theme lag jata hai */
const FESTIVALS = [
  { match: /christmas/i, greet: "Merry Christmas", icon: "🎄", bits: ["❄️", "⭐", "🎁"], bg: "from-[#5c0a14] via-[#7f1d1d] to-[#063b2a]", wish: "May your home be filled with warmth, joy and togetherness." },
  { match: /new year/i, greet: "Happy New Year", icon: "🎆", bits: ["✨", "🎉", "🎊", "🥂"], bg: "from-[#050816] via-[#1e1b4b] to-[#581c87]", wish: "Here is to new goals, new growth and a brighter year together." },
  { match: /sankranti|pongal/i, greet: "Happy Makar Sankranti", icon: "🪁", bits: ["🪁", "☀️", "🌾"], bg: "from-[#075985] via-[#0284c7] to-[#c2410c]", wish: "May your success soar high like kites and shine bright like the sun." },
  { match: /republic|independence/i, greet: "Jai Hind", icon: "🇮🇳", bits: ["🇮🇳", "✨"], bg: "from-[#9a3412] via-[#1e3a8a] to-[#14532d]", wish: "Proud to power a stronger and greener India." },
  { match: /diwali|deepavali/i, greet: "Happy Diwali", icon: "🪔", bits: ["🪔", "✨", "🎇"], bg: "from-[#1c0a3a] via-[#7c2d12] to-[#b45309]", wish: "May the festival of lights bring prosperity to you and your family." },
  { match: /holi/i, greet: "Happy Holi", icon: "🎨", bits: ["🎨", "🌸", "💦"], bg: "from-[#be185d] via-[#7c3aed] to-[#0d9488]", wish: "Wishing you a life as colourful and joyful as Holi." },
  { match: /gandhi/i, greet: "Gandhi Jayanti", icon: "🕊️", bits: ["🕊️", "🌿"], bg: "from-[#14532d] via-[#166534] to-[#0f766e]", wish: "Let truth, peace and service guide our work." },
];

const getTheme = (title = "") =>
  FESTIVALS.find((f) => f.match.test(title)) || {
    greet: `Happy ${title}`, icon: "🎉", bits: ["✨", "🎊"], bg: "from-[#0b1d3a] via-[#14305c] to-[#3b1d5a]", wish: "Warm wishes to you and your family.",
  };

const getFestivalToday = () => {
  // Testing ke liye: ?festivalDate=2026-12-31
  const preview = new URLSearchParams(window.location.search).get("festivalDate");
  if (/^\d{4}-\d{2}-\d{2}$/.test(preview || "")) return preview;
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
};

function FestiveArt({ holiday, today, large = false }) {
  const theme = getTheme(holiday.title);
  const isToday = holiday.holiday_date === today;
  const year = holiday.holiday_date.slice(0, 4);
  const greet = /new year/i.test(holiday.title) ? `${theme.greet} ${year}` : theme.greet;
  const dateLabel = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })
    .format(new Date(`${holiday.holiday_date}T00:00:00.000Z`));

  return (
    <div className={`fest-root relative overflow-hidden bg-gradient-to-br ${theme.bg} px-6 text-center text-white ${large ? "py-10" : "py-9"}`}>
      <style>{`
        @keyframes fest-rise { 0% { top: 105%; opacity: 0; transform: rotate(-15deg); } 15% { opacity: .9; } 100% { top: -15%; opacity: 0; transform: rotate(20deg); } }
        @keyframes fest-pop { 0%,100% { transform: translateY(0) scale(1); } 50% { transform: translateY(-8px) scale(1.08); } }
        @media (prefers-reduced-motion: reduce) { .fest-root * { animation: none !important; } .fest-bit { display: none; } }
      `}</style>
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        {Array.from({ length: 16 }, (_, i) => (
          <span key={i} className="fest-bit absolute text-xl" style={{ left: `${(i * 31) % 97}%`, top: "105%", animation: `fest-rise ${6 + (i % 5)}s linear ${(i * 7) % 11 / 2}s infinite` }}>
            {theme.bits[i % theme.bits.length]}
          </span>
        ))}
      </div>
      <div className="relative">
        <div className="text-6xl drop-shadow-lg" style={{ animation: "fest-pop 2.5s ease-in-out infinite" }} aria-hidden="true">{theme.icon}</div>
        <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.2em] text-amber-200">
          {isToday ? "Season's greetings" : `Tomorrow is ${holiday.title}`}
        </p>
        <h2 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">{isToday ? greet : `Advance ${greet}`}</h2>
        <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-white/85">{theme.wish}</p>
        <p className="mt-4 inline-block rounded-full bg-white/15 px-4 py-1.5 text-xs font-semibold ring-1 ring-white/25">{dateLabel} · Team Manyata</p>
      </div>
    </div>
  );
}

function FestivalPopup({ holiday, today }) {
  const key = `festival-popup:${holiday.holiday_date}:${today}`;
  const isPreview = window.location.search.includes("festivalDate=");
  const [open, setOpen] = useState(() => {
    try { return isPreview || !localStorage.getItem(key); } catch { return true; }
  });

  const close = () => {
    try { if (!isPreview) localStorage.setItem(key, "1"); } catch { /* storage blocked */ }
    setOpen(false);
  };

  if (!open) return null;

  return (
    <div role="dialog" aria-modal="true" aria-label={holiday.title} onClick={close} className="fixed inset-0 z-[60] grid place-items-center bg-black/60 p-4 backdrop-blur-sm">
      <div onClick={(e) => e.stopPropagation()} className="relative w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl">
        <button type="button" onClick={close} aria-label="Close" className="absolute right-3 top-3 z-10 rounded-full bg-black/30 p-1.5 text-white hover:bg-black/50">
          <X size={18} />
        </button>
        <FestiveArt holiday={holiday} today={today} large />
        <div className="p-4">
          <button type="button" onClick={close} className="w-full rounded-xl bg-amber py-3 text-sm font-bold text-navy transition hover:brightness-105">
            Thank you!
          </button>
        </div>
      </div>
    </div>
  );
}

function HolidayReminderBanner({ holidays = [], today }) {
  if (!holidays.length) return null;
  const main = holidays[0];
  // Kal ka festival ho to popup usko priority dega
  const popup = holidays.find((h) => h.holiday_date !== today) || main;

  return (
    <>
      <FestivalPopup key={`${popup.holiday_date}-${today}`} holiday={popup} today={today} />
      {main.holiday_date === today && today.endsWith("-12-25") ? (
        <ChristmasBanner />
      ) : /new year/i.test(main.title) ? (
        <NewYearBanner holiday={main} today={today} />
      ) : (
        <section aria-live="polite" className="mb-6 overflow-hidden rounded-3xl shadow-xl">
          <FestiveArt holiday={main} today={today} />
        </section>
      )}
    </>
  );
}

/* Poori website pe Christmas fall (App.jsx mein use hota hai) */
const FALL_ITEMS = ["❄", "🎅", "❄", "🍬", "❄", "🍭", "❄", "🎁"];

export function FestiveFall() {
  const today = getFestivalToday();
  const isNewYear = ["12-31", "01-01"].includes(today.slice(5));
  if (!isNewYear && !["12-24", "12-25"].includes(today.slice(5))) return null;
  const items = isNewYear ? ["✨", "🎉", "🎊", "⭐", "🎆", "🥂"] : FALL_ITEMS;

  return (
    <div className="festive-fall pointer-events-none fixed inset-0 z-[55] overflow-hidden" aria-hidden="true">
      <style>{`
        @keyframes site-fall { 0% { transform: translate(0, -10vh) rotate(0); } 50% { transform: translate(30px, 50vh) rotate(180deg); } 100% { transform: translate(-10px, 110vh) rotate(360deg); } }
        @media (prefers-reduced-motion: reduce) { .festive-fall span { display: none; } }
      `}</style>
      <div className="h-1.5" style={{ background: "repeating-linear-gradient(45deg, #38bdf8 0 10px, #fff 10px 20px, #e11d48 20px 30px, #fff 30px 40px)" }} />
      {Array.from({ length: 28 }, (_, i) => (
        <span
          key={i}
          className="absolute top-0"
          style={{
            left: `${(i * 37) % 98}%`,
            color: "#38bdf8",
            fontSize: 14 + (i % 4) * 4,
            opacity: 0.85,
            animation: `site-fall ${9 + (i % 6)}s linear -${(i * 13) % 11}s infinite`,
          }}
        >
          {items[i % items.length]}
        </span>
      ))}
    </div>
  );
}

export default function DashboardLayout({
  children,
  title,
  subtitle,
  activeSection,
  onSectionChange,
  profilePhoto,
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [todaysBirthdays, setTodaysBirthdays] = useState([]);
  const [upcomingHolidays, setUpcomingHolidays] = useState([]);

  useEffect(() => {
    let active = true;
    if (!user || !["owner", "employee"].includes(user.role)) {
      setTodaysBirthdays([]);
      return () => { active = false; };
    }
    getTodaysEmployeeBirthdays()
      .then((response) => {
        if (active) setTodaysBirthdays(response?.data?.birthdays || []);
      })
      .catch((error) => {
        console.error("Could not load today's birthday greetings:", error);
        if (active) setTodaysBirthdays([]);
      });
    return () => { active = false; };
  }, [user?.role]);

  useEffect(() => {
    let active = true;
    if (!user) {
      setUpcomingHolidays([]);
      return () => { active = false; };
    }

    getAttendanceSettings()
      .then((response) => {
        if (!active) return;
        const today = getFestivalToday();
        const tomorrowDate = new Date(`${today}T00:00:00.000Z`);
        tomorrowDate.setUTCDate(tomorrowDate.getUTCDate() + 1);
        const tomorrow = tomorrowDate.toISOString().slice(0, 10);
        const holidays = response?.data?.holidays || [];
        const year = Number(today.slice(0, 4));
        const recurringHolidays = [year, year + 1].flatMap((y) => [
          { holiday_date: `${y}-01-01`, title: "New Year" },
          { holiday_date: `${y}-${y === 2027 ? "01-15" : "01-14"}`, title: "Makar Sankranti" },
          { holiday_date: `${y}-01-26`, title: "Republic Day" },
          { holiday_date: `${y}-08-15`, title: "Independence Day" },
          { holiday_date: `${y}-10-02`, title: "Gandhi Jayanti" },
          { holiday_date: `${y}-12-25`, title: "Christmas" },
        ]);
        const holidayByDate = new Map();
        [...recurringHolidays, ...holidays].forEach((holiday) => {
          const date = String(holiday.holiday_date || "").slice(0, 10);
          if (date === today || date === tomorrow) holidayByDate.set(date, { ...holiday, holiday_date: date });
        });
        setUpcomingHolidays([today, tomorrow].filter((date) => holidayByDate.has(date)).map((date) => holidayByDate.get(date)));
      })
      .catch((error) => {
        console.error("Could not load upcoming holiday reminder:", error);
        if (active) setUpcomingHolidays([]);
      });

    return () => { active = false; };
  }, [user?.role]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [openMenus, setOpenMenus] = useState(() => ({
    applications: user?.role === "employee",
    installations: user?.role === "employee",
  }));

  const isHr = isHrEmployee(user);
  const baseNavItems = user?.role === "owner"
    ? OWNER_NAV
    : isHr
      ? OWNER_NAV.filter((item) => !["salary-management", "emp-attendance"].includes(item.id) && (item.id !== "owner-trash" || isTejashHrEmployee(user)))
    : user?.role === "partner"
      ? [
          { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
          { id: "profile", label: "Partner Profile", icon: UserIcon },
          { id: "commissions", label: "Commission History", icon: Banknote },
          ...(hasActionPermission(user, "applications", "view") ? [{ id: "applications", label: "Applications", icon: FileText }] : []),
        ]
      : OWNER_NAV.filter((item) => item.id !== "overview" && item.id !== "emp-attendance" && item.id !== "salary-management" && (item.id === "applications" || item.id === "installations"
        ? hasActionPermission(user, item.id, "view")
        : (item.id === "employees" && isHr) || (user?.permissions || ["applications"]).includes(item.id)));
  const employeeNavItems = user?.role === "employee" ? [...baseNavItems.map((item) => {
    if (!item.children) return item;
    if (isHr) return item;
    const module = item.id;
    const allowed = user?.locationPermissions?.[module];
    if (!Array.isArray(allowed) || allowed.length === 0) return { ...item, children: [] };
    return { ...item, children: item.children.filter((child) => allowed.includes(child.id.slice(item.id.length + 1) === "kolkata" ? "west_bengal" : child.id.slice(item.id.length + 1))) };
  }), { id: "salary-slips", label: "Salary Slips", icon: Banknote }, { id: "leave-requests", label: "Leave Requests", icon: CalendarDays }, { id: "exit-requests", label: "Resignation Requests", icon: LogOut }, { id: "attendance", label: "Attendance", icon: Clock3 }, ...(isHr ? [{ id: "emp-attendance", label: "Manage Attendance", icon: Clock3 }, { id: "salary-management", label: "Salary Management", icon: Banknote }] : [])] : baseNavItems;
  const NAV_ITEMS = user?.role === "employee"
    ? employeeNavItems.filter((item, index, items) => items.findIndex((candidate) => candidate.id === item.id) === index)
    : baseNavItems;
  // Backend exposes both user_id and userId — support both here.
  const displayUserId = user?.userId || user?.user_id || "";
  const isEmployeeDashboard = user?.role === "employee";

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  const handleNavClick = (id) => {
    setSidebarOpen(false);
    if (onSectionChange) {
      onSectionChange(id);
    } else if (user?.role === "owner") {
      navigate(`/admin?section=${encodeURIComponent(id)}`);
    } else {
      navigate(`/employee?section=${encodeURIComponent(id)}`);
    }
  };

  return (
    <div className={`dashboard-layout min-h-screen flex bg-offwhite ${isEmployeeDashboard ? "dashboard-layout--employee" : ""}`}>
      {/* ── Sidebar (desktop + mobile drawer) ──────────────
          - Desktop: sticky, h-screen, self-start → never stretches with content
          - Mobile: fixed drawer with overlay
      */}
      <aside
        className={`
          fixed inset-y-0 left-0 z-50 w-[min(16rem,86vw)] transform overflow-hidden bg-gradient-to-b from-navy via-navy to-navy-light text-white shadow-2xl transition-transform duration-200
          lg:sticky lg:top-0 lg:h-screen lg:self-start lg:translate-x-0 lg:shadow-none
          ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
        `}
      >
        <div className="pointer-events-none absolute -left-12 -top-12 h-44 w-44 rounded-full bg-amber/15 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-16 -right-16 h-48 w-48 rounded-full bg-white/5 blur-2xl" />
        <div className="relative flex h-full flex-col">
          {/* Brand — links to home */}
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
            <Link
              to="/"
              className="group flex items-center gap-2.5"
              title="Go to home"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white p-1.5 shadow-md ring-2 ring-amber/40 transition group-hover:scale-105">
                <img
                  src={assets.logoImg}
                  alt="Manyata Enterprises"
                  className="h-full w-full object-contain"
                />
              </span>
              <span className="leading-tight">
                <span className="block text-lg font-extrabold tracking-tight text-amber">Manyata</span>
                <span className="block text-[9px] font-semibold uppercase tracking-widest text-white/50">Rooftop Solar</span>
              </span>
            </Link>
            <button
              onClick={() => setSidebarOpen(false)}
              className="rounded-lg p-1.5 text-white/70 transition hover:bg-white/10 hover:text-white lg:hidden"
              aria-label="Close sidebar"
            >
              <X size={20} />
            </button>
          </div>

          {/* Role badge */}
          <div className="px-5 py-4">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/85 ring-1 ring-white/10">
              <span className="h-1.5 w-1.5 rounded-full bg-amber" />
              {user?.role === "owner" ? "Owner Panel" : user?.role === "partner" ? "Partner Panel" : "Employee Panel"}
            </span>
          </div>

          {/* Nav items */}
          <nav className="min-h-0 flex-1 overflow-y-auto px-3 pb-4 [scrollbar-color:rgba(255,255,255,0.25)_transparent] [scrollbar-width:thin]">
            <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-widest text-white/40">Menu</p>
            <ul className="space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id || item.children?.some((child) => child.id === activeSection);
                return (
                  <li key={item.id}>
                    <div
                      className={`group flex w-full items-center rounded-xl pr-1.5 text-left text-sm font-semibold transition-all duration-200 ${
                        active
                          ? "bg-amber text-navy shadow-lg shadow-black/25"
                          : "text-white/80 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      <button onClick={() => handleNavClick(item.id)} className="flex min-w-0 flex-1 items-center gap-3 px-2 py-1.5 text-left">
                        <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg transition ${active ? "bg-navy/10" : "bg-white/5 group-hover:bg-amber/20 group-hover:text-amber"}`}>
                          <Icon size={16} />
                        </span>
                        <span className="truncate">{item.label}</span>
                      </button>
                      {item.children && <button onClick={() => setOpenMenus((p) => ({ ...p, [item.id]: !p[item.id] }))} className={`rounded-md p-1.5 transition ${active ? "hover:bg-navy/10" : "hover:bg-white/10"}`} aria-label={`Toggle ${item.label} menu`}><ChevronDown size={14} className={`transition-transform ${openMenus[item.id] ? "rotate-180" : ""}`} /></button>}
                    </div>
                    {item.children && openMenus[item.id] && <div className="ml-6 mt-1 space-y-0.5 border-l border-white/10 pl-3">{item.children.map((child) => <button key={child.id} onClick={() => handleNavClick(child.id)} className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold transition-colors ${activeSection === child.id ? "bg-white/10 text-amber" : "text-white/65 hover:bg-white/5 hover:text-white"}`}><span className={`h-1.5 w-1.5 shrink-0 rounded-full ${activeSection === child.id ? "bg-amber" : "bg-white/25"}`} />{child.label}</button>)}</div>}
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Bottom actions */}
          <div className="border-t border-white/10 bg-black/10 px-3 py-4">
            <Link
              to="/"
              onClick={() => setSidebarOpen(false)}
              className={FOOT_LINK}
            >
              <span className={FOOT_ICON}><Home size={16} /></span>
              Back to Site
            </Link>
            <Link
              to="/change-password"
              onClick={() => setSidebarOpen(false)}
              className={FOOT_LINK}
            >
              <span className={FOOT_ICON}><KeyRound size={16} /></span>
              Change Password
            </Link>
            {user?.role === "employee" && (
              <button
                type="button"
                onClick={() => {
                  setSidebarOpen(false);
                  handleNavClick("employee-profile");
                }}
                className={FOOT_LINK}
              >
                <span className={FOOT_ICON}><UserIcon size={16} /></span>
                Employee Profile
              </button>
            )}
            <button
              onClick={handleLogout}
              className={FOOT_LINK}
            >
              <span className={FOOT_ICON}><LogOut size={16} /></span>
              Logout
            </button>

            {/* User footer */}
            <button
              type="button"
              onClick={() => user?.role === "employee" && handleNavClick("employee-profile")}
              className="mt-3 flex w-full items-center gap-3 rounded-xl bg-white/5 px-3 py-2.5 text-left ring-1 ring-white/10 transition-colors hover:bg-white/10"
              aria-label="Edit employee profile"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-amber text-navy ring-2 ring-amber/60">
                {(profilePhoto || user?.profilePhoto) ? (
                  <img
                    src={profilePhoto || user.profilePhoto}
                    alt={`${user?.name || "User"} profile`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <UserIcon size={16} />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-white">
                  {user?.name || "User"}
                </p>
                <p className="truncate text-[10px] text-white/60">
                  {displayUserId}
                </p>
              </div>
              {user?.role === "employee" && <ChevronRight size={14} className="shrink-0 text-white/50" />}
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[1px] lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ── Main content area ────────────────────────────── */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar for mobile (with hamburger) */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-navy/10 bg-white px-4 py-3 lg:hidden">
          <Link to="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white p-1 ring-1 ring-navy/10">
              <img
                src={assets.logoImg}
                alt="Manyata Enterprises"
                className="h-full w-full object-contain"
              />
            </span>
            <span className="text-base font-extrabold text-amber">Manyata</span>
          </Link>
          <button
            onClick={() => setSidebarOpen(true)}
            className="text-navy"
            aria-label="Open sidebar"
          >
            <Menu size={22} />
          </button>
        </header>

        {/* ── Manyata Enterprises branding bar (DESKTOP ONLY) ──
            Hidden on mobile because the mobile top bar already shows the logo.
        */}
        <div className="hidden border-b border-navy/10 bg-white lg:block">
          <div className="mx-auto max-w-[1400px] px-5 py-3 lg:px-8">
            <Link
              to="/"
              className="inline-flex items-center gap-3 transition-opacity hover:opacity-80"
              title="Manyata Enterprises — Home"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white p-1 ring-1 ring-navy/10">
                <img
                  src={assets.logoImg}
                  alt="Manyata Enterprises logo"
                  className="h-full w-full object-contain"
                />
              </span>
              <div className="leading-tight">
                <p className="text-base font-extrabold tracking-tight text-amber sm:text-lg">
                  Manyata Enterprises
                </p>
                <p className="text-[10px] font-medium uppercase tracking-widest text-muted sm:text-xs">
                  Rooftop Solar · Odisha
                </p>
              </div>
            </Link>
          </div>
        </div>

        {/* Page header */}
        {(title || subtitle) && (
          <section className="border-b border-navy/10 bg-white py-6 lg:py-8">
            <div className="mx-auto max-w-[1400px] px-5 lg:px-8">
              {title && (
                <h1 className="text-2xl font-extrabold text-navy sm:text-3xl">
                  {title}
                </h1>
              )}
              {subtitle && (
                <p className="mt-2 text-sm text-muted">{subtitle}</p>
              )}
            </div>
          </section>
        )}

        <main className="min-w-0 flex-1">
          <div className="dashboard-page-content mx-auto min-w-0 max-w-[1400px] px-5 py-6 lg:px-8 lg:py-8">
            {/* Birthday celebration banner */}
            <BirthdayBanner birthdays={todaysBirthdays} />
            <HolidayReminderBanner holidays={upcomingHolidays} today={getFestivalToday()} />
            {children}
          </div>
        </main>

        <footer className="border-t border-navy/10 bg-white py-4 text-center text-xs text-muted">
          &copy; {new Date().getFullYear()} Manyata Enterprises &middot; Developed by First Track Solution Technologies
        </footer>
      </div>
    </div>
  );
}