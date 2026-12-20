
import React, { useEffect, useState } from 'react';
import { supabase, supabaseConfigured } from './supabase';

const roles = [
  ['customer', 'زبون'],
  ['merchant', 'صاحب محل']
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

const emptyProduct = {
  name: '',
  category: '',
  description: '',
  price: '',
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

function StoreCard({ store, products = [] }) {
  return (
    <article className="card" style={{ overflow: 'hidden' }}>
      {store.image_url && (
        <img src={store.image_url} alt={store.name}
          style={{
            width: '100%',
            maxHeight: '190px',
            objectFit: 'cover',
            borderRadius: '10px'
          }} />
      )}

      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        {store.logo_url && (
          <img src={store.logo_url} alt="شعار المتجر"
            style={{
              width: '55px',
              height: '55px',
              objectFit: 'cover',
              borderRadius: '50%'
            }} />
        )}

        <div>
          <h3>{store.name}</h3>
          <div className="eyebrow">{store.category}</div>
        </div>
      </div>

      {store.description && <p>{store.description}</p>}
      {store.address && <p className="muted">العنوان: {store.address}</p>}
      {store.phone && <p className="muted">الهاتف: {store.phone}</p>}

      {products.length > 0 && (
        <div style={{ marginTop: '18px' }}>
          <h3>منتجات المتجر</h3>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
            gap: '12px'
          }}>
            {products.map(product => (
              <div key={product.id}
                style={{
                  border: '1px solid #ddd',
                  borderRadius: '10px',
                  padding: '10px'
                }}>
                {product.image_url && (
                  <img src={product.image_url} alt={product.name}
                    style={{
                      width: '100%',
                      height: '115px',
                      objectFit: 'cover',
                      borderRadius: '8px'
                    }} />
                )}
                <strong>{product.name}</strong>
                {product.category && (
                  <div className="muted">{product.category}</div>
                )}
                {product.description && <p>{product.description}</p>}
                <strong>{Number(product.price).toLocaleString('en-US')} د.ع</strong>
              </div>
            ))}
          </div>
        </div>
      )}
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
          .insert({
            ...storeData,
            is_approved: true
          });
      }

      if (result.error) throw result.error;

      setMessage(editingId ? 'تم تعديل المتجر بنجاح.' : 'تمت إضافة المتجر بنجاح.');
      resetForm();
      await loadStores();
    } catch (error) {
      setMessage('حدث خطأ: ' + error.message);
    } finally {
      setSaving(false);
    }
  }

  async function approveStore(store) {
    const { error } = await supabase
      .from('stores')
      .update({ is_approved: true, is_active: true })
      .eq('id', store.id);

    if (error) {
      setMessage('تعذرت الموافقة: ' + error.message);
    } else {
      setMessage('تمت الموافقة على المتجر ونشره للزبائن.');
      await loadStores();
    }
  }

  async function rejectStore(store) {
    if (!window.confirm(`هل تريد رفض متجر ${store.name}؟`)) return;

    const { error } = await supabase
      .from('stores')
      .update({ is_approved: false, is_active: false })
      .eq('id', store.id);

    if (error) {
      setMessage('تعذر رفض المتجر: ' + error.message);
    } else {
      setMessage('تم رفض المتجر وإخفاؤه.');
      await loadStores();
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
        <button className="outline" onClick={onLogout}>تسجيل الخروج</button>
      </header>

      <section className="welcome card">
        <div className="eyebrow">لوحة المدير</div>
        <h1>إدارة متاجر دزلي 👋</h1>
        <p>{email}</p>
        <p className="muted">
          وافق على المتاجر الجديدة وتحكم بظهورها وبياناتها.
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
            onChange={changeField} required placeholder="مثلاً: مطعم، ملابس، مواد غذائية" />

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
            <input type="checkbox" name="is_active"
              checked={form.is_active} onChange={changeField} />
            المتجر ظاهر للزبائن
          </label>

          <button className="primary" disabled={saving} type="submit">
            {saving ? 'جارٍ الحفظ...' : editingId ? 'حفظ التعديلات' : 'إضافة المتجر'}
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
        <button className="outline" onClick={loadStores}>تحديث القائمة</button>

        {loading ? (
          <p>جارٍ تحميل المتاجر...</p>
        ) : stores.length === 0 ? (
          <p className="muted">لا توجد متاجر حالياً.</p>
        ) : (
          stores.map(store => (
            <div key={store.id}
              style={{ padding: '15px 0', borderBottom: '1px solid #ddd' }}>
              <StoreCard store={store} />

              <p>
                حالة الموافقة: <strong>{store.is_approved ? 'معتمد' : 'بانتظار الموافقة / مرفوض'}</strong>
              </p>
              <p>
                حالة الظهور: <strong>{store.is_active ? 'نشط' : 'متوقف'}</strong>
              </p>

              {!store.is_approved && (
                <>
                  <button className="primary" onClick={() => approveStore(store)}>
                    موافقة ونشر المتجر
                  </button>
                  <button className="outline"
                    onClick={() => rejectStore(store)}
                    style={{ marginRight: '8px' }}>
                    رفض المتجر
                  </button>
                </>
              )}

              <div style={{ marginTop: '10px' }}>
                <button className="outline" onClick={() => editStore(store)}>تعديل</button>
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
            </div>
          ))
        )}
      </section>
    </main>
  );
}

function MerchantPanel({ user, onLogout }) {
  const [store, setStore] = useState(null);
  const [storeLoading, setStoreLoading] = useState(true);
  const [storeForm, setStoreForm] = useState({
    name: '',
    category: '',
    phone: '',
    address: '',
    description: ''
  });
  const [products, setProducts] = useState([]);
  const [productForm, setProductForm] = useState(emptyProduct);
  const [selectedFile, setSelectedFile] = useState(null);
  const [editingProduct, setEditingProduct] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  async function loadMerchantStore() {
    setStoreLoading(true);
    setMessage('');

    const { data, error } = await supabase
      .from('stores')
      .select('*')
      .eq('owner_id', user.id)
      .limit(1)
      .maybeSingle();

    if (error) {
      setMessage('تعذر تحميل المتجر: ' + error.message);
      setStore(null);
    } else {
      setStore(data);
      if (data) await loadProducts(data.id);
    }

    setStoreLoading(false);
  }

  async function loadProducts(storeId) {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('store_id', storeId)
      .order('created_at', { ascending: false });

    if (error) {
      setMessage('تعذر تحميل المنتجات: ' + error.message);
    } else {
      setProducts(data || []);
    }
  }

  useEffect(() => {
    loadMerchantStore();
  }, [user.id]);

  function changeStoreField(e) {
    const { name, value } = e.target;
    setStoreForm(prev => ({ ...prev, [name]: value }));
  }

  async function submitStore(e) {
    e.preventDefault();
    setSaving(true);
    setMessage('');

    const { data, error } = await supabase
      .from('stores')
      .insert({
        ...storeForm,
        owner_id: user.id,
        is_active: false,
        is_approved: false
      })
      .select()
      .single();

    if (error) {
      setMessage('تعذر تقديم المتجر: ' + error.message);
    } else {
      setStore(data);
      setMessage('تم تقديم متجرك. انتظر موافقة المدير حتى يظهر للزبائن.');
      await loadProducts(data.id);
    }

    setSaving(false);
  }

  function changeProductField(e) {
    const { name, value, type, checked } = e.target;
    setProductForm(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  }

  function resetProductForm() {
    setProductForm(emptyProduct);
    setSelectedFile(null);
    setEditingProduct(null);
  }

  function editProduct(product) {
    setProductForm({
      name: product.name || '',
      category: product.category || '',
      description: product.description || '',
      price: String(product.price ?? ''),
      is_active: product.is_active
    });
    setSelectedFile(null);
    setEditingProduct(product);
    setMessage('');
  }

  async function saveProduct(e) {
    e.preventDefault();
    if (!store) return;

    if (!editingProduct && !selectedFile) {
      setMessage('اختر صورة للمنتج قبل إضافته.');
      return;
    }

    if (selectedFile) {
      if (!selectedFile.type.startsWith('image/')) {
        setMessage('الملف المختار ليس صورة.');
        return;
      }
      if (selectedFile.size > 5 * 1024 * 1024) {
        setMessage('حجم الصورة يجب ألا يتجاوز 5 ميغابايت.');
        return;
      }
    }

    const price = Number(productForm.price);
    if (!Number.isFinite(price) || price < 0) {
      setMessage('أدخل سعراً صحيحاً للمنتج.');
      return;
    }

    setSaving(true);
    setMessage('');

    try {
      let imageUrl = editingProduct?.image_url || '';

      if (selectedFile) {
        const safeName = selectedFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const path = `${store.id}/${Date.now()}-${safeName}`;

        const { error: uploadError } = await supabase.storage
          .from('products-images')
          .upload(path, selectedFile, {
            cacheControl: '3600',
            upsert: false
          });

        if (uploadError) throw uploadError;

        const { data: urlData } = supabase.storage
          .from('products-images')
          .getPublicUrl(path);

        imageUrl = urlData.publicUrl;
      }

      const productData = {
        store_id: store.id,
        name: productForm.name.trim(),
        category: productForm.category.trim(),
        description: productForm.description.trim(),
        price,
        image_url: imageUrl,
        is_active: productForm.is_active
      };

      let result;

      if (editingProduct) {
        result = await supabase
          .from('products')
          .update(productData)
          .eq('id', editingProduct.id)
          .eq('store_id', store.id);
      } else {
        result = await supabase
          .from('products')
          .insert(productData);
      }

      if (result.error) throw result.error;

      setMessage(editingProduct ? 'تم تعديل المنتج.' : 'تمت إضافة المنتج.');
      resetProductForm();
      await loadProducts(store.id);
    } catch (error) {
      setMessage('حدث خطأ: ' + error.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteProduct(product) {
    if (!window.confirm(`هل تريد حذف المنتج ${product.name}؟`)) return;

    const { error } = await supabase
      .from('products')
      .delete()
      .eq('id', product.id)
      .eq('store_id', store.id);

    if (error) {
      setMessage('تعذر حذف المنتج: ' + error.message);
    } else {
      setMessage('تم حذف المنتج.');
      await loadProducts(store.id);
    }
  }

  async function toggleProduct(product) {
    const { error } = await supabase
      .from('products')
      .update({ is_active: !product.is_active })
      .eq('id', product.id)
      .eq('store_id', store.id);

    if (error) {
      setMessage('تعذر تغيير حالة المنتج: ' + error.message);
    } else {
      setMessage('تم تحديث حالة المنتج.');
      await loadProducts(store.id);
    }
  }

  if (storeLoading) {
    return (
      <main className="shell">
        <div className="card"><h2>جارٍ تحميل لوحة صاحب المحل...</h2></div>
      </main>
    );
  }

  return (
    <main className="shell">
      <header>
        <div className="logo">DZLY<span>دزلي</span></div>
        <button className="outline" onClick={onLogout}>تسجيل الخروج</button>
      </header>

      <section className="welcome card">
        <div className="eyebrow">لوحة صاحب المحل</div>
        <h1>أهلاً بيك في دزلي 👋</h1>
        <p>{user.email}</p>
        {store && (
          <p>
            حالة المتجر:{' '}
            <strong>
              {!store.is_approved
                ? 'بانتظار موافقة المدير'
                : store.is_active
                  ? 'معتمد ونشط'
                  : 'معتمد لكنه متوقف'}
            </strong>
          </p>
        )}
      </section>

      {!store ? (
        <section className="card">
          <h2>تقديم متجر جديد</h2>
          <p className="muted">
            املأ معلومات متجرك. لن يظهر للزبائن إلا بعد موافقة المدير.
          </p>

          <form onSubmit={submitStore}>
            <label>اسم المتجر</label>
            <input name="name" value={storeForm.name}
              onChange={changeStoreField} required placeholder="اسم المتجر" />

            <label>تصنيف المتجر</label>
            <input name="category" value={storeForm.category}
              onChange={changeStoreField} required placeholder="مثلاً: ملابس أو مواد غذائية" />

            <label>رقم الهاتف</label>
            <input name="phone" value={storeForm.phone}
              onChange={changeStoreField} placeholder="رقم المتجر" />

            <label>العنوان</label>
            <input name="address" value={storeForm.address}
              onChange={changeStoreField} placeholder="عنوان المتجر" />

            <label>وصف المتجر</label>
            <textarea name="description" value={storeForm.description}
              onChange={changeStoreField} rows="3" placeholder="نبذة عن المتجر" />

            <button className="primary" disabled={saving}>
              {saving ? 'جارٍ التقديم...' : 'تقديم المتجر للموافقة'}
            </button>
          </form>
        </section>
      ) : (
        <>
          {!store.is_approved && (
            <section className="card">
              <h2>متجرك قيد المراجعة</h2>
              <p>تم استلام بيانات متجرك. انتظر موافقة المدير حتى يظهر للزبائن.</p>
            </section>
          )}

          <section className="card">
            <h2>إضافة منتج جديد</h2>

            <form onSubmit={saveProduct}>
              <label>اسم المنتج</label>
              <input name="name" value={productForm.name}
                onChange={changeProductField} required placeholder="اسم المنتج" />

              <label>صنف المنتج</label>
              <input name="category" value={productForm.category}
                onChange={changeProductField} placeholder="مثلاً: مشروبات، ملابس" />

              <label>السعر بالدينار العراقي</label>
              <input name="price" type="number" min="0" step="0.01"
                value={productForm.price} onChange={changeProductField}
                required placeholder="مثلاً: 5000" />

              <label>وصف المنتج</label>
              <textarea name="description" value={productForm.description}
                onChange={changeProductField} rows="2" placeholder="وصف اختياري" />

              <label>صورة المنتج (حد أقصى 5 ميغابايت)</label>
              <input type="file" accept="image/jpeg,image/png,image/webp"
                onChange={e => setSelectedFile(e.target.files?.[0] || null)}
                required={!editingProduct} />

              <label style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <input type="checkbox" name="is_active"
                  checked={productForm.is_active} onChange={changeProductField} />
                المنتج متاح للزبائن
              </label>

              <button className="primary" disabled={saving}>
                {saving ? 'جارٍ الحفظ...' : editingProduct ? 'حفظ تعديل المنتج' : 'إضافة المنتج'}
              </button>

              {editingProduct && (
                <button type="button" className="outline"
                  onClick={resetProductForm} style={{ marginRight: '8px' }}>
                  إلغاء التعديل
                </button>
              )}
            </form>
          </section>

          <section className="card">
            <h2>منتجات متجري ({products.length})</h2>
            <button className="outline" onClick={() => loadProducts(store.id)}>
              تحديث المنتجات
            </button>

            {products.length === 0 ? (
              <p className="muted">لم تضف أي منتج حتى الآن.</p>
            ) : (
              products.map(product => (
                <div key={product.id}
                  style={{
                    display: 'flex',
                    gap: '12px',
                    alignItems: 'center',
                    padding: '12px 0',
                    borderBottom: '1px solid #ddd'
                  }}>
                  {product.image_url && (
                    <img src={product.image_url} alt={product.name}
                      style={{
                        width: '85px',
                        height: '85px',
                        objectFit: 'cover',
                        borderRadius: '8px'
                      }} />
                  )}
                  <div style={{ flex: 1 }}>
                    <strong>{product.name}</strong>
                    <p>{Number(product.price).toLocaleString('en-US')} د.ع</p>
                    <small>{product.is_active ? 'متاح' : 'متوقف'}</small>
                    <div style={{ marginTop: '8px' }}>
                      <button className="outline" onClick={() => editProduct(product)}>
                        تعديل
                      </button>
                      <button className="outline"
                        onClick={() => toggleProduct(product)}
                        style={{ marginRight: '6px' }}>
                        {product.is_active ? 'إيقاف' : 'تفعيل'}
                      </button>
                      <button className="outline"
                        onClick={() => deleteProduct(product)}
                        style={{ marginRight: '6px' }}>
                        حذف
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </section>
        </>
      )}

      {message && <div className="message">{message}</div>}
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
  const [products, setProducts] = useState([]);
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
        if (!data) setMessage('لم يتم العثور على الملف الشخصي لهذا الحساب.');
      }

      setProfileLoading(false);
    }

    loadProfile();

    return () => { active = false; };
  }, [session]);

  useEffect(() => {
    let active = true;

    async function loadPublicData() {
      const { data: storeData, error: storeError } = await supabase
        .from('stores')
        .select('*')
        .eq('is_active', true)
        .eq('is_approved', true)
        .order('created_at', { ascending: false });

      if (!active) return;

      if (storeError) {
        setMessage('تعذر تحميل المتاجر: ' + storeError.message);
        setStores([]);
        setProducts([]);
      } else {
        setStores(storeData || []);

        const { data: productData, error: productError } = await supabase
          .from('products')
          .select('*')
          .eq('is_active', true)
          .order('created_at', { ascending: false });

        if (!active) return;

        if (productError) {
          setMessage('تعذر تحميل المنتجات: ' + productError.message);
          setProducts([]);
        } else {
          setProducts(productData || []);
        }
      }

      setStoresLoading(false);
    }

    if (supabase) {
      loadPublicData();
    } else {
      setStoresLoading(false);
    }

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
          email,
          password,
          options: {
            data: { full_name: fullName, phone, role }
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
        <div className="card"><h2>جارٍ التحقق من الحساب...</h2></div>
      </main>
    );
  }

  if (session && profile?.role === 'admin') {
    return <AdminPanel onLogout={logout} email={session.user.email} />;
  }

  if (session && profile?.role === 'merchant') {
    return <MerchantPanel user={session.user} onLogout={logout} />;
  }

  return (
    <main className="shell">
      <header>
        <div className="logo">DZLY<span>دزلي</span></div>

        {session ? (
          <button className="outline" onClick={logout}>تسجيل الخروج</button>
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
            {roles.find(x => x[0] === profile?.role)?.[1] || 'حساب'}
          </div>
        </section>
      )}

      <section className="card">
        <h2>متاجر دزلي</h2>
        {storesLoading ? (
          <p>جارٍ تحميل المتاجر...</p>
        ) : stores.length === 0 ? (
          <p className="muted">ستظهر المتاجر هنا عند إضافتها إلى دزلي.</p>
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '15px'
          }}>
            {stores.map(store => (
              <StoreCard
                key={store.id}
                store={store}
                products={products.filter(product => product.store_id === store.id)}
              />
            ))}
          </div>
        )}
      </section>

      <OrderForm />

      {!session && (
        <section className="card auth">
          <div className="tabs">
            <button className={mode === 'login' ? 'active' : ''}
              onClick={() => { setMode('login'); setMessage(''); }}>
              دخول
            </button>

            <button className={mode === 'signup' ? 'active' : ''}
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
                <select value={role} onChange={e => setRole(e.target.value)}>
                  {roles.map(r => (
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
