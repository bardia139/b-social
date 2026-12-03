"use client";
import { useCallback,useEffect,useState,FormEvent } from "react";
import Link from "next/link";
import AppFrame from "@/app/components/AppFrame";
import { supabase } from "@/lib/supabase";
import { Save, Camera, Copy, RefreshCw, Users, UserPlus, ExternalLink, Settings2 } from "lucide-react";

type Post={id:string;content:string;created_at:string};
type Profile={username:string;display_name:string;bio:string;avatar_url:string|null};
export default function ProfilePage(){
 const [uid,setUid]=useState(""); const [email,setEmail]=useState("");
 const [profile,setProfile]=useState<Profile>({username:"",display_name:"",bio:"",avatar_url:null});
 const [draft,setDraft]=useState({username:"",display_name:"",bio:""});
 const [posts,setPosts]=useState<Post[]>([]); const [stats,setStats]=useState({posts:0,followers:0,following:0});
 const [status,setStatus]=useState(""); const [busy,setBusy]=useState(false); const [loading,setLoading]=useState(true);
 const [avatarBusy,setAvatarBusy]=useState(false);
 const load=useCallback(async()=>{
  if(!supabase){setStatus("اتصال پایگاه داده در دسترس نیست.");setLoading(false);return;}
  setLoading(true);
  const {data:{session},error:sessionError}=await supabase.auth.getSession();
  const user=session?.user;
  if(sessionError||!user){setStatus("برای مدیریت اکانت ابتدا وارد شو.");setLoading(false);return;}
  setUid(user.id);setEmail(user.email||"");
  const [profileRes,postsRes,followersRes,followingRes,countRes]=await Promise.all([
   supabase.from("profiles").select("username,display_name,bio,avatar_url").eq("id",user.id).maybeSingle(),
   supabase.from("posts").select("id,content,created_at").eq("user_id",user.id).order("created_at",{ascending:false}).limit(20),
   supabase.from("follows").select("follower_id",{count:"exact",head:true}).eq("following_id",user.id),
   supabase.from("follows").select("following_id",{count:"exact",head:true}).eq("follower_id",user.id),
   supabase.from("posts").select("id",{count:"exact",head:true}).eq("user_id",user.id)
  ]);
  if(profileRes.error)setStatus(profileRes.error.message);
  const p=(profileRes.data||{username:"",display_name:"",bio:"",avatar_url:null}) as Profile;
  setProfile(p);setDraft({username:p.username||"",display_name:p.display_name||"",bio:p.bio||""});
  setPosts(postsRes.data||[]);
  setStats({posts:countRes.count??postsRes.data?.length??0,followers:followersRes.count??0,following:followingRes.count??0});
  setLoading(false);
 },[]);
 useEffect(()=>{void load();},[load]);
 async function save(e:FormEvent){
  e.preventDefault();if(!supabase||!uid)return;
  const username=draft.username.trim().toLowerCase();
  if(!/^[a-zA-Z0-9_]{3,24}$/.test(username)){setStatus("نام کاربری باید ۳ تا ۲۴ حرف انگلیسی، عدد یا _ باشد.");return;}
  setBusy(true);setStatus("");
  if(username!==profile.username){
   const {data:existing,error:checkError}=await supabase.from("profiles").select("id").eq("username",username).neq("id",uid).maybeSingle();
   if(checkError){setBusy(false);setStatus(checkError.message);return;}
   if(existing){setBusy(false);setStatus("این نام کاربری قبلاً گرفته شده است.");return;}
  }
  const {error}=await supabase.from("profiles").update({username,display_name:draft.display_name.trim(),bio:draft.bio.trim(),updated_at:new Date().toISOString()}).eq("id",uid);
  setBusy(false);if(error){setStatus(error.code==="23505"?"این نام کاربری قبلاً گرفته شده است.":error.message);return;}
  setProfile(v=>({...v,...draft,username}));setStatus("تغییرات با موفقیت ذخیره شد.");
 }
 async function uploadAvatar(file?:File){
  if(!supabase||!uid||!file)return;
  if(!["image/jpeg","image/png","image/webp"].includes(file.type)){setStatus("فقط تصویر JPG، PNG یا WebP مجاز است.");return;}
  if(file.size>2*1024*1024){setStatus("حجم تصویر باید کمتر از ۲ مگابایت باشد.");return;}
  setAvatarBusy(true);setStatus("");
  const ext=file.type==="image/png"?"png":file.type==="image/webp"?"webp":"jpg";
  const path=uid+"/avatar-"+Date.now()+"."+ext;
  const {error:uploadError}=await supabase.storage.from("avatars").upload(path,file,{upsert:true,contentType:file.type,cacheControl:"3600"});
  if(uploadError){setAvatarBusy(false);setStatus(uploadError.message);return;}
  const {data}=supabase.storage.from("avatars").getPublicUrl(path);
  const {error:updateError}=await supabase.from("profiles").update({avatar_url:data.publicUrl,updated_at:new Date().toISOString()}).eq("id",uid);
  setAvatarBusy(false);
  if(updateError){setStatus(updateError.message);return;}
  setProfile(v=>({...v,avatar_url:data.publicUrl}));setStatus("تصویر پروفایل به‌روزرسانی شد.");
 }
 async function copyProfile(){
  const url=window.location.origin+"/u/"+profile.username;
  try{await navigator.clipboard.writeText(url);setStatus("لینک پروفایل کپی شد.");}
  catch{setStatus(url);}
 }
 return <AppFrame title="اکانت من"><div className="space-y-5">
  <section className="profile-hero">
   <div className="flex flex-wrap items-center justify-between gap-4">
    <div className="flex min-w-0 items-center gap-4">
     <label className="group relative grid h-20 w-20 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-[26px] border border-white/20 bg-white/10 text-3xl font-black text-white">
      {profile.avatar_url?<img src={profile.avatar_url} alt="تصویر پروفایل" className="h-full w-full object-cover"/>:<span>{(profile.display_name||profile.username||"B").slice(0,1).toUpperCase()}</span>}
      <span className="absolute inset-0 grid place-items-center bg-black/55 opacity-0 transition group-hover:opacity-100"><Camera size={22}/></span>
      <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" disabled={avatarBusy} onChange={e=>{void uploadAvatar(e.target.files?.[0]);e.currentTarget.value="";}}/>
     </label>
     <div className="min-w-0"><div className="truncate text-xl font-black">{profile.display_name||"نام نمایشی تو"}</div><div className="mt-1 truncate text-xs text-neutral-400">@{profile.username||"username"}</div><div className="mt-2 text-[10px] text-neutral-500">{avatarBusy?"در حال بارگذاری تصویر…":"برای تغییر عکس روی تصویر بزن"}</div></div>
    </div>
    <div className="flex gap-2"><button type="button" onClick={()=>void copyProfile()} className="icon-button" title="کپی لینک پروفایل"><Copy size={16}/></button><Link href="/settings" className="icon-button" title="تنظیمات حساب"><Settings2 size={16}/></Link></div>
   </div>
   <p className="mt-4 whitespace-pre-wrap text-xs leading-7 text-neutral-400">{profile.bio||"اینجا بیوی تو نمایش داده می‌شه. خودت رو در چند کلمه معرفی کن."}</p>
   <div className="mt-5 grid grid-cols-3 gap-2 border-t border-white/10 pt-4 text-center">
    <div><b className="text-xl tabular-nums">{stats.posts}</b><div className="mt-1 text-[10px] text-neutral-500">پست</div></div>
    <div><b className="text-xl tabular-nums">{stats.followers}</b><div className="mt-1 flex items-center justify-center gap-1 text-[10px] text-neutral-500"><Users size={11}/> دنبال‌کننده</div></div>
    <div><b className="text-xl tabular-nums">{stats.following}</b><div className="mt-1 flex items-center justify-center gap-1 text-[10px] text-neutral-500"><UserPlus size={11}/> دنبال‌شونده</div></div>
   </div>
  </section>
  <form onSubmit={save} className="green-panel space-y-4">
   <div className="flex items-center justify-between"><div><h2 className="font-bold">ویرایش پروفایل</h2><p className="mt-1 text-[11px] text-neutral-500">اطلاعات عمومی حسابت را مدیریت کن.</p></div><span className="text-[10px] text-neutral-500">حداکثر ۱۶۰ حرف برای بیو</span></div>
   <label className="form-label">نام نمایشی<input className="dark-input" value={draft.display_name} onChange={e=>setDraft(v=>({...v,display_name:e.target.value}))} maxLength={50} placeholder="نامی که دیگران می‌بینند"/></label>
   <label className="form-label">نام کاربری<input dir="ltr" className="dark-input text-left" value={draft.username} onChange={e=>setDraft(v=>({...v,username:e.target.value.replace(/[^a-zA-Z0-9_]/g,"")}))} minLength={3} maxLength={24} placeholder="username"/></label>
   <label className="form-label">درباره من<textarea className="dark-input min-h-24 resize-y" value={draft.bio} onChange={e=>setDraft(v=>({...v,bio:e.target.value}))} maxLength={160} placeholder="چند کلمه درباره خودت..."/><span className="mt-1 block text-left text-[10px] text-neutral-600">{draft.bio.length}/160</span></label>
   <div className="text-[10px] text-neutral-500">ایمیل حساب: {email||"—"} (فقط برای خودت)</div>
   <button disabled={busy||!uid||loading} className="green-button w-full sm:w-auto"><Save size={15}/>{busy?"در حال ذخیره…":"ذخیره تغییرات"}</button>
   {status&&<p role="status" className="text-xs text-neutral-300">{status}</p>}
  </form>
  <section className="green-panel">
   <div className="mb-3 flex items-center justify-between"><div><h2 className="font-bold">پست‌های من</h2><p className="mt-1 text-[11px] text-neutral-500">آخرین نوشته‌هایی که منتشر کرده‌ای</p></div><button onClick={()=>void load()} disabled={loading} className="icon-button" title="تازه‌سازی"><RefreshCw size={15} className={loading?"animate-spin":""}/></button></div>
   {loading?<div className="space-y-3">{[1,2,3].map(n=><div key={n} className="h-16 animate-pulse rounded-xl bg-white/[.04]"/>)}</div>:posts.length?posts.map(p=><article key={p.id} className="border-t border-white/[.08] py-4"><p className="whitespace-pre-wrap break-words text-sm leading-7 text-neutral-200">{p.content}</p><div className="mt-2 text-[10px] text-neutral-500">{new Date(p.created_at).toLocaleDateString("fa-IR")}</div></article>):<div className="py-8 text-center text-xs text-neutral-500">هنوز پستی منتشر نکردی.</div>}
   {stats.posts>posts.length&&<p className="mt-2 text-center text-[10px] text-neutral-500">۲۰ پست اخیر نمایش داده می‌شود.</p>}
  </section>
  <div className="grid grid-cols-2 gap-3"><Link href="/settings" className="green-panel flex items-center justify-center gap-2 py-4 text-xs font-bold"><Settings2 size={16}/> امنیت و تنظیمات</Link><button onClick={()=>void copyProfile()} className="green-panel flex items-center justify-center gap-2 py-4 text-xs font-bold"><ExternalLink size={16}/> اشتراک لینک پروفایل</button></div>
 </div></AppFrame>;
}
