import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Zap } from "lucide-react";
import { motion, useInView } from "framer-motion";

const SCHEME_POINTS = [
  "Government of India flagship scheme for residential rooftop solar",
  "Central + Chhattisgarh State support through CSPDCL: ₹15,000 per kW, up to ₹30,000",
  "Up to 3 kW subsidy for residential consumers",
  "Easy process — transparent and fully digital",
];

// Totals are calculated (central + state) so they can never disagree with the parts.
// TODO: confirm the 1 kW / 2 kW state amounts with CSPDCL. Sources differ
// (₹15,000 per kW capped at ₹30,000, vs ₹10,000 per kW). 3 kW = ₹30,000 everywhere.
const RAW_TIERS = [
  { size: "1 kW", central: 30000, state: 15000 },
  { size: "2 kW", central: 60000, state: 30000 },
  { size: "3 kW", central: 78000, state: 30000, featured: true },
];
const SUBSIDY_TIERS = RAW_TIERS.map((t) => ({
  ...t,
  total: t.central + (t.state || 0),
}));
const MAX_TOTAL = SUBSIDY_TIERS[SUBSIDY_TIERS.length - 1].total;

// All colours for this section live here, so it is easy to tweak.
const T = {
  section: "bg-[#0B5563] text-white",
  eyebrow: "text-amber",
  heading: "text-white",
  bullet: "text-white/75",
  icon: "text-amber",
  divider: "border-white/15",
  stat: "text-amber",
  statLabel: "text-white/65",
  card: "border-white/15 bg-white/10",
  cardFeatured: "border-amber bg-white shadow-lg",
  sub: "text-white/65",
  subFeatured: "text-navy/60",
  total: "text-white",
  totalFeatured: "text-navy",
  meta: "text-white/70",
  metaFeatured: "text-navy/60",
  barCentral: "bg-white/60",
  barCentralFeatured: "bg-navy/70",
  barState: "bg-amber",
  pill: "bg-amber text-navy",
  noteChip: "bg-amber/20 text-amber",
  noteChipFeatured: "bg-success/10 text-success",
  foot: "text-white/55",
};

// Counts up from 0 to `value` once it scrolls into view.
function AnimatedNumber({ value, prefix = "", suffix = "", duration = 1200 }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!inView) return;
    let start = null;
    let raf;
    const step = (timestamp) => {
      if (start === null) start = timestamp;
      const progress = Math.min((timestamp - start) / duration, 1);
      setDisplay(Math.floor(progress * value));
      if (progress < 1) raf = requestAnimationFrame(step);
      else setDisplay(value);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [inView, value, duration]);

  return (
    <span ref={ref}>
      {prefix}
      {display.toLocaleString("en-IN")}
      {suffix}
    </span>
  );
}

const fadeUp = {
  initial: { opacity: 0, y: 28 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.2 },
};

const inr = (n) => "₹" + n.toLocaleString("en-IN");

export default function SubsidyChhattisgarh() {
  return (
    <section
      id="subsidy-chhattisgarh"
      className={`py-14 lg:py-20 ${T.section}`}
    >
      <div className="mx-auto max-w-[1200px] px-5 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-2 lg:gap-20">
          <div>
            <motion.div {...fadeUp} transition={{ duration: 0.5 }}>
              <span className={`text-2xl font-semibold ${T.eyebrow}`}>
                PM Surya Ghar Yojana — Chhattisgarh
              </span>
              <h2 className={`mt-3 text-3xl font-extrabold sm:text-4xl ${T.heading}`}>
                Government support, made simple
              </h2>
            </motion.div>

            <ul className="mt-7 space-y-4">
              {SCHEME_POINTS.map((point, i) => (
                <motion.li
                  key={point}
                  {...fadeUp}
                  transition={{ duration: 0.5, delay: i * 0.08 }}
                  className="flex items-start gap-3"
                >
                  <CheckCircle2 size={20} className={`mt-0.5 shrink-0 ${T.icon}`} />
                  <span className={T.bullet}>{point}</span>
                </motion.li>
              ))}
            </ul>

            <motion.div
              {...fadeUp}
              transition={{ duration: 0.5, delay: 0.35 }}
              className={`mt-10 grid grid-cols-2 gap-5 border-t pt-8 ${T.divider}`}
            >
              <div>
                <p className={`flex items-center gap-1.5 text-3xl font-extrabold sm:text-4xl ${T.stat}`}>
                  <Zap size={26} className="shrink-0" />
                  <AnimatedNumber value={300} />
                </p>
                <p className={`mt-1 text-sm ${T.statLabel}`}>
                  units of free electricity per month, designed through
                  rooftop solar generation and net metering
                </p>
              </div>
              <div>
                <p className={`text-3xl font-extrabold sm:text-4xl ${T.stat}`}>
                  ₹<AnimatedNumber value={MAX_TOTAL} />
                </p>
                <p className={`mt-1 text-sm ${T.statLabel}`}>
                  combined central + state subsidy on a 3 kW system
                </p>
              </div>
            </motion.div>
          </div>

          {/* Subsidy pricing cards */}
          <div className="grid gap-5">
            {SUBSIDY_TIERS.map((tier, i) => {
              const f = tier.featured;
              const centralPct = Math.round((tier.central / tier.total) * 100);
              return (
                <motion.div
                  key={tier.size}
                  {...fadeUp}
                  transition={{ duration: 0.5, delay: i * 0.1 }}
                  className={`rounded-2xl border p-6 transition-transform duration-300 hover:-translate-y-1 ${
                    f ? T.cardFeatured : T.card
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className={`text-sm font-semibold ${f ? T.subFeatured : T.sub}`}>
                        {tier.size} System
                      </p>
                      <p className={`mt-1 text-2xl font-extrabold sm:text-3xl ${f ? T.totalFeatured : T.total}`}>
                        ₹<AnimatedNumber value={tier.total} /> total subsidy
                      </p>
                    </div>
                    {f && (
                      <span className={`rounded-full px-3 py-1 text-xs font-bold ${T.pill}`}>
                        Most Popular
                      </span>
                    )}
                  </div>

                  <div className={`mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm ${f ? T.metaFeatured : T.meta}`}>
                    <span>Central: {inr(tier.central)}</span>
                    {tier.state ? (
                      <span>Chhattisgarh State: {inr(tier.state)}</span>
                    ) : null}
                    {tier.rate ? (
                      <span>System rate: {inr(tier.rate)}*</span>
                    ) : null}
                  </div>

                  {tier.state ? (
                    <div className="mt-4 flex h-1.5 overflow-hidden rounded-full">
                      <div
                        className={f ? T.barCentralFeatured : T.barCentral}
                        style={{ width: `${centralPct}%` }}
                      />
                      <div className={`flex-1 ${T.barState}`} />
                    </div>
                  ) : null}

                  {tier.stateNote ? (
                    <p className="mt-4">
                      <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${f ? T.noteChipFeatured : T.noteChip}`}>
                        {tier.stateNote}
                      </span>
                    </p>
                  ) : null}
                </motion.div>
              );
            })}
          </div>
        </div>

        <p className={`mt-8 text-xs ${T.foot}`}>
          *Subsidy as per central and state guidelines, subject to eligibility
          and change. System rates are indicative.
        </p>
      </div>
    </section>
  );
}