import React, { useEffect, useState } from 'react';
import { supabase, supabaseConfigured } from './supabase';

const roles = [
  ['customer', 'زبون'],
  ['driver', 'سائق'],
  ['merchant', 'محل / تاجر']
];


function OrderForm() {
  const [service, setService] = useState('توصيل من محل أو مطعم');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [details, setDetails] = useState('');
  const [pickup, setPickup] = useState('');
  const [destination, setDestination] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  function sendToWhatsApp(e) {
    e.preventDefault();
    setError('');
    const companyNumber = import.meta.env.VITE_DZLY_WHATSAPP || '9647811971380';
    if (!companyNumber || !/^964\d{10}$/.test(companyNumber)) {
      setError('رقم واتساب الشركة غير مضبوط بعد. أضف رقم الشركة بصيغة 9647XXXXXXXXX في ملف .env.');
      return;
    }
    const message = [
      'طلب جديد من موقع DZLY 🧡',
      '',
      `نوع الخدمة: ${service}`,
      `اسم الزبون: ${name}`,
      `رقم الزبون: ${phone}`,
      `تفاصيل الطلب: ${details}`,
      `مكان الاستلام: ${pickup || 'غير محدد'}`,
      `الوجهة / عنوان التوصيل: ${destination || 'غير محدد'}`,
      `ملاحظات: ${notes || 'لا توجد'}`
    ].join('\n');
    window.open(`https://wa.me/${companyNumber}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
  }

  return <section className="card order-card" id="order">
    <div className="eyebrow">اطلبها من دزلي</div>
    <h2>شنو تحتاج؟</h2>
    <p className="muted">املأ التفاصيل، ونجهّز لك رسالة واتساب ترسلها مباشرة إلى فريق دزلي.</p>
    <form onSubmit={sendToWhatsApp}>
      <label>نوع الخدمة</label>
      <select value={service} onChange={e=>setService(e.target.value)}>
        <option>توصيل من محل أو مطعم</option>
        <option>شراء غرض من أي مكان</option>
        <option>تكسي ومشاوير</option>
        <option>مشوار شخصي مع الانتظار</option>
        <option>طلب آخر</option>
      </select>
      <label>اسمك</label><input value={name} onChange={e=>setName(e.target.value)} required placeholder="الاسم الكامل"/>
      <label>رقم هاتفك</label><input type="tel" value={phone} onChange={e=>setPhone(e.target.value)} required placeholder="07xxxxxxxxx"/>
      <label>اشرح شنو تحتاج</label><textarea value={details} onChange={e=>setDetails(e.target.value)} required rows="3" placeholder="اكتب تفاصيل طلبك..."/>
      <label>مكان الاستلام (اختياري)</label><input value={pickup} onChange={e=>setPickup(e.target.value)} placeholder="اسم المحل أو المنطقة"/>
      <label>الوجهة أو عنوان التوصيل (اختياري)</label><input value={destination} onChange={e=>setDestination(e.target.value)} placeholder="المنطقة والعنوان"/>
      <label>ملاحظات إضافية (اختياري)</label><textarea value={notes} onChange={e=>setNotes(e.target.value)} rows="2" placeholder="أي تفاصيل تساعدنا..."/>
      <button className="primary" type="submit">إرسال الطلب عبر واتساب</button>
      {error && <div className="message">{error}</div>}
    </form>
    <small>لن يُرسل الطلب تلقائياً؛ سيفتح واتساب برسالة جاهزة، وتحتاج الضغط على إرسال داخل واتساب.</small>
  </section>;
}

export default function App() {
  const [mode, setMode] = useState('login');
  const [role, setRole] = useState('customer');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    async function loadProfile() {
      if (!session?.user) { setProfile(null); return; }
      const { data, error } = await supabase.from('profiles').select('*').eq('id', session.user.id).maybeSingle();
      if (error) setMessage('تم تسجيل الدخول، لكن تعذر تحميل الملف الشخصي: ' + error.message);
      setProfile(data);
    }
    loadProfile();
  }, [session]);

  async function submit(e) {
    e.preventDefault();
    setMessage('');
    if (!supabaseConfigured) {
      setMessage('إعداد الربط غير مكتمل. أضف رابط Supabase والمفتاح العام في ملف .env ثم أعد تشغيل الموقع.');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email, password,
          options: { data: { full_name: fullName, phone, role } }
        });
        if (error) throw error;
        setMessage(data.session
          ? 'تم إنشاء الحساب. إذا لم يظهر الملف الشخصي بعد لحظات، سجّل الخروج ثم ادخل مجدداً.'
          : 'تم إرسال رسالة تأكيد إلى بريدك الإلكتروني. أكّد البريد ثم سجّل الدخول.');
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
    } catch (err) {
      setMessage(err.message || 'حدث خطأ، حاول مرة أخرى.');
    } finally { setBusy(false); }
  }

  async function logout() {
    await supabase.auth.signOut();
    setMessage('');
  }

  if (session) return <main className="shell">
    <header><div className="logo">DZLY<span>دزلي</span></div><button className="outline" onClick={logout}>تسجيل الخروج</button></header>
    <section className="welcome card">
      <div className="eyebrow">لوحة الحساب</div>
      <h1>هلا بيك في دزلي 👋</h1>
      <p>{profile?.full_name || session.user.email}</p>
      <div className="role-pill">{roles.find(x => x[0] === profile?.role)?.[1] || 'حساب جديد'}</div>
      <p className="muted">تم ربط تسجيل الدخول بـ Supabase. هذه نسخة تأسيسية؛ إدارة الطلبات ولوحات التشغيل نضيفها بالمرحلة التالية.</p>
    </section>
  </main>;

  return <main className="shell">
    <header><div className="logo">DZLY<span>دزلي</span></div><div className="tag">توصيلك ومشاويرك… علينا</div></header>
    <section className="hero">
      <div className="eyebrow">خدماتك اليومية بمكان واحد</div>
      <h1>ناخذك لمشاويرك<br/><em>ونوصل طلباتك</em></h1>
      <p>خدمة دزلي في كركوك — توصيل، تسوق، ومشاوير.</p>
    </section>
    <OrderForm />
    <section className="card auth">
      <div className="tabs">
        <button className={mode === 'login' ? 'active' : ''} onClick={() => {setMode('login');setMessage('');}}>دخول</button>
        <button className={mode === 'signup' ? 'active' : ''} onClick={() => {setMode('signup');setMessage('');}}>حساب جديد</button>
      </div>
      <h2>{mode === 'login' ? 'أهلاً بعودتك' : 'أنشئ حسابك في دزلي'}</h2>
      <form onSubmit={submit}>
        {mode === 'signup' && <>
          <label>الاسم الكامل</label><input value={fullName} onChange={e=>setFullName(e.target.value)} required placeholder="اكتب اسمك"/>
          <label>رقم الهاتف</label><input value={phone} onChange={e=>setPhone(e.target.value)} required placeholder="07xxxxxxxxx"/>
          <label>نوع الحساب</label><select value={role} onChange={e=>setRole(e.target.value)}>{roles.map(r=><option key={r[0]} value={r[0]}>{r[1]}</option>)}</select>
        </>}
        <label>البريد الإلكتروني</label><input type="email" value={email} onChange={e=>setEmail(e.target.value)} required placeholder="name@example.com"/>
        <label>كلمة المرور</label><input type="password" minLength="8" value={password} onChange={e=>setPassword(e.target.value)} required placeholder="8 أحرف على الأقل"/>
        <button className="primary" disabled={busy}>{busy ? 'لحظة…' : mode === 'login' ? 'تسجيل الدخول' : 'إنشاء الحساب'}</button>
      </form>
      {message && <div className="message">{message}</div>}
      <small>بإنشاء الحساب، أنت توافق على استخدام بياناتك لتقديم الخدمة والتواصل بشأن الطلبات.</small>
    </section>
    <footer>© DZLY — دزلي | كركوك</footer>
  </main>;
}
