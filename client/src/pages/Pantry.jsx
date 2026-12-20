import { useState, useMemo } from 'react';
import { Plus, Search, Trash2 } from 'lucide-react';
import { getQuickStaplesForRegion, getFreshnessMeta } from '../utils/helpers';
import { useT } from '../i18n/translations';

function futureIso(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

export default function Pantry({ items, region = 'India', language, onAdd, onUpdate, onDelete }) {
  const t = useT(language);
  const [search, setSearch] = useState('');
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [unit, setUnit] = useState('pcs');
  const [expiryDate, setExpiryDate] = useState(futureIso(5));
  const [submitting, setSubmitting] = useState(false);

  const staples = getQuickStaplesForRegion(region);

  const filtered = useMemo(() => {
    return (items || []).filter((item) =>
      !search ? true : item.name.toLowerCase().includes(search.toLowerCase())
    );
  }, [items, search]);

  async function handleAdd(e) {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    try {
      await onAdd({
        name: name.trim(),
        quantity: Number(quantity) || 1,
        unit,
        category: 'Other',
        expiryDate,
      });
      setName('');
      setQuantity('1');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleQuickStaple(staple) {
    await onAdd({
      name: staple.name,
      quantity: staple.quantity,
      unit: staple.unit,
      category: staple.category,
      expiryDate: futureIso(staple.days),
    });
  }

  function stepAmount(u) {
    if (u === 'g' || u === 'ml') return 50;
    return 1;
  }

  return (
    <div style={{ maxWidth: 940, margin: '0 auto' }}>
      <div className="page-header" style={{ marginBottom: 18 }}>
        <div>
          <h1 className="page-title">{t('navPantry')}</h1>
          <p className="page-subtitle">
            {items.length} items at home · tap a staple below to add it quickly
          </p>
        </div>
      </div>

      {/* Simple Add Row */}
      <div className="card" style={{ marginBottom: 20 }}>
        <form onSubmit={handleAdd} className="simple-pantry-form">
          <input
            className="input"
            placeholder="Type an item (e.g. Onions, Toor Dal, Paneer)..."
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <input
            type="number"
            min="0"
            step="any"
            className="input"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
          />
          <select className="select" value={unit} onChange={(e) => setUnit(e.target.value)}>
            <option value="pcs">pcs</option>
            <option value="g">g</option>
            <option value="ml">ml</option>
            <option value="slices">slices</option>
            <option value="bulb">bulb</option>
          </select>
          <input
            type="date"
            className="input"
            value={expiryDate}
            onChange={(e) => setExpiryDate(e.target.value)}
            title="Optional expiry date"
          />
          <button type="submit" className="btn btn-primary" disabled={submitting} style={{ height: 40 }}>
            <Plus size={16} /> {t('addBtn')}
          </button>
        </form>

        <div style={{ marginTop: 14 }}>
          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: 7, fontWeight: 600 }}>
            {t('quickAdd')} ({region})
          </div>
          <div className="chip-group">
            {staples.map((s) => (
              <button
                key={s.name}
                type="button"
                className="chip quick-add"
                onClick={() => handleQuickStaple(s)}
              >
                + {s.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Simple Search */}
      <div style={{ position: 'relative', maxWidth: 320, marginBottom: 14 }}>
        <Search
          size={15}
          style={{
            position: 'absolute',
            left: 12,
            top: '50%',
            transform: 'translateY(-50%)',
            color: 'var(--text-muted)',
          }}
        />
        <input
          className="input"
          style={{ paddingLeft: 34 }}
          placeholder={t('searchPlaceholder')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Clean Item List */}
      {filtered.length === 0 ? (
        <div className="card empty-state">
          <p>Nothing here yet. Add a few items you have at home above.</p>
        </div>
      ) : (
        <div className="pantry-list">
          {filtered.map((item) => {
            const meta = getFreshnessMeta(item.daysLeft);
            const isExpiring = item.daysLeft <= 3;
            const step = stepAmount(item.unit);
            return (
              <div key={item.id} className={`pantry-item ${isExpiring ? 'expiring' : ''}`}>
                <div className="pantry-top">
                  <div className="pantry-name">{item.name}</div>
                  {meta.label && (
                    <span className={`pill ${meta.tone === 'danger' ? 'pill-danger' : 'pill-warning'}`}>
                      {meta.label}
                    </span>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto' }}>
                  <div className="qty-controls">
                    <button
                      className="qty-btn"
                      onClick={() => onUpdate(item.id, { quantity: Math.max(0, Number(item.quantity) - step) })}
                      aria-label="Decrease"
                    >
                      −
                    </button>
                    <span className="qty-display">
                      {item.quantity} {item.unit}
                    </span>
                    <button
                      className="qty-btn"
                      onClick={() => onUpdate(item.id, { quantity: Number(item.quantity) + step })}
                      aria-label="Increase"
                    >
                      +
                    </button>
                  </div>

                  <button
                    className="btn btn-ghost btn-icon"
                    title="Remove"
                    style={{ color: 'var(--danger)' }}
                    onClick={() => onDelete(item.id)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
