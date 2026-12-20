import React, { useEffect, useState } from 'react';
import { supabase, supabaseConfigured } from './supabase';

const roles = [
  ['customer', 'زبون'],
  ['driver', 'سائق'],
  ['merchant', 'محل / تاجر'],
  ['admin', 'مدير']
];

const emptyStore = {
  name: '',
  category: '',
  phone: '',
  address: '',
  description: '',
  logo_url: '',
  image_url: '',
  is_active: true
};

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

    const companyNumber =
      import.meta.env.VITE_DZLY_WHATSAPP || '9647811971380';

    if (!/^964\d{10}$/.test(companyNumber)) {
      setError('رقم واتساب الشركة غير مضبوط.');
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
      `الوجهة: ${destination || 'غير محدد'}`,
      `ملاحظات: ${notes || 'لا توجد'}`
    ].join('\n');

    window.open(
      `https://wa.me/${companyNumber}?text=${encodeURIComponent(message)}`,
      '_blank',
      'noopener,noreferrer'
    );
  }

  return (
    <section className="card order-card" id="order">
      <div className="eyebrow">اطلبها من دزلي</div>
      <h2>شنو تحتاج؟</h2>
      <p className="muted">
        املأ التفاصيل ونجهّز لك رسالة واتساب ترسلها إلى فريق دزلي.
      </p>

      <form onSubmit={sendToWhatsApp}>
        <label>نوع الخدمة</label>
        <select value={service} onChange={e => setService(e.target.value)}>
          <option>توصيل من محل أو مطعم</option>
          <option>شراء غرض من أي مكان</option>
          <option>تكسي ومشاوير</option>
          <option>مشوار شخصي مع الانتظار</option>
          <option>طلب آخر</option>
        </select>

        <label>اسمك</label>
        <input value={name} onChange={e => setName(e.target.value)}
          required placeholder="الاسم الكامل" />

        <label>رقم هاتفك</label>
        <input type="tel" value={phone}
          onChange={e => setPhone(e.target.value)}
          required placeholder="07xxxxxxxxx" />

        <label>اشرح شنو تحتاج</label>
        <textarea value={details}
          onChange={e => setDetails(e.target.value)}
          required rows="3" placeholder="اكتب تفاصيل طلبك..." />

        <label>مكان الاستلام (اختياري)</label>
        <input value={pickup} onChange={e => setPickup(e.target.value)}
          placeholder="اسم المحل أو المنطقة" />

        <label>الوجهة أو عنوان التوصيل (اختياري)</label>
        <input value={destination}
          onChange={e => setDestination(e.target.value)}
          placeholder="المنطقة والعنوان" />

        <label>ملاحظات إضافية (اختياري)</label>
        <textarea value={notes} onChange={e => setNotes(e.target.value)}
          rows="2" placeholder="أي تفاصيل تساعدنا..." />

        <button className="primary" type="submit">
          إرسال الطلب عبر واتساب
        </button>

        {error && <div className="message">{error}</div>}
      </form>

      <small>
        سيفتح واتساب برسالة جاهزة، وتحتاج الضغط على إرسال بنفسك.
      </small>
    </section>
  );
}

function StoreCard({ store }) {
  return (
    <article className="card" style={{ overflow: 'hidden' }}>
      {store.image_url && (
        <img
          src={store.image_url}
          alt={store.name}
          style={{
            width: '100%',
            maxHeight: '190px',
            objectFit: 'cover',
            borderRadius: '10px'
          }}
        />
      )}

      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        {store.logo_url && (
          <img
            src={store.logo_url}
            alt="شعار المتجر"
            style={{
              width: '55px',
              height: '55px',
              objectFit: 'cover',
              borderRadius: '50%'
            }}
          />
        )}

        <div>
          <h3>{store.name}</h3>
          <div className="eyebrow">{store.category}</div>
        </div>
      </div>

      {store.description && <p>{store.description}</p>}
      {store.address && <p className="muted">العنوان: {store.address}</p>}
      {store.phone && <p className="muted">الهاتف: {store.phone}</p>}
    </article>
  );
}

function AdminPanel({ onLogout, email }) {
  const [stores, setStores] = useState([]);
  const [form, setForm] = useState(emptyStore);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  async function loadStores() {
    setLoading(true);
    setMessage('');

    const { data, error } = await supabase
      .from('stores')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      setMessage('تعذر تحميل المتاجر: ' + error.message);
    } else {
      setStores(data || []);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadStores();
  }, []);

  function changeField(e) {
    const { name, value, type, checked } = e.target;
    setForm(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  }

  function resetForm() {
    setForm(emptyStore);
    setEditingId(null);
  }

  function editStore(store) {
    setForm({
      name: store.name || '',
      category: store.category || '',
      phone: store.phone || '',
      address: store.address || '',
      description: store.description || '',
      logo_url: store.logo_url || '',
      image_url: store.image_url || '',
      is_active: store.is_active
    });

    setEditingId(store.id);
    setMessage('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function saveStore(e) {
    e.preventDefault();
    setSaving(true);
    setMessage('');

    try {
      const storeData = {
        ...form,
        name: form.name.trim(),
        category: form.category.trim(),
        phone: form.phone.trim(),
        address: form.address.trim(),
        description: form.description.trim(),
        logo_url: form.logo_url.trim(),
        image_url: form.image_url.trim()
      };

      let result;

      if (editingId) {
        result = await supabase
          .from('stores')
          .update(storeData)
          .eq('id', editingId);
      } else {
        result = await supabase
          .from('stores')
          .insert(storeData);
      }

      if (result.error) throw result.error;

      setMessage(
        editingId
          ? 'تم تعديل المتجر بنجاح.'
          : 'تمت إضافة المتجر بنجاح.'
      );

      resetForm();
      await loadStores();
    } catch (error) {
      setMessage('حدث خطأ: ' + error.message);
    } finally {
      setSaving(false);
    }
  }

  async function toggleStore(store) {
    const { error } = await supabase
      .from('stores')
      .update({ is_active: !store.is_active })
      .eq('id', store.id);

    if (error) {
      setMessage('تعذر تغيير حالة المتجر: ' + error.message);
    } else {
      setMessage('تم تحديث حالة المتجر.');
      await loadStores();
    }
  }

  async function deleteStore(store) {
    if (!window.confirm(`هل تريد حذف متجر ${store.name} نهائياً؟`)) return;

    const { error } = await supabase
      .from('stores')
      .delete()
      .eq('id', store.id);

    if (error) {
      setMessage('تعذر حذف المتجر: ' + error.message);
    } else {
      setMessage('تم حذف المتجر.');
      if (editingId === store.id) resetForm();
      await loadStores();
    }
  }

  return (
    <main className="shell">
      <header>
        <div className="logo">DZLY<span>دزلي</span></div>
        <button className="outline" onClick={onLogout}>
          تسجيل الخروج
        </button>
      </header>

      <section className="welcome card">
        <div className="eyebrow">لوحة المدير</div>
        <h1>إدارة متاجر دزلي 👋</h1>
        <p>{email}</p>
        <p className="muted">
          من هنا تقدر تضيف المتاجر وتعدّلها وتتحكم بظهورها للزبائن.
        </p>
      </section>

      <section className="card">
        <h2>{editingId ? 'تعديل متجر' : 'إضافة متجر جديد'}</h2>

        <form onSubmit={saveStore}>
          <label>اسم المتجر</label>
          <input name="name" value={form.name}
            onChange={changeField} required placeholder="اسم المتجر" />

          <label>تصنيف المتجر</label>
          <input name="category" value={form.category}
            onChange={changeField} required
            placeholder="مثلاً: مطعم، ملابس، مواد غذائية" />

          <label>رقم الهاتف</label>
          <input name="phone" value={form.phone}
            onChange={changeField} placeholder="رقم المتجر" />

          <label>العنوان</label>
          <input name="address" value={form.address}
            onChange={changeField} placeholder="عنوان المتجر" />

          <label>وصف المتجر</label>
          <textarea name="description" value={form.description}
            onChange={changeField} rows="3" placeholder="نبذة عن المتجر" />

          <label>رابط شعار المتجر</label>
          <input name="logo_url" type="url" value={form.logo_url}
            onChange={changeField} placeholder="https://..." />

          <label>رابط صورة المتجر</label>
          <input name="image_url" type="url" value={form.image_url}
            onChange={changeField} placeholder="https://..." />

          <label style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <input
              type="checkbox"
              name="is_active"
              checked={form.is_active}
              onChange={changeField}
            />
            المتجر ظاهر للزبائن
          </label>

          <button className="primary" disabled={saving} type="submit">
            {saving
              ? 'جارٍ الحفظ...'
              : editingId
                ? 'حفظ التعديلات'
                : 'إضافة المتجر'}
          </button>

          {editingId && (
            <button type="button" className="outline"
              onClick={resetForm} style={{ marginRight: '8px' }}>
              إلغاء التعديل
            </button>
          )}
        </form>

        {message && <div className="message">{message}</div>}
      </section>

      <section className="card">
        <h2>جميع المتاجر ({stores.length})</h2>

        <button className="outline" onClick={loadStores}>
          تحديث القائمة
        </button>

        {loading ? (
          <p>جارٍ تحميل المتاجر...</p>
        ) : stores.length === 0 ? (
          <p className="muted">
            لا توجد متاجر حالياً. أضف أول متجر من الأعلى.
          </p>
        ) : (
          stores.map(store => (
            <div key={store.id}
              style={{
                padding: '15px 0',
                borderBottom: '1px solid #ddd'
              }}>
              <StoreCard store={store} />

              <p>
                الحالة:{' '}
                <strong>{store.is_active ? 'نشط' : 'متوقف'}</strong>
              </p>

              <button className="outline"
                onClick={() => editStore(store)}>
                تعديل
              </button>

              <button className="outline"
                onClick={() => toggleStore(store)}
                style={{ marginRight: '8px' }}>
                {store.is_active ? 'إيقاف' : 'تفعيل'}
              </button>

              <button className="outline"
                onClick={() => deleteStore(store)}
                style={{ marginRight: '8px' }}>
                حذف
              </button>
            </div>
          ))
        )}
      </section>
    </main>
  );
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
  const [profileLoading, setProfileLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [stores, setStores] = useState([]);
  const [storesLoading, setStoresLoading] = useState(true);

  useEffect(() => {
    if (!supabase) {
      setProfileLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data, error }) => {
      if (error) setMessage(error.message);
      setSession(data?.session || null);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, currentSession) => setSession(currentSession)
    );

    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      if (!session?.user) {
        setProfile(null);
        setProfileLoading(false);
        return;
      }

      setProfileLoading(true);

      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, phone, role')
        .eq('id', session.user.id)
        .maybeSingle();

      if (!active) return;

      if (error) {
        setMessage('تعذر تحميل الملف الشخصي: ' + error.message);
        setProfile(null);
      } else {
        setProfile(data);
        if (!data) {
          setMessage('لم يتم العثور على الملف الشخصي لهذا الحساب.');
        }
      }

      setProfileLoading(false);
    }

    loadProfile();

    return () => {
      active = false;
    };
  }, [session]);

  useEffect(() => {
    let active = true;

    async function loadPublicStores() {
      const { data, error } = await supabase
        .from('stores')
        .select('*')
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      if (!active) return;

      if (error) {
        setMessage('تعذر تحميل المتاجر: ' + error.message);
      } else {
        setStores(data || []);
      }

      setStoresLoading(false);
    }

    if (supabase) {
      loadPublicStores();
    } else {
      setStoresLoading(false);
    }

    return () => {
      active = false;
    };
  }, []);

  async function submit(e) {
    e.preventDefault();
    setMessage('');

    if (!supabaseConfigured) {
      setMessage('إعداد Supabase غير مكتمل.');
      return;
    }

    setBusy(true);

    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName,
              phone,
              role
            }
          }
        });

        if (error) throw error;

        setMessage(
          data.session
            ? 'تم إنشاء الحساب. انتظر تحميل بيانات حسابك.'
            : 'تم إرسال رسالة تأكيد إلى بريدك الإلكتروني. أكّد البريد ثم سجّل الدخول.'
        );
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password
        });

        if (error) throw error;
      }
    } catch (error) {
      setMessage(error.message || 'حدث خطأ، حاول مرة أخرى.');
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      setMessage(error.message);
      return;
    }

    setSession(null);
    setProfile(null);
    setMessage('');
  }

  if (session && profileLoading) {
    return (
      <main className="shell">
        <div className="card">
          <h2>جارٍ التحقق من الحساب...</h2>
        </div>
      </main>
    );
  }

  if (session && profile?.role === 'admin') {
    return <AdminPanel onLogout={logout} email={session.user.email} />;
  }

  return (
    <main className="shell">
      <header>
        <div className="logo">DZLY<span>دزلي</span></div>

        {session ? (
          <button className="outline" onClick={logout}>
            تسجيل الخروج
          </button>
        ) : (
          <div className="tag">توصيلك ومشاويرك… علينا</div>
        )}
      </header>

      <section className="hero">
        <div className="eyebrow">خدماتك اليومية بمكان واحد</div>
        <h1>ناخذك لمشاويرك<br /><em>ونوصل طلباتك</em></h1>
        <p>خدمة دزلي في كركوك — توصيل، تسوق، ومشاوير.</p>
      </section>

      {session && (
        <section className="welcome card">
          <h2>هلا بيك في دزلي 👋</h2>
          <p>{profile?.full_name || session.user.email}</p>
          <div className="role-pill">
            {roles.find(x => x[0] === profile?.role)?.[1] || 'حساب جديد'}
          </div>
        </section>
      )}

      <section className="card">
        <h2>متاجر دزلي</h2>
        {storesLoading ? (
          <p>جارٍ تحميل المتاجر...</p>
        ) : stores.length === 0 ? (
          <p className="muted">
            ستظهر المتاجر هنا عند إضافتها إلى دزلي.
          </p>
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '15px'
          }}>
            {stores.map(store => (
              <StoreCard key={store.id} store={store} />
            ))}
          </div>
        )}
      </section>

      <OrderForm />

      {!session && (
        <section className="card auth">
          <div className="tabs">
            <button
              className={mode === 'login' ? 'active' : ''}
              onClick={() => { setMode('login'); setMessage(''); }}>
              دخول
            </button>

            <button
              className={mode === 'signup' ? 'active' : ''}
              onClick={() => { setMode('signup'); setMessage(''); }}>
              حساب جديد
            </button>
          </div>

          <h2>{mode === 'login' ? 'أهلاً بعودتك' : 'أنشئ حسابك في دزلي'}</h2>

          <form onSubmit={submit}>
            {mode === 'signup' && (
              <>
                <label>الاسم الكامل</label>
                <input value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  required placeholder="اكتب اسمك" />

                <label>رقم الهاتف</label>
                <input value={phone}
                  onChange={e => setPhone(e.target.value)}
                  required placeholder="07xxxxxxxxx" />

                <label>نوع الحساب</label>
                <select value={role}
                  onChange={e => setRole(e.target.value)}>
                  {roles.filter(r => r[0] !== 'admin').map(r => (
                    <option key={r[0]} value={r[0]}>{r[1]}</option>
                  ))}
                </select>
              </>
            )}

            <label>البريد الإلكتروني</label>
            <input type="email" value={email}
              onChange={e => setEmail(e.target.value)}
              required placeholder="name@example.com" />

            <label>كلمة المرور</label>
            <input type="password" minLength="8" value={password}
              onChange={e => setPassword(e.target.value)}
              required placeholder="8 أحرف على الأقل" />

            <button className="primary" disabled={busy}>
              {busy ? 'لحظة…' : mode === 'login' ? 'تسجيل الدخول' : 'إنشاء الحساب'}
            </button>
          </form>

          {message && <div className="message">{message}</div>}

          <small>
            بإنشاء الحساب، أنت توافق على استخدام بياناتك لتقديم الخدمة والتواصل بشأن الطلبات.
          </small>
        </section>
      )}

      {message && session && <div className="message">{message}</div>}

      <footer>© DZLY — دزلي | كركوك</footer>
    </main>
  );
}
