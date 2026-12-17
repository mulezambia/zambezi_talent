import { useEffect, useState } from 'react'

const API = import.meta.env.VITE_API_URL || 'http://localhost:5220'

const sports = ['Football', 'Netball', 'Basketball', 'Athletics', 'Rugby']
const positions = ['Striker', 'Midfielder', 'Defender', 'Goalkeeper', 'Winger']
const provinces = [
  'Lusaka',
  'Copperbelt',
  'Central',
  'Eastern',
  'Western',
  'Northern',
  'North-Western',
  'Southern',
  'Luapula',
  'Muchinga',
]

export default function TalentProfileForm({
  onSaved,
}: {
  onSaved: (profile: any) => void
}) {
  const [sport, setSport] = useState('')
  const [position, setPosition] = useState('')
  const [province, setProvince] = useState('')
  const [msg, setMsg] = useState('')
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    const loadProfile = async () => {
      setLoading(true)
      setMsg('')

      try {
        const savedUser = JSON.parse(
          localStorage.getItem('zambezi-user') || 'null'
        )

        if (!savedUser?.id) {
          throw new Error('Please log in again to load your profile.')
        }

        const res = await fetch(`${API}/api/Talent`)

        if (!res.ok) {
          throw new Error('Unable to retrieve your saved profile.')
        }

        const talents = await res.json()
        const profile = Array.isArray(talents)
          ? talents.find(
              (t: any) =>
                String(t.id ?? t.Id) === String(savedUser.id)
            )
          : null

        if (!profile) {
          throw new Error('Your Talent profile could not be found.')
        }

        if (cancelled) return

        setSport(profile.sport ?? profile.Sport ?? '')
        setPosition(profile.position ?? profile.Position ?? '')
        setProvince(profile.province ?? profile.Province ?? '')
      } catch (error) {
        if (!cancelled) {
          setMsg(
            `❌ ${
              error instanceof Error
                ? error.message
                : 'Could not load your profile.'
            }`
          )
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadProfile()

    return () => {
      cancelled = true
    }
  }, [])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()

    if (loading || saving) return

    setSaving(true)
    setMsg('')

    const token = localStorage.getItem('zambezi-token') || ''

    try {
      const res = await fetch(`${API}/api/Talent/me`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ sport, position, province }),
      })

      const data = await res.json().catch(() => ({}))

      if (!res.ok) {
        setMsg(`❌ ${data?.message || data?.title || res.statusText || 'Failed'}`)
        return
      }

      setSport(data.sport ?? data.Sport ?? sport)
      setPosition(data.position ?? data.Position ?? position)
      setProvince(data.province ?? data.Province ?? province)

      setMsg(
        `✅ Saved! ${data.fullName ?? data.FullName} — ${
          data.sport ?? data.Sport
        } / ${data.position ?? data.Position} / ${
          data.province ?? data.Province
        }`
      )

      onSaved(data)
    } catch {
      setMsg('❌ Network error — is API running?')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      style={{
        background: '#FFF8E7',
        padding: 16,
        borderRadius: 16,
        marginBottom: 16,
        border: '1px solid #FDE68A',
      }}
    >
      <h3 style={{ margin: '0 0 12px' }}>⚽ Edit My Profile</h3>

      {loading && (
        <p style={{ fontSize: 13 }}>Loading your saved profile...</p>
      )}

      <form
        onSubmit={handleSave}
        style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
      >
        <label>
          Sport
          <select
            value={sport}
            onChange={e => setSport(e.target.value)}
            disabled={loading || saving}
            style={{
              width: '100%',
              padding: 10,
              borderRadius: 10,
              border: '1px solid #FDE68A',
            }}
          >
            <option value="">Select sport</option>
            {!sports.includes(sport) && sport && (
              <option value={sport}>{sport}</option>
            )}
            {sports.map(item => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>
        </label>

        <label>
          Position
          <select
            value={position}
            onChange={e => setPosition(e.target.value)}
            disabled={loading || saving}
            style={{
              width: '100%',
              padding: 10,
              borderRadius: 10,
              border: '1px solid #FDE68A',
            }}
          >
            <option value="">Select position</option>
            {!positions.includes(position) && position && (
              <option value={position}>{position}</option>
            )}
            {positions.map(item => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>
        </label>

        <label>
          Province
          <select
            value={province}
            onChange={e => setProvince(e.target.value)}
            disabled={loading || saving}
            style={{
              width: '100%',
              padding: 10,
              borderRadius: 10,
              border: '1px solid #FDE68A',
            }}
          >
            <option value="">Select province</option>
            {!provinces.includes(province) && province && (
              <option value={province}>{province}</option>
            )}
            {provinces.map(item => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>
        </label>

        <button
          type="submit"
          disabled={saving || loading}
          style={{
            background: '#1a7a2e',
            color: 'white',
            border: 'none',
            padding: 12,
            borderRadius: 10,
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          {loading ? 'Loading Profile...' : saving ? 'Saving...' : 'Save Profile'}
        </button>

        {msg && <p style={{ margin: 0, fontSize: 13 }}>{msg}</p>}
      </form>
    </div>
  )
}
