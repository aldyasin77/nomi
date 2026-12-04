import { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import GlassCard from '../ui/GlassCard'
import BudgetProgressBar from './BudgetProgressBar'
import EmptyState from '../ui/EmptyState'
import CategoryDetailModal from './CategoryDetailModal'
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover'
import { Target, Info, CheckCircle2, AlertTriangle, ChevronRight } from 'lucide-react'

const STATUS_FILTERS = [
  { value: 'all', label: 'Semua' },
  { value: 'over', label: 'Over Budget' },
  { value: 'under', label: 'Under Budget' },
]

export default function BudgetSection({
  budgets,
  startDate,
  endDate,
  periodLabel = 'bulan ini',
  periodBadge,
  showStatusFilter = false,
  statusFilter: controlledStatusFilter,
  onStatusFilterChange,
  headerRight,
  viewAllTo,
  loading = false,
}) {
  const [selectedCategory, setSelectedCategory] = useState(null)
  const [infoOpen, setInfoOpen] = useState(false)
  const [internalStatusFilter, setInternalStatusFilter] = useState('all')

  const statusFilter = controlledStatusFilter ?? internalStatusFilter
  const setStatusFilter = onStatusFilterChange ?? setInternalStatusFilter

  const { overCount, underCount, displayedBudgets } = useMemo(() => {
    const list = budgets || []
    const over = list.filter((b) => b.isOver)
    const under = list.filter((b) => !b.isOver)

    let filtered = list
    if (showStatusFilter) {
      if (statusFilter === 'over') {
        filtered = [...over].sort((a, b) => b.rawPercentage - a.rawPercentage)
      } else if (statusFilter === 'under') {
        filtered = [...under].sort((a, b) => b.rawPercentage - a.rawPercentage)
      }
    }

    return {
      overCount: over.length,
      underCount: under.length,
      displayedBudgets: filtered,
    }
  }, [budgets, showStatusFilter, statusFilter])

  if (!budgets || budgets.length === 0) {
    return (
      <GlassCard className="p-6 animate-fade-in stagger-4">
        <div className="flex items-center justify-between gap-3 mb-6">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">Budget Progress</h3>
          {viewAllTo && (
            <Link
              to={viewAllTo}
              className="text-xs font-semibold text-[#1A2C4C] hover:text-[#312E81] flex items-center gap-0.5 group transition-colors"
            >
              <span>Detail</span>
              <ChevronRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
            </Link>
          )}
        </div>
        <EmptyState
          icon={Target}
          title="No budgets set"
          description="Set monthly limits on your categories in Settings"
        />
      </GlassCard>
    )
  }

  return (
    <>
      <GlassCard
        className={`p-6 animate-fade-in stagger-4 transition-opacity duration-200 ${
          loading ? 'opacity-65' : 'opacity-100'
        }`}
      >
        <div className={`flex items-center justify-between gap-3 flex-wrap ${showStatusFilter ? 'mb-4' : 'mb-6'}`}>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Budget Progress</h3>
            {periodBadge && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                {periodBadge}
              </span>
            )}
            {!showStatusFilter && overCount > 0 && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400">
                {overCount} over
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {headerRight}

            {/* Ikon Info Berwarna Biru dengan Hover / Click Tooltip Popover */}
            <Popover open={infoOpen} onOpenChange={setInfoOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  onClick={() => setInfoOpen((prev) => !prev)}
                  onMouseEnter={() => setInfoOpen(true)}
                  onMouseLeave={() => setInfoOpen(false)}
                  className="w-7 h-7 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-100/80 dark:border-blue-900/60 hover:bg-blue-100 dark:hover:bg-blue-900/80 flex items-center justify-center transition-colors cursor-pointer shadow-2xs shrink-0"
                  title="Informasi"
                  aria-label="Info cara melihat transaksi kategori"
                >
                  <Info size={15} strokeWidth={2.3} />
                </button>
              </PopoverTrigger>
              <PopoverContent
                side="top"
                align="end"
                sideOffset={6}
                className="!w-auto !max-w-[240px] px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xl select-none text-center"
              >
                Klik kategori untuk melihat transaksi
              </PopoverContent>
            </Popover>

            {viewAllTo && (
              <Link
                to={viewAllTo}
                className="text-xs font-semibold text-[#1A2C4C] dark:text-blue-300 hover:text-[#312E81] flex items-center gap-0.5 group transition-colors pl-1"
              >
                <span>Detail</span>
                <ChevronRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
              </Link>
            )}
          </div>
        </div>

        {/* Filter Status Over / Under Budget */}
        {showStatusFilter && (
          <div className="flex bg-slate-100/80 dark:bg-slate-800/80 p-1 rounded-2xl gap-1 mb-5 overflow-x-auto">
            {STATUS_FILTERS.map((opt) => {
              const count =
                opt.value === 'all'
                  ? budgets.length
                  : opt.value === 'over'
                  ? overCount
                  : underCount
              const isActive = statusFilter === opt.value

              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setStatusFilter(opt.value)}
                  className={`flex-1 min-w-fit inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <span>{opt.label}</span>
                  <span
                    className={`inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full text-[11px] font-bold ${
                      opt.value === 'over'
                        ? count > 0
                          ? 'bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400'
                          : 'bg-slate-200/70 text-slate-500 dark:bg-slate-600/60 dark:text-slate-300'
                        : opt.value === 'under'
                        ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400'
                        : 'bg-slate-200/70 text-slate-600 dark:bg-slate-600/60 dark:text-slate-200'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              )
            })}
          </div>
        )}

        {displayedBudgets.length === 0 ? (
          <div className="py-10 text-center px-4">
            <div
              className={`w-11 h-11 rounded-full flex items-center justify-center mx-auto mb-3 ${
                statusFilter === 'over'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-500'
                  : 'bg-rose-50 dark:bg-rose-950/40 text-rose-500'
              }`}
            >
              {statusFilter === 'over' ? (
                <CheckCircle2 className="w-5 h-5" />
              ) : (
                <AlertTriangle className="w-5 h-5" />
              )}
            </div>
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              {statusFilter === 'over'
                ? 'Tidak ada kategori over budget'
                : 'Tidak ada kategori under budget'}
            </p>
            <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">
              {statusFilter === 'over'
                ? `Semua pengeluaran kategori berada dalam batas anggaran pada ${periodLabel}.`
                : `Semua kategori melebihi batas anggaran pada ${periodLabel}.`}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {displayedBudgets.map((budget) => (
              <BudgetProgressBar
                key={budget.categoryId}
                categoryName={budget.categoryName}
                spent={budget.spent}
                limit={budget.limit}
                percentage={budget.rawPercentage}
                status={budget.status}
                onClick={() => setSelectedCategory(budget)}
              />
            ))}
          </div>
        )}
      </GlassCard>

      {/* Modal Detail Transaksi Kategori Terfilter */}
      <CategoryDetailModal
        isOpen={Boolean(selectedCategory)}
        onClose={() => setSelectedCategory(null)}
        category={selectedCategory}
        startDate={startDate}
        endDate={endDate}
        periodLabel={periodLabel}
      />
    </>
  )
}
