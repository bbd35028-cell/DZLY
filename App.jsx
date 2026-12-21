import React, { useEffect, useState } from 'react';
import { supabase, supabaseConfigured } from './supabase';

const WHATSAPP = '9647811971380';

const STORE_CATEGORIES = [
  { name: 'مواد غذائية', icon: '🛒', description: 'كل احتياجاتك الغذائية' },
  { name: 'كوزمتك', icon: '💄', description: 'العناية والجمال' },
  { name: 'صيدليات', icon: '💊', description: 'الصيدليات والمستلزمات' },
  { name: 'بقالية', icon: '🏪', description: 'احتياجاتك اليومية' },
  { name: 'ملابس', icon: '👕', description: 'ملابس وأزياء' }
];

const emptyStore = {
  name: '', category: '', phone: '', address: '',
  description: '', logo_url: '', image_url: ''
};

const emptyProduct = {
  name: '', category: '', description: '',
  price: '', image_url: '', colorsText: '', sizesText: ''
};

function normalizeCategory(value = '') {
  const text = value.trim().toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ');

  if (
    text.includes('مواد غذائي') ||
    text.includes('غذائيات') ||
    text.includes('سوبر ماركت') ||
    text.includes('سوبرماركت') ||
    text.includes('ماركت')
  ) return 'مواد غذائية';

  if (
    text.includes('كوزمتك') ||
    text.includes('كوزماتك') ||
    text.includes('مستحضرات') ||
    text.includes('تجميل')
  ) return 'كوزمتك';

  if (
    text.includes('صيدلي')
  ) return 'صيدليات';

  if (
    text.includes('بقالي') ||
    text.includes('بقاله')
  ) return 'بقالية';

  if (
    text.includes('ملابس') ||
    text.includes('البسه') ||
    text.includes('ازياء')
  ) return 'ملابس';

  return value.trim();
}

function parseOptions(value) {
  return value.split(',').map(x => x.trim()).filter(Boolean);
}

function money(value) {
  return Number(value || 0).toLocaleString('en-US');
}

function sendWhatsApp(message) {
  window.location.href =
    `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(message)}`;
}

function CategoryCard({ category, onClick }) {
  return (
    <button
      type="button"
      className="card"
      onClick={onClick}
      style={{
        textAlign: 'center',
        cursor: 'pointer',
        border: '1px solid rgba(255,255,255,0.12)',
        minHeight: 145,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 8,
        color: 'inherit',
        background: 'rgba(255,255,255,0.04)'
      }}
    >
      <span style={{ fontSize: 35 }}>{category.icon}</span>
      <strong style={{ fontSize: 17 }}>{category.name}</strong>
      <small className="muted">{category.description}</small>
    </button>
  );
}

function ProductCard({ store, product, onAdd, cart }) {
  const [color, setColor] = useState(product.colors?.[0] || '');
  const [size, setSize] = useState(product.sizes?.[0] || '');
  const [quantity, setQuantity] = useState(1);

  const colors = product.colors || [];
  const sizes = product.sizes || [];

  const selectedCount = cart
    .filter(x => x.product_id === product.id)
    .reduce((sum, x) => sum + x.quantity, 0);

  return (
    <article className="card">
      {product.image_url && (
        <img src={product.image_url} alt={product.name}
          style={{ width: '100%', height: 150, objectFit: 'cover', borderRadius: 8 }} />
      )}

      <h3>{product.name}</h3>
      <p className="muted">{product.category}</p>
      <strong>{money(product.price)} د.ع</strong>

      <p><small>كود المنتج: <b>{product.product_code || 'يُحدد تلقائياً'}</b></small></p>

      {colors.length > 0 && (
        <>
          <label>اختر اللون</label>
          <select value={color} onChange={e => setColor(e.target.value)}>
            {colors.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </>
      )}

      {sizes.length > 0 && (
        <>
          <label>اختر القياس</label>
          <select value={size} onChange={e => setSize(e.target.value)}>
            {sizes.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </>
      )}

      <label>الكمية</label>
      <input type="number" min="1" value={quantity}
        onChange={e => setQuantity(Math.max(1, Number(e.target.value) || 1))} />

      <button className="primary" type="button"
        onClick={() => onAdd(store, product, color, size, quantity)}>
        أضف إلى السلة
      </button>

      {selectedCount > 0 && (
        <small className="muted">في السلة: {selectedCount} قطعة</small>
      )}
    </article>
  );
}

function StoreCard({ store, products = [], onAdd, cart = [] }) {
  return (
    <article className="card" style={{ overflow: 'hidden' }}>
      {store.image_url && (
        <img src={store.image_url} alt={store.name}
          style={{ width: '100%', maxHeight: 190, objectFit: 'cover' }} />
      )}

      <h2>{store.name}</h2>
      <div className="eyebrow">{normalizeCategory(store.category)}</div>
      {store.description && <p>{store.description}</p>}
      {store.address && <p className="muted">العنوان: {store.address}</p>}

      {products.length > 0 ? (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit,minmax(145px,1fr))',
          gap: 12
        }}>
          {products.map(product => (
            <ProductCard key={product.id}
              store={store} product={product}
              onAdd={onAdd} cart={cart} />
          ))}
        </div>
      ) : <p className="muted">لا توجد منتجات حالياً.</p>}
    </article>
  );
}

function ShoppingCart({ cart, setCart, profile }) {
  const [name, setName] = useState(profile?.full_name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');

  const count = cart.reduce((sum, x) => sum + x.quantity, 0);
  const total = cart.reduce((sum, x) => sum + x.price * x.quantity, 0);

  function updateQuantity(key, amount) {
    setCart(current => current.map(item =>
      item.key === key
        ? { ...item, quantity: Math.max(0, item.quantity + amount) }
        : item
    ).filter(item => item.quantity > 0));
  }

  function removeItem(key) {
    setCart(current => current.filter(x => x.key !== key));
  }

  function sendOrder(e) {
    e.preventDefault();
    if (!cart.length) return;

    const grouped = {};
    cart.forEach(item => {
      if (!grouped[item.store_id]) {
        grouped[item.store_id] = { name: item.store_name, items: [] };
      }
      grouped[item.store_id].items.push(item);
    });

    const details = Object.values(grouped).map(store => {
      const lines = store.items.map(item => [
        `المنتج: ${item.product_name}`,
        `كود القطعة: ${item.product_code}`,
        `اللون: ${item.color || 'غير محدد'}`,
        `القياس: ${item.size || 'غير محدد'}`,
        `العدد: ${item.quantity}`,
        `سعر القطعة: ${money(item.price)} د.ع`,
        `المجموع: ${money(item.price * item.quantity)} د.ع`
      ].join('\n')).join('\n\n');

      return `🏪 متجر: ${store.name}\n${lines}`;
    }).join('\n\n------------------\n\n');

    const message = [
      '🛍️ طلب شراء جديد - DZLY دزلي',
      '',
      `اسم الزبون: ${name}`,
      `رقم الهاتف: ${phone}`,
      `عنوان التوصيل: ${address}`,
      '',
      details,
      '',
      `عدد القطع: ${count}`,
      `المجموع الكلي: ${money(total)} د.ع`,
      `ملاحظات: ${notes || 'لا توجد'}`,
      '',
      'يرجى تأكيد الطلب وأجور التوصيل.'
    ].join('\n');

    sendWhatsApp(message);
  }

  return (
    <section className="card" id="shopping-cart">
      <div className="eyebrow">DZLY SHOPPING</div>
      <h2>🛒 سلة المشتريات ({count})</h2>

      {!cart.length ? (
        <p className="muted">السلة فارغة. تسوق من متاجر دزلي.</p>
      ) : (
        <>
          {cart.map(item => (
            <div className="card" key={item.key}>
              <h3>{item.product_name}</h3>
              <p>المتجر: {item.store_name}</p>
              <p>الكود: <b>{item.product_code}</b></p>
              {item.color && <p>اللون: {item.color}</p>}
              {item.size && <p>القياس: {item.size}</p>}
              <p>السعر: {money(item.price)} د.ع</p>

              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <button type="button" className="outline"
                  onClick={() => updateQuantity(item.key, -1)}>−</button>
                <b>{item.quantity}</b>
                <button type="button" className="outline"
                  onClick={() => updateQuantity(item.key, 1)}>+</button>
                <button type="button" className="outline"
                  onClick={() => removeItem(item.key)}>حذف</button>
              </div>

              <p>المجموع: {money(item.price * item.quantity)} د.ع</p>
            </div>
          ))}

          <h3>المجموع الكلي: {money(total)} د.ع</h3>

          <form onSubmit={sendOrder}>
            <h3>بيانات التوصيل</h3>
            <label>الاسم الكامل</label>
            <input value={name} onChange={e => setName(e.target.value)} required />

            <label>رقم الهاتف</label>
            <input value={phone} onChange={e => setPhone(e.target.value)}
              required placeholder="07xxxxxxxxx" />

            <label>عنوان التوصيل في كركوك</label>
            <input value={address} onChange={e => setAddress(e.target.value)} required />

            <label>ملاحظات إضافية</label>
            <textarea value={notes} onChange={e => setNotes(e.target.value)} />

            <button className="primary" type="submit">
              إرسال الطلب إلى واتساب
            </button>
          </form>
        </>
      )}
    </section>
  );
}

function OrderForm() {
  const [service, setService] = useState('توصيل من محل أو مطعم');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [details, setDetails] = useState('');
  const [pickup, setPickup] = useState('');
  const [destination, setDestination] = useState('');
  const [notes, setNotes] = useState('');

  function submit(e) {
    e.preventDefault();
    sendWhatsApp([
      'طلب خدمة جديد من دزلي',
      `الخدمة: ${service}`,
      `الاسم: ${name}`,
      `الهاتف: ${phone}`,
      `التفاصيل: ${details}`,
      `الاستلام: ${pickup || 'غير محدد'}`,
      `الوجهة: ${destination || 'غير محدد'}`,
      `ملاحظات: ${notes || 'لا توجد'}`
    ].join('\n'));
  }

  return (
    <section className="card" id="order">
      <div className="eyebrow">اطلبها من دزلي</div>
      <h2>خدمات ومشاوير</h2>
      <form onSubmit={submit}>
        <label>نوع الخدمة</label>
        <select value={service} onChange={e => setService(e.target.value)}>
          <option>توصيل من محل أو مطعم</option>
          <option>شراء غرض من أي مكان</option>
          <option>تكسي ومشاوير</option>
          <option>مشوار شخصي مع الانتظار</option>
          <option>طلب آخر</option>
        </select>
        <label>اسمك</label>
        <input value={name} onChange={e => setName(e.target.value)} required />
        <label>رقم هاتفك</label>
        <input value={phone} onChange={e => setPhone(e.target.value)} required />
        <label>اشرح شنو تحتاج</label>
        <textarea value={details} onChange={e => setDetails(e.target.value)} required />
        <label>مكان الاستلام</label>
        <input value={pickup} onChange={e => setPickup(e.target.value)} />
        <label>الوجهة</label>
        <input value={destination} onChange={e => setDestination(e.target.value)} />
        <label>ملاحظات</label>
        <textarea value={notes} onChange={e => setNotes(e.target.value)} />
        <button className="primary">إرسال الطلب عبر واتساب</button>
      </form>
    </section>
  );
}

function AdminPanel({ onLogout, email }) {
  const [stores, setStores] = useState([]);
  const [form, setForm] = useState(emptyStore);
  const [editingId, setEditingId] = useState(null);
  const [active, setActive] = useState(true);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  async function loadStores() {
    setLoading(true);
    const { data, error } = await supabase.from('stores')
      .select('*').order('created_at', { ascending: false });
    if (error) setMessage(error.message);
    else setStores(data || []);
    setLoading(false);
  }

  useEffect(() => { loadStores(); }, []);

  function editStore(store) {
    setForm({
      name: store.name || '',
      category: normalizeCategory(store.category || ''),
      phone: store.phone || '',
      address: store.address || '',
      description: store.description || '',
      logo_url: store.logo_url || '',
      image_url: store.image_url || ''
    });
    setActive(store.is_active);
    setEditingId(store.id);
  }

  async function saveStore(e) {
    e.preventDefault();
    setSaving(true);
    const data = { ...form, is_active: active };
    const result = editingId
      ? await supabase.from('stores').update(data).eq('id', editingId)
      : await supabase.from('stores').insert({ ...data, is_approved: true });

    setMessage(result.error?.message || 'تم حفظ المتجر.');
    if (!result.error) {
      setForm(emptyStore);
      setEditingId(null);
      await loadStores();
    }
    setSaving(false);
  }

  async function updateStore(store, changes, success) {
    const { error } = await supabase.from('stores')
      .update(changes).eq('id', store.id);
    setMessage(error?.message || success);
    if (!error) await loadStores();
  }

  async function deleteStore(store) {
    if (!window.confirm(`حذف متجر ${store.name}؟`)) return;
    const { error } = await supabase.from('stores').delete().eq('id', store.id);
    setMessage(error?.message || 'تم حذف المتجر.');
    if (!error) await loadStores();
  }

  return (
    <main className="shell">
      <header>
        <div className="logo">DZLY<span>دزلي</span></div>
        <button className="outline" onClick={onLogout}>تسجيل الخروج</button>
      </header>

      <section className="welcome card">
        <div className="eyebrow">لوحة المدير</div>
        <h1>إدارة متاجر دزلي</h1>
        <p>{email}</p>
      </section>

      <section className="card">
        <h2>{editingId ? 'تعديل متجر' : 'إضافة متجر جديد'}</h2>
        <form onSubmit={saveStore}>
          <label>اسم المتجر</label>
          <input value={form.name}
            onChange={e => setForm({ ...form, name: e.target.value })}
            required />

          <label>تصنيف المتجر</label>
          <select value={form.category}
            onChange={e => setForm({ ...form, category: e.target.value })}
            required>
            <option value="">اختر القسم</option>
            {STORE_CATEGORIES.map(c => (
              <option key={c.name} value={c.name}>{c.name}</option>
            ))}
            {form.category &&
              !STORE_CATEGORIES.some(c => c.name === form.category) && (
                <option value={form.category}>{form.category}</option>
              )}
          </select>

          <label>الهاتف</label>
          <input value={form.phone}
            onChange={e => setForm({ ...form, phone: e.target.value })} />

          <label>العنوان</label>
          <input value={form.address}
            onChange={e => setForm({ ...form, address: e.target.value })} />

          <label>الوصف</label>
          <textarea value={form.description}
            onChange={e => setForm({ ...form, description: e.target.value })} />

          <label>رابط الشعار</label>
          <input value={form.logo_url}
            onChange={e => setForm({ ...form, logo_url: e.target.value })} />

          <label>رابط صورة المتجر</label>
          <input value={form.image_url}
            onChange={e => setForm({ ...form, image_url: e.target.value })} />

          <label>
            <input type="checkbox" checked={active}
              onChange={e => setActive(e.target.checked)} /> المتجر نشط
          </label>

          <button className="primary" disabled={saving}>حفظ المتجر</button>
          {editingId && (
            <button type="button" className="outline"
              onClick={() => { setEditingId(null); setForm(emptyStore); }}>
              إلغاء
            </button>
          )}
        </form>
      </section>

      <section className="card">
        <h2>المتاجر ({stores.length})</h2>
        <button className="outline" onClick={loadStores}>تحديث القائمة</button>

        {loading ? <p>جارٍ التحميل...</p> : stores.map(store => (
          <div className="card" key={store.id}>
            <h3>{store.name}</h3>
            <p>{normalizeCategory(store.category)}</p>
            <p>الحالة: {store.is_approved
              ? (store.is_active ? 'نشط ومعتمد' : 'معتمد ومتوقف')
              : 'بانتظار الموافقة'}</p>

            {!store.is_approved && <>
              <button className="primary" onClick={() =>
                updateStore(store, { is_approved: true, is_active: true }, 'تم اعتماد المتجر.')}>
                موافقة ونشر
              </button>
              <button className="outline" onClick={() =>
                updateStore(store, { is_approved: false, is_active: false }, 'تم رفض المتجر.')}>
                رفض
              </button>
            </>}

            <button className="outline" onClick={() => editStore(store)}>تعديل</button>
            <button className="outline" onClick={() =>
              updateStore(store, { is_active: !store.is_active }, 'تم تحديث حالة المتجر.')}>
              {store.is_active ? 'إيقاف' : 'تفعيل'}
            </button>
            <button className="outline" onClick={() => deleteStore(store)}>حذف</button>
          </div>
        ))}
      </section>

      {message && <div className="message">{message}</div>}
    </main>
  );
}

function MerchantPanel({ onLogout, email, userId }) {
  const [store, setStore] = useState(null);
  const [products, setProducts] = useState([]);
  const [storeForm, setStoreForm] = useState(emptyStore);
  const [form, setForm] = useState(emptyProduct);
  const [image, setImage] = useState(null);
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  async function load() {
    setLoading(true);
    const { data, error } = await supabase.from('stores')
      .select('*').eq('owner_id', userId).limit(1).maybeSingle();

    if (error) setMessage(error.message);
    setStore(data || null);

    if (data) {
      const result = await supabase.from('products')
        .select('*').eq('store_id', data.id).order('created_at', { ascending: false });
      if (result.error) setMessage(result.error.message);
      else setProducts(result.data || []);
    }
    setLoading(false);
  }

  useEffect(() => { load(); }, [userId]);

  async function submitStore(e) {
    e.preventDefault();
    setSaving(true);
    const { error } = await supabase.from('stores').insert({
      ...storeForm, owner_id: userId,
      is_active: false, is_approved: false
    });
    setMessage(error?.message || 'تم تقديم المتجر للمدير.');
    if (!error) await load();
    setSaving(false);
  }

  async function saveProduct(e) {
    e.preventDefault();
    if (!store) return;
    const price = Number(form.price);

    if (!form.name.trim() || !Number.isFinite(price) || price < 0) {
      setMessage('تأكد من اسم المنتج والسعر.');
      return;
    }

    setSaving(true);
    setMessage('');

    try {
      let imageUrl = form.image_url || null;

      if (image) {
        if (!image.type.startsWith('image/')) throw new Error('الملف ليس صورة.');
        if (image.size > 5 * 1024 * 1024) throw new Error('حجم الصورة أكبر من 5 ميغابايت.');

        const path = `${store.id}/${Date.now()}-${image.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
        const { error } = await supabase.storage.from('products-images')
          .upload(path, image);

        if (error) throw error;
        imageUrl = supabase.storage.from('products-images').getPublicUrl(path).data.publicUrl;
      }

      const data = {
        store_id: store.id,
        name: form.name.trim(),
        category: form.category.trim() || null,
        description: form.description.trim() || null,
        price,
        image_url: imageUrl,
        colors: parseOptions(form.colorsText),
        sizes: parseOptions(form.sizesText),
        is_active: true
      };

      // قاعدة البيانات تنشئ كود المنتج تلقائياً.
      const result = editing
        ? await supabase.from('products').update(data).eq('id', editing)
        : await supabase.from('products').insert(data);

      if (result.error) throw result.error;

      setMessage(editing ? 'تم تعديل المنتج.' : 'تمت إضافة المنتج وكوده تلقائياً.');
      setForm(emptyProduct);
      setImage(null);
      setEditing(null);
      await load();
    } catch (error) {
      setMessage('حدث خطأ: ' + error.message);
    }

    setSaving(false);
  }

  function editProduct(product) {
    setForm({
      name: product.name || '',
      category: product.category || '',
      description: product.description || '',
      price: String(product.price ?? ''),
      image_url: product.image_url || '',
      colorsText: (product.colors || []).join(', '),
      sizesText: (product.sizes || []).join(', ')
    });
    setEditing(product.id);
    setImage(null);
  }

  async function deleteProduct(product) {
    if (!window.confirm(`حذف المنتج ${product.name}؟`)) return;
    const { error } = await supabase.from('products').delete().eq('id', product.id);
    setMessage(error?.message || 'تم حذف المنتج.');
    if (!error) await load();
  }

  if (loading) {
    return <main className="shell"><div className="card">جارٍ تحميل لوحة المحل...</div></main>;
  }

  return (
    <main className="shell">
      <header>
        <div className="logo">DZLY<span>دزلي</span></div>
        <button className="outline" onClick={onLogout}>تسجيل الخروج</button>
      </header>

      <section className="welcome card">
        <div className="eyebrow">لوحة صاحب المحل</div>
        <h1>إدارة متجرك</h1>
        <p>{email}</p>
      </section>

      {!store ? (
        <section className="card">
          <h2>تقديم متجر جديد</h2>
          <form onSubmit={submitStore}>
            <label>اسم المتجر</label>
            <input value={storeForm.name} onChange={e =>
              setStoreForm({ ...storeForm, name: e.target.value })} required />

            <label>التصنيف</label>
            <select value={storeForm.category} onChange={e =>
              setStoreForm({ ...storeForm, category: e.target.value })} required>
              <option value="">اختر قسم متجرك</option>
              {STORE_CATEGORIES.map(c => (
                <option key={c.name} value={c.name}>{c.name}</option>
              ))}
            </select>

            <label>رقم الهاتف</label>
            <input value={storeForm.phone} onChange={e =>
              setStoreForm({ ...storeForm, phone: e.target.value })} />

            <label>العنوان</label>
            <input value={storeForm.address} onChange={e =>
              setStoreForm({ ...storeForm, address: e.target.value })} />

            <label>وصف المتجر</label>
            <textarea value={storeForm.description} onChange={e =>
              setStoreForm({ ...storeForm, description: e.target.value })} />

            <button className="primary" disabled={saving}>
              تقديم المتجر للمدير
            </button>
          </form>
        </section>
      ) : (
        <>
          <section className="card">
            <h2>{store.name}</h2>
            <p>القسم: {normalizeCategory(store.category)}</p>
            <p>حالة المتجر: {store.is_approved
              ? (store.is_active ? 'معتمد ونشط' : 'معتمد لكنه متوقف')
              : 'بانتظار موافقة المدير'}</p>
          </section>

          <section className="card">
            <h2>{editing ? 'تعديل المنتج' : 'إضافة منتج جديد'}</h2>
            <form onSubmit={saveProduct}>
              <label>اسم المنتج</label>
              <input value={form.name} onChange={e =>
                setForm({ ...form, name: e.target.value })} required />

              <label>صنف المنتج</label>
              <input value={form.category} onChange={e =>
                setForm({ ...form, category: e.target.value })} />

              <label>السعر بالدينار العراقي</label>
              <input type="number" min="0" step="1" value={form.price}
                onChange={e => setForm({ ...form, price: e.target.value })} required />

              <label>وصف المنتج</label>
              <textarea value={form.description} onChange={e =>
                setForm({ ...form, description: e.target.value })} />

              <label>الألوان المتوفرة (افصل بينها بفاصلة)</label>
              <input value={form.colorsText} placeholder="أسود، أبيض، أزرق"
                onChange={e => setForm({ ...form, colorsText: e.target.value })} />

              <label>القياسات المتوفرة (افصل بينها بفاصلة)</label>
              <input value={form.sizesText} placeholder="M, L, XL, XXL"
                onChange={e => setForm({ ...form, sizesText: e.target.value })} />

              <label>صورة المنتج</label>
              <input type="file" accept="image/jpeg,image/png,image/webp"
                onChange={e => setImage(e.target.files?.[0] || null)} />

              {form.image_url && !image && <p>توجد صورة محفوظة حالياً.</p>}

              <button className="primary" disabled={saving}>
                {saving ? 'جارٍ الحفظ...' : editing ? 'حفظ التعديل' : 'إضافة المنتج'}
              </button>

              {editing && (
                <button type="button" className="outline"
                  onClick={() => { setEditing(null); setForm(emptyProduct); setImage(null); }}>
                  إلغاء التعديل
                </button>
              )}
            </form>
          </section>

          <section className="card">
            <h2>منتجات متجري ({products.length})</h2>
            {products.map(product => (
              <div className="card" key={product.id}>
                {product.image_url && <img src={product.image_url}
                  alt={product.name} style={{ width: 140, borderRadius: 8 }} />}
                <h3>{product.name}</h3>
                <p>الكود: <b>{product.product_code || 'غير متوفر'}</b></p>
                <p>{money(product.price)} د.ع</p>
                <p>الألوان: {(product.colors || []).join('، ') || 'غير محددة'}</p>
                <p>القياسات: {(product.sizes || []).join('، ') || 'غير محددة'}</p>
                <button className="outline" onClick={() => editProduct(product)}>تعديل</button>
                <button className="outline" onClick={() => deleteProduct(product)}>حذف</button>
              </div>
            ))}
          </section>
        </>
      )}

      {message && <div className="message">{message}</div>}
    </main>
  );
}

export default function App() {
  const [mode, setMode] = useState('login');
  const [showAuth, setShowAuth] = useState(false);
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
  const [products, setProducts] = useState([]);
  const [storesLoading, setStoresLoading] = useState(true);
  const [cart, setCart] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);

  function addToCart(store, product, color, size, quantity) {
    const key = `${product.id}_${color}_${size}`;

    setCart(current => {
      const existing = current.find(x => x.key === key);

      if (existing) {
        return current.map(x => x.key === key
          ? { ...x, quantity: x.quantity + quantity } : x);
      }

      return [...current, {
        key,
        product_id: product.id,
        product_code: product.product_code || 'غير متوفر',
        store_id: store.id,
        store_name: store.name,
        product_name: product.name,
        price: Number(product.price),
        color,
        size,
        quantity
      }];
    });
  }

  useEffect(() => {
    if (!supabase) {
      setProfileLoading(false);
      setStoresLoading(false);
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

      const { data, error } = await supabase.from('profiles')
        .select('id, full_name, phone, role')
        .eq('id', session.user.id).maybeSingle();

      if (!active) return;
      if (error) setMessage(error.message);
      setProfile(data || null);
      setProfileLoading(false);
    }

    loadProfile();
    return () => { active = false; };
  }, [session]);

  useEffect(() => {
    let active = true;

    async function loadStores() {
      setStoresLoading(true);

      const { data, error } = await supabase.from('stores')
        .select('*').eq('is_active', true).eq('is_approved', true)
        .order('created_at', { ascending: false });

      if (!active) return;

      if (error) setMessage(error.message);

      const list = data || [];
      setStores(list);

      if (list.length) {
        const result = await supabase.from('products')
          .select('*').in('store_id', list.map(x => x.id))
          .eq('is_active', true);

        if (active) {
          if (result.error) setMessage(result.error.message);
          else setProducts(result.data || []);
        }
      } else {
        setProducts([]);
      }

      if (active) setStoresLoading(false);
    }

    if (supabase) loadStores();
    else setStoresLoading(false);

    return () => { active = false; };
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
          email, password,
          options: { data: { full_name: fullName, phone, role: 'merchant' } }
        });

        if (error) throw error;

        setMessage(data.session
          ? 'تم إنشاء حساب صاحب المحل.'
          : 'تم إرسال رسالة تأكيد إلى بريدك الإلكتروني.');
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        setShowAuth(false);
      }
    } catch (error) {
      setMessage(error.message || 'حدث خطأ.');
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
    setCart([]);
    setShowAuth(false);
    setMessage('');
  }

  if (session && profileLoading) {
    return <main className="shell"><div className="card">جارٍ التحقق من الحساب...</div></main>;
  }

  if (session && profile?.role === 'admin') {
    return <AdminPanel onLogout={logout} email={session.user.email} />;
  }

  if (session && profile?.role === 'merchant') {
    return <MerchantPanel onLogout={logout} email={session.user.email}
      userId={session.user.id} />;
  }

  const cartCount = cart.reduce((sum, x) => sum + x.quantity, 0);

  const filteredStores = stores.filter(store =>
    normalizeCategory(store.category) === selectedCategory
  );

  const selectedCategoryInfo = STORE_CATEGORIES.find(
    category => category.name === selectedCategory
  );

  return (
    <main className="shell">
      <header>
        <div className="logo">DZLY<span>دزلي</span></div>

        <button className="outline" onClick={() => {
          setMode('login');
          setShowAuth(true);
          setMessage('');
        }}>
          دخول الإدارة وأصحاب المحلات
        </button>
      </header>

      <section className="hero">
        <div className="eyebrow">خدماتك اليومية بمكان واحد</div>
        <h1>تسوق براحتك<br /><em>ودزلي يوصل طلبك</em></h1>
        <p>متاجر كركوك وخدمات التوصيل والمشاوير بمكان واحد.</p>
      </section>

      <section className="card">
        {!selectedCategory ? (
          <>
            <div className="eyebrow">DZLY CATEGORIES</div>
            <h2>اختار القسم اللي تحتاجه</h2>
            <p className="muted">تسوق من المحلات أو اطلب خدمة خاصة.</p>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit,minmax(140px,1fr))',
              gap: 12,
              marginTop: 18
            }}>
              {STORE_CATEGORIES.map(category => (
                <CategoryCard
                  key={category.name}
                  category={category}
                  onClick={() => setSelectedCategory(category.name)}
                />
              ))}

              <CategoryCard
                category={{
                  name: 'خدمة خاصة',
                  icon: '🚗',
                  description: 'توصيل وتسوق ومشاوير'
                }}
                onClick={() => setSelectedCategory('service')}
              />
            </div>
          </>
        ) : (
          <>
            <button className="outline" type="button"
              onClick={() => setSelectedCategory(null)}>
              ← الرجوع إلى كل الأقسام
            </button>

            {selectedCategory === 'service' ? (
              <>
                <div className="eyebrow">DZLY SERVICES</div>
                <h2>🚗 خدمة خاصة</h2>
                <p className="muted">
                  اطلب توصيل أو تسوق أو تكسي أو مشوار شخصي.
                </p>
                <OrderForm />
              </>
            ) : (
              <>
                <div className="eyebrow">القسم المختار</div>
                <h2>
                  {selectedCategoryInfo?.icon} {selectedCategory}
                </h2>

                {storesLoading ? (
                  <p>جارٍ تحميل المتاجر...</p>
                ) : filteredStores.length === 0 ? (
                  <p className="muted">
                    لا توجد متاجر في هذا القسم حالياً. ترقبوا انضمام متاجر جديدة.
                  </p>
                ) : (
                  <>
                    <p className="muted">
                      عدد المتاجر: {filteredStores.length}
                    </p>

                    {filteredStores.map(store => (
                      <StoreCard
                        key={store.id}
                        store={store}
                        products={products.filter(p => p.store_id === store.id)}
                        onAdd={addToCart}
                        cart={cart}
                      />
                    ))}
                  </>
                )}
              </>
            )}
          </>
        )}
      </section>

      <section className="card">
        <h2>🛒 سلتك ({cartCount})</h2>
        <a href="#shopping-cart" className="primary"
          style={{
            display: 'inline-block',
            textDecoration: 'none',
            padding: '12px 20px'
          }}>
          مراجعة السلة وإرسال الطلب إلى واتساب
        </a>
      </section>

      <ShoppingCart cart={cart} setCart={setCart} profile={profile} />

      {showAuth && (
        <section className="card auth">
          <button className="outline" onClick={() => {
            setShowAuth(false);
            setMessage('');
          }}>
            إغلاق
          </button>

          <div className="tabs">
            <button className={mode === 'login' ? 'active' : ''}
              onClick={() => { setMode('login'); setMessage(''); }}>
              دخول
            </button>

            <button className={mode === 'signup' ? 'active' : ''}
              onClick={() => { setMode('signup'); setMessage(''); }}>
              حساب صاحب محل
            </button>
          </div>

          <h2>{mode === 'login' ? 'تسجيل الدخول' : 'إنشاء حساب صاحب محل'}</h2>

          <form onSubmit={submit}>
            {mode === 'signup' && <>
              <label>الاسم الكامل</label>
              <input value={fullName}
                onChange={e => setFullName(e.target.value)} required />

              <label>رقم الهاتف</label>
              <input value={phone}
                onChange={e => setPhone(e.target.value)} required />
            </>}

            <label>البريد الإلكتروني</label>
            <input type="email" value={email}
              onChange={e => setEmail(e.target.value)} required />

            <label>كلمة المرور</label>
            <input type="password" minLength="8" value={password}
              onChange={e => setPassword(e.target.value)} required />

            <button className="primary" disabled={busy}>
              {busy ? 'لحظة...' : mode === 'login' ? 'دخول' : 'إنشاء الحساب'}
            </button>
          </form>

          {message && <div className="message">{message}</div>}
        </section>
      )}

      {message && !showAuth && <div className="message">{message}</div>}

      <footer>© DZLY — دزلي | كركوك</footer>
    </main>
  );
}
