import { MainLayout } from "@/components/layout/main-layout";
import { useQuery } from "@tanstack/react-query";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  Area,
  AreaChart,
} from "recharts";
import {
  Users,
  ChefHat,
  Activity,
  Star,
  Timer,
  TrendingUp,
  AlertTriangle,
  Loader2,
  Send,
  Repeat,
  Flame,
  Clock,
  Eye,
  UserPlus,
  LogIn,
  Target,
  Heart,
  Share2,
  CircleDollarSign,
  TrendingDown,
  ArrowDown,
} from "lucide-react";
import { format, parseISO } from "date-fns";
import { ru } from "date-fns/locale";

const PRIMARY = "hsl(24 95% 53%)";
const PRIMARY_SOFT = "hsl(24 95% 53% / 0.15)";
const SECONDARY = "hsl(45 93% 47%)";
const ACCENT = "hsl(15 80% 55%)";
const SUCCESS = "hsl(142 71% 45%)";
const INFO = "hsl(200 90% 40%)";
const PALETTE = [PRIMARY, SECONDARY, ACCENT, SUCCESS, INFO, "hsl(280 70% 55%)", "hsl(340 75% 55%)", "hsl(180 60% 45%)"];

interface Dashboard {
  generatedAt: string;
  overview: {
    totalUsers: number;
    newUsers7: number;
    newUsers30: number;
    activeUsers: number;
    activationRate: number;
    telegramLinked: number;
    telegramLinkedShare: number;
    usersWithDiet: number;
    totalCooks: number;
    cooks7: number;
    cooks30: number;
    cooksPerActiveUser: number;
    avgRating: number;
    avgCookTime: number;
    dau: number;
    wau: number;
    mau: number;
    stickiness: number;
  };
  timeline: Array<{ date: string; newUsers: number; cooks: number; activeUsers: number }>;
  topCategories: Array<{ category: string; count: number }>;
  topIngredients: Array<{ ingredient: string; count: number }>;
  cooksPerUserHist: Array<{ bucket: string; users: number }>;
  retention: { cohortSize: number; d1: number; d7: number; d30: number };
  hourHistogram: Array<{ hour: number; count: number }>;
  health: {
    inactiveUsers: number;
    inactiveShare: number;
    ratedShare: number;
    lowRatedShare: number;
    telegramUnlinkedShare: number;
  };
}

function useDashboard() {
  return useQuery<Dashboard>({
    queryKey: ["analytics-dashboard"],
    queryFn: async () => {
      const res = await fetch(`${import.meta.env.BASE_URL}api/analytics/dashboard`, {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to load analytics");
      return res.json();
    },
    refetchInterval: 60_000,
  });
}

interface FunnelData {
  generatedAt: string;
  funnel: Array<{
    key: string;
    stage: string;
    label: string;
    description: string;
    value: number;
    hint?: string;
    fromTop: number;
    fromPrev: number;
    dropoff: number;
  }>;
  aarrr: {
    acquisition: {
      visitors: number;
      visitors30: number;
      visits30: number;
      totalVisits: number;
      signups: number;
      signups30: number;
      visitToSignupRate: number;
    };
    activation: {
      returnedUsers: number;
      activatedUsers: number;
      activatedWithin7: number;
      activationRate: number;
      weekOneActivationRate: number;
      medianTimeToFirstCookMinutes: number;
    };
    retention: {
      repeatUsers: number;
      powerUsers: number;
      retainedMultiWeek: number;
      repeatRate: number;
      d1: number;
      d7: number;
      d30: number;
      cohortSize: number;
    };
    referral: { telegramLinked: number; telegramShare: number };
    revenue: { powerUsers: number; powerUserShare: number; note: string };
    churn: { eligible: number; churned: number; churnRate: number; retainedRate: number };
  };
}

function useFunnel() {
  return useQuery<FunnelData>({
    queryKey: ["analytics-funnel"],
    queryFn: async () => {
      const res = await fetch(`${import.meta.env.BASE_URL}api/analytics/funnel`, {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to load funnel");
      return res.json();
    },
    refetchInterval: 60_000,
  });
}

const STAGE_ICONS: Record<string, React.ElementType> = {
  visitors: Eye,
  signups: UserPlus,
  returned: LogIn,
  activated: Target,
  repeat: Repeat,
  retained: Heart,
};

const STAGE_COLORS: Record<string, string> = {
  visitors: "hsl(200 90% 40%)",
  signups: "hsl(180 60% 40%)",
  returned: "hsl(160 65% 40%)",
  activated: "hsl(24 95% 53%)",
  repeat: "hsl(15 80% 55%)",
  retained: "hsl(340 75% 55%)",
};

interface KpiProps {
  icon: React.ElementType;
  label: string;
  value: string | number;
  delta?: string;
  hint?: string;
  tone?: "default" | "warn" | "good";
}

function Kpi({ icon: Icon, label, value, delta, hint, tone = "default" }: KpiProps) {
  const toneClass =
    tone === "warn"
      ? "text-amber-600 bg-amber-500/10"
      : tone === "good"
        ? "text-emerald-600 bg-emerald-500/10"
        : "text-primary bg-primary/10";
  return (
    <div className="bg-card rounded-3xl p-5 border shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-3">
        <div className={`w-11 h-11 rounded-2xl flex items-center justify-center ${toneClass}`}>
          <Icon className="w-5 h-5" />
        </div>
        {delta ? (
          <span className="text-xs font-medium px-2 py-1 rounded-full bg-secondary text-secondary-foreground">
            {delta}
          </span>
        ) : null}
      </div>
      <div className="mt-4 text-3xl font-bold tracking-tight tabular-nums">{value}</div>
      <div className="text-sm text-muted-foreground mt-1">{label}</div>
      {hint ? <div className="text-xs text-muted-foreground/80 mt-2">{hint}</div> : null}
    </div>
  );
}

function Section({
  title,
  description,
  children,
  className = "",
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`bg-card rounded-3xl p-6 border shadow-sm ${className}`}
    >
      <div className="mb-4">
        <h3 className="text-lg font-bold tracking-tight">{title}</h3>
        {description ? (
          <p className="text-sm text-muted-foreground mt-1">{description}</p>
        ) : null}
      </div>
      {children}
    </section>
  );
}

function formatDate(d: string) {
  try {
    return format(parseISO(d), "d MMM", { locale: ru });
  } catch {
    return d;
  }
}

export default function Analytics() {
  const { data, isLoading, error } = useDashboard();
  const { data: funnelData } = useFunnel();

  if (isLoading || !data) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center min-h-[60vh] text-muted-foreground">
          <Loader2 className="w-6 h-6 animate-spin mr-3" />
          Загружаем продуктовую аналитику…
        </div>
      </MainLayout>
    );
  }

  if (error) {
    return (
      <MainLayout>
        <div className="text-destructive">Не удалось загрузить аналитику.</div>
      </MainLayout>
    );
  }

  const { overview, timeline, topCategories, topIngredients, cooksPerUserHist, retention, hourHistogram, health } = data;

  return (
    <MainLayout>
      <div className="space-y-8">
        <header className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-medium mb-3">
              <Activity className="w-3.5 h-3.5" /> Продуктовая аналитика
            </div>
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
              Дашборд RecipeWise
            </h1>
            <p className="text-muted-foreground mt-2 max-w-2xl">
              Ключевые показатели аудитории, активности и здоровья продукта.
              Данные обновляются каждую минуту из боевой базы.
            </p>
          </div>
          <div className="text-xs text-muted-foreground">
            Обновлено: {format(parseISO(data.generatedAt), "d MMMM, HH:mm", { locale: ru })}
          </div>
        </header>

        {/* AARRR Funnel */}
        {funnelData ? <AarrrFunnel data={funnelData} /> : null}

        {/* Audience KPIs */}
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-3">
            Аудитория
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Kpi
              icon={Users}
              label="Всего пользователей"
              value={overview.totalUsers}
              delta={`+${overview.newUsers7} за 7 дн`}
            />
            <Kpi
              icon={TrendingUp}
              label="Новых за 30 дней"
              value={overview.newUsers30}
              hint="Из них активировались — см. Activation"
            />
            <Kpi
              icon={Activity}
              label="Активных пользователей"
              value={overview.activeUsers}
              delta={`${overview.activationRate}% активация`}
              tone={overview.activationRate >= 50 ? "good" : overview.activationRate >= 25 ? "default" : "warn"}
              hint="Хотя бы один приготовленный рецепт"
            />
            <Kpi
              icon={Send}
              label="Привязали Telegram"
              value={overview.telegramLinked}
              delta={`${overview.telegramLinkedShare}%`}
              tone={overview.telegramLinkedShare >= 30 ? "good" : "default"}
            />
          </div>
        </div>

        {/* Engagement KPIs */}
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-3">
            Использование продукта
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Kpi icon={ChefHat} label="Всего готовок" value={overview.totalCooks} delta={`+${overview.cooks7} за 7 дн`} />
            <Kpi
              icon={Repeat}
              label="Готовок на активного"
              value={overview.cooksPerActiveUser}
              hint="Глубина использования"
              tone={overview.cooksPerActiveUser >= 3 ? "good" : "default"}
            />
            <Kpi
              icon={Star}
              label="Средняя оценка"
              value={overview.avgRating || "—"}
              hint={`Оценено ${health.ratedShare}% готовок`}
              tone={overview.avgRating >= 4 ? "good" : overview.avgRating >= 3 ? "default" : "warn"}
            />
            <Kpi
              icon={Timer}
              label="Среднее время"
              value={`${overview.avgCookTime} мин`}
              hint="Длительность одного рецепта"
            />
          </div>
        </div>

        {/* Retention / DAU */}
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-3">
            Регулярность
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Kpi icon={Flame} label="DAU" value={overview.dau} hint="Активны сегодня" />
            <Kpi icon={Users} label="WAU" value={overview.wau} hint="За 7 дней" />
            <Kpi icon={Users} label="MAU" value={overview.mau} hint="За 30 дней" />
            <Kpi
              icon={Activity}
              label="Stickiness DAU/MAU"
              value={`${overview.stickiness}%`}
              tone={overview.stickiness >= 20 ? "good" : overview.stickiness >= 10 ? "default" : "warn"}
              hint="Доля MAU, заходящих ежедневно"
            />
          </div>
        </div>

        {/* Timeseries */}
        <div className="grid lg:grid-cols-3 gap-6">
          <Section
            title="Активность за 30 дней"
            description="Готовки, новые пользователи и DAU по дням"
            className="lg:col-span-2"
          >
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={timeline} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="cooksGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={PRIMARY} stopOpacity={0.4} />
                    <stop offset="100%" stopColor={PRIMARY} stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="usersGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={INFO} stopOpacity={0.3} />
                    <stop offset="100%" stopColor={INFO} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="hsl(40 15% 90%)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="date" tickFormatter={formatDate} tick={{ fontSize: 11 }} stroke="hsl(20 10% 50%)" />
                <YAxis tick={{ fontSize: 11 }} stroke="hsl(20 10% 50%)" allowDecimals={false} />
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: "1px solid hsl(40 15% 85%)" }}
                  labelFormatter={(d) => format(parseISO(d as string), "d MMMM yyyy", { locale: ru })}
                  formatter={(value: number, name: string) => {
                    const map: Record<string, string> = {
                      cooks: "Готовок",
                      newUsers: "Новых пользователей",
                      activeUsers: "Активных",
                    };
                    return [value, map[name] ?? name];
                  }}
                />
                <Legend
                  formatter={(value) => {
                    const map: Record<string, string> = {
                      cooks: "Готовки",
                      newUsers: "Новые пользователи",
                      activeUsers: "Активные пользователи",
                    };
                    return <span className="text-xs text-muted-foreground">{map[value as string] ?? value}</span>;
                  }}
                />
                <Area type="monotone" dataKey="cooks" stroke={PRIMARY} fill="url(#cooksGrad)" strokeWidth={2} />
                <Area type="monotone" dataKey="newUsers" stroke={INFO} fill="url(#usersGrad)" strokeWidth={2} />
                <Line type="monotone" dataKey="activeUsers" stroke={SUCCESS} strokeWidth={2} dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </Section>

          <Section
            title="Удержание новых пользователей"
            description={`Когорта: ${retention.cohortSize} пользователей`}
          >
            <div className="space-y-4">
              {[
                { label: "День 1", value: retention.d1, hint: "Сготовили в первые сутки" },
                { label: "День 7", value: retention.d7, hint: "Вернулись в первую неделю" },
                { label: "День 30", value: retention.d30, hint: "Активны в первый месяц" },
              ].map((r) => (
                <div key={r.label}>
                  <div className="flex items-center justify-between mb-1.5">
                    <div>
                      <div className="text-sm font-semibold">{r.label}</div>
                      <div className="text-xs text-muted-foreground">{r.hint}</div>
                    </div>
                    <div className="text-2xl font-bold tabular-nums">{r.value}%</div>
                  </div>
                  <div className="h-2 bg-secondary rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full transition-all"
                      style={{ width: `${Math.min(100, r.value)}%` }}
                    />
                  </div>
                </div>
              ))}
              {retention.cohortSize === 0 ? (
                <p className="text-xs text-muted-foreground italic">
                  Пока недостаточно данных: нужны пользователи, зарегистрированные более суток назад.
                </p>
              ) : null}
            </div>
          </Section>
        </div>

        {/* Categories + Hour distribution */}
        <div className="grid lg:grid-cols-2 gap-6">
          <Section
            title="Популярные категории"
            description="Что люди готовят чаще всего"
          >
            {topCategories.length === 0 ? (
              <EmptyState message="Пока ни одного блюда" />
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={topCategories}
                    dataKey="count"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={95}
                    paddingAngle={2}
                  >
                    {topCategories.map((_, i) => (
                      <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ borderRadius: 12, border: "1px solid hsl(40 15% 85%)" }}
                    formatter={(value: number, name: string) => [value, name]}
                  />
                  <Legend
                    iconType="circle"
                    wrapperStyle={{ fontSize: 12 }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </Section>

          <Section
            title="Время приготовления (час дня)"
            description="Когда пользователи реально готовят"
          >
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={hourHistogram} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid stroke="hsl(40 15% 90%)" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="hour"
                  tick={{ fontSize: 10 }}
                  stroke="hsl(20 10% 50%)"
                  tickFormatter={(h) => `${h}`}
                />
                <YAxis tick={{ fontSize: 11 }} stroke="hsl(20 10% 50%)" allowDecimals={false} />
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: "1px solid hsl(40 15% 85%)" }}
                  labelFormatter={(h) => `${h}:00 — ${h}:59`}
                  formatter={(v: number) => [v, "Готовок"]}
                />
                <Bar dataKey="count" fill={PRIMARY} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Section>
        </div>

        {/* Cohort distribution + Top ingredients */}
        <div className="grid lg:grid-cols-2 gap-6">
          <Section
            title="Распределение пользователей по числу готовок"
            description="Сколько пользователей попадает в каждую группу глубины использования"
          >
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={cooksPerUserHist} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid stroke="hsl(40 15% 90%)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="bucket" tick={{ fontSize: 11 }} stroke="hsl(20 10% 50%)" />
                <YAxis tick={{ fontSize: 11 }} stroke="hsl(20 10% 50%)" allowDecimals={false} />
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: "1px solid hsl(40 15% 85%)" }}
                  formatter={(v: number) => [v, "Пользователей"]}
                  labelFormatter={(l) => `Готовок: ${l}`}
                />
                <Bar dataKey="users" fill={INFO} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Section>

          <Section
            title="Топ-10 ингредиентов"
            description="Что чаще всего используют в рецептах"
          >
            {topIngredients.length === 0 ? (
              <EmptyState message="Пока нет данных об ингредиентах" />
            ) : (
              <div className="space-y-2.5">
                {topIngredients.map((ing, i) => {
                  const max = topIngredients[0]?.count ?? 1;
                  const pct = (ing.count / max) * 100;
                  return (
                    <div key={ing.ingredient} className="space-y-1">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium capitalize">
                          {i + 1}. {ing.ingredient}
                        </span>
                        <span className="text-muted-foreground tabular-nums">{ing.count}</span>
                      </div>
                      <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${pct}%`, background: PRIMARY }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Section>
        </div>

        {/* Health signals */}
        <Section
          title="Здоровье продукта"
          description="Сигналы, требующие внимания продуктовой команды"
        >
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
            <HealthTile
              label="Неактивные пользователи"
              value={`${health.inactiveShare}%`}
              detail={`${health.inactiveUsers} человек ни разу не приготовили`}
              level={health.inactiveShare >= 50 ? "high" : health.inactiveShare >= 25 ? "mid" : "low"}
            />
            <HealthTile
              label="Готовки без оценки"
              value={`${100 - health.ratedShare}%`}
              detail={`Оценено только ${health.ratedShare}% готовок`}
              level={health.ratedShare < 30 ? "high" : health.ratedShare < 60 ? "mid" : "low"}
            />
            <HealthTile
              label="Низкие оценки (≤2★)"
              value={`${health.lowRatedShare}%`}
              detail="Доля плохих оценок среди оценённых"
              level={health.lowRatedShare >= 25 ? "high" : health.lowRatedShare >= 10 ? "mid" : "low"}
            />
            <HealthTile
              label="Без Telegram-бота"
              value={`${health.telegramUnlinkedShare}%`}
              detail="Канал реактивации не используется"
              level={health.telegramUnlinkedShare >= 70 ? "high" : health.telegramUnlinkedShare >= 40 ? "mid" : "low"}
            />
          </div>
        </Section>
      </div>
    </MainLayout>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="h-[280px] flex items-center justify-center text-sm text-muted-foreground">
      {message}
    </div>
  );
}

function HealthTile({
  label,
  value,
  detail,
  level,
}: {
  label: string;
  value: string;
  detail: string;
  level: "low" | "mid" | "high";
}) {
  const styles = {
    low: "border-emerald-500/30 bg-emerald-500/5 text-emerald-700 dark:text-emerald-400",
    mid: "border-amber-500/30 bg-amber-500/5 text-amber-700 dark:text-amber-400",
    high: "border-red-500/30 bg-red-500/5 text-red-700 dark:text-red-400",
  }[level];

  return (
    <div className={`rounded-2xl border p-4 ${styles}`}>
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wider opacity-80">
          {label}
        </span>
        {level === "high" ? <AlertTriangle className="w-4 h-4" /> : null}
      </div>
      <div className="text-3xl font-bold mt-2 tabular-nums">{value}</div>
      <div className="text-xs mt-1 opacity-80">{detail}</div>
    </div>
  );
}

void Clock;
void Share2;
void CircleDollarSign;

function AarrrFunnel({ data }: { data: FunnelData }) {
  const { funnel, aarrr } = data;
  const maxValue = Math.max(...funnel.map((f) => f.value), 1);
  const widthPct = (v: number) =>
    Math.max(8, Math.round((v / maxValue) * 100));

  return (
    <div className="bg-card rounded-3xl p-6 md:p-8 border shadow-sm">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-3 mb-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-medium mb-3">
            <Target className="w-3.5 h-3.5" /> AARRR — путь клиента
          </div>
          <h2 className="text-2xl font-bold tracking-tight">
            Продуктовая воронка
          </h2>
          <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
            От первого визита на лендинг до постоянного использования и оттока.
            Конверсия каждого шага считается по реальным данным БД.
          </p>
        </div>
        <div className="text-xs text-muted-foreground bg-secondary rounded-xl px-3 py-2">
          Когорта retention: {aarrr.retention.cohortSize} пользователей
        </div>
      </div>

      {/* Funnel visualization */}
      <div className="space-y-2 mb-8">
        {funnel.map((s, i) => {
          const Icon = STAGE_ICONS[s.key] ?? Activity;
          const color = STAGE_COLORS[s.key] ?? PRIMARY;
          const isFirst = i === 0;
          return (
            <div key={s.key}>
              {!isFirst ? (
                <div className="flex items-center gap-2 text-xs text-muted-foreground py-1.5 ml-4">
                  <ArrowDown className="w-3.5 h-3.5" />
                  <span className="font-medium tabular-nums">
                    {s.fromPrev}% переходят дальше
                  </span>
                  {s.dropoff > 0 ? (
                    <span className="text-amber-600">
                      • отвал {s.dropoff}
                    </span>
                  ) : null}
                </div>
              ) : null}
              <div className="relative">
                <div
                  className="rounded-2xl px-5 py-4 transition-all hover:shadow-md flex items-center justify-between gap-4"
                  style={{
                    background: `linear-gradient(90deg, ${color}1F 0%, ${color}0A 100%)`,
                    border: `1px solid ${color}33`,
                    width: `${widthPct(s.value)}%`,
                    minWidth: 280,
                  }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                      style={{ background: `${color}26`, color }}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10px] uppercase tracking-wider font-semibold opacity-70">
                        {s.stage}
                      </div>
                      <div className="font-semibold truncate">{s.label}</div>
                      <div className="text-xs text-muted-foreground truncate">
                        {s.description}
                        {s.hint ? ` • ${s.hint}` : ""}
                      </div>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <div className="text-2xl font-bold tabular-nums leading-none" style={{ color }}>
                      {s.value.toLocaleString("ru-RU")}
                    </div>
                    {!isFirst ? (
                      <div className="text-xs text-muted-foreground mt-1 tabular-nums">
                        {s.fromTop}% от вершины
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* AARRR letter cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <AarrrCard
          letter="A"
          name="Acquisition"
          subtitle="Привлечение"
          icon={Eye}
          color="hsl(200 90% 40%)"
          metrics={[
            { label: "Уникальных визитов", value: aarrr.acquisition.visitors },
            { label: "За 30 дней", value: aarrr.acquisition.visitors30 },
            {
              label: "Регистраций",
              value: aarrr.acquisition.signups,
              hint: `+${aarrr.acquisition.signups30} за 30 дн`,
            },
            {
              label: "Конверсия в регистрацию",
              value: `${aarrr.acquisition.visitToSignupRate}%`,
              hint: "за 30 дней",
            },
          ]}
        />
        <AarrrCard
          letter="A"
          name="Activation"
          subtitle="Активация"
          icon={Target}
          color="hsl(24 95% 53%)"
          metrics={[
            {
              label: "Доля активаций",
              value: `${aarrr.activation.activationRate}%`,
              hint: "Хотя бы 1 готовка",
            },
            {
              label: "Активаций за неделю",
              value: `${aarrr.activation.weekOneActivationRate}%`,
              hint: "В первые 7 дней",
            },
            {
              label: "Сделали первое блюдо",
              value: aarrr.activation.activatedUsers,
            },
            {
              label: "Медиана до 1-й готовки",
              value: formatMinutes(aarrr.activation.medianTimeToFirstCookMinutes),
            },
          ]}
        />
        <AarrrCard
          letter="R"
          name="Retention"
          subtitle="Удержание"
          icon={Heart}
          color="hsl(340 75% 55%)"
          metrics={[
            {
              label: "Постоянные (≥2 готовок)",
              value: aarrr.retention.repeatUsers,
              hint: `${aarrr.retention.repeatRate}% от активных`,
            },
            { label: "Удержание D1", value: `${aarrr.retention.d1}%` },
            { label: "Удержание D7", value: `${aarrr.retention.d7}%` },
            { label: "Удержание D30", value: `${aarrr.retention.d30}%` },
          ]}
        />
        <AarrrCard
          letter="R"
          name="Referral"
          subtitle="Виральность"
          icon={Share2}
          color="hsl(280 70% 55%)"
          metrics={[
            {
              label: "Привязали Telegram",
              value: aarrr.referral.telegramLinked,
              hint: `${aarrr.referral.telegramShare}% от регистраций`,
            },
            {
              label: "Канал реактивации",
              value: aarrr.referral.telegramShare >= 30 ? "Здоров" : "Слабый",
              hint: "Telegram — proxy виральности",
            },
          ]}
        />
        <AarrrCard
          letter="R"
          name="Revenue"
          subtitle="Ценность"
          icon={CircleDollarSign}
          color="hsl(142 71% 45%)"
          metrics={[
            {
              label: "Power users (≥5 готовок)",
              value: aarrr.revenue.powerUsers,
              hint: `${aarrr.revenue.powerUserShare}% базы`,
            },
            {
              label: "Удержано за 30 дней",
              value: `${aarrr.churn.retainedRate}%`,
              hint: `Churn ${aarrr.churn.churnRate}%`,
            },
          ]}
          footer={aarrr.revenue.note}
        />
      </div>

      {/* Churn callout */}
      <div className="mt-6 grid md:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-5">
          <div className="flex items-center gap-2 text-red-700 dark:text-red-400 text-xs font-semibold uppercase tracking-wider">
            <TrendingDown className="w-4 h-4" /> Churn rate
          </div>
          <div className="text-3xl font-bold mt-2 tabular-nums text-red-700 dark:text-red-400">
            {aarrr.churn.churnRate}%
          </div>
          <div className="text-xs text-muted-foreground mt-1">
            {aarrr.churn.churned} из {aarrr.churn.eligible} зарегистрировавшихся &gt;30 дней назад
            не активны последние 30 дней
          </div>
        </div>
        <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-5">
          <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 text-xs font-semibold uppercase tracking-wider">
            <Heart className="w-4 h-4" /> Удержано
          </div>
          <div className="text-3xl font-bold mt-2 tabular-nums text-emerald-700 dark:text-emerald-400">
            {aarrr.churn.retainedRate}%
          </div>
          <div className="text-xs text-muted-foreground mt-1">
            активны хотя бы раз за последние 30 дней
          </div>
        </div>
        <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-5">
          <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 text-xs font-semibold uppercase tracking-wider">
            <AlertTriangle className="w-4 h-4" /> Главная утечка
          </div>
          <div className="text-sm font-semibold mt-2">
            {biggestDropoff(funnel)}
          </div>
          <div className="text-xs text-muted-foreground mt-1">
            Шаг с наибольшей потерей пользователей — фокус для улучшений
          </div>
        </div>
      </div>
    </div>
  );
}

function AarrrCard({
  letter,
  name,
  subtitle,
  icon: Icon,
  color,
  metrics,
  footer,
}: {
  letter: string;
  name: string;
  subtitle: string;
  icon: React.ElementType;
  color: string;
  metrics: Array<{ label: string; value: string | number; hint?: string }>;
  footer?: string;
}) {
  return (
    <div
      className="rounded-2xl border p-4 flex flex-col gap-3"
      style={{ borderColor: `${color}33`, background: `${color}08` }}
    >
      <div className="flex items-center gap-3">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-lg"
          style={{ background: color, color: "white" }}
        >
          {letter}
        </div>
        <div>
          <div className="font-bold text-sm">{name}</div>
          <div className="text-xs text-muted-foreground">{subtitle}</div>
        </div>
        <Icon className="w-4 h-4 ml-auto" style={{ color }} />
      </div>
      <div className="space-y-2.5 flex-1">
        {metrics.map((m, i) => (
          <div key={i} className="flex items-baseline justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs text-muted-foreground truncate">{m.label}</div>
              {m.hint ? (
                <div className="text-[10px] text-muted-foreground/70 truncate">
                  {m.hint}
                </div>
              ) : null}
            </div>
            <div className="font-bold tabular-nums text-sm whitespace-nowrap" style={{ color }}>
              {typeof m.value === "number" ? m.value.toLocaleString("ru-RU") : m.value}
            </div>
          </div>
        ))}
      </div>
      {footer ? (
        <div className="text-[11px] text-muted-foreground italic border-t pt-2 mt-1">
          {footer}
        </div>
      ) : null}
    </div>
  );
}

function formatMinutes(min: number): string {
  if (min <= 0) return "—";
  if (min < 60) return `${min} мин`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} ч`;
  const d = Math.floor(h / 24);
  return `${d} дн`;
}

function biggestDropoff(funnel: FunnelData["funnel"]): string {
  let worstIdx = -1;
  let worstRate = 100;
  for (let i = 1; i < funnel.length; i++) {
    if (funnel[i - 1].value > 0 && funnel[i].fromPrev < worstRate) {
      worstRate = funnel[i].fromPrev;
      worstIdx = i;
    }
  }
  if (worstIdx < 0) return "Недостаточно данных";
  return `${funnel[worstIdx - 1].label} → ${funnel[worstIdx].label}: ${funnel[worstIdx].fromPrev}%`;
}
