import { useEffect } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { ChefHat, Mic, Sparkles, Timer, ArrowRight, Github, Twitter, MessageCircle } from "lucide-react";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import { Show, SignInButton, SignUpButton } from "@clerk/react";

function getOrCreateSessionId(): string {
  try {
    let s = localStorage.getItem("rw_session_id");
    if (!s) {
      s =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem("rw_session_id", s);
    }
    return s;
  } catch {
    return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }
}

export default function Landing() {
  useEffect(() => {
    const last = sessionStorage.getItem("rw_landing_pinged");
    if (last) return;
    sessionStorage.setItem("rw_landing_pinged", "1");
    fetch(`${import.meta.env.BASE_URL}api/analytics/track-landing`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        sessionId: getOrCreateSessionId(),
        referrer: document.referrer || undefined,
        userAgent: navigator.userAgent,
      }),
    }).catch(() => {});
  }, []);

  return (
    <div className="min-h-[100dvh] flex flex-col bg-background">
      <header className="flex items-center justify-between px-6 py-4 max-w-6xl w-full mx-auto">
        <div className="flex items-center gap-2 text-primary font-bold text-xl tracking-tight">
          <ChefHat className="w-6 h-6" />
          RecipeWise
        </div>
        <nav className="flex items-center gap-3">
          <Show when="signed-out">
            <SignInButton mode="modal">
              <Button variant="ghost" className="rounded-full font-medium">
                Войти
              </Button>
            </SignInButton>
            <SignUpButton mode="modal">
              <Button className="rounded-full font-medium shadow-md shadow-primary/20">
                Регистрация <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </SignUpButton>
          </Show>
          <Show when="signed-in">
            <Link href="/cook">
              <Button className="rounded-full font-medium shadow-md shadow-primary/20">
                Открыть кухню <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </Show>
        </nav>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="px-6 py-16 md:py-24 max-w-6xl mx-auto flex flex-col md:flex-row items-center gap-12">
          <div className="flex-1 space-y-6 md:pr-8 text-center md:text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-medium animate-in fade-in slide-in-from-bottom-4">
              <Sparkles className="w-4 h-4" /> AI-помощник на вашей кухне
            </div>
            <h1 className="text-4xl md:text-6xl font-bold tracking-tight text-foreground leading-tight animate-in fade-in slide-in-from-bottom-5 delay-150 fill-mode-both">
              Готовим из того, <br/>
              <span className="text-primary italic font-serif">что есть.</span>
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground max-w-lg mx-auto md:mx-0 animate-in fade-in slide-in-from-bottom-6 delay-300 fill-mode-both leading-relaxed">
              Назовите продукты — получите рецепты от AI-шефа. Забудьте о проблеме "что приготовить на ужин".
            </p>
            <div className="pt-4 animate-in fade-in slide-in-from-bottom-7 delay-500 fill-mode-both">
              <Show when="signed-out">
                <SignUpButton mode="modal">
                  <Button size="lg" className="rounded-full text-lg px-8 h-14 shadow-xl shadow-primary/25 hover:scale-105 transition-transform duration-300">
                    Начать готовить
                  </Button>
                </SignUpButton>
              </Show>
              <Show when="signed-in">
                <Link href="/cook">
                  <Button size="lg" className="rounded-full text-lg px-8 h-14 shadow-xl shadow-primary/25 hover:scale-105 transition-transform duration-300">
                    Начать готовить
                  </Button>
                </Link>
              </Show>
            </div>
          </div>
          <div className="flex-1 w-full relative animate-in fade-in zoom-in-95 delay-300 duration-700 fill-mode-both">
            <div className="absolute inset-0 bg-gradient-to-tr from-primary/20 to-transparent rounded-3xl -rotate-3 scale-105" />
            <div className="relative rounded-3xl overflow-hidden shadow-2xl shadow-primary/10 border-4 border-background">
              <AspectRatio ratio={4/3}>
                <img 
                  src="/images/hero.png" 
                  alt="Fresh ingredients on a rustic kitchen counter" 
                  className="w-full h-full object-cover"
                />
              </AspectRatio>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="bg-card py-20 px-6 border-y border-border">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-bold mb-4">Как это работает</h2>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                Три простых шага от пустых идей до вкусного ужина.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-8">
              {[
                {
                  icon: Mic,
                  title: "1. Назови продукты",
                  desc: "Просто скажите голосом или напишите, что есть в холодильнике.",
                  color: "bg-blue-50 text-blue-500 dark:bg-blue-500/10"
                },
                {
                  icon: Sparkles,
                  title: "2. Получи рецепты",
                  desc: "AI-шеф моментально подберет подходящие рецепты с учетом ваших предпочтений.",
                  color: "bg-primary/10 text-primary"
                },
                {
                  icon: Timer,
                  title: "3. Готовь по шагам",
                  desc: "Удобный пошаговый режим с таймером не даст ничего испортить.",
                  color: "bg-green-50 text-green-600 dark:bg-green-500/10"
                }
              ].map((step, i) => (
                <div key={i} className="bg-background rounded-3xl p-8 shadow-sm border text-center hover:shadow-md transition-shadow">
                  <div className={`w-16 h-16 mx-auto rounded-2xl flex items-center justify-center mb-6 ${step.color}`}>
                    <step.icon className="w-8 h-8" />
                  </div>
                  <h3 className="text-xl font-bold mb-3">{step.title}</h3>
                  <p className="text-muted-foreground">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Showcase */}
        <section className="py-20 px-6 max-w-6xl mx-auto">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div className="order-2 md:order-1 relative rounded-3xl overflow-hidden shadow-xl border-4 border-background rotate-1 hover:rotate-0 transition-transform duration-500">
              <AspectRatio ratio={1}>
                <img 
                  src="/images/showcase1.png" 
                  alt="Delicious finished meal" 
                  className="w-full h-full object-cover"
                />
              </AspectRatio>
            </div>
            <div className="order-1 md:order-2 space-y-6">
              <h2 className="text-3xl md:text-4xl font-bold leading-tight">
                Готовьте как шеф-повар, <br/>
                <span className="text-primary">даже если вы новичок.</span>
              </h2>
              <p className="text-lg text-muted-foreground">
                Сохраняйте любимые блюда, следите за статистикой, настраивайте диеты — все в одном теплом и уютном приложении.
              </p>
              <ul className="space-y-4 pt-4">
                {["Умный поиск рецептов по ингредиентам", "Встроенные таймеры для каждого шага", "История приготовлений и личная статистика"].map((feature, i) => (
                  <li key={i} className="flex items-center gap-3">
                    <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center text-primary flex-shrink-0">
                      <div className="w-2 h-2 rounded-full bg-primary" />
                    </div>
                    <span className="font-medium">{feature}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-card border-t py-12 px-6 mt-auto">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2 text-foreground font-bold text-lg">
            <ChefHat className="w-6 h-6 text-primary" />
            RecipeWise
          </div>
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" className="rounded-full text-muted-foreground hover:text-foreground">
              <MessageCircle className="w-5 h-5" />
            </Button>
            <Button variant="ghost" size="icon" className="rounded-full text-muted-foreground hover:text-foreground">
              <Twitter className="w-5 h-5" />
            </Button>
            <Button variant="ghost" size="icon" className="rounded-full text-muted-foreground hover:text-foreground">
              <Github className="w-5 h-5" />
            </Button>
          </div>
          <p className="text-muted-foreground text-sm">
            © {new Date().getFullYear()} RecipeWise. Все права защищены.
          </p>
        </div>
      </footer>
    </div>
  );
}
