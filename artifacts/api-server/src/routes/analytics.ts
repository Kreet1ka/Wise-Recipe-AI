import { Router, type IRouter } from "express";
import { sql, gte, isNotNull, desc } from "drizzle-orm";
import {
  db,
  historyTable,
  profileTable,
  landingVisitsTable,
} from "@workspace/db";
import { requireAuth } from "../middlewares/requireAuth";

const router: IRouter = Router();

router.post("/analytics/track-landing", async (req, res): Promise<void> => {
  const body = (req.body ?? {}) as {
    sessionId?: string;
    referrer?: string;
    userAgent?: string;
  };
  if (!body.sessionId || typeof body.sessionId !== "string") {
    res.status(400).json({ error: "sessionId required" });
    return;
  }
  await db.insert(landingVisitsTable).values({
    sessionId: body.sessionId.slice(0, 64),
    userId: req.userId ?? null,
    referrer: (body.referrer ?? req.headers.referer ?? null)?.toString().slice(0, 256) ?? null,
    userAgent: (body.userAgent ?? req.headers["user-agent"] ?? null)?.toString().slice(0, 256) ?? null,
  });
  res.status(204).end();
});

const DAY_MS = 86_400_000;

function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

router.get("/analytics/dashboard", requireAuth, async (_req, res): Promise<void> => {
  const now = new Date();
  const today = startOfDay(now);
  const since30 = new Date(today.getTime() - 29 * DAY_MS);
  const since7 = new Date(today.getTime() - 6 * DAY_MS);
  const since1 = new Date(today.getTime());

  const [profiles, history] = await Promise.all([
    db.select().from(profileTable),
    db.select().from(historyTable),
  ]);

  const totalUsers = profiles.length;
  const newUsers7 = profiles.filter((p) => p.createdAt >= since7).length;
  const newUsers30 = profiles.filter((p) => p.createdAt >= since30).length;
  const telegramLinked = profiles.filter((p) => p.telegramId).length;
  const usersWithDiet = profiles.filter(
    (p) => Array.isArray(p.dietPreferences) && p.dietPreferences.length > 0,
  ).length;

  const totalCooks = history.length;
  const cooks7 = history.filter((h) => h.completedAt >= since7).length;
  const cooks30 = history.filter((h) => h.completedAt >= since30).length;

  const ratings = history.filter((h) => h.rating !== null);
  const avgRating =
    ratings.length > 0
      ? Math.round(
          (ratings.reduce((s, h) => s + (h.rating ?? 0), 0) /
            ratings.length) *
            10,
        ) / 10
      : 0;

  const avgCookTime =
    totalCooks > 0
      ? Math.round(
          history.reduce((s, h) => s + h.cookingTimeMinutes, 0) / totalCooks,
        )
      : 0;

  const cooksByUser = new Map<string, Date[]>();
  for (const h of history) {
    const arr = cooksByUser.get(h.userId) ?? [];
    arr.push(h.completedAt);
    cooksByUser.set(h.userId, arr);
  }
  const activeUsers = cooksByUser.size;
  const dau = new Set(
    history.filter((h) => h.completedAt >= since1).map((h) => h.userId),
  ).size;
  const wau = new Set(
    history.filter((h) => h.completedAt >= since7).map((h) => h.userId),
  ).size;
  const mau = new Set(
    history.filter((h) => h.completedAt >= since30).map((h) => h.userId),
  ).size;

  const stickiness = mau > 0 ? Math.round((dau / mau) * 100) : 0;
  const activationRate =
    totalUsers > 0 ? Math.round((activeUsers / totalUsers) * 100) : 0;
  const cooksPerActiveUser =
    activeUsers > 0
      ? Math.round((totalCooks / activeUsers) * 10) / 10
      : 0;

  // 30-day timeseries
  const usersTimelineMap = new Map<string, number>();
  const cooksTimelineMap = new Map<string, number>();
  const dauTimelineMap = new Map<string, Set<string>>();

  for (let i = 0; i < 30; i++) {
    const d = new Date(since30.getTime() + i * DAY_MS);
    const key = d.toISOString().slice(0, 10);
    usersTimelineMap.set(key, 0);
    cooksTimelineMap.set(key, 0);
    dauTimelineMap.set(key, new Set());
  }

  for (const p of profiles) {
    if (p.createdAt >= since30) {
      const key = startOfDay(p.createdAt).toISOString().slice(0, 10);
      usersTimelineMap.set(key, (usersTimelineMap.get(key) ?? 0) + 1);
    }
  }
  for (const h of history) {
    if (h.completedAt >= since30) {
      const key = startOfDay(h.completedAt).toISOString().slice(0, 10);
      cooksTimelineMap.set(key, (cooksTimelineMap.get(key) ?? 0) + 1);
      dauTimelineMap.get(key)?.add(h.userId);
    }
  }

  const timeline = Array.from(usersTimelineMap.keys())
    .sort()
    .map((date) => ({
      date,
      newUsers: usersTimelineMap.get(date) ?? 0,
      cooks: cooksTimelineMap.get(date) ?? 0,
      activeUsers: dauTimelineMap.get(date)?.size ?? 0,
    }));

  // Top categories
  const catMap = new Map<string, number>();
  for (const h of history) {
    catMap.set(h.category, (catMap.get(h.category) ?? 0) + 1);
  }
  const topCategories = Array.from(catMap.entries())
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  // Top ingredients
  const ingMap = new Map<string, number>();
  for (const h of history) {
    for (const raw of h.ingredientsUsed ?? []) {
      const ing = raw.trim().toLowerCase();
      if (!ing) continue;
      ingMap.set(ing, (ingMap.get(ing) ?? 0) + 1);
    }
  }
  const topIngredients = Array.from(ingMap.entries())
    .map(([ingredient, count]) => ({ ingredient, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  // Recipes per user histogram
  const buckets = [
    { label: "0", min: 0, max: 0 },
    { label: "1", min: 1, max: 1 },
    { label: "2-4", min: 2, max: 4 },
    { label: "5-9", min: 5, max: 9 },
    { label: "10-19", min: 10, max: 19 },
    { label: "20+", min: 20, max: Infinity },
  ];
  const cooksPerUserHist = buckets.map((b) => {
    let users = 0;
    for (const p of profiles) {
      const c = cooksByUser.get(p.id)?.length ?? 0;
      if (c >= b.min && c <= b.max) users++;
    }
    return { bucket: b.label, users };
  });

  // Retention: of users who registered ≥7d ago, % returned within 1/7/30 days
  const cohort = profiles.filter((p) => p.createdAt < since1);
  let d1 = 0;
  let d7 = 0;
  let d30 = 0;
  for (const p of cohort) {
    const cooks = cooksByUser.get(p.id) ?? [];
    const reg = p.createdAt.getTime();
    if (cooks.some((c) => c.getTime() - reg <= 1 * DAY_MS && c.getTime() >= reg)) d1++;
    if (cooks.some((c) => c.getTime() - reg <= 7 * DAY_MS && c.getTime() >= reg)) d7++;
    if (cooks.some((c) => c.getTime() - reg <= 30 * DAY_MS && c.getTime() >= reg)) d30++;
  }
  const cohortSize = cohort.length;
  const retention = {
    cohortSize,
    d1: cohortSize > 0 ? Math.round((d1 / cohortSize) * 100) : 0,
    d7: cohortSize > 0 ? Math.round((d7 / cohortSize) * 100) : 0,
    d30: cohortSize > 0 ? Math.round((d30 / cohortSize) * 100) : 0,
  };

  // Hour-of-day cooking heat
  const hourMap = new Array(24).fill(0);
  for (const h of history) {
    hourMap[h.completedAt.getHours()]++;
  }
  const hourHistogram = hourMap.map((count, hour) => ({ hour, count }));

  // Health signals
  const inactiveUsers = totalUsers - activeUsers;
  const ratedShare =
    totalCooks > 0 ? Math.round((ratings.length / totalCooks) * 100) : 0;
  const lowRatedShare =
    ratings.length > 0
      ? Math.round(
          (ratings.filter((r) => (r.rating ?? 0) <= 2).length /
            ratings.length) *
            100,
        )
      : 0;

  res.json({
    generatedAt: now.toISOString(),
    overview: {
      totalUsers,
      newUsers7,
      newUsers30,
      activeUsers,
      activationRate,
      telegramLinked,
      telegramLinkedShare:
        totalUsers > 0
          ? Math.round((telegramLinked / totalUsers) * 100)
          : 0,
      usersWithDiet,
      totalCooks,
      cooks7,
      cooks30,
      cooksPerActiveUser,
      avgRating,
      avgCookTime,
      dau,
      wau,
      mau,
      stickiness,
    },
    timeline,
    topCategories,
    topIngredients,
    cooksPerUserHist,
    retention,
    hourHistogram,
    health: {
      inactiveUsers,
      inactiveShare:
        totalUsers > 0
          ? Math.round((inactiveUsers / totalUsers) * 100)
          : 0,
      ratedShare,
      lowRatedShare,
      telegramUnlinkedShare:
        totalUsers > 0
          ? Math.round(((totalUsers - telegramLinked) / totalUsers) * 100)
          : 0,
    },
  });
});

router.get("/analytics/funnel", requireAuth, async (_req, res): Promise<void> => {
  const now = new Date();
  const today = startOfDay(now);
  const since30 = new Date(today.getTime() - 29 * DAY_MS);

  const [profiles, history, visits] = await Promise.all([
    db.select().from(profileTable),
    db.select().from(historyTable),
    db.select().from(landingVisitsTable),
  ]);

  // === Acquisition ===
  const visits30 = visits.filter((v) => v.createdAt >= since30);
  const uniqueVisitors30 = new Set(visits30.map((v) => v.sessionId)).size;
  const totalVisits = visits.length;
  const totalUniqueVisitors = new Set(visits.map((v) => v.sessionId)).size;

  // === Signups ===
  const totalSignups = profiles.length;
  const signups30 = profiles.filter((p) => p.createdAt >= since30).length;

  // Conversion landing → signup (last 30d). If we have visitors but no recent visits tracking,
  // fall back to total ratio.
  const visitToSignup =
    uniqueVisitors30 > 0
      ? Math.round((signups30 / uniqueVisitors30) * 1000) / 10
      : 0;

  // === Activation: returning login & first cook ===
  const cooksByUser = new Map<string, Date[]>();
  for (const h of history) {
    const arr = cooksByUser.get(h.userId) ?? [];
    arr.push(h.completedAt);
    cooksByUser.set(h.userId, arr);
  }
  for (const arr of cooksByUser.values()) {
    arr.sort((a, b) => a.getTime() - b.getTime());
  }

  // Authorized = returned (signup + at least 1 cook = proxy of returning login)
  const returnedUsers = profiles.filter((p) => (cooksByUser.get(p.id)?.length ?? 0) > 0).length;

  // First cook (целевое действие) = at least 1 cook
  const activatedUsers = returnedUsers;

  // Activated within 7 days of signup (deeper activation)
  const activatedWithin7 = profiles.filter((p) => {
    const cooks = cooksByUser.get(p.id) ?? [];
    if (cooks.length === 0) return false;
    return cooks[0].getTime() - p.createdAt.getTime() <= 7 * DAY_MS;
  }).length;

  // === Retention: repeat & power users ===
  const repeatUsers = profiles.filter((p) => (cooksByUser.get(p.id)?.length ?? 0) >= 2).length;
  const powerUsers = profiles.filter((p) => (cooksByUser.get(p.id)?.length ?? 0) >= 5).length;

  // Cooked in 2+ different ISO weeks (true retention)
  const retainedMultiWeek = profiles.filter((p) => {
    const cooks = cooksByUser.get(p.id) ?? [];
    const weeks = new Set(
      cooks.map((d) => {
        const x = new Date(d);
        x.setHours(0, 0, 0, 0);
        x.setDate(x.getDate() - x.getDay());
        return x.toISOString().slice(0, 10);
      }),
    );
    return weeks.size >= 2;
  }).length;

  // === Churn ===
  const since30Cutoff = new Date(today.getTime() - 30 * DAY_MS);
  const eligibleForChurn = profiles.filter((p) => p.createdAt < since30Cutoff);
  const churnedUsers = eligibleForChurn.filter((p) => {
    const cooks = cooksByUser.get(p.id) ?? [];
    if (cooks.length === 0) return true;
    const last = cooks[cooks.length - 1];
    return last.getTime() < since30Cutoff.getTime();
  }).length;
  const churnRate =
    eligibleForChurn.length > 0
      ? Math.round((churnedUsers / eligibleForChurn.length) * 100)
      : 0;

  // === D1 / D7 / D30 retention from registration ===
  const cohort = profiles.filter((p) => p.createdAt < new Date(today.getTime()));
  let d1 = 0;
  let d7 = 0;
  let d30 = 0;
  for (const p of cohort) {
    const cooks = cooksByUser.get(p.id) ?? [];
    const reg = p.createdAt.getTime();
    if (cooks.some((c) => c.getTime() - reg <= 1 * DAY_MS && c.getTime() >= reg)) d1++;
    if (cooks.some((c) => c.getTime() - reg <= 7 * DAY_MS && c.getTime() >= reg)) d7++;
    if (cooks.some((c) => c.getTime() - reg <= 30 * DAY_MS && c.getTime() >= reg)) d30++;
  }
  const cohortSize = cohort.length;
  const dRet = (n: number) =>
    cohortSize > 0 ? Math.round((n / cohortSize) * 100) : 0;

  // === Time to first cook (median minutes) ===
  const timesToFirstCook: number[] = [];
  for (const p of profiles) {
    const cooks = cooksByUser.get(p.id) ?? [];
    if (cooks.length > 0) {
      timesToFirstCook.push((cooks[0].getTime() - p.createdAt.getTime()) / 60_000);
    }
  }
  timesToFirstCook.sort((a, b) => a - b);
  const medianTtfc =
    timesToFirstCook.length > 0
      ? Math.round(timesToFirstCook[Math.floor(timesToFirstCook.length / 2)])
      : 0;

  // === Referral proxy: telegram-linked share ===
  const telegramLinked = profiles.filter((p) => p.telegramId).length;

  // ===== Build funnel stages =====
  // Use total counts so the absolute numbers stay meaningful
  const stages = [
    {
      key: "visitors",
      stage: "A1 — Acquisition",
      label: "Посетители лендинга",
      description: "Уникальные сессии, открывшие сайт",
      value: totalUniqueVisitors,
      hint:
        totalUniqueVisitors === 0
          ? "Трекинг включён только что — данные начнут поступать с новых визитов."
          : `${visits30.length} визитов за 30 дней`,
    },
    {
      key: "signups",
      stage: "A2 — Acquisition",
      label: "Регистрация",
      description: "Создали аккаунт",
      value: totalSignups,
      hint: `+${signups30} за 30 дней`,
    },
    {
      key: "returned",
      stage: "Activation",
      label: "Авторизация и первый заход",
      description: "Вернулись в продукт после регистрации",
      value: returnedUsers,
      hint: "Зафиксирована активность в приложении",
    },
    {
      key: "activated",
      stage: "Activation",
      label: "Целевое действие — первая готовка",
      description: "Сготовили хотя бы один рецепт",
      value: activatedUsers,
      hint: `${activatedWithin7} активировались за первую неделю`,
    },
    {
      key: "repeat",
      stage: "Retention",
      label: "Постоянный пользователь",
      description: "≥ 2 готовок",
      value: repeatUsers,
      hint: `${powerUsers} power users (≥5 готовок)`,
    },
    {
      key: "retained",
      stage: "Retention",
      label: "Удержание",
      description: "Готовили в разные недели",
      value: retainedMultiWeek,
      hint: "Истинная регулярность использования",
    },
  ];

  // Compute step-to-step conversion rates
  const funnel = stages.map((s, i) => {
    const prev = stages[i - 1];
    const fromTop = stages[0].value > 0 ? Math.round((s.value / stages[0].value) * 1000) / 10 : 0;
    const fromPrev = prev && prev.value > 0
      ? Math.round((s.value / prev.value) * 1000) / 10
      : 100;
    const dropoff = prev ? Math.max(0, prev.value - s.value) : 0;
    return { ...s, fromTop, fromPrev, dropoff };
  });

  res.json({
    generatedAt: now.toISOString(),
    funnel,
    aarrr: {
      acquisition: {
        visitors: totalUniqueVisitors,
        visitors30: uniqueVisitors30,
        visits30: visits30.length,
        totalVisits,
        signups: totalSignups,
        signups30,
        visitToSignupRate: visitToSignup,
      },
      activation: {
        returnedUsers,
        activatedUsers,
        activatedWithin7,
        activationRate:
          totalSignups > 0 ? Math.round((activatedUsers / totalSignups) * 100) : 0,
        weekOneActivationRate:
          totalSignups > 0 ? Math.round((activatedWithin7 / totalSignups) * 100) : 0,
        medianTimeToFirstCookMinutes: medianTtfc,
      },
      retention: {
        repeatUsers,
        powerUsers,
        retainedMultiWeek,
        repeatRate:
          activatedUsers > 0 ? Math.round((repeatUsers / activatedUsers) * 100) : 0,
        d1: dRet(d1),
        d7: dRet(d7),
        d30: dRet(d30),
        cohortSize,
      },
      referral: {
        telegramLinked,
        telegramShare:
          totalSignups > 0
            ? Math.round((telegramLinked / totalSignups) * 100)
            : 0,
      },
      revenue: {
        powerUsers,
        powerUserShare:
          totalSignups > 0
            ? Math.round((powerUsers / totalSignups) * 100)
            : 0,
        note: "RecipeWise — бесплатный продукт. Power users (≥5 готовок) — proxy глубокой ценности.",
      },
      churn: {
        eligible: eligibleForChurn.length,
        churned: churnedUsers,
        churnRate,
        retainedRate: 100 - churnRate,
      },
    },
  });
});

// Suppress unused-import lint warnings while keeping the import list useful for future queries
void sql;
void gte;
void isNotNull;
void desc;

export default router;
