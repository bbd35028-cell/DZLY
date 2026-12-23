import React, { useEffect, useState } from 'react';
import { supabase, supabaseConfigured } from './supabase';

const COMPANY_WHATSAPP = '9647811971380';

const DELIVERY_PRICES = [
  { distance: 'من 0 إلى 3 كم', price: 2000 },
  { distance: 'أكثر من 3 إلى 6 كم', price: 3000 },
  { distance: 'أكثر من 6 إلى 10 كم', price: 4000 },
  { distance: 'أكثر من 10 إلى 15 كم', price: 5000 },
  { distance: 'أكثر من 15 كم', price: 'حسب الاتفاق' }
];

const STORE_CATEGORIES = [
  { name: 'مواد غذائية', icon: '🛒', description: 'الماركت والسوبر ماركت' },
  { name: 'كوزمتك', icon: '💄', description: 'المكياج والعناية' },
  { name: 'صيدليات', icon: '💊', description: 'الصيدليات والأدوية' },
  { name: 'بقالية', icon: '🏪', description: 'البقالات والمحلات' },
  { name: 'ملابس', icon: '👕', description: 'الألبسة والأزياء' },
  { name: 'مطاعم', icon: '🍔', description: 'المطاعم والوجبات' },
  { name: 'حلويات', icon: '🍰', description: 'الحلويات والمعجنات' },
  { name: 'إلكترونيات', icon: '📱', description: 'الموبايلات والأجهزة' }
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
  colors: '',
  sizes: '',
  is_active: true
};

function normalizeCategory(value = '') {
  const text = value.trim().toLowerCase();

  if (
    text.includes('غذائي') ||
    text.includes('غذائ') ||
    text.includes('سوبر ماركت') ||
    text.includes('سوبرماركت') ||
    text.includes('ماركت')
  ) return 'مواد غذائية';

  if (
    text.includes('كوزمت') ||
    text.includes('كوزمات') ||
    text.includes('تجميل') ||
    text.includes('مستحضرات')
  ) return 'كوزمتك';

  if (text.includes('صيدل')) return 'صيدليات';
  if (text.includes('بقال')) return 'بقالية';

  if (
    text.includes('ملابس') ||
    text.includes('ألبسة') ||
    text.includes('البسة')
  ) return 'ملابس';

  if (text.includes('مطعم') || text.includes('مطاعم')) return 'مطاعم';
  if (text.includes('حلويات')) return 'حلويات';
  if (text.includes('إلكترون') || text.includes('الكترون')) return 'إلكترونيات';

  return text;
}

function money(value) {
  return Number(value || 0).toLocaleString('en-US') + ' د.ع';
}

function ProductCard({ product, onAdd }) {
  const [color, setColor] = useState('');
  const [size, setSize] = useState('');
  const [quantity, setQuantity] = useState(1);

  const colors = product.colors || [];
  const sizes = product.sizes || [];

  return (
    <div className="card" style={{ padding: 12 }}>
      {product.image_url && (
        <img
          src={product.image_url}
          alt={product.name}
          style={{
            width: '100%',
            height: 145,
            objectFit: 'cover',
            borderRadius: 9
          }}
        />
      )}

      <h3>{product.name}</h3>

      {product.product_code && (
        <small className="muted">
          كود المنتج: {product.product_code}
        </small>
      )}

      {product.category && <p className="muted">{product.category}</p>}
      {product.description && <p>{product.description}</p>}

      <strong>{money(product.price)}</strong>

      {colors.length > 0 && (
        <>
          <label>اختار اللون</label>
          <select
            value={color}
            onChange={e => setColor(e.target.value)}
            required
          >
            <option value="">اختار اللون</option>
            {colors.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </>
      )}

      {sizes.length > 0 && (
        <>
          <label>اختار القياس</label>
          <select
            value={size}
            onChange={e => setSize(e.target.value)}
            required
          >
            <option value="">اختار القياس</option>
            {sizes.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </>
      )}

      <label>الكمية</label>
      <input
        type="number"
        min="1"
        max="99"
        value={quantity}
        onChange={e =>
          setQuantity(Math.max(1, Math.min(99, Number(e.target.value) || 1)))
        }
      />

      <button
        className="primary"
        disabled={(colors.length > 0 && !color) || (sizes.length > 0 && !size)}
        onClick={() => {
          onAdd({ product, color, size, quantity });
          setQuantity(1);
        }}
      >
        إضافة إلى السلة
      </button>
    </div>
  );
}

function ShoppingCart({ cart, setCart }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [message, setMessage] = useState('');

  // تجميع المنتجات حسب المتجر حتى تُحسب أجرة واحدة لكل متجر.
  const storeMap = new Map();

  cart.forEach(item => {
    const storeId = item.product.store_id || item.storeName;

    if (!storeMap.has(storeId)) {
      storeMap.set(storeId, {
        name: item.storeName || 'متجر دزلي',
        fee: 1000
      });
    }
  });

  const storeList = Array.from(storeMap.values());
  const storeCount = storeList.length;
  const serviceFee = storeCount * 1000;

  const productsTotal = cart.reduce(
    (sum, item) => sum + Number(item.product.price) * item.quantity,
    0
  );

  const totalBeforeDelivery = productsTotal + serviceFee;

  function updateQuantity(index, quantity) {
    setCart(prev =>
      prev.map((item, i) =>
        i === index
          ? { ...item, quantity: Math.max(1, Math.min(99, quantity)) }
          : item
      )
    );
  }

  function sendOrder(e) {
    e.preventDefault();
    setMessage('');

    if (!cart.length) {
      setMessage('السلة فارغة.');
      return;
    }

    const lines = cart.map((item, index) => [
      `${index + 1}) ${item.product.name}`,
      `المتجر: ${item.storeName}`,
      `كود المنتج: ${item.product.product_code || 'غير متوفر'}`,
      `اللون: ${item.color || 'غير محدد'}`,
      `القياس: ${item.size || 'غير محدد'}`,
      `الكمية: ${item.quantity}`,
      `السعر: ${money(item.product.price * item.quantity)}`
    ].join('\n'));

    const storeFeeLines = storeList.map(
      store => `${store.name}: ${money(1000)}`
    );

    const text = [
      'طلب تسوق جديد من DZLY - دزلي 🧡',
      '',
      `اسم الزبون: ${name}`,
      `رقم الهاتف: ${phone}`,
      `عنوان التوصيل: ${address}`,
      '',
      'تفاصيل المنتجات:',
      '',
      ...lines,
      '',
      'أجور خدمة المحلات:',
      ...storeFeeLines,
      '',
      `عدد المحلات: ${storeCount}`,
      `قيمة المنتجات: ${money(productsTotal)}`,
      `مجموع أجور خدمة المحلات: ${money(serviceFee)}`,
      'أجرة التوصيل: تحدد بعد مراجعة العنوان والمسافة',
      `المجموع قبل أجرة التوصيل: ${money(totalBeforeDelivery)}`,
      '',
      `ملاحظات: ${notes || 'لا توجد'}`,
      '',
      'ملاحظة: أجرة خدمة المحلات 1,000 دينار عن كل محل مختلف، مهما كان عدد المنتجات منه.',
      'أجرة التوصيل تُحسب حسب المسافة بعد مراجعة العنوان، والذهاب والإياب يُحسبان على المسافة الكاملة.'
    ].join('\n');

    window.open(
      `https://wa.me/${COMPANY_WHATSAPP}?text=${encodeURIComponent(text)}`,
      '_blank',
      'noopener,noreferrer'
    );
  }

  return (
    <section className="card" id="cart">
      <div className="eyebrow">DZLY SHOPPING</div>
      <h2>سلة التسوق 🛒 ({cart.length})</h2>

      {!cart.length ? (
        <p className="muted">
          السلة فارغة. أضف المنتجات التي تريدها.
        </p>
      ) : (
        <>
          {cart.map((item, index) => (
            <div
              key={`${item.product.id}-${index}`}
              style={{
                padding: '12px 0',
                borderBottom: '1px solid #ddd'
              }}
            >
              <strong>{item.product.name}</strong>
              <p className="muted">المتجر: {item.storeName}</p>

              <p className="muted">
                الكود: {item.product.product_code || 'غير متوفر'} |
                اللون: {item.color || 'غير محدد'} |
                القياس: {item.size || 'غير محدد'}
              </p>

              <p>{money(item.product.price)} × {item.quantity}</p>

              <div style={{
                display: 'flex',
                gap: 8,
                alignItems: 'center',
                flexWrap: 'wrap'
              }}>
                <button
                  type="button"
                  className="outline"
                  onClick={() => updateQuantity(index, item.quantity - 1)}
                >
                  −
                </button>

                <strong>{item.quantity}</strong>

                <button
                  type="button"
                  className="outline"
                  onClick={() => updateQuantity(index, item.quantity + 1)}
                >
                  +
                </button>

                <button
                  type="button"
                  className="outline"
                  onClick={() =>
                    setCart(prev => prev.filter((_, i) => i !== index))
                  }
                >
                  حذف
                </button>
              </div>
            </div>
          ))}

          <div style={{
            marginTop: 16,
            padding: 12,
            border: '1px solid #ddd',
            borderRadius: 10
          }}>
            <h3>تفاصيل أجور خدمة المحلات</h3>

            {storeList.map((store, index) => (
              <p key={index}>
                {store.name}: <strong>{money(store.fee)}</strong>
              </p>
            ))}

            <hr />

            <p>عدد المحلات: <strong>{storeCount}</strong></p>
            <p>قيمة المنتجات: <strong>{money(productsTotal)}</strong></p>
            <p>أجرة خدمة المحلات: <strong>{money(serviceFee)}</strong></p>

            <p className="muted">
              أجرة التوصيل: تحدد بعد مراجعة العنوان والمسافة.
            </p>

            <h3>
              المجموع قبل أجرة التوصيل: {money(totalBeforeDelivery)}
            </h3>

            <small className="muted">
              تُحسب أجرة خدمة قدرها 1,000 دينار عن كل محل مختلف،
              مهما كان عدد المنتجات المضافة من المحل نفسه.
            </small>
          </div>

          <form onSubmit={sendOrder}>
            <label>اسمك</label>
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              required
              placeholder="الاسم الكامل"
            />

            <label>رقم الهاتف</label>
            <input
              type="tel"
              value={phone}
              onChange={e => setPhone(e.target.value)}
              required
              placeholder="07xxxxxxxxx"
            />

            <label>عنوان التوصيل</label>
            <input
              value={address}
              onChange={e => setAddress(e.target.value)}
              required
              placeholder="المنطقة والعنوان"
            />

            <label>ملاحظات إضافية</label>
            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              rows="2"
              placeholder="ملاحظات اختيارية"
            />

            <button className="primary" type="submit">
              إرسال الطلب إلى واتساب دزلي
            </button>
          </form>

          <button
            type="button"
            className="outline"
            style={{ marginTop: 8 }}
            onClick={() => setCart([])}
          >
            إفراغ السلة
          </button>
        </>
      )}

      {message && <div className="message">{message}</div>}

      <small>
        سيفتح واتساب برسالة جاهزة، اضغط إرسال لتأكيد الطلب.
      </small>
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

  function send(e) {
    e.preventDefault();

    const text = [
      'طلب خدمة جديد من DZLY 🧡',
      `نوع الخدمة: ${service}`,
      `الاسم: ${name}`,
      `الهاتف: ${phone}`,
      `التفاصيل: ${details}`,
      `مكان الاستلام: ${pickup || 'غير محدد'}`,
      `الوجهة: ${destination || 'غير محدد'}`,
      `ملاحظات: ${notes || 'لا توجد'}`,
      '',
      'أجرة التوصيل أو المشوار تحدد بعد مراجعة المسافة والوجهة.',
      'الانتظار: أول 10 دقائق مجاناً، وكل 15 دقيقة إضافية 1,000 دينار.',
      'في حالة الذهاب والإياب تُحسب المسافة الكاملة للذهاب والإياب.'
    ].join('\n');

    window.open(
      `https://wa.me/${COMPANY_WHATSAPP}?text=${encodeURIComponent(text)}`,
      '_blank',
      'noopener,noreferrer'
    );
  }

  return (
    <section className="card" id="order">
      <div className="eyebrow">اطلبها من دزلي</div>
      <h2>تحتاج مشوار أو خدمة؟</h2>

      <form onSubmit={send}>
        <label>نوع الخدمة</label>
        <select
          value={service}
          onChange={e => setService(e.target.value)}
        >
          <option>توصيل من محل أو مطعم</option>
          <option>شراء غرض من أي مكان</option>
          <option>تكسي ومشاوير</option>
          <option>مشوار شخصي مع الانتظار</option>
          <option>طلب آخر</option>
        </select>

        <label>اسمك</label>
        <input
          value={name}
          onChange={e => setName(e.target.value)}
          required
        />

        <label>رقم الهاتف</label>
        <input
          type="tel"
          value={phone}
          onChange={e => setPhone(e.target.value)}
          required
        />

        <label>تفاصيل الطلب</label>
        <textarea
          value={details}
          onChange={e => setDetails(e.target.value)}
          required
          rows="3"
        />

        <label>مكان الاستلام</label>
        <input
          value={pickup}
          onChange={e => setPickup(e.target.value)}
        />

        <label>الوجهة</label>
        <input
          value={destination}
          onChange={e => setDestination(e.target.value)}
        />

        <label>ملاحظات</label>
        <textarea
          value={notes}
          onChange={e => setNotes(e.target.value)}
          rows="2"
        />

        <button className="primary">
          إرسال الطلب عبر واتساب
        </button>
      </form>

      <div className="muted" style={{ marginTop: 12 }}>
        <p>أول 10 دقائق انتظار مجاناً.</p>
        <p>كل 15 دقيقة إضافية: 1,000 دينار.</p>
        <p>الذهاب والإياب يُحسب على المسافة الكاملة.</p>
      </div>
    </section>
  );
}

function StoreCard({ store, products, onAdd }) {
  return (
    <article className="card" style={{ overflow: 'hidden' }}>
      {store.image_url && (
        <img
          src={store.image_url}
          alt={store.name}
          style={{
            width: '100%',
            maxHeight: 190,
            objectFit: 'cover',
            borderRadius: 10
          }}
        />
      )}

      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12
      }}>
        {store.logo_url && (
          <img
            src={store.logo_url}
            alt="شعار المتجر"
            style={{
              width: 55,
              height: 55,
              objectFit: 'cover',
              borderRadius: '50%'
            }}
          />
        )}

        <div>
          <h2>{store.name}</h2>
          <div className="eyebrow">{store.category}</div>
        </div>
      </div>

      {store.description && <p>{store.description}</p>}
      {store.address && (
        <p className="muted">العنوان: {store.address}</p>
      )}
      {store.phone && (
        <p className="muted">الهاتف: {store.phone}</p>
      )}

      <h3>منتجات المتجر</h3>

      {products.length === 0 ? (
        <p className="muted">لا توجد منتجات متاحة حالياً.</p>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))',
          gap: 12
        }}>
          {products.map(product => (
            <ProductCard
              key={product.id}
              product={product}
              onAdd={onAdd}
            />
          ))}
        </div>
      )}
    </article>
  );
}

function AdminPanel({ onLogout, email }) {
  const [stores, setStores] = useState([]);
  const [form, setForm] = useState(emptyStore);
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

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

  function change(e) {
    const { name, value, type, checked } = e.target;

    setForm(p => ({
      ...p,
      [name]: type === 'checkbox' ? checked : value
    }));
  }

  function edit(store) {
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
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setMessage('');

    const data = {
      ...form,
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
      setMessage('تم حفظ بيانات المتجر.');
      setForm(emptyStore);
      setEditingId(null);
      await loadStores();
    }

    setSaving(false);
  }

  async function updateStore(store, changes) {
    const { error } = await supabase
      .from('stores')
      .update(changes)
      .eq('id', store.id);

    if (error) setMessage(error.message);
    else {
      setMessage('تم تحديث المتجر.');
      await loadStores();
    }
  }

  async function remove(store) {
    if (!window.confirm(`حذف متجر ${store.name} نهائياً؟`)) return;

    const { error } = await supabase
      .from('stores')
      .delete()
      .eq('id', store.id);

    if (error) setMessage(error.message);
    else await loadStores();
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
          إضافة المتاجر ومراجعتها والتحكم بظهورها.
        </p>
      </section>

      <section className="card">
        <h2>{editingId ? 'تعديل متجر' : 'إضافة متجر جديد'}</h2>

        <form onSubmit={save}>
          <label>اسم المتجر</label>
          <input
            name="name"
            value={form.name}
            onChange={change}
            required
          />

          <label>تصنيف المتجر</label>
          <select
            name="category"
            value={form.category}
            onChange={change}
            required
          >
            <option value="">اختار القسم</option>

            {STORE_CATEGORIES.map(category => (
              <option key={category.name} value={category.name}>
                {category.name}
              </option>
            ))}

            {form.category &&
              !STORE_CATEGORIES.some(c => c.name === form.category) && (
                <option value={form.category}>{form.category}</option>
              )}
          </select>

          <label>الهاتف</label>
          <input
            name="phone"
            value={form.phone}
            onChange={change}
          />

          <label>العنوان</label>
          <input
            name="address"
            value={form.address}
            onChange={change}
          />

          <label>الوصف</label>
          <textarea
            name="description"
            value={form.description}
            onChange={change}
          />

          <label>رابط الشعار</label>
          <input
            name="logo_url"
            type="url"
            value={form.logo_url}
            onChange={change}
          />

          <label>رابط صورة المتجر</label>
          <input
            name="image_url"
            type="url"
            value={form.image_url}
            onChange={change}
          />

          <label>
            <input
              type="checkbox"
              name="is_active"
              checked={form.is_active}
              onChange={change}
            />
            المتجر ظاهر للزبائن
          </label>

          <button className="primary" disabled={saving}>
            {saving
              ? 'جارٍ الحفظ...'
              : editingId
                ? 'حفظ التعديلات'
                : 'إضافة المتجر'}
          </button>

          {editingId && (
            <button
              type="button"
              className="outline"
              onClick={() => {
                setForm(emptyStore);
                setEditingId(null);
              }}
            >
              إلغاء
            </button>
          )}
        </form>
      </section>

      <section className="card">
        <h2>جميع المتاجر ({stores.length})</h2>

        <button className="outline" onClick={loadStores}>
          تحديث القائمة
        </button>

        {loading ? (
          <p>جارٍ التحميل...</p>
        ) : (
          stores.map(store => (
            <div
              key={store.id}
              style={{
                padding: 12,
                borderBottom: '1px solid #ddd'
              }}
            >
              <h3>{store.name}</h3>
              <p>{store.category}</p>
              <p>
                الموافقة: {store.is_approved ? 'معتمد' : 'بانتظار الموافقة'}
              </p>
              <p>
                الظهور: {store.is_active ? 'نشط' : 'متوقف'}
              </p>

              {!store.is_approved && (
                <>
                  <button
                    className="primary"
                    onClick={() =>
                      updateStore(store, {
                        is_approved: true,
                        is_active: true
                      })
                    }
                  >
                    موافقة ونشر
                  </button>

                  <button
                    className="outline"
                    onClick={() =>
                      updateStore(store, {
                        is_approved: false,
                        is_active: false
                      })
                    }
                  >
                    رفض
                  </button>
                </>
              )}

              <button
                className="outline"
                onClick={() => edit(store)}
              >
                تعديل
              </button>

              <button
                className="outline"
                onClick={() =>
                  updateStore(store, {
                    is_active: !store.is_active
                  })
                }
              >
                {store.is_active ? 'إيقاف' : 'تفعيل'}
              </button>

              <button
                className="outline"
                onClick={() => remove(store)}
              >
                حذف
              </button>
            </div>
          ))
        )}
      </section>

      {message && <div className="message">{message}</div>}
    </main>
  );
}

function MerchantPanel({ user, onLogout }) {
  const [store, setStore] = useState(null);
  const [products, setProducts] = useState([]);
  const [storeLoading, setStoreLoading] = useState(true);

  const [storeForm, setStoreForm] = useState({
    name: '',
    category: '',
    phone: '',
    address: '',
    description: ''
  });

  const [productForm, setProductForm] = useState(emptyProduct);
  const [selectedFile, setSelectedFile] = useState(null);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  async function loadProducts(id) {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('store_id', id)
      .order('created_at', { ascending: false });

    if (error) setMessage(error.message);
    else setProducts(data || []);
  }

  async function loadStore() {
    setStoreLoading(true);

    const { data, error } = await supabase
      .from('stores')
      .select('*')
      .eq('owner_id', user.id)
      .limit(1)
      .maybeSingle();

    if (error) {
      setMessage(error.message);
    } else {
      setStore(data);
      if (data) await loadProducts(data.id);
    }

    setStoreLoading(false);
  }

  useEffect(() => {
    loadStore();
  }, [user.id]);

  async function submitStore(e) {
    e.preventDefault();
    setSaving(true);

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
      setMessage(error.message);
    } else {
      setStore(data);
      setMessage('تم تقديم متجرك. يمكنك الآن إضافة منتجاتك، وسيظهر المتجر بعد موافقة المدير.');
    }

    setSaving(false);
  }

  function changeProduct(e) {
    const { name, value, type, checked } = e.target;

    setProductForm(p => ({
      ...p,
      [name]: type === 'checkbox' ? checked : value
    }));
  }

  function resetProduct() {
    setProductForm(emptyProduct);
    setSelectedFile(null);
    setEditing(null);
  }

  function editProduct(product) {
    setProductForm({
      name: product.name || '',
      category: product.category || '',
      description: product.description || '',
      price: String(product.price ?? ''),
      colors: (product.colors || []).join(', '),
      sizes: (product.sizes || []).join(', '),
      is_active: product.is_active
    });

    setSelectedFile(null);
    setEditing(product);
    setMessage('');
  }

  async function saveProduct(e) {
    e.preventDefault();

    if (!store) return;

    if (!editing && !selectedFile) {
      setMessage('اختر صورة للمنتج.');
      return;
    }

    if (selectedFile && !selectedFile.type.startsWith('image/')) {
      setMessage('الملف المختار ليس صورة.');
      return;
    }

    if (selectedFile && selectedFile.size > 5 * 1024 * 1024) {
      setMessage('حجم الصورة يجب ألا يتجاوز 5 ميغابايت.');
      return;
    }

    const price = Number(productForm.price);

    if (!Number.isFinite(price) || price < 0) {
      setMessage('أدخل سعراً صحيحاً.');
      return;
    }

    setSaving(true);
    setMessage('');

    try {
      let imageUrl = editing?.image_url || '';

      if (selectedFile) {
        const safeName = selectedFile.name.replace(
          /[^a-zA-Z0-9._-]/g,
          '_'
        );

        const path = `${store.id}/${Date.now()}-${safeName}`;

        const { error } = await supabase.storage
          .from('products-images')
          .upload(path, selectedFile, {
            cacheControl: '3600',
            upsert: false
          });

        if (error) throw error;

        imageUrl = supabase.storage
          .from('products-images')
          .getPublicUrl(path).data.publicUrl;
      }

      const productData = {
        store_id: store.id,
        name: productForm.name.trim(),
        category: productForm.category.trim(),
        description: productForm.description.trim(),
        price,
        image_url: imageUrl,
        colors: productForm.colors.split(',').map(x => x.trim()).filter(Boolean),
        sizes: productForm.sizes.split(',').map(x => x.trim()).filter(Boolean),
        is_active: productForm.is_active
      };

      const result = editing
        ? await supabase
            .from('products')
            .update(productData)
            .eq('id', editing.id)
            .eq('store_id', store.id)
        : await supabase
            .from('products')
            .insert(productData);

      if (result.error) throw result.error;

      setMessage(editing ? 'تم تعديل المنتج.' : 'تمت إضافة المنتج.');
      resetProduct();
      await loadProducts(store.id);
    } catch (error) {
      setMessage('حدث خطأ: ' + error.message);
    }

    setSaving(false);
  }

  async function deleteProduct(product) {
    if (!window.confirm(`حذف المنتج ${product.name}؟`)) return;

    const { error } = await supabase
      .from('products')
      .delete()
      .eq('id', product.id)
      .eq('store_id', store.id);

    if (error) setMessage(error.message);
    else await loadProducts(store.id);
  }

  async function toggleProduct(product) {
    const { error } = await supabase
      .from('products')
      .update({ is_active: !product.is_active })
      .eq('id', product.id)
      .eq('store_id', store.id);

    if (error) setMessage(error.message);
    else await loadProducts(store.id);
  }

  if (storeLoading) {
    return (
      <main className="shell">
        <div className="card">جارٍ تحميل لوحة صاحب المحل...</div>
      </main>
    );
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
        <div className="eyebrow">لوحة صاحب المحل</div>
        <h1>أهلاً بيك في دزلي 👋</h1>
        <p>{user.email}</p>

        {store && (
          <p>
            حالة المتجر: <strong>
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

          <form onSubmit={submitStore}>
            <label>اسم المتجر</label>
            <input
              value={storeForm.name}
              required
              onChange={e =>
                setStoreForm(p => ({ ...p, name: e.target.value }))
              }
            />

            <label>تصنيف المتجر</label>
            <select
              value={storeForm.category}
              required
              onChange={e =>
                setStoreForm(p => ({ ...p, category: e.target.value }))
              }
            >
              <option value="">اختار القسم</option>
              {STORE_CATEGORIES.map(category => (
                <option key={category.name} value={category.name}>
                  {category.name}
                </option>
              ))}
            </select>

            <label>رقم الهاتف</label>
            <input
              value={storeForm.phone}
              onChange={e =>
                setStoreForm(p => ({ ...p, phone: e.target.value }))
              }
            />

            <label>العنوان</label>
            <input
              value={storeForm.address}
              onChange={e =>
                setStoreForm(p => ({ ...p, address: e.target.value }))
              }
            />

            <label>وصف المتجر</label>
            <textarea
              value={storeForm.description}
              onChange={e =>
                setStoreForm(p => ({ ...p, description: e.target.value }))
              }
            />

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
              <p>متجرك غير ظاهر للزبائن حالياً، لكن يمكنك إضافة منتجاتك وإدارتها من هنا.</p>
            </section>
          )}

          <section className="card">
            <h2>{editing ? 'تعديل المنتج' : 'إضافة منتج جديد'}</h2>

            <form onSubmit={saveProduct}>
              <label>اسم المنتج</label>
              <input
                name="name"
                value={productForm.name}
                onChange={changeProduct}
                required
              />

              <label>صنف المنتج</label>
              <input
                name="category"
                value={productForm.category}
                onChange={changeProduct}
              />

              <label>السعر بالدينار العراقي</label>
              <input
                name="price"
                type="number"
                min="0"
                step="1"
                value={productForm.price}
                onChange={changeProduct}
                required
              />

              <label>الألوان (افصل بينها بفاصلة)</label>
              <input
                name="colors"
                value={productForm.colors}
                onChange={changeProduct}
                placeholder="أسود، أبيض، أزرق"
              />

              <label>القياسات (افصل بينها بفاصلة)</label>
              <input
                name="sizes"
                value={productForm.sizes}
                onChange={changeProduct}
                placeholder="S, M, L, XL"
              />

              <label>وصف المنتج</label>
              <textarea
                name="description"
                value={productForm.description}
                onChange={changeProduct}
              />

              <label>صورة المنتج (حد أقصى 5 ميغابايت)</label>
              <input
                type="file"
                accept="image/*"
                onChange={e =>
                  setSelectedFile(e.target.files?.[0] || null)
                }
                required={!editing}
              />

              <label>
                <input
                  type="checkbox"
                  name="is_active"
                  checked={productForm.is_active}
                  onChange={changeProduct}
                />
                المنتج متاح للزبائن
              </label>

              <button className="primary" disabled={saving}>
                {saving
                  ? 'جارٍ الحفظ...'
                  : editing
                    ? 'حفظ التعديلات'
                    : 'إضافة المنتج'}
              </button>

              {editing && (
                <button
                  type="button"
                  className="outline"
                  onClick={resetProduct}
                >
                  إلغاء التعديل
                </button>
              )}
            </form>
          </section>

          <section className="card">
            <h2>منتجات متجري ({products.length})</h2>

            <button
              className="outline"
              onClick={() => loadProducts(store.id)}
            >
              تحديث المنتجات
            </button>

            {products.map(product => (
              <div
                key={product.id}
                style={{
                  display: 'flex',
                  gap: 12,
                  alignItems: 'center',
                  padding: '12px 0',
                  borderBottom: '1px solid #ddd'
                }}
              >
                {product.image_url && (
                  <img
                    src={product.image_url}
                    alt={product.name}
                    style={{
                      width: 85,
                      height: 85,
                      objectFit: 'cover',
                      borderRadius: 8
                    }}
                  />
                )}

                <div style={{ flex: 1 }}>
                  <strong>{product.name}</strong>
                  <p>{money(product.price)}</p>
                  <small>
                    الكود: {product.product_code || 'غير متوفر'}
                  </small>
                  <p className="muted">
                    الألوان: {(product.colors || []).join('، ') || 'غير محدد'}
                  </p>
                  <p className="muted">
                    القياسات: {(product.sizes || []).join('، ') || 'غير محدد'}
                  </p>

                  <button
                    className="outline"
                    onClick={() => editProduct(product)}
                  >
                    تعديل
                  </button>

                  <button
                    className="outline"
                    onClick={() => toggleProduct(product)}
                  >
                    {product.is_active ? 'إيقاف' : 'تفعيل'}
                  </button>

                  <button
                    className="outline"
                    onClick={() => deleteProduct(product)}
                  >
                    حذف
                  </button>
                </div>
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
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);

  const [stores, setStores] = useState([]);
  const [products, setProducts] = useState([]);
  const [storesLoading, setStoresLoading] = useState(true);

  const [cart, setCart] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');

  const [showLogin, setShowLogin] = useState(false);
  const [mode, setMode] = useState('login');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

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

    const { data } = supabase.auth.onAuthStateChange(
      (_event, current) => {
        setSession(current);
      }
    );

    return () => data.subscription.unsubscribe();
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
        setMessage('تعذر تحميل الحساب: ' + error.message);
      }

      setProfile(data || null);
      setProfileLoading(false);
    }

    loadProfile();

    return () => {
      active = false;
    };
  }, [session]);

  useEffect(() => {
    let active = true;

    async function loadPublicData() {
      const { data: storeData, error } = await supabase
        .from('stores')
        .select('*')
        .eq('is_active', true)
        .eq('is_approved', true)
        .order('created_at', { ascending: false });

      if (!active) return;

      if (error) {
        setMessage('تعذر تحميل المتاجر: ' + error.message);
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

    return () => {
      active = false;
    };
  }, []);

  function addToCart(item) {
    setCart(prev => [
      ...prev,
      {
        ...item,
        storeName:
          stores.find(s => s.id === item.product.store_id)?.name ||
          'متجر دزلي'
      }
    ]);

    setMessage('تمت إضافة المنتج إلى السلة 🛒');
    setTimeout(() => setMessage(''), 2500);
  }

  async function submitAuth(e) {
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
              role: 'merchant'
            }
          }
        });

        if (error) throw error;

        setMessage(
          data.session
            ? 'تم إنشاء الحساب.'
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
      setMessage(error.message || 'حدث خطأ.');
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      setMessage(error.message);
    } else {
      setSession(null);
      setProfile(null);
      setShowLogin(false);
    }
  }

  if (session && profileLoading) {
    return (
      <main className="shell">
        <div className="card">جارٍ التحقق من الحساب...</div>
      </main>
    );
  }

  if (session && profile?.role === 'admin') {
    return (
      <AdminPanel
        onLogout={logout}
        email={session.user.email}
      />
    );
  }

  if (session && profile?.role === 'merchant') {
    return (
      <MerchantPanel
        user={session.user}
        onLogout={logout}
      />
    );
  }

  const selectedStores = stores.filter(
    store => normalizeCategory(store.category) === selectedCategory
  );

  return (
    <main className="shell">
      <header>
        <div className="logo">DZLY<span>دزلي</span></div>
        <div className="tag">توصيلك ومشاويرك… علينا</div>
      </header>

      <section className="hero">
        <div className="eyebrow">خدماتك اليومية بمكان واحد</div>
        <h1>
          ناخذك لمشاويرك
          <br />
          <em>ونوصل طلباتك</em>
        </h1>
        <p>خدمة دزلي في كركوك — توصيل، تسوق، ومشاوير.</p>
      </section>

      <section className="card" id="stores">
        <h2>متاجر دزلي 🛍️</h2>

        {!selectedCategory ? (
          <>
            <p className="muted">
              اختار القسم حتى تشوف المحلات المتوفرة.
            </p>

            {storesLoading ? (
              <p>جارٍ تحميل الأقسام...</p>
            ) : (
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                gap: 12
              }}>
                {STORE_CATEGORIES.map(category => {
                  const count = stores.filter(
                    store =>
                      normalizeCategory(store.category) === category.name
                  ).length;

                  return (
                    <button
                      key={category.name}
                      type="button"
                      className="card"
                      onClick={() => setSelectedCategory(category.name)}
                      style={{
                        cursor: 'pointer',
                        textAlign: 'center',
                        minHeight: 125,
                        margin: 0
                      }}
                    >
                      <div style={{ fontSize: 32 }}>
                        {category.icon}
                      </div>

                      <h3>{category.name}</h3>

                      <small className="muted">
                        {category.description}
                      </small>

                      <p className="muted">
                        {count} متجر
                      </p>
                    </button>
                  );
                })}

                <button
                  type="button"
                  className="card"
                  onClick={() => setSelectedCategory('خدمة خاصة')}
                  style={{
                    cursor: 'pointer',
                    textAlign: 'center',
                    minHeight: 125,
                    margin: 0,
                    gridColumn: '1 / -1'
                  }}
                >
                  <div style={{ fontSize: 32 }}>🚗</div>
                  <h3>خدمة خاصة</h3>
                  <small className="muted">
                    توصيل ومشاوير وطلبات خاصة
                  </small>
                </button>
              </div>
            )}
          </>
        ) : (
          <>
            <button
              type="button"
              className="outline"
              onClick={() => setSelectedCategory('')}
            >
              ← كل الأقسام
            </button>

            {selectedCategory === 'خدمة خاصة' ? (
              <OrderForm />
            ) : (
              <>
                <h2 style={{ marginTop: 18 }}>
                  {selectedCategory}
                </h2>

                {storesLoading ? (
                  <p>جارٍ تحميل المتاجر...</p>
                ) : selectedStores.length === 0 ? (
                  <p className="muted">
                    لا توجد متاجر في هذا القسم حالياً.
                  </p>
                ) : (
                  selectedStores.map(store => (
                    <StoreCard
                      key={store.id}
                      store={store}
                      products={products.filter(
                        p => p.store_id === store.id
                      )}
                      onAdd={addToCart}
                    />
                  ))
                )}
              </>
            )}
          </>
        )}
      </section>

      <section className="card" style={{ textAlign: 'center' }}>
        <a
          href="#cart"
          className="primary"
          style={{
            display: 'inline-block',
            textDecoration: 'none'
          }}
        >
          🛒 مراجعة السلة ({cart.length})
        </a>
      </section>

      <ShoppingCart cart={cart} setCart={setCart} />

      <section className="card">
        <button
          className="outline"
          onClick={() => setShowLogin(v => !v)}
        >
          {showLogin
            ? 'إغلاق الدخول'
            : 'دخول الإدارة وأصحاب المحلات'}
        </button>

        {showLogin && (
          <div className="auth">
            <div className="tabs">
              <button
                className={mode === 'login' ? 'active' : ''}
                onClick={() => {
                  setMode('login');
                  setMessage('');
                }}
              >
                دخول
              </button>

              <button
                className={mode === 'signup' ? 'active' : ''}
                onClick={() => {
                  setMode('signup');
                  setMessage('');
                }}
              >
                حساب صاحب محل جديد
              </button>
            </div>

            <h2>
              {mode === 'login'
                ? 'تسجيل الدخول'
                : 'إنشاء حساب صاحب محل'}
            </h2>

            <form onSubmit={submitAuth}>
              {mode === 'signup' && (
                <>
                  <label>الاسم الكامل</label>
                  <input
                    value={fullName}
                    onChange={e => setFullName(e.target.value)}
                    required
                  />

                  <label>رقم الهاتف</label>
                  <input
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    required
                  />
                </>
              )}

              <label>البريد الإلكتروني</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
              />

              <label>كلمة المرور</label>
              <input
                type="password"
                minLength="8"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
              />

              <button className="primary" disabled={busy}>
                {busy
                  ? 'لحظة...'
                  : mode === 'login'
                    ? 'دخول'
                    : 'إنشاء حساب صاحب محل'}
              </button>
            </form>

            {message && <div className="message">{message}</div>}
          </div>
        )}
      </section>

      {message && <div className="message">{message}</div>}

      <footer>© DZLY — دزلي | كركوك</footer>
    </main>
  );
}
