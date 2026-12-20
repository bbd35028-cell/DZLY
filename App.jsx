import React, { useEffect, useState } from 'react';
import { supabase, supabaseConfigured } from './supabase';

const WHATSAPP = '9647811971380';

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
  image_url: ''
};

function OrderForm() {
  const [service, setService] = useState('توصيل من محل أو مطعم');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [details, setDetails] = useState('');
  const [pickup, setPickup] = useState('');
  const [destination, setDestination] = useState('');
  const [notes, setNotes] = useState('');

  function sendToWhatsApp(e) {
    e.preventDefault();

    const message = [
      'طلب جديد من دزلي',
      `الخدمة: ${service}`,
      `الاسم: ${name}`,
      `الهاتف: ${phone}`,
      `التفاصيل: ${details}`,
      `الاستلام: ${pickup || 'غير محدد'}`,
      `الوجهة: ${destination || 'غير محدد'}`,
      `ملاحظات: ${notes || 'لا توجد'}`
    ].join('\n');

    window.open(
      `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(message)}`,
      '_blank'
    );
  }

  return (
    <section className="card order-card" id="order">
      <div className="eyebrow">اطلبها من دزلي</div>
      <h2>شنو تحتاج؟</h2>
      <p className="muted">املأ التفاصيل ونجهّز لك رسالة واتساب.</p>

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
        <input value={phone} onChange={e => setPhone(e.target.value)}
          required placeholder="07xxxxxxxxx" />

        <label>اشرح شنو تحتاج</label>
        <textarea value={details} onChange={e => setDetails(e.target.value)}
          required rows="3" />

        <label>مكان الاستلام</label>
        <input value={pickup} onChange={e => setPickup(e.target.value)} />

        <label>الوجهة أو عنوان التوصيل</label>
        <input value={destination}
          onChange={e => setDestination(e.target.value)} />

        <label>ملاحظات إضافية</label>
        <textarea value={notes} onChange={e => setNotes(e.target.value)} />

        <button className="primary" type="submit">
          إرسال الطلب عبر واتساب
        </button>
      </form>
    </section>
  );
}

function StoreCard({ store, products = [], onAddToCart, cart = [] }) {
  return (
    <article className="card" style={{ overflow: 'hidden' }}>
      {store.image_url && (
        <img src={store.image_url} alt={store.name}
          style={{ width: '100%', maxHeight: 190, objectFit: 'cover' }} />
      )}

      <h3>{store.name}</h3>
      <div className="eyebrow">{store.category}</div>

      {store.description && <p>{store.description}</p>}
      {store.address && <p className="muted">العنوان: {store.address}</p>}
      {store.phone && <p className="muted">الهاتف: {store.phone}</p>}

      {products.length > 0 && (
        <div style={{ marginTop: 15 }}>
          <h3>منتجات المتجر</h3>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit,minmax(130px,1fr))',
            gap: 12
          }}>
            {products.map(product => {
              const quantity = cart.find(
                item => item.product_id === product.id
              )?.quantity || 0;

              return (
                <div key={product.id} className="card">
                  {product.image_url && (
                    <img src={product.image_url} alt={product.name}
                      style={{
                        width: '100%',
                        height: 110,
                        objectFit: 'cover',
                        borderRadius: 8
                      }} />
                  )}

                  <strong>{product.name}</strong>

                  {product.category && <p>{product.category}</p>}
                  {product.description && <p>{product.description}</p>}

                  <strong>
                    {Number(product.price).toLocaleString('en-US')} د.ع
                  </strong>

                  <button
                    className="primary"
                    type="button"
                    onClick={() => onAddToCart(store, product)}
                  >
                    {quantity ? `أضف المزيد (${quantity})` : 'أضف إلى السلة'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </article>
  );
}

function ShoppingCart({ cart, setCart, profile }) {
  const [name, setName] = useState(profile?.full_name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');

  const count = cart.reduce((sum, item) => sum + item.quantity, 0);

  const total = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  function changeQuantity(id, amount) {
    setCart(current =>
      current
        .map(item =>
          item.product_id === id
            ? { ...item, quantity: item.quantity + amount }
            : item
        )
        .filter(item => item.quantity > 0)
    );
  }

  function removeItem(id) {
    setCart(current =>
      current.filter(item => item.product_id !== id)
    );
  }

  function sendOrder(e) {
    e.preventDefault();

    if (!cart.length) return;

    const grouped = cart.reduce((groups, item) => {
      if (!groups[item.store_id]) {
        groups[item.store_id] = {
          name: item.store_name,
          items: []
        };
      }

      groups[item.store_id].items.push(item);
      return groups;
    }, {});

    const storeMessages = Object.values(grouped).map(store => {
      const items = store.items.map(item =>
        `- ${item.product_name}\n` +
        `الكمية: ${item.quantity}\n` +
        `السعر: ${item.price.toLocaleString('en-US')} د.ع\n` +
        `المجموع: ${(item.price * item.quantity).toLocaleString('en-US')} د.ع`
      ).join('\n\n');

      return `🏪 المتجر: ${store.name}\n${items}`;
    }).join('\n\n----------------\n\n');

    const message = [
      '🛍️ طلب شراء جديد من دزلي',
      '',
      `اسم الزبون: ${name}`,
      `رقم الهاتف: ${phone}`,
      `عنوان التوصيل: ${address}`,
      '',
      'تفاصيل الطلب:',
      storeMessages,
      '',
      `عدد القطع: ${count}`,
      `المجموع الكلي: ${total.toLocaleString('en-US')} د.ع`,
      '',
      `ملاحظات: ${notes || 'لا توجد'}`,
      '',
      'يرجى تأكيد الطلب وتحديد أجور التوصيل.'
    ].join('\n');

    window.open(
      `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(message)}`,
      '_blank'
    );
  }

  return (
    <section className="card" id="shopping-cart">
      <div className="eyebrow">DZLY SHOPPING</div>
      <h2>🛒 سلة المشتريات ({count})</h2>

      {cart.length === 0 ? (
        <p className="muted">
          السلة فارغة. اختر المنتجات التي تريد شراءها من متاجر دزلي.
        </p>
      ) : (
        <>
          {cart.map(item => (
            <div className="card" key={item.product_id}>
              <h3>{item.product_name}</h3>
              <p>المتجر: {item.store_name}</p>
              <p>
                السعر: {item.price.toLocaleString('en-US')} د.ع
              </p>

              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                flexWrap: 'wrap'
              }}>
                <button type="button" className="outline"
                  onClick={() => changeQuantity(item.product_id, -1)}>
                  −
                </button>

                <strong>{item.quantity}</strong>

                <button type="button" className="outline"
                  onClick={() => changeQuantity(item.product_id, 1)}>
                  +
                </button>

                <button type="button" className="outline"
                  onClick={() => removeItem(item.product_id)}>
                  حذف
                </button>
              </div>

              <p>
                المجموع:
                {' '}
                {(item.price * item.quantity).toLocaleString('en-US')} د.ع
              </p>
            </div>
          ))}

          <h3>
            المجموع الكلي: {total.toLocaleString('en-US')} د.ع
          </h3>

          <form onSubmit={sendOrder}>
            <h3>بيانات التوصيل</h3>

            <label>الاسم الكامل</label>
            <input value={name}
              onChange={e => setName(e.target.value)}
              required />

            <label>رقم الهاتف</label>
            <input value={phone}
              onChange={e => setPhone(e.target.value)}
              required placeholder="07xxxxxxxxx" />

            <label>عنوان التوصيل في كركوك</label>
            <input value={address}
              onChange={e => setAddress(e.target.value)}
              required />

            <label>ملاحظات إضافية</label>
            <textarea value={notes}
              onChange={e => setNotes(e.target.value)} />

            <button className="primary" type="submit">
              إرسال طلب الشراء إلى دزلي عبر واتساب
            </button>
          </form>
        </>
      )}
    </section>
  );
}

function AdminPanel({ onLogout, email }) {
  const [stores, setStores] = useState([]);
  const [form, setForm] = useState(emptyStore);
  const [editingId, setEditingId] = useState(null);
  const [active, setActive] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  async function loadStores() {
    setLoading(true);

    const { data, error } = await supabase
      .from('stores')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) setMessage(error.message);
    else setStores(data || []);

    setLoading(false);
  }

  useEffect(() => {
    loadStores();
  }, []);

  function editStore(store) {
    setForm({
      name: store.name || '',
      category: store.category || '',
      phone: store.phone || '',
      address: store.address || '',
      description: store.description || '',
      logo_url: store.logo_url || '',
      image_url: store.image_url || ''
    });

    setActive(store.is_active);
    setEditingId(store.id);
    setMessage('');
  }

  async function saveStore(e) {
    e.preventDefault();
    setSaving(true);
    setMessage('');

    const data = {
      ...form,
      is_active: active,
      name: form.name.trim(),
      category: form.category.trim()
    };

    const result = editingId
      ? await supabase.from('stores').update(data).eq('id', editingId)
      : await supabase.from('stores').insert({
          ...data,
          is_approved: true
        });

    if (result.error) {
      setMessage(result.error.message);
    } else {
      setMessage('تم حفظ المتجر بنجاح.');
      setForm(emptyStore);
      setEditingId(null);
      setActive(true);
      await loadStores();
    }

    setSaving(false);
  }

  async function approveStore(store) {
    const { error } = await supabase.from('stores')
      .update({ is_approved: true, is_active: true })
      .eq('id', store.id);

    setMessage(error ? error.message : 'تمت الموافقة على المتجر ونشره.');
    if (!error) await loadStores();
  }

  async function rejectStore(store) {
    const { error } = await supabase.from('stores')
      .update({ is_approved: false, is_active: false })
      .eq('id', store.id);

    setMessage(error ? error.message : 'تم رفض المتجر وإخفاؤه.');
    if (!error) await loadStores();
  }

  async function toggleStore(store) {
    const { error } = await supabase.from('stores')
      .update({ is_active: !store.is_active })
      .eq('id', store.id);

    setMessage(error ? error.message : 'تم تحديث حالة المتجر.');
    if (!error) await loadStores();
  }

  async function deleteStore(store) {
    if (!window.confirm(`حذف متجر ${store.name}؟`)) return;

    const { error } = await supabase.from('stores')
      .delete().eq('id', store.id);

    setMessage(error ? error.message : 'تم حذف المتجر.');
    if (!error) await loadStores();
  }

  function changeField(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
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
          <input name="name" value={form.name}
            onChange={changeField} required />

          <label>التصنيف</label>
          <input name="category" value={form.category}
            onChange={changeField} required />

          <label>الهاتف</label>
          <input name="phone" value={form.phone} onChange={changeField} />

          <label>العنوان</label>
          <input name="address" value={form.address} onChange={changeField} />

          <label>الوصف</label>
          <textarea name="description" value={form.description}
            onChange={changeField} />

          <label>رابط الشعار</label>
          <input name="logo_url" value={form.logo_url}
            onChange={changeField} />

          <label>رابط صورة المتجر</label>
          <input name="image_url" value={form.image_url}
            onChange={changeField} />

          <label>
            <input type="checkbox" checked={active}
              onChange={e => setActive(e.target.checked)} />
            المتجر نشط
          </label>

          <button className="primary" disabled={saving}>
            {saving ? 'جارٍ الحفظ...' : 'حفظ المتجر'}
          </button>

          {editingId && (
            <button type="button" className="outline"
              onClick={() => {
                setEditingId(null);
                setForm(emptyStore);
              }}>
              إلغاء
            </button>
          )}
        </form>
      </section>

      <section className="card">
        <h2>المتاجر ({stores.length})</h2>
        <button className="outline" onClick={loadStores}>تحديث القائمة</button>

        {loading ? <p>جارٍ التحميل...</p> : stores.map(store => (
          <div key={store.id} className="card">
            <StoreCard store={store} />

            <p>الحالة: {store.is_approved
              ? (store.is_active ? 'نشط ومعتمد' : 'معتمد ومتوقف')
              : 'بانتظار الموافقة أو مرفوض'}</p>

            {!store.is_approved && (
              <>
                <button className="primary"
                  onClick={() => approveStore(store)}>موافقة ونشر</button>
                <button className="outline"
                  onClick={() => rejectStore(store)}>رفض</button>
              </>
            )}

            <button className="outline"
              onClick={() => editStore(store)}>تعديل</button>

            <button className="outline"
              onClick={() => toggleStore(store)}>
              {store.is_active ? 'إيقاف' : 'تفعيل'}
            </button>

            <button className="outline"
              onClick={() => deleteStore(store)}>حذف</button>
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
  const [productForm, setProductForm] = useState({
    name: '',
    category: '',
    description: '',
    price: '',
    image_url: ''
  });
  const [image, setImage] = useState(null);
  const [editingProduct, setEditingProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  async function loadMerchantStore() {
    setLoading(true);

    const { data, error } = await supabase
      .from('stores')
      .select('*')
      .eq('owner_id', userId)
      .limit(1)
      .maybeSingle();

    if (error) {
      setMessage(error.message);
      setLoading(false);
      return;
    }

    setStore(data);

    if (data) {
      const result = await supabase.from('products')
        .select('*')
        .eq('store_id', data.id)
        .order('created_at', { ascending: false });

      if (result.error) setMessage(result.error.message);
      else setProducts(result.data || []);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadMerchantStore();
  }, [userId]);

  async function submitStore(e) {
    e.preventDefault();
    setSaving(true);
    setMessage('');

    const { data, error } = await supabase.from('stores')
      .insert({
        ...storeForm,
        owner_id: userId,
        is_active: false,
        is_approved: false
      })
      .select()
      .single();

    if (error) {
      setMessage('تعذر تقديم المتجر: ' + error.message);
    } else {
      setStore(data);
      setMessage('تم تقديم المتجر. انتظر موافقة المدير.');
      await loadMerchantStore();
    }

    setSaving(false);
  }

  function changeProduct(e) {
    const { name, value } = e.target;
    setProductForm(prev => ({ ...prev, [name]: value }));
  }

  async function saveProduct(e) {
    e.preventDefault();

    if (!store) {
      setMessage('لا يوجد متجر مرتبط بحسابك.');
      return;
    }

    const price = Number(productForm.price);

    if (!productForm.name.trim() || !Number.isFinite(price) || price < 0) {
      setMessage('تأكد من اسم المنتج والسعر.');
      return;
    }

    setSaving(true);
    setMessage('');

    try {
      let imageUrl = productForm.image_url || null;

      if (image) {
        if (!image.type.startsWith('image/')) {
          throw new Error('الملف المختار ليس صورة.');
        }

        if (image.size > 5 * 1024 * 1024) {
          throw new Error('حجم الصورة يجب ألا يتجاوز 5 ميغابايت.');
        }

        const safeName = image.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const path = `${store.id}/${Date.now()}-${safeName}`;

        const { error: uploadError } = await supabase.storage
          .from('products-images')
          .upload(path, image, { upsert: false });

        if (uploadError) throw uploadError;

        const { data: publicData } = supabase.storage
          .from('products-images')
          .getPublicUrl(path);

        imageUrl = publicData.publicUrl;
      }

      const productData = {
        store_id: store.id,
        name: productForm.name.trim(),
        category: productForm.category.trim() || null,
        description: productForm.description.trim() || null,
        price,
        image_url: imageUrl,
        is_active: true
      };

      const result = editingProduct
        ? await supabase.from('products')
            .update(productData).eq('id', editingProduct)
        : await supabase.from('products').insert(productData);

      if (result.error) throw result.error;

      setMessage(editingProduct ? 'تم تعديل المنتج.' : 'تمت إضافة المنتج بنجاح.');

      setProductForm({
        name: '',
        category: '',
        description: '',
        price: '',
        image_url: ''
      });

      setImage(null);
      setEditingProduct(null);

      await loadMerchantStore();
    } catch (error) {
      setMessage('حدث خطأ: ' + error.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteProduct(product) {
    if (!window.confirm(`حذف المنتج ${product.name}؟`)) return;

    const { error } = await supabase.from('products')
      .delete().eq('id', product.id);

    if (error) setMessage(error.message);
    else {
      setMessage('تم حذف المنتج.');
      await loadMerchantStore();
    }
  }

  function editProduct(product) {
    setProductForm({
      name: product.name || '',
      category: product.category || '',
      description: product.description || '',
      price: String(product.price ?? ''),
      image_url: product.image_url || ''
    });

    setEditingProduct(product.id);
    setImage(null);
    setMessage('');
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
          <p className="muted">سيظهر للزبائن بعد موافقة المدير.</p>

          <form onSubmit={submitStore}>
            <label>اسم المتجر</label>
            <input value={storeForm.name}
              onChange={e => setStoreForm({ ...storeForm, name: e.target.value })}
              required />

            <label>تصنيف المتجر</label>
            <input value={storeForm.category}
              onChange={e => setStoreForm({ ...storeForm, category: e.target.value })}
              required />

            <label>رقم الهاتف</label>
            <input value={storeForm.phone}
              onChange={e => setStoreForm({ ...storeForm, phone: e.target.value })} />

            <label>العنوان</label>
            <input value={storeForm.address}
              onChange={e => setStoreForm({ ...storeForm, address: e.target.value })} />

            <label>وصف المتجر</label>
            <textarea value={storeForm.description}
              onChange={e => setStoreForm({ ...storeForm, description: e.target.value })} />

            <button className="primary" disabled={saving}>
              {saving ? 'جارٍ التقديم...' : 'تقديم المتجر للمدير'}
            </button>
          </form>
        </section>
      ) : (
        <>
          <section className="card">
            <h2>{store.name}</h2>
            <p>حالة المتجر: {store.is_approved
              ? (store.is_active ? 'معتمد ونشط' : 'معتمد لكنه متوقف')
              : 'بانتظار موافقة المدير'}</p>
            <p className="muted">لا يمكن نشر المتجر قبل موافقة المدير.</p>
          </section>

          <section className="card">
            <h2>{editingProduct ? 'تعديل المنتج' : 'إضافة منتج جديد'}</h2>

            <form onSubmit={saveProduct}>
              <label>اسم المنتج</label>
              <input name="name" value={productForm.name}
                onChange={changeProduct} required />

              <label>صنف المنتج</label>
              <input name="category" value={productForm.category}
                onChange={changeProduct} />

              <label>السعر بالدينار العراقي</label>
              <input name="price" type="number" min="0" step="1"
                value={productForm.price} onChange={changeProduct} required />

              <label>وصف المنتج</label>
              <textarea name="description" value={productForm.description}
                onChange={changeProduct} />

              <label>صورة المنتج</label>
              <input type="file" accept="image/jpeg,image/png,image/webp"
                onChange={e => setImage(e.target.files?.[0] || null)} />

              {productForm.image_url && !image && (
                <p>توجد صورة محفوظة حالياً.</p>
              )}

              <button className="primary" disabled={saving}>
                {saving ? 'جارٍ الحفظ...' : editingProduct ? 'حفظ التعديل' : 'إضافة المنتج'}
              </button>

              {editingProduct && (
                <button type="button" className="outline"
                  onClick={() => {
                    setEditingProduct(null);
                    setImage(null);
                    setProductForm({
                      name: '',
                      category: '',
                      description: '',
                      price: '',
                      image_url: ''
                    });
                  }}>
                  إلغاء التعديل
                </button>
              )}
            </form>
          </section>

          <section className="card">
            <h2>منتجات متجري ({products.length})</h2>

            {products.length === 0 ? (
              <p>لم تضف منتجات بعد.</p>
            ) : products.map(product => (
              <div key={product.id} className="card">
                {product.image_url && (
                  <img src={product.image_url} alt={product.name}
                    style={{ width: '100%', maxWidth: 180, borderRadius: 8 }} />
                )}

                <h3>{product.name}</h3>
                <p>{Number(product.price).toLocaleString('en-US')} د.ع</p>

                <button className="outline"
                  onClick={() => editProduct(product)}>تعديل</button>

                <button className="outline"
                  onClick={() => deleteProduct(product)}>حذف</button>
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

  // سلة المشتريات
  const [cart, setCart] = useState([]);

  function addToCart(store, product) {
    setCart(current => {
      const existing = current.find(
        item => item.product_id === product.id
      );

      if (existing) {
        return current.map(item =>
          item.product_id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [
        ...current,
        {
          product_id: product.id,
          store_id: store.id,
          store_name: store.name,
          product_name: product.name,
          price: Number(product.price),
          quantity: 1
        }
      ];
    });
  }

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
      }

      setProfileLoading(false);
    }

    loadProfile();
    return () => { active = false; };
  }, [session]);

  useEffect(() => {
    let active = true;

    async function loadPublicStores() {
      const { data, error } = await supabase.from('stores')
        .select('*')
        .eq('is_active', true)
        .eq('is_approved', true)
        .order('created_at', { ascending: false });

      if (!active) return;

      if (error) {
        setMessage(error.message);
      } else {
        setStores(data || []);

        if (data?.length) {
          const ids = data.map(store => store.id);

          const result = await supabase.from('products')
            .select('*')
            .in('store_id', ids)
            .eq('is_active', true);

          if (active && !result.error) {
            setProducts(result.data || []);
          }
        } else {
          setProducts([]);
        }
      }

      setStoresLoading(false);
    }

    if (supabase) loadPublicStores();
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

        setMessage(data.session
          ? 'تم إنشاء الحساب بنجاح.'
          : 'تم إرسال رسالة تأكيد إلى بريدك الإلكتروني. أكّد البريد ثم سجّل الدخول.');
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
    setCart([]);
    setMessage('');
  }

  if (session && profileLoading) {
    return <main className="shell"><div className="card">جارٍ التحقق من الحساب...</div></main>;
  }

  if (session && profile?.role === 'admin') {
    return <AdminPanel onLogout={logout} email={session.user.email} />;
  }

  if (session && profile?.role === 'merchant') {
    return (
      <MerchantPanel
        onLogout={logout}
        email={session.user.email}
        userId={session.user.id}
      />
    );
  }

  const cartCount = cart.reduce(
    (sum, item) => sum + item.quantity, 0
  );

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
          <h2>هلا بيك في دزلي</h2>
          <p>{profile?.full_name || session.user.email}</p>
          <p>{roles.find(r => r[0] === profile?.role)?.[1] || 'زبون'}</p>
        </section>
      )}

      <section className="card">
        <h2>متاجر دزلي</h2>

        {storesLoading ? (
          <p>جارٍ تحميل المتاجر...</p>
        ) : stores.length === 0 ? (
          <p>ستظهر المتاجر هنا عند اعتمادها.</p>
        ) : (
          stores.map(store => (
            <StoreCard
              key={store.id}
              store={store}
              products={products.filter(p => p.store_id === store.id)}
              onAddToCart={addToCart}
              cart={cart}
            />
          ))
        )}
      </section>

      <section className="card">
        <h2>🛒 سلتك ({cartCount})</h2>
        <p className="muted">
          اختر منتجاتك من المتاجر وأضفها إلى سلة المشتريات.
        </p>
        <a href="#shopping-cart" className="primary"
          style={{
            display: 'inline-block',
            textDecoration: 'none',
            padding: '12px 20px'
          }}>
          الانتقال إلى السلة
        </a>
      </section>

      <ShoppingCart
        cart={cart}
        setCart={setCart}
        profile={profile}
      />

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
              {busy ? 'لحظة...' : mode === 'login' ? 'تسجيل الدخول' : 'إنشاء الحساب'}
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
