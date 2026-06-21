import { useState, useEffect } from 'react'

const GOAL_NAMES = ['Weight Loss', 'Maintenance', 'Muscle Gain']
const GOAL_ICONS = { 'Weight Loss': '🔥', 'Maintenance': '⚖️', 'Muscle Gain': '💪' }

function ProgressBar({ value, max, color, height = 14 }) {
  const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0
  return (
    <div style={{
      background: 'rgba(15,23,42,0.8)',
      borderRadius: 999,
      height,
      overflow: 'hidden',
      border: '1px solid rgba(255,255,255,0.05)',
    }}>
      <div style={{
        height: '100%',
        width: `${pct}%`,
        background: color,
        borderRadius: 999,
        transition: 'width 0.5s cubic-bezier(0.4,0,0.2,1)',
        boxShadow: `0 0 8px ${color}55`,
      }} />
    </div>
  )
}

function MacroCard({ label, value, target, color, icon }) {
  const pct = target > 0 ? Math.min(Math.round((value / target) * 100), 100) : 0
  return (
    <div style={{
      background: 'rgba(15,23,42,0.6)',
      borderRadius: 12,
      padding: '14px 16px',
      border: `1px solid ${color}33`,
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10, alignItems: 'center' }}>
        <span style={{ fontSize: '0.85rem', color: '#94a3b8', fontWeight: 600 }}>{icon} {label}</span>
        <span style={{ fontSize: '0.8rem', color, fontWeight: 700 }}>
          {Math.round(value * 10) / 10}g <span style={{ color: '#475569' }}>/ {target}g</span>
        </span>
      </div>
      <ProgressBar value={value} max={target} color={color} height={8} />
      <div style={{ textAlign: 'right', fontSize: '0.72rem', color: '#475569', marginTop: 5 }}>{pct}%</div>
    </div>
  )
}

export default function App() {
  const [goal, setGoal]           = useState('Maintenance')
  const [goals, setGoals]         = useState({})
  const [foods, setFoods]         = useState([])
  const [meals, setMeals]         = useState([])
  const [foodName, setFoodName]   = useState('')
  const [weight, setWeight]       = useState('')
  const [showModal, setShowModal] = useState(false)
  const [error, setError]         = useState('')
  const [loading, setLoading]     = useState(false)
  const [scanning, setScanning]   = useState(false)

  useEffect(() => {
    fetch('/api/goals').then(r => r.json()).then(setGoals).catch(() => {})
    fetch('/api/foods').then(r => r.json()).then(setFoods).catch(() => {})
  }, [])

  const targets = goals[goal] || { calories: 2000, protein: 100, carbs: 250, fat: 67 }

  const totals = meals.reduce(
    (acc, m) => ({
      calories: acc.calories + m.calories,
      protein:  acc.protein  + m.protein,
      carbs:    acc.carbs    + m.carbs,
      fat:      acc.fat      + m.fat,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  )

  const exceeded = totals.calories > targets.calories
  const calPct   = targets.calories > 0
    ? Math.min((totals.calories / targets.calories) * 100, 100)
    : 0

  const handleLog = async () => {
    if (!foodName.trim()) { setError('Enter a food name.'); return }
    if (!weight || parseFloat(weight) <= 0) { setError('Enter a valid weight in grams.'); return }

    setLoading(true)
    setError('')
    try {
      const res  = await fetch('/api/calculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ food: foodName.trim(), weight: parseFloat(weight) }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error); setLoading(false); return }

      const newMeal  = { id: Date.now(), name: foodName.trim(), weight: parseFloat(weight), ...data }
      const newMeals = [...meals, newMeal]
      setMeals(newMeals)

      const newCals = newMeals.reduce((s, m) => s + m.calories, 0)
      if (newCals > targets.calories) setShowModal(true)

      setFoodName('')
      setWeight('')
    } catch {
      setError('Cannot reach server. Make sure the backend is running on port 5000.')
    }
    setLoading(false)
  }

  const handleScan = async () => {
    setScanning(true)
    setError('')
    try {
      const res  = await fetch('/api/mock-scan')
      const data = await res.json()
      setFoodName(data.food)
      setWeight(String(data.weight))
    } catch {
      setError('Image scan failed.')
    }
    setScanning(false)
  }

  const handleDelete = (id) => {
    setMeals(prev => prev.filter(m => m.id !== id))
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleLog()
  }

  const calColor = exceeded
    ? 'linear-gradient(90deg,#ef4444,#b91c1c)'
    : calPct > 80
    ? 'linear-gradient(90deg,#f59e0b,#d97706)'
    : 'linear-gradient(90deg,#22c55e,#16a34a)'

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg,#0f172a 0%,#1a1f35 100%)',
      color: '#f1f5f9',
      fontFamily: "'Segoe UI', system-ui, -apple-system, sans-serif",
      padding: '24px 16px 48px',
    }}>
      <div style={{ maxWidth: 920, margin: '0 auto' }}>

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: 36 }}>
          <div style={{ fontSize: '2.8rem', marginBottom: 8 }}>🥗</div>
          <h1 style={{
            fontSize: 'clamp(1.8rem, 4vw, 2.6rem)',
            fontWeight: 800,
            background: 'linear-gradient(135deg,#3b82f6,#22c55e)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            margin: 0,
          }}>
            Calorie Tracker
          </h1>
          <p style={{ color: '#64748b', marginTop: 6, fontSize: '0.95rem' }}>
            Daily Food Journal &amp; Macro Dashboard
          </p>
        </div>

        {/* Fitness Goal Toggle */}
        <Card style={{ marginBottom: 20 }}>
          <SectionLabel>Fitness Goal</SectionLabel>
          <div style={{ display: 'flex', gap: 10 }}>
            {GOAL_NAMES.map(g => (
              <button
                key={g}
                onClick={() => setGoal(g)}
                style={{
                  flex: 1,
                  padding: '12px 8px',
                  borderRadius: 12,
                  border: goal === g ? '2px solid #3b82f6' : '1px solid #334155',
                  background: goal === g ? 'rgba(59,130,246,0.15)' : 'transparent',
                  color: goal === g ? '#60a5fa' : '#94a3b8',
                  cursor: 'pointer',
                  fontWeight: goal === g ? 700 : 500,
                  fontSize: '0.88rem',
                  transition: 'all 0.2s',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <span style={{ fontSize: '1.3rem' }}>{GOAL_ICONS[g]}</span>
                {g}
                {goals[g] && (
                  <span style={{ fontSize: '0.72rem', color: '#475569', fontWeight: 400 }}>
                    {goals[g].calories} kcal
                  </span>
                )}
              </button>
            ))}
          </div>
        </Card>

        {/* Calorie Progress Dashboard */}
        <Card style={{ marginBottom: 20 }}>
          <SectionLabel>Daily Calorie Budget</SectionLabel>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <div>
              <span style={{ fontSize: '2rem', fontWeight: 800, color: exceeded ? '#ef4444' : '#f1f5f9' }}>
                {Math.round(totals.calories)}
              </span>
              <span style={{ color: '#475569', fontSize: '1rem' }}> / {targets.calories} kcal</span>
            </div>
            <div style={{
              padding: '6px 14px',
              borderRadius: 999,
              background: exceeded ? 'rgba(239,68,68,0.15)' : 'rgba(34,197,94,0.1)',
              color: exceeded ? '#ef4444' : '#22c55e',
              fontSize: '0.82rem',
              fontWeight: 700,
              border: `1px solid ${exceeded ? '#ef444455' : '#22c55e44'}`,
            }}>
              {exceeded
                ? `⚠ +${Math.round(totals.calories - targets.calories)} kcal over`
                : `${Math.round(targets.calories - totals.calories)} kcal left`}
            </div>
          </div>

          <ProgressBar value={totals.calories} max={targets.calories} color={calColor} height={18} />

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12, marginTop: 20 }}>
            <MacroCard label="Protein" value={totals.protein} target={targets.protein} color="#3b82f6" icon="🥩" />
            <MacroCard label="Carbs"   value={totals.carbs}   target={targets.carbs}   color="#f59e0b" icon="🍞" />
            <MacroCard label="Fat"     value={totals.fat}     target={targets.fat}     color="#a855f7" icon="🥑" />
          </div>
        </Card>

        {/* Food Logger */}
        <Card style={{ marginBottom: 20 }}>
          <SectionLabel>Log Food</SectionLabel>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <input
              list="food-suggestions"
              placeholder="Food name (e.g. chicken breast)"
              value={foodName}
              onChange={e => { setFoodName(e.target.value); setError('') }}
              onKeyDown={handleKeyDown}
              style={inputStyle}
            />
            <datalist id="food-suggestions">
              {foods.map(f => <option key={f} value={f} />)}
            </datalist>
            <input
              type="number"
              placeholder="Weight (g)"
              value={weight}
              min="1"
              onChange={e => { setWeight(e.target.value); setError('') }}
              onKeyDown={handleKeyDown}
              style={{ ...inputStyle, width: 130, flex: 'none' }}
            />
            <button onClick={handleLog} disabled={loading} style={primaryBtnStyle}>
              {loading ? '⏳ Adding…' : '+ Add Food'}
            </button>
            <button onClick={handleScan} disabled={scanning} style={scanBtnStyle}>
              {scanning ? '⏳ Scanning…' : '📷 Image Scan'}
            </button>
          </div>
          {error && (
            <div style={{
              marginTop: 12,
              padding: '10px 16px',
              background: 'rgba(239,68,68,0.08)',
              border: '1px solid rgba(239,68,68,0.3)',
              borderRadius: 10,
              color: '#f87171',
              fontSize: '0.88rem',
            }}>
              ⚠ {error}
            </div>
          )}
        </Card>

        {/* Meal History */}
        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <SectionLabel style={{ margin: 0 }}>Today's Meals</SectionLabel>
            {meals.length > 0 && (
              <span style={{ fontSize: '0.8rem', color: '#475569' }}>{meals.length} item{meals.length > 1 ? 's' : ''}</span>
            )}
          </div>

          {meals.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: '#334155' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: 12 }}>🍽️</div>
              <p style={{ fontSize: '0.9rem' }}>No meals logged yet.</p>
              <p style={{ fontSize: '0.82rem', marginTop: 4 }}>Start tracking your nutrition above!</p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #1e293b' }}>
                    {['Food', 'Weight', 'Calories', 'Protein', 'Carbs', 'Fat', ''].map(h => (
                      <th key={h} style={{
                        padding: '8px 12px',
                        textAlign: h === '' ? 'center' : 'left',
                        color: '#475569',
                        fontWeight: 600,
                        fontSize: '0.75rem',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        background: 'rgba(15,23,42,0.5)',
                      }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {meals.map((m, i) => (
                    <tr key={m.id} style={{
                      borderBottom: '1px solid #1e293b',
                      background: i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.01)',
                    }}>
                      <td style={{ padding: '12px 12px', fontWeight: 600, textTransform: 'capitalize' }}>{m.name}</td>
                      <td style={{ padding: '12px 12px', color: '#94a3b8' }}>{m.weight}g</td>
                      <td style={{ padding: '12px 12px', color: '#fbbf24', fontWeight: 600 }}>{Math.round(m.calories)} kcal</td>
                      <td style={{ padding: '12px 12px', color: '#60a5fa' }}>{m.protein}g</td>
                      <td style={{ padding: '12px 12px', color: '#f59e0b' }}>{m.carbs}g</td>
                      <td style={{ padding: '12px 12px', color: '#c084fc' }}>{m.fat}g</td>
                      <td style={{ padding: '12px 12px', textAlign: 'center' }}>
                        <button
                          onClick={() => handleDelete(m.id)}
                          title="Remove"
                          style={{
                            background: 'transparent',
                            border: '1px solid #334155',
                            borderRadius: 8,
                            color: '#64748b',
                            cursor: 'pointer',
                            padding: '4px 8px',
                            fontSize: '0.9rem',
                            transition: 'all 0.15s',
                          }}
                          onMouseOver={e => {
                            e.currentTarget.style.background = 'rgba(239,68,68,0.1)'
                            e.currentTarget.style.borderColor = '#ef4444'
                            e.currentTarget.style.color = '#ef4444'
                          }}
                          onMouseOut={e => {
                            e.currentTarget.style.background = 'transparent'
                            e.currentTarget.style.borderColor = '#334155'
                            e.currentTarget.style.color = '#64748b'
                          }}
                        >
                          🗑
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr style={{ borderTop: '2px solid #334155', background: 'rgba(59,130,246,0.06)' }}>
                    <td style={{ padding: '12px 12px', fontWeight: 700, color: '#94a3b8' }}>Total</td>
                    <td style={{ padding: '12px 12px', color: '#475569' }}>—</td>
                    <td style={{ padding: '12px 12px', color: exceeded ? '#ef4444' : '#fbbf24', fontWeight: 700 }}>
                      {Math.round(totals.calories)} kcal
                    </td>
                    <td style={{ padding: '12px 12px', color: '#60a5fa', fontWeight: 700 }}>
                      {Math.round(totals.protein * 10) / 10}g
                    </td>
                    <td style={{ padding: '12px 12px', color: '#f59e0b', fontWeight: 700 }}>
                      {Math.round(totals.carbs * 10) / 10}g
                    </td>
                    <td style={{ padding: '12px 12px', color: '#c084fc', fontWeight: 700 }}>
                      {Math.round(totals.fat * 10) / 10}g
                    </td>
                    <td />
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </Card>
      </div>

      {/* Warning Modal */}
      {showModal && (
        <div
          onClick={() => setShowModal(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.75)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            backdropFilter: 'blur(4px)',
            animation: 'fadeIn 0.2s ease',
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              background: 'linear-gradient(135deg,#1e293b,#1a1035)',
              border: '1px solid rgba(239,68,68,0.5)',
              borderRadius: 24,
              padding: '40px 36px',
              maxWidth: 420,
              width: '90%',
              textAlign: 'center',
              boxShadow: '0 0 40px rgba(239,68,68,0.2)',
              animation: 'slideUp 0.3s cubic-bezier(0.34,1.56,0.64,1)',
            }}
          >
            <div style={{ fontSize: '3.5rem', marginBottom: 12 }}>⚠️</div>
            <h2 style={{
              fontSize: '1.6rem',
              fontWeight: 800,
              color: '#ef4444',
              marginBottom: 12,
            }}>
              Daily Budget Exceeded!
            </h2>
            <p style={{ color: '#94a3b8', lineHeight: 1.7, marginBottom: 6 }}>
              You've surpassed your <strong style={{ color: '#f1f5f9' }}>{goal}</strong> calorie
              target of <strong style={{ color: '#f1f5f9' }}>{targets.calories} kcal</strong>.
            </p>
            <p style={{ color: '#94a3b8', marginBottom: 24 }}>
              Current intake:{' '}
              <strong style={{ color: '#ef4444', fontSize: '1.1rem' }}>
                {Math.round(totals.calories)} kcal
              </strong>
            </p>
            <div style={{
              background: 'rgba(239,68,68,0.08)',
              border: '1px solid rgba(239,68,68,0.2)',
              borderRadius: 12,
              padding: '12px 16px',
              marginBottom: 24,
              fontSize: '0.85rem',
              color: '#fca5a5',
            }}>
              Over by <strong>{Math.round(totals.calories - targets.calories)} kcal</strong>
              {' '}— consider adjusting your next meal.
            </div>
            <button
              onClick={() => setShowModal(false)}
              style={{
                ...primaryBtnStyle,
                width: '100%',
                background: 'linear-gradient(135deg,#ef4444,#b91c1c)',
                justifyContent: 'center',
                fontSize: '1rem',
              }}
            >
              Got it, I'll be careful
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

// --- Reusable layout helpers ---

function Card({ children, style = {} }) {
  return (
    <div style={{
      background: 'rgba(30,41,59,0.7)',
      border: '1px solid #1e293b',
      borderRadius: 20,
      padding: 24,
      backdropFilter: 'blur(8px)',
      ...style,
    }}>
      {children}
    </div>
  )
}

function SectionLabel({ children, style = {} }) {
  return (
    <p style={{
      fontSize: '0.75rem',
      fontWeight: 700,
      textTransform: 'uppercase',
      letterSpacing: '0.1em',
      color: '#475569',
      marginBottom: 14,
      ...style,
    }}>
      {children}
    </p>
  )
}

const inputStyle = {
  flex: 1,
  minWidth: 180,
  background: 'rgba(15,23,42,0.8)',
  border: '1px solid #334155',
  borderRadius: 12,
  padding: '12px 16px',
  color: '#f1f5f9',
  fontSize: '0.92rem',
  outline: 'none',
  transition: 'border 0.2s',
}

const primaryBtnStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: 6,
  background: 'linear-gradient(135deg,#3b82f6,#2563eb)',
  color: '#fff',
  border: 'none',
  borderRadius: 12,
  padding: '12px 22px',
  fontSize: '0.92rem',
  fontWeight: 700,
  cursor: 'pointer',
  whiteSpace: 'nowrap',
  transition: 'opacity 0.2s',
}

const scanBtnStyle = {
  background: 'transparent',
  color: '#94a3b8',
  border: '1px dashed #334155',
  borderRadius: 12,
  padding: '12px 18px',
  cursor: 'pointer',
  fontSize: '0.88rem',
  whiteSpace: 'nowrap',
  transition: 'all 0.2s',
}
