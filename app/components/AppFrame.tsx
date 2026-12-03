"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ReactNode, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Home, Search, Bell, Bookmark, UserRound, MessageCircle, Settings, LogOut, Lock, MoreHorizontal, X } from "lucide-react";
const PASSCODE_KEY="b-passcode-hash";
async function hashCode(value:string){const bytes=new TextEncoder().encode(value);const digest=await crypto.subtle.digest("SHA-256",bytes);return Array.from(new Uint8Array(digest)).map(x=>x.toString(16).padStart(2,"0")).join("");}
function deviceId(){let id=localStorage.getItem("b-device-id");if(!id){id=crypto.randomUUID();localStorage.setItem("b-device-id",id);}return id;}
function deviceLabel(){const ua=navigator.userAgent;return /Android/i.test(ua)?"Android":/iPhone|iPad/i.test(ua)?"iPhone / iPad":/Windows/i.test(ua)?"Windows":/Mac/i.test(ua)?"Mac":"مرورگر وب";}
const items = [
  { href:"/home", label:"خانه", icon:Home },
  { href:"/search", label:"جستجو", icon:Search },
  { href:"/messages", label:"دایرکت", icon:MessageCircle },
  { href:"/notifications", label:"اعلان‌ها", icon:Bell },
  { href:"/saved", label:"نشان‌شده‌ها", icon:Bookmark },
  { href:"/profile", label:"اکانت من", icon:UserRound },
  { href:"/settings", label:"تنظیمات", icon:Settings },
];
export default function AppFrame({children,title}:{children:ReactNode;title:string}) {
  const path=usePathname();
  const [email,setEmail]=useState<string|null>(null);
  const [locked,setLocked]=useState(false);
  const [code,setCode]=useState("");
  const [lockError,setLockError]=useState("");
  const [mobileMore,setMobileMore]=useState(false);
  useEffect(()=>{
    if(localStorage.getItem(PASSCODE_KEY))setLocked(true);
    const onVisibility=()=>{if(document.visibilityState==="hidden"&&localStorage.getItem(PASSCODE_KEY))setLocked(true);};
    document.addEventListener("visibilitychange",onVisibility);
    return()=>document.removeEventListener("visibilitychange",onVisibility);
  },[]);
  useEffect(()=>{const client=supabase;if(!client)return;let alive=true;let timer:ReturnType<typeof setInterval>|undefined;let activeUser="";let activeDevice="";
    const register=async(uid:string)=>{if(!alive)return;activeUser=uid;activeDevice=deviceId();await client.from("active_devices").upsert({user_id:uid,device_id:activeDevice,device_label:deviceLabel(),last_seen:new Date().toISOString(),revoked_at:null},{onConflict:"user_id,device_id"});if(!alive)return;if(timer)clearInterval(timer);timer=setInterval(async()=>{const {data}=await client.from("active_devices").select("revoked_at").eq("user_id",activeUser).eq("device_id",activeDevice).maybeSingle();if(data?.revoked_at){await client.auth.signOut({scope:"local"});window.location.replace("/");return;}await client.from("active_devices").update({last_seen:new Date().toISOString()}).eq("user_id",activeUser).eq("device_id",activeDevice);},45000);};
    const checkSession=async()=>{const {data,error}=await client.auth.getSession();if(!alive)return;if(error||!data.session?.user){window.location.replace("/");return;}const user=data.session.user;const {data:profile,error:profileError}=await client.from("profiles").select("profile_completed").eq("id",user.id).maybeSingle();if(!alive)return;if(!profileError&&profile&&!profile.profile_completed){window.location.replace("/complete-profile");return;}setEmail(user.email??null);await register(user.id);};
    void checkSession();
    const {data:sub}=client.auth.onAuthStateChange((event,session)=>{if(event==="SIGNED_OUT"){window.location.replace("/");return;}if(session?.user){setEmail(session.user.email??null);if(!activeUser)void register(session.user.id);}});
    return()=>{alive=false;if(timer)clearInterval(timer);sub.subscription.unsubscribe();};
  },[]);
  async function unlock(){const stored=localStorage.getItem(PASSCODE_KEY);if(!stored){setLocked(false);return;}const digest=await hashCode(code);if(digest===stored){setLocked(false);setCode("");setLockError("");}else{setLockError("رمز عبور درست نیست.");setCode("");}}
  async function logout(){if(supabase){const {data:{user}}=await supabase.auth.getUser();const id=localStorage.getItem("b-device-id");if(user&&id)await supabase.from("active_devices").delete().eq("user_id",user.id).eq("device_id",id);await supabase.auth.signOut({scope:"local"});setEmail(null);}}
  const active=(href:string)=>path===href||(href==="/search"&&path==="/explore");
  return <main className="b-shell min-h-screen px-3 py-4 pb-28 sm:px-5 lg:px-7 lg:pb-4">
    <div className="mx-auto grid max-w-[1320px] gap-5 lg:grid-cols-[230px_minmax(0,850px)] xl:gap-8">
      <aside className="hidden lg:block"><div className="sticky top-6">
        <Link href="/home" className="mb-8 flex items-center gap-3 px-3 py-2 no-underline"><div className="brand-mark">b</div><div><div className="text-3xl font-black tracking-[-.08em]">b<span className="gradient-text">.</span></div><div className="text-[9px] tracking-[.2em] text-slate-500">A LITTLE LOUDER</div></div></Link>
        <nav className="space-y-1">{items.map(({href,label,icon:Icon})=><Link key={href} href={href} className={`nav-link ${active(href)?"nav-link-active":""}`}><Icon size={19}/><span>{label}</span></Link>)}</nav>
        <div className="mt-8 rounded-2xl border border-white/[.07] bg-white/[.025] p-4"><div className="text-xs font-bold text-neutral-300">B / YOUR SPACE</div><p className="mt-2 text-[11px] leading-6 text-slate-500">اینجا برای حرف‌های تو ساخته شده.</p></div>
        {email&&<div className="mt-5 flex items-center gap-2 rounded-xl border border-white/[.07] p-3"><div className="grid h-8 w-8 place-items-center rounded-xl bg-neutral-800 text-white">B</div><span className="min-w-0 flex-1 truncate text-[10px] text-slate-400">{email}</span><button onClick={logout} title="خروج" className="text-slate-500 hover:text-white"><LogOut size={15}/></button></div>}
      </div></aside>
      <section className="min-w-0">
        <header className="mb-5 flex items-center justify-between rounded-2xl border border-white/[.07] bg-[#0d1512]/85 px-4 py-3 backdrop-blur-xl"><Link href="/home" className="flex items-center gap-2 no-underline lg:hidden"><div className="brand-mark !h-9 !w-9 !rounded-xl text-2xl">b</div><b className="text-xl">b.</b></Link><div><div className="text-[9px] font-bold tracking-[.18em] text-neutral-400">B / SOCIAL</div><h1 className="mt-1 text-lg font-black">{title}</h1></div><div className="flex gap-2"><Link href="/profile" className="rounded-full border border-white/15 bg-white/[.05] px-3 py-2 text-[11px] text-white">اکانت من</Link><Link href="/settings" aria-label="تنظیمات" className="rounded-full border border-white/15 bg-white/[.05] px-3 py-2 text-[11px] text-white">تنظیمات</Link></div></header>
        {children}
      </section>
    </div>
    <nav aria-label="ناوبری اصلی موبایل" className="mobile-nav lg:hidden">
      {items.slice(0,4).map(({href,label,icon:Icon})=><Link key={href} href={href} aria-label={label} title={label} onClick={()=>setMobileMore(false)} className={active(href)?"mobile-nav-active":""}><Icon size={19} strokeWidth={2}/><span>{label}</span></Link>)}
      <button type="button" aria-label="بیشتر" aria-expanded={mobileMore} onClick={()=>setMobileMore(v=>!v)} className={mobileMore||items.slice(4).some(item=>active(item.href))?"mobile-nav-active":""}>{mobileMore?<X size={19}/>:<MoreHorizontal size={19}/>}<span>بیشتر</span></button>
      {mobileMore&&<div className="mobile-more-menu"><div className="mobile-more-heading"><span>دسترسی سریع</span><small>B / MENU</small></div><div className="mobile-more-grid">{items.slice(4).map(({href,label,icon:Icon})=><Link key={href} href={href} onClick={()=>setMobileMore(false)} className={active(href)?"mobile-more-active":""}><span className="mobile-more-icon"><Icon size={19}/></span><span>{label}</span><span className="mobile-more-arrow">←</span></Link>)}</div></div>}
    </nav>
    {locked&&<div className="app-lock-backdrop" role="dialog" aria-modal="true" aria-label="قفل برنامه"><form className="app-lock-card" onSubmit={e=>{e.preventDefault();void unlock();}}><div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl border border-white/20 bg-white/10"><Lock size={24}/></div><h2 className="text-center text-xl font-black">B قفل است</h2><p className="mt-2 text-center text-xs text-neutral-400">برای ادامه، رمز برنامه را وارد کن.</p><input autoFocus className="dark-input text-center text-xl tracking-[.5em]" type="password" inputMode="numeric" pattern="[0-9]*" maxLength={8} placeholder="••••" value={code} onChange={e=>setCode(e.target.value)} /><button className="green-button mt-4 w-full" type="submit">باز کردن قفل</button>{lockError&&<p className="mt-3 text-center text-xs text-red-300">{lockError}</p>}</form></div>}
  </main>;
}
