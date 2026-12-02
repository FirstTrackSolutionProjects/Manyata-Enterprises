import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ChevronDown, ChevronUp } from "lucide-react";

// Adjust these paths to wherever your section files live
import SchemeSubsidy from "./SchemeSubsidy"; // Odisha
import SubsidyWestbengal from "./SubsidyWestbengal";
import SubsidyUP from "./SubsidyUP";
import SubsidyMaharastra from "./SubsidyMaharastra";
import SubsidyAssam from "./SubsidyAssam";
import SubsidyMP from "./SubsidyMP";
import SubsidyChhattisgarh from "./SubsidyChhattisgarh";

// Height (px) of your sticky Navbar. If the tab bar overlaps the navbar or
// leaves a gap under it, change this number.
const NAV_OFFSET = 72;
// Height (px) of the tab bar itself (used so scrolled-to sections aren't hidden under it).
const TAB_BAR_HEIGHT = 64;

// How many state sections are shown before "View other states" is clicked.
const DEFAULT_VISIBLE = 3;

// Order = page order. `bg` is the section's background (used for the tab colour),
// `dark` decides whether the tab text is white or navy when selected.
const STATES = [
  { id: "odisha", label: "Odisha", bg: "#0B1F3A", dark: true, Section: SchemeSubsidy },
  { id: "west-bengal", label: "West Bengal", bg: "#FFF4E0", dark: false, Section: SubsidyWestbengal },
  { id: "uttar-pradesh", label: "Uttar Pradesh", bg: "#0E5A45", dark: true, Section: SubsidyUP },
  { id: "maharashtra", label: "Maharashtra", bg: "#FDE8D3", dark: false, Section: SubsidyMaharastra },
  { id: "assam", label: "Assam", bg: "#7A1F2B", dark: true, Section: SubsidyAssam },
  { id: "madhya-pradesh", label: "Madhya Pradesh", bg: "#EDE7F6", dark: false, Section: SubsidyMP },
  { id: "chhattisgarh", label: "Chhattisgarh", bg: "#0B5563", dark: true, Section: SubsidyChhattisgarh },
];

export default function SubsidyStates() {
  const [expanded, setExpanded] = useState(false); // "View other states" clicked
  const [extra, setExtra] = useState([]); // hidden states opened one by one from a tab
  const [active, setActive] = useState(STATES[0].id);
  const [pendingScroll, setPendingScroll] = useState(null);

  const navRef = useRef(null);
  const moreRef = useRef(null);
  const sectionRefs = useRef({});
  const tabRefs = useRef({});
  const lockRef = useRef(false); // pauses scroll-spy while we scroll on purpose
  const lockTimer = useRef(null);

  const visible = STATES.filter(
    (s, i) => expanded || i < DEFAULT_VISIBLE || extra.includes(s.id)
  );
  const hidden = STATES.filter((s) => !visible.includes(s));
  const isOpen = visible.length > DEFAULT_VISIBLE;
  const visibleKey = visible.map((s) => s.id).join(",");

  const lockSpy = () => {
    lockRef.current = true;
    clearTimeout(lockTimer.current);
    lockTimer.current = setTimeout(() => {
      lockRef.current = false;
    }, 1000);
  };

  // Back to the original view (only the default sections), then scroll to the button.
  const showFewer = () => {
    lockSpy();
    setExpanded(false);
    setExtra([]);
    setActive(STATES[DEFAULT_VISIBLE - 1].id);
    requestAnimationFrame(() =>
      moreRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })
    );
  };

  // Tab click: select it; if its section is hidden, open just that one; then scroll to it.
  const selectState = (id) => {
    setActive(id);
    if (!visible.some((s) => s.id === id)) setExtra((prev) => [...prev, id]);
    setPendingScroll(id);
  };

  useEffect(() => {
    if (!pendingScroll) return;
    lockSpy();
    sectionRefs.current[pendingScroll]?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
    setPendingScroll(null);
  }, [pendingScroll]);

  // Scroll-spy: highlight the tab of the section that is in the middle of the screen.
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        if (lockRef.current) return;
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(e.target.dataset.state);
        });
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );
    Object.values(sectionRefs.current).forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, [visibleKey]);

  // Keep the active tab in view inside the (sideways-scrolling) tab bar on phones.
  useEffect(() => {
    const bar = navRef.current;
    const tab = tabRefs.current[active];
    if (!bar || !tab) return;
    bar.scrollTo({
      left: tab.offsetLeft - (bar.clientWidth - tab.clientWidth) / 2,
      behavior: "smooth",
    });
  }, [active]);

  // Esc -> back to the default sections. (No outside-click collapse, so scrolling
  // or tapping on a phone can never close the section you are reading.)
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") showFewer();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  return (
    <div id="scheme" style={{ scrollMarginTop: NAV_OFFSET }}>
      {/* Heading */}
      <div className="bg-offwhite pb-8 pt-14 lg:pb-10 lg:pt-20">
        <div className="mx-auto max-w-[1200px] px-5 text-center lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.5 }}
          >
            <span className="text-sm font-semibold text-amber">
              PM Surya Ghar Yojana
            </span>
            <h2 className="mt-2 text-3xl font-extrabold text-navy sm:text-4xl">
              Solar subsidy in your state
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-navy/60 sm:text-base">
              Choose your state to see the central and state subsidy for 1, 2
              and 3 kW rooftop systems.
            </p>
          </motion.div>
        </div>
      </div>

      {/* State tabs — pinned under the navbar while you scroll through the sections */}
      <div
        className="sticky z-30 border-y border-navy/10 bg-white/90 backdrop-blur"
        style={{ top: NAV_OFFSET }}
      >
        <nav
          ref={navRef}
          aria-label="Choose a state"
          className="relative overflow-x-auto px-5 py-3 [scrollbar-width:none] lg:px-8 [&::-webkit-scrollbar]:hidden"
        >
          <div className="mx-auto flex w-max gap-2">
            {STATES.map((s) => {
              const isActive = active === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  ref={(el) => {
                    tabRefs.current[s.id] = el;
                  }}
                  aria-current={isActive ? "true" : undefined}
                  onClick={() => selectState(s.id)}
                  style={isActive ? { backgroundColor: s.bg } : undefined}
                  className={`flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold transition-all duration-300 ${
                    isActive
                      ? `${s.dark ? "text-white" : "text-navy"} shadow-md ring-2 ring-amber`
                      : "bg-white text-navy ring-1 ring-navy/15 hover:ring-amber"
                  }`}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full ring-1 ring-black/15"
                    style={{ backgroundColor: s.bg }}
                  />
                  {s.label}
                </button>
              );
            })}
          </div>
        </nav>
      </div>

      {/* State sections */}
      {visible.map((s) => {
        const Section = s.Section;
        const isExtra = STATES.indexOf(s) >= DEFAULT_VISIBLE;
        const Wrapper = isExtra ? motion.div : "div";
        const extraProps = isExtra
          ? {
              initial: { opacity: 0 },
              animate: { opacity: 1 },
              transition: { duration: 0.4 },
            }
          : {};
        return (
          <Wrapper
            key={s.id}
            id={`subsidy-${s.id}`}
            data-state={s.id}
            ref={(el) => {
              sectionRefs.current[s.id] = el;
            }}
            style={{ scrollMarginTop: NAV_OFFSET + TAB_BAR_HEIGHT }}
            {...extraProps}
          >
            <Section />
          </Wrapper>
        );
      })}

      {/* Buttons + disclaimer */}
      <div
        ref={moreRef}
        className="bg-offwhite px-5 py-10 text-center"
        style={{ scrollMarginTop: NAV_OFFSET + TAB_BAR_HEIGHT }}
      >
        <div className="flex flex-wrap items-center justify-center gap-3">
          {hidden.length > 0 && (
            <button
              type="button"
              onClick={() => setExpanded(true)}
              aria-expanded="false"
              className="inline-flex items-center gap-2 rounded-full bg-navy px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-navy-light"
            >
              View other states ({hidden.length})
              <ChevronDown size={16} />
            </button>
          )}
          {isOpen && (
            <button
              type="button"
              onClick={showFewer}
              aria-expanded="true"
              className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold text-navy ring-1 ring-navy/20 transition-colors hover:ring-amber"
            >
              Show fewer states
              <ChevronUp size={16} />
            </button>
          )}
        </div>

        {hidden.length > 0 && (
          <p className="mt-3 text-xs text-navy/50">
            {hidden.map((s) => s.label).join(" · ")}
          </p>
        )}

        <p className="mx-auto mt-6 max-w-2xl text-xs text-navy/45">
          Subsidy amounts follow central and state guidelines and can change.
          Final eligibility and amounts are confirmed at application.
        </p>
      </div>
    </div>
  );
}