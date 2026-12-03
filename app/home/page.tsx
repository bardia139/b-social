"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { motion } from "framer-motion";
import {
  Bell, Bookmark, Check, ChevronDown, Compass, Feather, Flame, Hash, MessageCircle,
  Heart, Home, LogOut, MoreHorizontal, PenLine, Repeat2,
  Search, Send, Settings2, Share2, Sparkles, UserRound, X
} from "lucide-react";

type Post = {
  id: string;
  content: string;
  created_at: string;
  user_id: string;
  profiles: { username: string; display_name: string } | null;
  likes: { user_id: string }[];
};

const navItems = [
  { label: "خانه", icon: Home, id: "home" },
  { label: "کاوش", icon: Compass, id: "explore" },
  { label: "دایرکت", icon: MessageCircle, id: "messages" },
  { label: "اعلان‌ها", icon: Bell, id: "notifications" },
  { label: "نشان‌شده‌ها", icon: Bookmark, id: "saved" },
  { label: "پروفایل", icon: UserRound, id: "profile" },
  { label: "تنظیمات", icon: Settings2, id: "settings" },
];

const colorSets = [
  "from-zinc-300 via-zinc-500 to-zinc-800",
  "from-neutral-200 via-neutral-500 to-neutral-800",
  "from-stone-300 via-stone-500 to-stone-900",
  "from-gray-300 via-gray-600 to-gray-900",
  "from-slate-300 via-slate-600 to-slate-900",
];

function Avatar({ name, size = "md", index = 0 }: { name: string; size?: "sm" | "md" | "lg"; index?: number }) {
  const sizes = { sm: "h-9 w-9 text-xs", md: "h-11 w-11 text-sm", lg: "h-14 w-14 text-lg" };
  return (
    <div className={`grid shrink-0 place-items-center rounded-[17px] bg-gradient-to-br ${colorSets[index % colorSets.length]} font-black text-white shadow-lg shadow-black/20 ring-1 ring-white/15 ${sizes[size]}`}>
      {(name || "B").trim().slice(0, 1).toUpperCase()}
    </div>
  );
}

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
  const [activeNav, setActiveNav] = useState("home");
  const [mobileMore, setMobileMore] = useState(false);
  const [feedMode, setFeedMode] = useState<"latest" | "popular">("latest");
  const [composerFocused, setComposerFocused] = useState(false);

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
    const client = supabase;
    if (!client) return;
    let mounted = true;
    let timer: ReturnType<typeof setInterval> | undefined;
    let currentUser = "";
    let currentDevice = "";
    const registerDevice = async (uid: string) => {
      currentUser = uid;
      currentDevice = localStorage.getItem("b-device-id") || crypto.randomUUID();
      localStorage.setItem("b-device-id", currentDevice);
      const ua = navigator.userAgent;
      const label = /Android/i.test(ua) ? "Android" : /iPhone|iPad/i.test(ua) ? "iPhone / iPad" : /Windows/i.test(ua) ? "Windows" : /Mac/i.test(ua) ? "Mac" : "مرورگر وب";
      await client.from("active_devices").upsert({ user_id: uid, device_id: currentDevice, device_label: label, last_seen: new Date().toISOString(), revoked_at: null }, { onConflict: "user_id,device_id" });
      timer = setInterval(async () => {
        const { data } = await client.from("active_devices").select("revoked_at").eq("user_id", currentUser).eq("device_id", currentDevice).maybeSingle();
        if (data?.revoked_at) { await client.auth.signOut({ scope: "local" }); window.location.replace("/"); return; }
        await client.from("active_devices").update({ last_seen: new Date().toISOString() }).eq("user_id", currentUser).eq("device_id", currentDevice);
      }, 45000);
    };
    client.auth.getSession().then(async ({ data, error }) => {
      if (!mounted) return;
      if (error || !data.session?.user) { window.location.replace("/"); return; }
      const sessionUser = data.session.user;
      const { data: profile, error: profileError } = await client.from("profiles").select("profile_completed").eq("id", sessionUser.id).maybeSingle();
      if (!mounted) return;
      if (profileError) { setMessage("بررسی پروفایل ناموفق بود؛ صفحه را تازه‌سازی کن."); return; }
      if (!profile?.profile_completed) { window.location.replace("/complete-profile"); return; }
      setUser({ id: sessionUser.id, email: sessionUser.email });
      await registerDevice(sessionUser.id);
    });
    const { data: listener } = client.auth.onAuthStateChange((_event, session) => {
      if (!session?.user) window.location.replace("/");
      else { setUser({ id: session.user.id, email: session.user.email }); if (!currentUser) void registerDevice(session.user.id); }
    });
    void loadPosts();
    return () => {
      mounted = false;
      if (timer) clearInterval(timer);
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
    setComposerFocused(false);
    setMessage("پستت منتشر شد؛ بزن بریم برای گفتگو ✦");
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
    const { data: { user: current } } = await supabase.auth.getUser();
    const id = localStorage.getItem("b-device-id");
    if (current && id) await supabase.from("active_devices").delete().eq("user_id", current.id).eq("device_id", id);
    await supabase.auth.signOut({ scope: "local" });
    setMessage("از این دستگاه خارج شدی.");
  }

  const filteredPosts = useMemo(() => {
    const term = search.trim().toLowerCase();
    const filtered = posts.filter((post) =>
      !term || post.content.toLowerCase().includes(term) ||
      post.profiles?.username?.toLowerCase().includes(term) ||
      post.profiles?.display_name?.toLowerCase().includes(term)
    );
    return feedMode === "popular"
      ? [...filtered].sort((a, b) => (b.likes?.length ?? 0) - (a.likes?.length ?? 0))
      : filtered;
  }, [posts, search, feedMode]);

  const trends = useMemo(() => {
    const counts = new Map<string, number>();
    posts.forEach((post) => (post.content.match(/#[\p{L}\p{N}_]+/gu) || []).forEach((tag) => {
      counts.set(tag, (counts.get(tag) || 0) + 1);
    }));
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [posts]);

  function timeAgo(value: string) {
    const minutes = Math.max(1, Math.floor((Date.now() - new Date(value).getTime()) / 60000));
    if (minutes < 60) return minutes + " دقیقه پیش";
    if (minutes < 1440) return Math.floor(minutes / 60) + " ساعت پیش";
    return Math.floor(minutes / 1440) + " روز پیش";
  }

  function navAction(id: string) {
    setActiveNav(id);
    if (id === "profile" && !user) setAuthOpen(true);
    else if (id !== "home") setMessage(id === "explore" ? "برای کاوش، یک موضوع یا هشتگ جستجو کن." : "این بخش به‌زودی با قابلیت‌های تازه فعال می‌شه.");
    else setMessage("");
  }

  return (
    <main className="b-shell min-h-screen px-3 pb-28 pt-4 sm:px-5 lg:px-7 lg:pb-8">
      <div className="b-layout mx-auto grid max-w-[1440px] grid-cols-1 gap-5 lg:grid-cols-[250px_minmax(0,650px)_310px] xl:gap-8">
        <aside className="hidden lg:block">
          <div className="sticky top-6 space-y-6">
            <a href="#" className="brand-lockup flex items-center gap-3 px-3 py-2 no-underline">
              <div className="brand-mark">b</div>
              <div><div className="text-[27px] font-black tracking-[-.08em]">b<span className="gradient-text">.</span></div><div className="text-[10px] tracking-[.22em] text-slate-500">A LITTLE LOUDER</div></div>
            </a>
            <nav className="space-y-1">
              {navItems.map(({ label, icon: Icon, id }) => (
                <a key={id} href={id === "home" ? "/" : "/" + id} className={"nav-link " + (activeNav === id ? "nav-link-active" : "")}>
                  <Icon size={20} strokeWidth={activeNav === id ? 2.4 : 1.8}/><span>{label}</span>
                  {id === "notifications" && <span className="mr-auto h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_12px_#10b981]"/>}
                </a>
              ))}
            </nav>
            <button onClick={() => { document.getElementById("composer")?.focus(); setComposerFocused(true); }} className="compose-cta w-full"><PenLine size={17}/> حرف تازه</button>
            <div className="sidebar-note">
              <div className="mb-3 flex items-center gap-2 text-sm font-bold text-white"><Sparkles size={16} className="text-cyan-300"/> اینجا صدای توئه</div>
              <p>ایده‌های کوتاه، آدم‌های تازه و گفتگوهایی که ادامه پیدا می‌کنن.</p>
              <div className="mt-4 flex -space-x-2 space-x-reverse">
                {["B","ن","م","آ"].map((n,i)=><div key={i} className={`grid h-7 w-7 place-items-center rounded-full border-2 border-[#111522] bg-gradient-to-br ${colorSets[i]} text-[10px] font-bold`}>{n}</div>)}
                <span className="mr-2 self-center text-[10px] text-slate-500">جامعه B</span>
              </div>
            </div>
            {user && <button onClick={signOut} className="user-chip"><Avatar name={user.email || "B"} size="sm" index={2}/><span className="min-w-0 flex-1 truncate text-right text-xs">{user.email}</span><LogOut size={15} className="text-slate-500"/></button>}
          </div>
        </aside>

        <section className="min-w-0">
          <header className="mobile-topbar mb-4 flex items-center justify-between lg:hidden">
            <div className="flex items-center gap-2"><div className="brand-mark !h-10 !w-10 !rounded-[14px] text-2xl">b</div><span className="text-2xl font-black tracking-[-.08em]">b<span className="gradient-text">.</span></span></div>
            <div className="flex items-center gap-2">
              <button onClick={() => setMessage("جستجو در فید را از کادر پایین انجام بده.")} className="icon-button"><Search size={19}/></button>
              {user ? <button onClick={signOut} className="icon-button"><LogOut size={18}/></button> : <button onClick={() => setAuthOpen(true)} className="rounded-full bg-white px-4 py-2 text-xs font-bold text-slate-950">ورود</button>}
            </div>
          </header>

          <div className="feed-heading mb-5">
            <div><div className="eyebrow"><span className="live-dot"/> YOUR DAILY DOSE OF IDEAS</div><h1 className="mt-2 text-[26px] font-black tracking-tight sm:text-3xl">فیدِ تو<span className="gradient-text">.</span></h1><p className="mt-1 text-xs text-slate-500">هر چیزی که ارزش گفتن داره، از اینجا شروع می‌شه.</p></div>
            <button onClick={() => setMessage("تنظیمات فید به‌زودی اضافه می‌شه.")} className="icon-button"><Settings2 size={18}/></button>
          </div>

          <section className="welcome-banner mb-5 overflow-hidden">
            <div className="relative z-10 max-w-[75%] sm:max-w-[65%]">
              <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[10px] font-semibold text-violet-100"><Sparkles size={12}/> فضای خودت رو بساز</div>
              <h2 className="text-xl font-black leading-8 sm:text-2xl">فکر بزرگت رو<br/>به اشتراک بذار.</h2>
              <p className="mt-2 text-[11px] leading-6 text-violet-100/70">اینجا قرار نیست فقط تماشاچی باشی.</p>
              <button onClick={() => { document.getElementById("composer")?.focus(); setComposerFocused(true); }} className="mt-3 rounded-xl bg-white px-4 py-2 text-[11px] font-extrabold text-[#17142d] transition hover:-translate-y-0.5">شروع گفتگو <span className="mr-1">←</span></button>
            </div>
            <div className="banner-orbit orbit-one"/><div className="banner-orbit orbit-two"/><div className="banner-spark">✳</div><div className="banner-b">b.</div>
          </section>

          {!isSupabaseConfigured && <div className="glass-panel mb-4 rounded-2xl p-4 text-sm text-amber-200">برای اتصال B، متغیرهای Supabase را در تنظیمات محیطی پروژه وارد کن.</div>}
          {message && <div role="status" className="status-note mb-4 flex items-center justify-between gap-3 rounded-2xl px-4 py-3 text-xs"><span>{message}</span><button onClick={() => setMessage("")} aria-label="بستن"><X size={14}/></button></div>}

          <form onSubmit={publish} className={`composer-card mb-5 ${composerFocused ? "composer-focused" : ""}`}>
            <div className="flex items-start gap-3">
              <Avatar name={user?.email || "B"} size="md" index={1}/>
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex items-center justify-between"><span className="text-xs font-bold text-slate-200">{user ? "چه خبر؟" : "به B خوش اومدی"}</span><span className="text-[10px] text-slate-500">متن کوتاه، اثر بلند</span></div>
                <textarea id="composer" value={draft} onFocus={() => setComposerFocused(true)} onBlur={() => setComposerFocused(false)} onChange={(e) => setDraft(e.target.value)} maxLength={280} placeholder={user ? "یه چیزی بگو که ارزش شنیدن داشته باشه..." : "برای نوشتن، اول وارد حساب شو"} className="min-h-[82px] w-full resize-none bg-transparent py-2 text-sm leading-7 text-white outline-none placeholder:text-slate-600"/>
              </div>
            </div>
            <div className="composer-footer">
              <div className="flex items-center gap-2 text-[10px] text-slate-500"><span className="h-1.5 w-1.5 rounded-full bg-cyan-300"/> فقط متن و لینک <span className="mx-1 text-slate-700">/</span><span className={draft.length > 250 ? "text-amber-300" : ""}>{draft.length}/۲۸۰</span></div>
              {user ? <button type="submit" disabled={!draft.trim() || busy || !isSupabaseConfigured} className="publish-button"><Send size={14}/> انتشار پست</button> : <button type="button" onClick={() => setAuthOpen(true)} className="publish-button">ورود / ثبت‌نام</button>}
            </div>
          </form>

          <div className="feed-tabs mb-4">
            <button onClick={() => setFeedMode("latest")} className={feedMode === "latest" ? "feed-tab-active" : ""}>برای تو <span className="tab-indicator"/></button>
            <button onClick={() => setFeedMode("popular")} className={feedMode === "popular" ? "feed-tab-active" : ""}>محبوب‌ها <Flame size={14}/></button>
            <button onClick={loadPosts} className="mr-auto flex items-center gap-1.5 text-[11px] text-slate-500 hover:text-white"><Sparkles size={13}/> تازه‌سازی</button>
          </div>

          <div className="space-y-3">
            {filteredPosts.map((post, index) => {
              const liked = Boolean(user && post.likes?.some((like) => like.user_id === user.id));
              const profile = post.profiles;
              const displayName = profile?.display_name || "کاربر B";
              return <motion.article key={post.id} initial={{opacity:0,y:14}} animate={{opacity:1,y:0}} transition={{delay:Math.min(index*.025,.18)}} className="post-card">
                <div className="flex items-start gap-3">
                  <Avatar name={displayName} index={index + 2}/>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-[13px] font-extrabold text-white">{displayName}</span>
                      <span className="truncate text-[11px] text-slate-500">@{profile?.username || "user"}</span>
                      <span className="text-[10px] text-slate-600">· {timeAgo(post.created_at)}</span>
                      <button onClick={() => setMessage("گزینه‌های بیشتر پست به‌زودی فعال می‌شن.")} className="mr-auto rounded-lg p-1.5 text-slate-600 hover:bg-white/5 hover:text-white"><MoreHorizontal size={17}/></button>
                    </div>
                    <p className="post-copy mt-3 whitespace-pre-wrap break-words text-[13px] leading-[2.05] text-slate-200 sm:text-sm">{post.content}</p>
                    <div className="post-actions mt-4">
                      <button onClick={() => setMessage("پاسخ‌دادن به پست‌ها به‌زودی فعال می‌شه.")} className="action-reply"><MessageCircle size={16}/><span>گفتگو</span></button>
                      <button onClick={() => setMessage("بازنشر به‌زودی به B اضافه می‌شه.")} className="action-repost"><Repeat2 size={16}/><span>بازنشر</span></button>
                      <button onClick={() => toggleLike(post)} className={liked ? "action-liked" : "action-like"}><Heart size={16} fill={liked ? "currentColor" : "none"}/><span>{post.likes?.length ?? 0}</span></button>
                      <button onClick={async () => { if (!supabase || !user) { setAuthOpen(true); return; } const { error } = await supabase.from("bookmarks").insert({user_id:user.id,post_id:post.id}); setMessage(error?.code === "23505" ? "این پست قبلاً ذخیره شده." : error ? error.message : "به نشان‌شده‌ها اضافه شد."); }} className="action-share" aria-label="ذخیره پست"><Bookmark size={15}/></button>
                      <button onClick={() => { void navigator.clipboard?.writeText(post.content); setMessage("متن پست کپی شد."); }} className="action-share" aria-label="کپی متن"><Share2 size={15}/></button>
                    </div>
                  </div>
                </div>
              </motion.article>;
            })}
            {filteredPosts.length === 0 && <div className="empty-state"><div className="empty-icon"><Feather size={25}/></div><h3 className="mt-4 text-base font-bold">{search ? "چیزی پیدا نکردیم!" : "اولین صدای این فید باش."}</h3><p className="mt-2 text-xs leading-6 text-slate-500">{search ? "با یه کلمه دیگه امتحان کن." : "یه فکر، یه جمله یا حتی یه سؤال بنویس و گفتگو رو شروع کن."}</p></div>}
          </div>
          <div className="py-8 text-center text-[10px] tracking-wide text-slate-600">MADE OF WORDS, BUILT FOR PEOPLE <span className="text-violet-300">✦</span></div>
        </section>

        <aside className="hidden lg:block">
          <div className="sticky top-6 space-y-4">
            <label className="search-box"><Search size={17}/><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="جستجو در B..." className="w-full bg-transparent text-xs text-white outline-none placeholder:text-slate-500"/><kbd>/</kbd></label>
            <div className="side-card">
              <div className="mb-4 flex items-center justify-between"><h2 className="text-sm font-extrabold">داغِ داغ <span className="gradient-text">✦</span></h2><Flame size={17} className="text-orange-300"/></div>
              {trends.length ? trends.map(([tag,count],i)=><button key={tag} onClick={() => setSearch(tag)} className="trend-row"><div><span className="text-[10px] text-slate-500">موضوع پرگفتگو · {i+1}</span><div className="mt-1 text-sm font-bold">{tag}</div><div className="mt-1 text-[10px] text-slate-600">{count} پست</div></div><MoreHorizontal size={17} className="text-slate-600"/></button>) : <div className="rounded-xl bg-white/[.025] px-3 py-4 text-xs leading-6 text-slate-500">با انتشار پست‌های هشتگ‌دار، موضوعات داغ اینجا ظاهر می‌شن.</div>}
              <button onClick={() => { setSearch("#"); setActiveNav("explore"); }} className="mt-3 text-xs font-bold text-violet-300 hover:text-violet-200">کاوش همه موضوعات ←</button>
            </div>
            <div className="side-card">
              <div className="mb-3 flex items-center justify-between"><h2 className="text-sm font-extrabold">حساب تو</h2><UserRound size={16} className="text-cyan-300"/></div>
              {user ? <><div className="mb-4 flex items-center gap-3"><Avatar name={user.email || "B"} index={1}/><div className="min-w-0"><div className="truncate text-xs font-bold">{user.email}</div><div className="mt-1 text-[10px] text-slate-500">عضو جامعه B</div></div></div><button onClick={signOut} className="side-outline-button"><LogOut size={14}/> خروج از حساب</button></> : <><p className="mb-4 text-xs leading-6 text-slate-500">با ساخت حساب، بخشی از گفتگوها باش؛ پست بذار و به بقیه واکنش نشون بده.</p><button onClick={() => setAuthOpen(true)} className="compose-cta w-full">ورود به B <span>←</span></button></>}
            </div>
            <div className="side-foot"><span className="brand-mini">b.</span><p>یک جای کوچک برای حرف‌های بزرگ.</p><div className="mt-3 flex flex-wrap gap-x-3 gap-y-2 text-[10px] text-slate-600"><span>درباره ما</span><span>قوانین جامعه</span><span>حریم خصوصی</span></div><div className="mt-3 text-[9px] text-slate-700">© 2026 B SOCIAL</div></div>
          </div>
        </aside>
      </div>

      {authOpen && <div className="auth-backdrop" onClick={() => setAuthOpen(false)}>
        <motion.div initial={{opacity:0,scale:.96,y:12}} animate={{opacity:1,scale:1,y:0}} className="auth-modal" onClick={(e) => e.stopPropagation()}>
          <div className="mb-6 flex items-start justify-between"><div><div className="brand-mark mb-4">b</div><h2 className="text-2xl font-black">{authMode === "signup" ? "به جمع ما بیا." : "دوباره خوش اومدی."}</h2><p className="mt-2 text-xs text-slate-500">حرفت رو بزن؛ بقیه‌ش با ما.</p></div><button onClick={() => setAuthOpen(false)} className="icon-button"><X size={17}/></button></div>
          <form onSubmit={handleAuth} className="space-y-3">
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ایمیل" className="auth-input"/>
            <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="رمز عبور (حداقل ۶ کاراکتر)" className="auth-input"/>
            <button disabled={busy || !isSupabaseConfigured} className="publish-button w-full justify-center py-3.5">{busy ? "لطفاً صبر کن..." : authMode === "signup" ? "ساخت حساب کاربری" : "ورود به حساب"}</button>
          </form>
          <button onClick={() => setAuthMode(authMode === "signup" ? "signin" : "signup")} className="mt-5 w-full text-xs text-violet-300">{authMode === "signup" ? "قبلاً حساب داری؟ ورود" : "حساب نداری؟ ثبت‌نام"}</button>
        </motion.div>
      </div>}

      <nav aria-label="ناوبری اصلی موبایل" className="mobile-nav lg:hidden">
        {navItems.slice(0,4).map(({label,icon:Icon,id})=><a key={id} href={id==="home"?"/home":id==="explore"?"/search":"/"+id} className={activeNav===id?"mobile-nav-active":""} aria-label={label} title={label} onClick={()=>setMobileMore(false)}><Icon size={18}/><span>{label}</span></a>)}
        <button type="button" onClick={()=>setMobileMore(v=>!v)} className={mobileMore||navItems.slice(4).some(item=>activeNav===item.id)?"mobile-nav-active":""} aria-label="بیشتر" aria-expanded={mobileMore}><MoreHorizontal size={19}/><span>بیشتر</span></button>
        <button onClick={() => { document.getElementById("composer")?.focus(); setComposerFocused(true); setMobileMore(false); }} className="mobile-create" aria-label="پست جدید" title="پست جدید"><PenLine size={18}/></button>
        {mobileMore&&<div className="mobile-more-menu"><div className="mobile-more-heading"><span>دسترسی سریع</span><small>B / MENU</small></div><div className="mobile-more-grid">{navItems.slice(4).map(({label,icon:Icon,id})=><a key={id} href={id==="explore"?"/search":"/"+id} onClick={()=>setMobileMore(false)} className={activeNav===id?"mobile-more-active":""}><span className="mobile-more-icon"><Icon size={19}/></span><span>{label}</span><span className="mobile-more-arrow">←</span></a>)}</div></div>}
      </nav>
    </main>
  );
}
