"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { motion } from "framer-motion";
import { Bell, Compass, Feather, Heart, Home, LogOut, MessageCircle, Repeat2, Search, Send, Sparkles, UserRound } from "lucide-react";

type Post = {
  id: string;
  content: string;
  created_at: string;
  user_id: string;
  profiles: { username: string; display_name: string } | null;
  likes: { user_id: string }[];
};

export default function HomePage() {
  const [user, setUser] = useState<{ id: string; email?: string } | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [draft, setDraft] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signup");
  const [authOpen, setAuthOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");

  const loadPosts = useCallback(async () => {
    if (!supabase) return;
    const { data, error } = await supabase
      .from("posts")
      .select("id, content, created_at, user_id, profiles(username, display_name), likes(user_id)")
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) {
      setMessage("دریافت پست‌ها ناموفق بود: " + error.message);
      return;
    }
    setPosts((data ?? []) as unknown as Post[]);
  }, []);

  useEffect(() => {
    if (!supabase) return;
    let mounted = true;
    supabase.auth.getUser().then(({ data }) => {
      if (mounted) setUser(data.user ? { id: data.user.id, email: data.user.email } : null);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ? { id: session.user.id, email: session.user.email } : null);
    });
    void loadPosts();
    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [loadPosts]);

  async function handleAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setMessage("");
    const result = authMode === "signup"
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (result.error) {
      setMessage(result.error.message);
      return;
    }
    if (authMode === "signup" && !result.data.session) {
      setMessage("حساب ساخته شد. ایمیلت را برای تأیید حساب بررسی کن.");
    } else {
      setAuthOpen(false);
      setPassword("");
      setMessage("خوش اومدی به B!");
    }
  }

  async function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = draft.trim();
    if (!supabase || !user || !content) return;
    setBusy(true);
    const { error } = await supabase.from("posts").insert({ user_id: user.id, content });
    setBusy(false);
    if (error) {
      setMessage("انتشار پست انجام نشد: " + error.message);
      return;
    }
    setDraft("");
    setMessage("پستت منتشر شد.");
    await loadPosts();
  }

  async function toggleLike(post: Post) {
    if (!supabase || !user) {
      setAuthOpen(true);
      setMessage("برای لایک کردن اول وارد حساب شو.");
      return;
    }
    const liked = post.likes?.some((like) => like.user_id === user.id);
    const result = liked
      ? await supabase.from("likes").delete().eq("post_id", post.id).eq("user_id", user.id)
      : await supabase.from("likes").insert({ post_id: post.id, user_id: user.id });
    if (result.error) setMessage(result.error.message);
    else await loadPosts();
  }

  async function signOut() {
    if (!supabase) return;
    await supabase.auth.signOut();
    setMessage("از حساب خارج شدی.");
  }

  const filteredPosts = posts.filter((post) => {
    const term = search.trim().toLowerCase();
    return !term || post.content.toLowerCase().includes(term) ||
      post.profiles?.username?.toLowerCase().includes(term) ||
      post.profiles?.display_name?.toLowerCase().includes(term);
  });

  function timeAgo(value: string) {
    const minutes = Math.max(1, Math.floor((Date.now() - new Date(value).getTime()) / 60000));
    if (minutes < 60) return minutes + " دقیقه پیش";
    if (minutes < 1440) return Math.floor(minutes / 60) + " ساعت پیش";
    return Math.floor(minutes / 1440) + " روز پیش";
  }

  return (
    <main className="min-h-screen px-3 py-5 sm:px-6">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-5 lg:grid-cols-[230px_minmax(0,1fr)_280px]">
        <aside className="hidden lg:block">
          <div className="sticky top-5 space-y-5">
            <a href="#" className="flex items-center gap-3 px-3 py-2 no-underline">
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-violet-400 to-cyan-300 text-2xl font-black text-[#10121c] shadow-lg">B</div>
              <div><div className="text-2xl font-black">B<span className="text-violet-300">.</span></div><div className="text-xs muted">حرفت رو بزن</div></div>
            </a>
            <nav className="glass rounded-[26px] p-3">
              {[[Home,"خانه"],[Compass,"کاوش"],[Bell,"اعلان‌ها"],[UserRound,"پروفایل"]].map(([Icon,label]) => {
                const I = Icon as typeof Home;
                return <button key={label as string} className="mb-1 flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-right text-slate-400 transition hover:bg-white/5 hover:text-white"><I size={19}/><span className="text-sm font-medium">{label as string}</span></button>;
              })}
              <button onClick={() => document.getElementById("composer")?.focus()} className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-violet-500 to-indigo-500 px-4 py-3 font-bold"><Feather size={17}/> پست جدید</button>
            </nav>
            <div className="glass rounded-[24px] p-4 text-xs leading-6 muted">یک فضای تازه برای فکرها و گفتگوها.<br/><span className="text-violet-200">کمتر اسکرول کن، بیشتر ارتباط بگیر.</span></div>
          </div>
        </aside>

        <section className="min-w-0">
          <header className="glass mb-4 flex items-center justify-between rounded-[24px] px-4 py-3 lg:hidden">
            <div className="flex items-center gap-2"><div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-violet-400 to-cyan-300 font-black text-slate-950">B</div><span className="text-xl font-black">B<span className="text-violet-300">.</span></span></div>
            <span className="text-xs muted">حرفت رو بزن</span>
            {user ? <button onClick={signOut} aria-label="خروج" className="p-2 text-slate-300"><LogOut size={18}/></button> : <button onClick={() => setAuthOpen(true)} className="text-xs text-violet-200">ورود</button>}
          </header>

          <div className="mb-4 flex items-center justify-between px-1">
            <div><h1 className="text-xl font-bold">خانه</h1><p className="mt-1 text-xs muted">جریان گفتگوها، همین‌جا</p></div>
            <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-2 text-xs muted"><Sparkles size={14} className="text-violet-300"/> فضای زنده</div>
          </div>

          {!isSupabaseConfigured && <div className="glass mb-4 rounded-2xl p-4 text-sm text-amber-200">برای اتصال B، متغیرهای Supabase را در تنظیمات محیطی پروژه وارد کن.</div>}
          {message && <div role="status" className="glass mb-4 rounded-2xl p-3 text-xs text-violet-200">{message}</div>}

          <form onSubmit={publish} className="glass mb-4 rounded-[26px] p-4 sm:p-5">
            <div className="mb-3 flex items-center gap-3">
              <div className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-violet-500 to-cyan-400 font-bold text-white">{user ? (user.email?.[0] ?? "B").toUpperCase() : "B"}</div>
              <div><div className="text-sm font-semibold">شروع یک گفتگو</div><div className="text-xs muted">{user ? user.email : "چی توی ذهنته؟"}</div></div>
              <span className="mr-auto rounded-full border border-white/10 px-2.5 py-1 text-[10px] muted">فقط متن</span>
            </div>
            <textarea id="composer" value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={280} placeholder={user ? "اینجا بنویس..." : "برای نوشتن پست وارد حساب شو"} className="min-h-24 w-full resize-none bg-transparent px-1 py-2 text-sm leading-7 text-white placeholder:text-slate-600" />
            <div className="flex items-center justify-between border-t border-white/[0.07] pt-3">
              <span className="text-[11px] tabular-nums muted">{draft.length}/۲۸۰</span>
              {user ? <button type="submit" disabled={!draft.trim() || busy || !isSupabaseConfigured} className="flex items-center gap-2 rounded-xl bg-gradient-to-l from-violet-500 to-indigo-500 px-5 py-2.5 text-xs font-bold disabled:opacity-40"><Send size={14}/> انتشار</button> : <button type="button" onClick={() => setAuthOpen(true)} className="rounded-xl bg-gradient-to-l from-violet-500 to-indigo-500 px-5 py-2.5 text-xs font-bold">ورود / ثبت‌نام</button>}
            </div>
          </form>

          <div className="glass mb-3 flex rounded-2xl p-1.5">
            <button className="flex-1 rounded-xl bg-white/10 py-2.5 text-xs font-semibold text-white">آخرین پست‌ها</button>
            <button onClick={loadPosts} className="rounded-xl px-4 py-2.5 text-xs text-slate-400 hover:text-white">تازه‌سازی</button>
          </div>

          <div className="space-y-3">
            {filteredPosts.map((post, index) => {
              const liked = Boolean(user && post.likes?.some((like) => like.user_id === user.id));
              const profile = post.profiles;
              return <motion.article key={post.id} initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:Math.min(index*.025,.15)}} className="glass rounded-[25px] p-4 sm:p-5">
                <div className="flex items-start gap-3">
                  <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-violet-500 to-cyan-400 text-sm font-bold text-white">{(profile?.display_name || profile?.username || "B").slice(0,1)}</div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="text-sm font-bold">{profile?.display_name || "کاربر B"}</span><span className="text-xs muted">@{profile?.username || "user"}</span><span className="text-xs muted">· {timeAgo(post.created_at)}</span>
                    </div>
                    <p className="mt-3 whitespace-pre-wrap break-words text-[13px] leading-8 text-slate-200 sm:text-sm">{post.content}</p>
                    <div className="mt-4 flex max-w-sm items-center justify-between border-t border-white/[0.06] pt-3">
                      <span className="flex items-center gap-2 text-xs text-slate-500"><MessageCircle size={16}/> گفتگو</span>
                      <button onClick={() => toggleLike(post)} className={`flex items-center gap-2 text-xs transition ${liked ? "text-pink-400" : "text-slate-500 hover:text-pink-400"}`}><Heart size={16} fill={liked ? "currentColor" : "none"}/>{post.likes?.length ?? 0}</button>
                      <span className="flex items-center gap-2 text-xs text-slate-500"><Repeat2 size={16}/> بازنشر</span>
                    </div>
                  </div>
                </div>
              </motion.article>;
            })}
            {filteredPosts.length === 0 && <div className="glass rounded-3xl p-8 text-center text-sm muted">{search ? "چیزی پیدا نشد." : "هنوز پستی وجود ندارد؛ اولین گفتگو را شروع کن."}</div>}
          </div>
          <div className="py-8 text-center text-[11px] muted">تو داری B رو شکل می‌دی <span className="text-violet-300">✦</span></div>
        </section>

        <aside className="hidden lg:block">
          <div className="sticky top-5 space-y-4">
            <label className="glass flex items-center gap-3 rounded-2xl px-4 py-3 text-slate-400"><Search size={17}/><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="جستجو در پست‌ها" className="w-full bg-transparent text-xs text-white outline-none placeholder:text-slate-500"/></label>
            <div className="glass rounded-[25px] p-4">
              <div className="mb-3 flex items-center justify-between"><h2 className="text-sm font-bold">حساب کاربری</h2><UserRound size={16} className="text-violet-300"/></div>
              {user ? <><p className="mb-3 break-all text-xs muted">{user.email}</p><button onClick={signOut} className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-xs hover:bg-white/5"><LogOut size={14}/> خروج از حساب</button></> : <><p className="mb-3 text-xs leading-6 muted">برای انتشار پست و لایک وارد شو یا حساب جدید بساز.</p><button onClick={() => setAuthOpen(true)} className="w-full rounded-xl bg-gradient-to-l from-violet-500 to-indigo-500 px-3 py-2.5 text-xs font-bold">ورود / ثبت‌نام</button></>}
            </div>
            <div className="glass rounded-[25px] p-4 text-xs leading-6 muted"><div className="mb-2 flex items-center gap-2 text-white"><Sparkles size={15}/> B Social</div>شبکه‌ای برای گفتگوهای کوتاه و ایده‌های بزرگ.</div>
          </div>
        </aside>
      </div>

      {authOpen && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" onClick={() => setAuthOpen(false)}>
        <div className="glass w-full max-w-md rounded-[28px] p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
          <div className="mb-5 flex items-center justify-between"><div><h2 className="text-xl font-black">{authMode === "signup" ? "عضویت در B" : "ورود به B"}</h2><p className="mt-1 text-xs muted">گفتگو از اینجا شروع می‌شه.</p></div><button onClick={() => setAuthOpen(false)} className="text-slate-400">✕</button></div>
          <form onSubmit={handleAuth} className="space-y-3">
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ایمیل" className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white outline-none focus:border-violet-400"/>
            <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="رمز عبور (حداقل ۶ کاراکتر)" className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white outline-none focus:border-violet-400"/>
            <button disabled={busy || !isSupabaseConfigured} className="w-full rounded-xl bg-gradient-to-l from-violet-500 to-indigo-500 px-4 py-3 text-sm font-bold disabled:opacity-40">{busy ? "لطفاً صبر کن..." : authMode === "signup" ? "ساخت حساب" : "ورود"}</button>
          </form>
          <button onClick={() => setAuthMode(authMode === "signup" ? "signin" : "signup")} className="mt-4 w-full text-xs text-violet-200">{authMode === "signup" ? "قبلاً حساب داری؟ ورود" : "حساب نداری؟ ثبت‌نام"}</button>
        </div>
      </div>}
      <nav className="glass fixed inset-x-3 bottom-3 z-20 flex justify-around rounded-2xl p-2 lg:hidden">
        {[Home,Compass,Bell,UserRound].map((Icon,i) => <button key={i} className="rounded-xl p-3 text-slate-400"><Icon size={19}/></button>)}
      </nav>
    </main>
  );
}
