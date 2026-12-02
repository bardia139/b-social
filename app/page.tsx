"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Bell, Bookmark, Compass, Feather, Heart, Home, MessageCircle,
  MoreHorizontal, Repeat2, Search, Send, Settings2, Sparkles, UserRound, Users
} from "lucide-react";

type Post = {
  id: number;
  name: string;
  handle: string;
  initials: string;
  color: string;
  time: string;
  text: string;
  likes: number;
  replies: number;
  reposts: number;
  liked?: boolean;
  tag?: string;
};

const starterPosts: Post[] = [
  { id: 1, name: "آوا رضایی", handle: "ava.writes", initials: "آر", color: "from-violet-500 to-indigo-400", time: "۱۲ دقیقه پیش", text: "گاهی بهترین شروع، فقط اینه که تصمیم بگیری امروز یک قدم کوچیک برداری. نه بیشتر. نه کمتر. ✨", likes: 128, replies: 18, reposts: 9, tag: "زندگی" },
  { id: 2, name: "آرمان", handle: "arman_dev", initials: "A", color: "from-cyan-500 to-blue-500", time: "۳۵ دقیقه پیش", text: "اینترنت قرار بود ما رو به هم نزدیک‌تر کنه. شاید وقتشه دوباره روی گفتگوهای واقعی تمرکز کنیم.", likes: 86, replies: 12, reposts: 21, tag: "تکنولوژی" },
  { id: 3, name: "رها", handle: "raha.jpg", initials: "ر", color: "from-pink-500 to-orange-400", time: "۱ ساعت پیش", text: "یک ایده خوب وقتی ارزشمند می‌شه که با بقیه به اشتراک گذاشته بشه. اینجا برای همین ساخته شده. 💜", likes: 54, replies: 7, reposts: 4, tag: "ایده" }
];

const navItems = [
  { label: "خانه", icon: Home, active: true },
  { label: "کاوش", icon: Compass },
  { label: "اعلان‌ها", icon: Bell },
  { label: "نشان‌شده‌ها", icon: Bookmark },
  { label: "پروفایل", icon: UserRound }
];

export default function HomePage() {
  const [posts, setPosts] = useState(starterPosts);
  const [draft, setDraft] = useState("");
  const [tab, setTab] = useState("برای تو");
  const [activeNav, setActiveNav] = useState("خانه");
  const [search, setSearch] = useState("");

  const visiblePosts = useMemo(() => posts.filter(p =>
    !search || p.text.includes(search) || p.name.includes(search) || p.handle.includes(search)
  ), [posts, search]);

  function publish() {
    const text = draft.trim();
    if (!text) return;
    setPosts([{ id: Date.now(), name: "شما", handle: "you", initials: "ش", color: "from-violet-500 to-cyan-400", time: "همین الان", text, likes: 0, replies: 0, reposts: 0 }, ...posts]);
    setDraft("");
    setTab("برای تو");
  }

  function toggleLike(id: number) {
    setPosts(current => current.map(p => p.id === id ? { ...p, liked: !p.liked, likes: p.likes + (p.liked ? -1 : 1) } : p));
  }

  return (
    <main className="min-h-screen px-3 py-5 sm:px-6">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-5 lg:grid-cols-[230px_minmax(0,1fr)_280px]">
        <aside className="hidden lg:block">
          <div className="sticky top-5 space-y-5">
            <a href="#" className="flex items-center gap-3 px-3 py-2 no-underline">
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-violet-400 to-cyan-300 text-2xl font-black text-[#10121c] shadow-lg shadow-violet-500/20">B</div>
              <div><div className="text-2xl font-black tracking-tight">B<span className="text-violet-300">.</span></div><div className="text-xs muted">حرفت رو بزن</div></div>
            </a>
            <nav className="glass rounded-[26px] p-3">
              {navItems.map(({ label, icon: Icon }) => (
                <button key={label} onClick={() => setActiveNav(label)} className={`mb-1 flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-right transition ${activeNav === label ? "bg-white/10 text-white" : "text-slate-400 hover:bg-white/5 hover:text-white"}`}>
                  <Icon size={19} /><span className="text-sm font-medium">{label}</span>{label === "اعلان‌ها" && <span className="mr-auto h-2 w-2 rounded-full bg-cyan-300" />}
                </button>
              ))}
              <button onClick={() => document.getElementById("composer")?.focus()} className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-violet-500 to-indigo-500 px-4 py-3 font-bold shadow-lg shadow-violet-900/30 transition hover:brightness-110"><Feather size={17}/> پست جدید</button>
            </nav>
            <div className="glass rounded-[24px] p-4 text-xs leading-6 muted">یک فضای تازه برای فکرها و گفتگوها.<br/><span className="text-violet-200">کمتر اسکرول کن، بیشتر ارتباط بگیر.</span></div>
            <div className="px-3 text-[11px] muted">درباره ما · قوانین · حریم خصوصی<br/>© ۲۰۲۶ B Social</div>
          </div>
        </aside>

        <section className="min-w-0">
          <header className="glass mb-4 flex items-center justify-between rounded-[24px] px-4 py-3 lg:hidden">
            <div className="flex items-center gap-2"><div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-violet-400 to-cyan-300 font-black text-slate-950">B</div><span className="text-xl font-black">B<span className="text-violet-300">.</span></span></div>
            <span className="text-xs muted">حرفت رو بزن</span>
            <button aria-label="اعلان‌ها" className="rounded-xl p-2 text-slate-300"><Bell size={19}/></button>
          </header>

          <div className="mb-4 flex items-center justify-between px-1">
            <div><h1 className="text-xl font-bold">خانه</h1><p className="mt-1 text-xs muted">جریان گفتگوها، همین‌جا</p></div>
            <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-2 text-xs muted"><Sparkles size={14} className="text-violet-300"/> فضای زنده</div>
          </div>

          <div className="glass mb-4 rounded-[26px] p-4 sm:p-5">
            <div className="mb-3 flex items-center gap-3">
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-violet-500 to-cyan-400 font-bold text-white">ش</div>
              <div><div className="text-sm font-semibold">شروع یک گفتگو</div><div className="text-xs muted">چی توی ذهنته؟</div></div>
              <span className="mr-auto rounded-full border border-white/10 px-2.5 py-1 text-[10px] muted">فقط متن</span>
            </div>
            <textarea id="composer" value={draft} onChange={e => setDraft(e.target.value)} maxLength={280} placeholder="اینجا بنویس..." className="min-h-24 w-full resize-none bg-transparent px-1 py-2 text-sm leading-7 text-white placeholder:text-slate-600" />
            <div className="flex items-center justify-between border-t border-white/[0.07] pt-3">
              <span className="text-[11px] tabular-nums muted">{draft.length}/۲۸۰</span>
              <button onClick={publish} disabled={!draft.trim()} className="flex items-center gap-2 rounded-xl bg-gradient-to-l from-violet-500 to-indigo-500 px-5 py-2.5 text-xs font-bold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"><Send size={14}/> انتشار</button>
            </div>
          </div>

          <div className="glass mb-3 flex rounded-2xl p-1.5">
            {["برای تو", "دنبال‌شده‌ها"].map(t => <button key={t} onClick={() => setTab(t)} className={`flex-1 rounded-xl py-2.5 text-xs font-semibold transition ${tab === t ? "bg-white/10 text-white shadow-inner" : "text-slate-500 hover:text-slate-200"}`}>{t}</button>)}
          </div>

          <div className="space-y-3">
            {visiblePosts.map((post, index) => (
              <motion.article key={post.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(index * .04, .2) }} className="glass rounded-[25px] p-4 transition hover:border-white/[0.15] sm:p-5">
                <div className="flex items-start gap-3">
                  <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br ${post.color} text-sm font-bold text-white shadow-lg`}>{post.initials}</div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="text-sm font-bold">{post.name}</span><span className="text-xs muted">@{post.handle}</span><span className="text-xs muted">· {post.time}</span>
                      <button aria-label="بیشتر" className="mr-auto text-slate-500 hover:text-white"><MoreHorizontal size={19}/></button>
                    </div>
                    <p className="mt-3 whitespace-pre-wrap text-[13px] leading-8 text-slate-200 sm:text-sm">{post.text}</p>
                    {post.tag && <span className="mt-3 inline-flex rounded-full border border-violet-300/15 bg-violet-300/[0.07] px-3 py-1 text-[10px] text-violet-200}>#{post.tag}</span>}
                    <div className="mt-4 flex max-w-sm items-center justify-between border-t border-white/[0.06] pt-3">
                      <button className="flex items-center gap-2 text-xs text-slate-500 transition hover:text-cyan-300"><MessageCircle size={16}/>{post.replies}</button>
                      <button className="flex items-center gap-2 text-xs text-slate-500 transition hover:text-emerald-300"><Repeat2 size={16}/>{post.reposts}</button>
                      <button onClick={() => toggleLike(post.id)} className={`flex items-center gap-2 text-xs transition ${post.liked ? "text-pink-400" : "text-slate-500 hover:text-pink-400"}`}><Heart size={16} fill={post.liked ? "currentColor" : "none"}/>{post.likes}</button>
                      <button aria-label="نشان کردن" className="text-slate-500 transition hover:text-violet-300"><Bookmark size={16}/></button>
                    </div>
                  </div>
                </div>
              </motion.article>
            ))}
            {visiblePosts.length === 0 && <div className="glass rounded-3xl p-8 text-center text-sm muted">چیزی پیدا نشد. عبارت دیگری جست‌وجو کن.</div>}
          </div>
          <div className="py-8 text-center text-[11px] muted">تو داری B رو شکل می‌دی <span className="text-violet-300">✦</span></div>
        </section>

        <aside className="hidden lg:block">
          <div className="sticky top-5 space-y-4">
            <label className="glass flex items-center gap-3 rounded-2xl px-4 py-3 text-slate-400"><Search size={17}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="جستجو در B" className="w-full bg-transparent text-xs text-white outline-none placeholder:text-slate-500"/></label>
            <div className="glass rounded-[25px] p-4">
              <div className="mb-4 flex items-center justify-between"><h2 className="text-sm font-bold">موضوعات داغ</h2><Sparkles size={16} className="text-violet-300"/></div>
              {[["#زندگی", "۲٫۴ هزار پست"], ["#تکنولوژی", "۱٫۸ هزار پست"], ["#کتاب", "۹۸۰ پست"], ["#طراحی", "۷۲۰ پست"]].map(([tag, count]) => <button key={tag} onClick={() => setSearch(tag.slice(1))} className="block w-full border-b border-white/[0.06] py-3 text-right last:border-0"><div className="text-sm font-semibold text-violet-200">{tag}</div><div className="mt-1 text-[10px] muted">{count}</div></button>)}
              <button onClick={() => setSearch("")} className="mt-2 text-xs text-cyan-300 hover:text-cyan-200">پاک کردن جستجو</button>
            </div>
            <div className="glass rounded-[25px] p-4">
              <div className="mb-3 flex items-center gap-2"><Users size={17} className="text-cyan-300"/><h2 className="text-sm font-bold">پیشنهاد B</h2></div>
              <div className="flex items-center gap-3"><div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-amber-400 to-pink-500 text-xs font-bold">م</div><div className="flex-1"><div className="text-xs font-semibold">مینا کریمی</div><div className="text-[10px] muted">@mina.design</div></div><button className="rounded-xl border border-white/10 px-3 py-1.5 text-[10px] hover:bg-white/10">دنبال کردن</button></div>
            </div>
            <div className="glass rounded-[25px] p-4 text-xs leading-6 muted"><div className="mb-2 flex items-center gap-2 text-white"><Settings2 size={15}/> نسخه‌ی اولیه</div>این نسخه نمایشی است. حساب کاربری و ذخیره‌سازی دائمی در مرحله‌ی بعد اضافه می‌شوند.</div>
          </div>
        </aside>
      </div>
      <nav className="glass fixed inset-x-3 bottom-3 z-20 flex justify-around rounded-2xl p-2 lg:hidden">
        {[Home, Search, Bell, UserRound].map((Icon, i) => <button key={i} onClick={() => setActiveNav(["خانه","کاوش","اعلان‌ها","پروفایل"][i])} className={`rounded-xl p-3 ${activeNav === ["خانه","کاوش","اعلان‌ها","پروفایل"][i] ? "bg-white/10 text-violet-200" : "text-slate-500"}`}><Icon size={19}/></button>)}
      </nav>
    </main>
  );
}
