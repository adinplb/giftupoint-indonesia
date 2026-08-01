import { useEffect, useState } from 'react';
import { Check, Sparkles, Loader2, ChevronLeft, ChevronRight } from 'lucide-react';
import api from '../services/api';

export interface QuotaPlan {
  id: string;
  name: string;
  quota: number;
  price: number;
  original_price?: number | null;
  active_days?: number | null;
  description: string;
  features: string[];
  is_popular: boolean;
  badge?: string | null;
}

function formatRupiah(value: number): string {
  return new Intl.NumberFormat('id-ID').format(value);
}

const PLAN_ACCENT: Record<string, { ring: string; badgeBg: string; badgeText: string }> = {
  pemikat: { ring: 'ring-slate-200', badgeBg: 'bg-slate-100', badgeText: 'text-slate-600' },
  penglaris: { ring: 'ring-brand-primary', badgeBg: 'bg-brand-primary/10', badgeText: 'text-brand-primary' },
  primadona: { ring: 'ring-purple-300', badgeBg: 'bg-purple-100', badgeText: 'text-purple-700' },
  enterprise: { ring: 'ring-indigo-200', badgeBg: 'bg-indigo-100', badgeText: 'text-indigo-700' },
};

interface PricingTokenCardsProps {
  /** Called with the selected plan id when a CTA is clicked. If omitted, CTA links to /survey?plan=<id>. */
  onSelectPlan?: (planId: string) => void;
  /** Compact mode: single-card carousel with left/right navigation, used inside modals (e.g. top-up flow). */
  compact?: boolean;
  /** Override which plan is visually highlighted (ring + badge), independent of the backend's
   * is_popular flag — e.g. the dashboard top-up modal wants to steer existing merchants toward
   * Primadona while the public landing page keeps highlighting Penglaris (is_popular default). */
  highlightPlanId?: string;
  /** Plan ids to hide entirely from this render — e.g. the dashboard top-up grid hides
   * Enterprise (not self-service purchasable here) so 3 cards get more breathing room than 4. */
  excludePlanIds?: string[];
}

function PlanCard({ plan, onSelectPlan, highlighted, badgeOverride }: { plan: QuotaPlan; onSelectPlan?: (planId: string) => void; highlighted: boolean; badgeOverride?: string | null }) {
  const accent = PLAN_ACCENT[plan.id] || PLAN_ACCENT.pemikat;
  const isEnterprise = plan.id === 'enterprise';
  const badge = badgeOverride !== undefined ? badgeOverride : plan.badge;

  return (
    <div
      className={`relative flex flex-col p-6 bg-white border border-slate-200 rounded-3xl ${
        highlighted ? `ring-2 ${accent.ring} shadow-lg` : 'shadow-sm'
      }`}
    >
      {badge && (
        <div className={`absolute -top-3 left-6 inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold ${accent.badgeBg} ${accent.badgeText}`}>
          <Sparkles className="w-3 h-3" />
          {badge}
        </div>
      )}

      <h3 className="font-poppins text-xl font-bold text-slate-900 mt-2">{plan.name}</h3>
      <p className="text-sm text-slate-500 mt-2 leading-relaxed min-h-[3rem]">{plan.description}</p>

      <div className="mt-5">
        {isEnterprise ? (
          <div className="font-poppins text-3xl font-black text-slate-900">Hubungi Kami</div>
        ) : (
          <>
            <div className="flex items-baseline gap-2">
              <span className="font-poppins text-3xl font-black text-slate-900">
                Rp{formatRupiah(plan.price)}
              </span>
            </div>
            {plan.original_price && plan.original_price > plan.price && (
              <div className="text-sm text-slate-400 line-through mt-1">
                Rp{formatRupiah(plan.original_price)}
              </div>
            )}
            <div className="text-xs text-slate-500 mt-1">
              {plan.quota} Token &middot; Aktif {plan.active_days} Hari
            </div>
          </>
        )}
      </div>

      <ul className="mt-6 space-y-3 flex-1">
        {plan.features.map((feature, i) => (
          <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
            <Check className="w-4 h-4 text-brand-primary mt-0.5 shrink-0" />
            <span>{feature}</span>
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={() => {
          if (onSelectPlan) {
            onSelectPlan(plan.id);
          } else {
            window.location.href = `/survey?plan=${plan.id}`;
          }
        }}
        className={`mt-6 w-full py-3 px-4 rounded-2xl text-sm font-bold transition-all ${
          highlighted
            ? 'bg-brand-primary text-white hover:bg-brand-primary-hover shadow-md shadow-brand-primary/20'
            : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
        }`}
      >
        {isEnterprise ? 'Hubungi Tim Eksekutif' : `Pilih Paket ${plan.name}`}
      </button>
    </div>
  );
}

/**
 * Dashboard-only variant of the pricing cards (used by BillingView.jsx's top-up modal).
 * The public landing page uses components/Pricing.tsx instead, which matches the
 * references/ prototype's visual structure exactly.
 */
export default function PricingTokenCards({ onSelectPlan, compact = false, highlightPlanId, excludePlanIds }: PricingTokenCardsProps) {
  const [plans, setPlans] = useState<QuotaPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const visiblePlans = excludePlanIds ? plans.filter((p) => !excludePlanIds.includes(p.id)) : plans;

  const isHighlighted = (plan: QuotaPlan) =>
    highlightPlanId ? plan.id === highlightPlanId : plan.is_popular;
  const badgeFor = (plan: QuotaPlan) =>
    highlightPlanId ? (plan.id === highlightPlanId ? 'REKOMENDASI TERBAIK' : null) : plan.badge;

  useEffect(() => {
    let mounted = true;
    api.get('/quota/plans')
      .then((res) => {
        if (mounted) {
          setPlans(res.data);
          setActiveIndex(0);
        }
      })
      .catch(() => {
        if (mounted) setError(true);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="w-8 h-8 text-brand-primary animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <p className="text-center text-slate-500 py-16">
        Gagal memuat paket kuota. Silakan coba lagi nanti.
      </p>
    );
  }

  if (compact) {
    const activePlan = visiblePlans[activeIndex];
    if (!activePlan) return null;

    return (
      <div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
            disabled={activeIndex === 0}
            aria-label="Paket sebelumnya"
            className="shrink-0 h-10 w-10 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <div className="flex-1">
            <PlanCard plan={activePlan} onSelectPlan={onSelectPlan} highlighted={isHighlighted(activePlan)} badgeOverride={badgeFor(activePlan)} />
          </div>

          <button
            type="button"
            onClick={() => setActiveIndex((i) => Math.min(visiblePlans.length - 1, i + 1))}
            disabled={activeIndex === visiblePlans.length - 1}
            aria-label="Paket berikutnya"
            className="shrink-0 h-10 w-10 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center justify-center gap-1.5 mt-5">
          {visiblePlans.map((plan, i) => (
            <button
              key={plan.id}
              type="button"
              onClick={() => setActiveIndex(i)}
              aria-label={`Ke paket ${plan.name}`}
              className={`h-1.5 rounded-full transition-all ${
                i === activeIndex ? 'w-6 bg-brand-primary' : 'w-1.5 bg-slate-200 hover:bg-slate-300'
              }`}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {visiblePlans.map((plan) => (
        <PlanCard key={plan.id} plan={plan} onSelectPlan={onSelectPlan} highlighted={isHighlighted(plan)} badgeOverride={badgeFor(plan)} />
      ))}
    </div>
  );
}
