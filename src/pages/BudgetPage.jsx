import { useState, useMemo } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  Settings,
  TrendingUp,
  TrendingDown,
  ChevronLeft,
  ChevronRight,
  Calendar,
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react'
import { useCategories } from '@/hooks/useCategories'
import { useTransactions, getMonthDateRange } from '@/hooks/useTransactions'
import { useBudgets } from '@/hooks/useBudgets'
import { INDONESIAN_MONTHS, getJakartaDate } from '@/lib/dateUtils'
import BudgetSection from '@/components/dashboard/BudgetSection'
import PageHeader from '@/components/common/PageHeader'
import Button from '@/components/ui/Button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const formatCurrency = (amount) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount || 0)
}

function parseInitialPeriod(monthParam, currentYear, currentMonth) {
  if (monthParam && /^\d{4}-\d{2}$/.test(monthParam)) {
    const [yrStr, moStr] = monthParam.split('-')
    const yr = Number(yrStr)
    const mo = Number(moStr) - 1
    const isValidMonth = mo >= 0 && mo <= 11
    const isNotFuture = yr < currentYear || (yr === currentYear && mo <= currentMonth)
    if (isValidMonth && isNotFuture && yr >= 2000) {
      return { year: yr, month: mo }
    }
  }
  return { year: currentYear, month: currentMonth }
}

function MonthNavigator({
  selectedMonth,
  selectedYear,
  currentMonth,
  currentYear,
  yearOptions,
  isCurrentMonth,
  isAtLatestMonth,
  onPrevMonth,
  onNextMonth,
  onSelectMonth,
  onSelectYear,
  onResetCurrentMonth,
  compact = false,
}) {
  return (
    <div
      className={`bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 ${
        compact ? 'p-1.5' : 'p-2 sm:p-2.5'
      }`}
    >
      <button
        type="button"
        onClick={onPrevMonth}
        className="w-9 h-9 rounded-xl bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center justify-center transition-colors cursor-pointer shrink-0"
        title="Bulan sebelumnya"
        aria-label="Bulan sebelumnya"
      >
        <ChevronLeft size={18} />
      </button>

      <div className="flex items-center justify-center gap-2 flex-wrap">
        {/* Dropdown Bulan */}
        <Select
          value={String(selectedMonth)}
          onValueChange={(val) => onSelectMonth(Number(val))}
        >
          <SelectTrigger
            aria-label="Filter Bulan"
            className="w-auto min-h-0 sm:min-h-0 h-9 gap-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700 px-3 py-1.5 text-xs md:text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-700/80 cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5">
              <Calendar size={13} className="text-slate-400 shrink-0" />
              <SelectValue />
            </span>
          </SelectTrigger>
          <SelectContent align="center" className="min-w-[140px]">
            {INDONESIAN_MONTHS.map((monthName, idx) => (
              <SelectItem
                key={monthName}
                value={String(idx)}
                disabled={selectedYear === currentYear && idx > currentMonth}
                className="text-xs font-medium cursor-pointer"
              >
                {monthName}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Dropdown Tahun */}
        <Select
          value={String(selectedYear)}
          onValueChange={(val) => onSelectYear(Number(val))}
        >
          <SelectTrigger
            aria-label="Filter Tahun"
            className="w-auto min-h-0 sm:min-h-0 h-9 gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700 px-3 py-1.5 text-xs md:text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-700/80 cursor-pointer"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="center" className="min-w-[96px]">
            {yearOptions.map((yr) => (
              <SelectItem
                key={yr}
                value={String(yr)}
                className="text-xs font-medium cursor-pointer"
              >
                {yr}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Tombol Cepat Kembali ke Bulan Ini */}
        {!isCurrentMonth && (
          <button
            type="button"
            onClick={onResetCurrentMonth}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-semibold bg-[#1A2C4C]/10 dark:bg-blue-500/20 text-[#1A2C4C] dark:text-blue-300 hover:bg-[#1A2C4C]/15 dark:hover:bg-blue-500/30 transition-colors cursor-pointer"
            title="Kembali ke bulan berjalan"
          >
            <RotateCcw size={12} />
            <span>Bulan Ini</span>
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={onNextMonth}
        disabled={isAtLatestMonth}
        className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors shrink-0 ${
          isAtLatestMonth
            ? 'bg-slate-50/60 dark:bg-slate-800/40 text-slate-300 dark:text-slate-600 cursor-not-allowed'
            : 'bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer'
        }`}
        title="Bulan berikutnya"
        aria-label="Bulan berikutnya"
      >
        <ChevronRight size={18} />
      </button>
    </div>
  )
}

export default function BudgetPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { categories } = useCategories()

  // Tanggal saat ini (timezone-safe Asia/Jakarta)
  const [{ month: currentMonth, year: currentYear }] = useState(() => {
    const now = getJakartaDate(new Date())
    return { month: now.getMonth(), year: now.getFullYear() }
  })

  // State filter periode bulanan (mendukung query param ?month=YYYY-MM dari Dashboard)
  const initialPeriod = useMemo(
    () => parseInitialPeriod(searchParams.get('month'), currentYear, currentMonth),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )
  const [selectedMonth, setSelectedMonth] = useState(initialPeriod.month)
  const [selectedYear, setSelectedYear] = useState(initialPeriod.year)
  const [statusFilter, setStatusFilter] = useState('all')

  const isCurrentMonth = selectedYear === currentYear && selectedMonth === currentMonth
  const isAtLatestMonth =
    selectedYear > currentYear || (selectedYear === currentYear && selectedMonth >= currentMonth)

  // Sinkronkan URL ?month=YYYY-MM agar mudah dibagikan / di-refresh
  const syncPeriodToUrl = (yr, mo) => {
    if (yr === currentYear && mo === currentMonth) {
      setSearchParams({}, { replace: true })
    } else {
      setSearchParams({ month: `${yr}-${String(mo + 1).padStart(2, '0')}` }, { replace: true })
    }
  }

  // Opsi tahun dinamis (4 tahun terakhir hingga tahun berjalan, tetap mencakup tahun yang sedang dipilih)
  const yearOptions = useMemo(() => {
    const startYear = Math.min(currentYear - 3, selectedYear)
    const years = []
    for (let y = startYear; y <= currentYear; y += 1) {
      years.push(y)
    }
    return years
  }, [currentYear, selectedYear])

  // Rentang tanggal YYYY-MM-DD sesuai bulan & tahun terpilih
  const selectedRange = useMemo(
    () => getMonthDateRange(selectedYear, selectedMonth),
    [selectedYear, selectedMonth]
  )

  const selectedPeriodLabel = `${INDONESIAN_MONTHS[selectedMonth]} ${selectedYear}`

  // Ambil transaksi pada bulan terpilih untuk kalkulasi konsumsi budget
  const { transactions: monthTransactions, loading: transactionsLoading } = useTransactions({
    startDate: selectedRange.startDate,
    endDate: selectedRange.endDate,
  })

  // Hitung status budget per kategori
  const { budgets, totalBudget, totalSpent, totalRemaining } = useBudgets(categories, monthTransactions)

  // Breakdown statistik Over vs Under Budget untuk kartu ringkasan desktop
  const { overCount, underCount, totalOverspend, totalUnderRemaining } = useMemo(() => {
    let oCount = 0
    let uCount = 0
    let overspend = 0
    let underRem = 0

    budgets.forEach((b) => {
      if (b.isOver) {
        oCount += 1
        overspend += Math.abs(b.remaining)
      } else {
        uCount += 1
        underRem += b.remaining
      }
    })

    return {
      overCount: oCount,
      underCount: uCount,
      totalOverspend: overspend,
      totalUnderRemaining: underRem,
    }
  }, [budgets])

  const handleSelectMonth = (nextMonth) => {
    setSelectedMonth(nextMonth)
    syncPeriodToUrl(selectedYear, nextMonth)
  }

  const handlePrevMonth = () => {
    const nextMonth = selectedMonth === 0 ? 11 : selectedMonth - 1
    const nextYear = selectedMonth === 0 ? selectedYear - 1 : selectedYear
    setSelectedMonth(nextMonth)
    setSelectedYear(nextYear)
    syncPeriodToUrl(nextYear, nextMonth)
  }

  const handleNextMonth = () => {
    if (isAtLatestMonth) return
    const nextMonth = selectedMonth === 11 ? 0 : selectedMonth + 1
    const nextYear = selectedMonth === 11 ? selectedYear + 1 : selectedYear
    setSelectedMonth(nextMonth)
    setSelectedYear(nextYear)
    syncPeriodToUrl(nextYear, nextMonth)
  }

  const handleYearChange = (nextYear) => {
    const clampedMonth = nextYear === currentYear && selectedMonth > currentMonth ? currentMonth : selectedMonth
    setSelectedYear(nextYear)
    setSelectedMonth(clampedMonth)
    syncPeriodToUrl(nextYear, clampedMonth)
  }

  const handleResetCurrentMonth = () => {
    setSelectedMonth(currentMonth)
    setSelectedYear(currentYear)
    syncPeriodToUrl(currentYear, currentMonth)
  }

  const handleToggleStatusTile = (target) => {
    setStatusFilter((prev) => (prev === target ? 'all' : target))
  }

  // Persentase keseluruhan konsumsi anggaran
  const overallPercentage = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0
  const clampedPercentage = Math.min(overallPercentage, 100)

  // Warna indikator bar: hijau (<75%), kuning (75-99%), merah (>=100%)
  const progressBarColor =
    overallPercentage >= 100
      ? 'bg-rose-500'
      : overallPercentage >= 75
      ? 'bg-amber-500'
      : 'bg-emerald-500'

  const monthNavigatorProps = {
    selectedMonth,
    selectedYear,
    currentMonth,
    currentYear,
    yearOptions,
    isCurrentMonth,
    isAtLatestMonth,
    onPrevMonth: handlePrevMonth,
    onNextMonth: handleNextMonth,
    onSelectMonth: handleSelectMonth,
    onSelectYear: handleYearChange,
    onResetCurrentMonth: handleResetCurrentMonth,
  }

  return (
    <div className="w-full pb-12 animate-fade-in relative">
      {/* 1A. Mobile Sticky Header (< md) */}
      <div className="md:hidden">
        <PageHeader
          title="Budget Progress"
          subtitle="Pantau batas limit & realisasi anggaran"
          showBack={true}
          onBack={() => navigate('/')}
          rightAction={
            <button
              type="button"
              onClick={() => navigate('/settings')}
              className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center transition-colors cursor-pointer shrink-0 shadow-xs"
              title="Atur Limit Kategori"
              aria-label="Atur Limit Kategori"
            >
              <Settings size={18} />
            </button>
          }
        />
      </div>

      {/* 1B. Desktop Header (>= md) dengan Inline Filter Bulan & Aksi */}
      <div className="hidden md:flex items-center justify-between gap-4 mb-8 flex-wrap xl:flex-nowrap">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Budget Progress
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Pantau batas limit & status over/under budget bulanan
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <MonthNavigator {...monthNavigatorProps} compact={true} />
          <Button
            variant="outline"
            icon={Settings}
            onClick={() => navigate('/settings')}
            className="h-12 rounded-2xl text-xs font-semibold px-4 whitespace-nowrap"
          >
            Atur Limit
          </Button>
        </div>
      </div>

      {/* 2. Mobile Month Filter Bar (< md) */}
      <div className="md:hidden mb-6">
        <MonthNavigator {...monthNavigatorProps} />
      </div>

      {/* 3. Responsive Content Grid: Single-column di Mobile/Tablet, 2-Column Bento di Desktop (lg+) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Kolom Kiri (Desktop Sticky): Summary Card + Breakdown Over/Under Budget */}
        <div className="lg:col-span-5 lg:sticky lg:top-8 space-y-5">
          {/* Konsolidasi Summary Card */}
          <div
            className={`bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 shadow-sm border border-slate-100 dark:border-slate-800 transition-opacity duration-200 ${
              transactionsLoading ? 'opacity-65' : 'opacity-100'
            }`}
          >
            {/* Bagian Atas: Label & Nominal Utama */}
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-slate-400 dark:text-slate-500 tracking-wider uppercase">
                  {isCurrentMonth
                    ? 'TOTAL LIMIT BULAN INI'
                    : `TOTAL LIMIT • ${selectedPeriodLabel.toUpperCase()}`}
                </p>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-800 dark:text-white tracking-tight mt-1">
                  {formatCurrency(totalBudget)}
                </h2>
              </div>
              <div className="text-right shrink-0">
                <span
                  className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold ${
                    overallPercentage >= 100
                      ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400'
                      : overallPercentage >= 75
                      ? 'bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400'
                      : 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400'
                  }`}
                >
                  {overallPercentage.toFixed(0)}% terpakai
                </span>
              </div>
            </div>

            {/* Bagian Tengah: Progress Bar Horizontal Tebal */}
            <div className="mt-5 space-y-1.5">
              <div className="h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-700 ease-out ${progressBarColor}`}
                  style={{ width: `${clampedPercentage}%` }}
                />
              </div>
            </div>

            {/* Bagian Bawah: Split View (2 Kolom: Terpakai & Sisa Anggaran) */}
            <div className="grid grid-cols-2 gap-4 mt-5 pt-4 border-t border-slate-50 dark:border-slate-800/80">
              {/* Kolom Kiri: Terpakai */}
              <div>
                <div className="flex items-center gap-1.5 text-slate-400 dark:text-slate-500">
                  <TrendingDown size={14} className="text-rose-500" />
                  <span className="text-[11px] sm:text-xs font-bold tracking-wider uppercase">
                    TERPAKAI
                  </span>
                </div>
                <p className="text-lg sm:text-xl font-bold text-rose-500 tracking-tight mt-1">
                  {formatCurrency(totalSpent)}
                </p>
              </div>

              {/* Kolom Kanan: Sisa Anggaran */}
              <div>
                <div className="flex items-center gap-1.5 text-slate-400 dark:text-slate-500">
                  <TrendingUp
                    size={14}
                    className={totalRemaining >= 0 ? 'text-emerald-500' : 'text-rose-500'}
                  />
                  <span className="text-[11px] sm:text-xs font-bold tracking-wider uppercase">
                    {totalRemaining >= 0 ? 'SISA ANGGARAN' : 'OVER BUDGET'}
                  </span>
                </div>
                <p
                  className={`text-lg sm:text-xl font-bold tracking-tight mt-1 ${
                    totalRemaining >= 0
                      ? 'text-emerald-500'
                      : 'text-rose-500'
                  }`}
                >
                  {formatCurrency(totalRemaining)}
                </p>
              </div>
            </div>
          </div>

          {/* Desktop/Tablet Interactive Breakdown Tiles: Over Budget vs Under Budget */}
          {budgets.length > 0 && (
            <div
              className={`hidden md:grid grid-cols-2 gap-4 transition-opacity duration-200 ${
                transactionsLoading ? 'opacity-65' : 'opacity-100'
              }`}
            >
              {/* Over Budget Tile */}
              <button
                type="button"
                onClick={() => handleToggleStatusTile('over')}
                className={`text-left bg-white dark:bg-slate-900 rounded-2xl p-4 shadow-sm border transition-all cursor-pointer hover:shadow-md ${
                  statusFilter === 'over'
                    ? 'border-rose-300 dark:border-rose-700 ring-2 ring-rose-500/20'
                    : 'border-slate-100 dark:border-slate-800 hover:border-rose-200 dark:hover:border-rose-900/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-500 flex items-center justify-center shrink-0">
                    <AlertTriangle size={17} />
                  </div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Over Budget
                  </span>
                </div>
                <p className="text-xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-3">
                  {overCount}{' '}
                  <span className="text-xs font-semibold text-slate-400">kategori</span>
                </p>
                <p
                  className={`text-xs font-semibold mt-1 truncate ${
                    overCount > 0
                      ? 'text-rose-500 dark:text-rose-400'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {overCount > 0 ? `Lebih ${formatCurrency(totalOverspend)}` : 'Semua dalam batas'}
                </p>
              </button>

              {/* Under Budget Tile */}
              <button
                type="button"
                onClick={() => handleToggleStatusTile('under')}
                className={`text-left bg-white dark:bg-slate-900 rounded-2xl p-4 shadow-sm border transition-all cursor-pointer hover:shadow-md ${
                  statusFilter === 'under'
                    ? 'border-emerald-300 dark:border-emerald-700 ring-2 ring-emerald-500/20'
                    : 'border-slate-100 dark:border-slate-800 hover:border-emerald-200 dark:hover:border-emerald-900/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-500 flex items-center justify-center shrink-0">
                    <CheckCircle2 size={17} />
                  </div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Under Budget
                  </span>
                </div>
                <p className="text-xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-3">
                  {underCount}{' '}
                  <span className="text-xs font-semibold text-slate-400">kategori</span>
                </p>
                <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 mt-1 truncate">
                  Sisa {formatCurrency(totalUnderRemaining)}
                </p>
              </button>
            </div>
          )}
        </div>

        {/* Kolom Kanan: Komponen Progress List Kategori (Interaktif + Filter Over/Under Budget) */}
        <div className="lg:col-span-7">
          <BudgetSection
            budgets={budgets}
            startDate={selectedRange.startDate}
            endDate={selectedRange.endDate}
            periodLabel={isCurrentMonth ? 'bulan ini' : selectedPeriodLabel}
            periodBadge={selectedPeriodLabel}
            showStatusFilter={true}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            loading={transactionsLoading}
          />
        </div>
      </div>
    </div>
  )
}
