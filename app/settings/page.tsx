"use client";
import {useState} from "react";
import AppFrame from "@/app/components/AppFrame";
import {supabase} from "@/lib/supabase";
import {LogOut,Shield,SlidersHorizontal} from "lucide-react";
export default function SettingsPage(){const [status,setStatus]=useState("");async function logout(){if(!supabase)return;const {error}=await supabase.auth.signOut();setStatus(error?.message||"از حساب خارج شدی.");}
return <AppFrame title="تنظیمات"><div className="green-panel space-y-4"><div className="flex items-center gap-3"><SlidersHorizontal className="text-emerald-400"/><div><h2 className="font-bold">تنظیمات حساب</h2><p className="mt-1 text-[11px] text-slate-500">کنترل‌های پایه حساب کاربری</p></div></div><div className="rounded-xl border border-white/[.06] p-4"><div className="flex items-center gap-2 text-sm font-bold"><Shield size={16} className="text-emerald-400"/> امنیت</div><p className="mt-2 text-[11px] leading-6 text-slate-500">ورود و نشست کاربری توسط Supabase Auth مدیریت می‌شود. هیچ کلید محرمانه‌ای در مرورگر قرار نمی‌گیرد.</p></div><button onClick={logout} className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-500/20 bg-rose-500/5 px-4 py-3 text-xs text-rose-300"><LogOut size={15}/> خروج از حساب</button>{status&&<p className="text-xs text-emerald-300">{status}</p>}</div></AppFrame>}
