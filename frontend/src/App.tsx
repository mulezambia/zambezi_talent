import TalentProfileForm from './TalentProfileForm';
import ScoutTrialDashboard from './ScoutTrialDashboard';
import { useState, useEffect } from 'react'
import './App.css'

type User = { id: string, fullName: string, email: string, role: string, position?: string, age?: number, location?: string, province?: string, isVerified?: boolean }
type Talent = { id: string, fullName: string, position: string, age: number, location: string, email?: string, province?: string, isVerified?: boolean }
type ContactRequest = { id: number, talentId?: number, scoutEmail: string, scoutName: string, scoutPhone?: string, talentEmail?: string, talentName: string, status: string, message: string, createdAt: string, scoutIsVerified?: boolean }
type TrialInvite = { id: number, talentId?: number, scoutEmail: string, scoutName: string, talentEmail?: string, talentName: string, trialDate: string, trialTime: string, location: string, message: string, status: string, createdAt: string, scoutIsVerified?: boolean };
type VideoClip = { id: number, secureUrl: string, format: string, durationSeconds: number, createdAt: string };
const API = import.meta.env.VITE_API_URL || 'http://localhost:5220'
const normalizeUser = (raw: any): User => ({ id: String(raw?.id ?? raw?.Id ?? ''), fullName: raw?.fullName ?? raw?.FullName ?? '', email: raw?.email ?? raw?.Email ?? '', role: raw?.role ?? raw?.Role ?? '', position: raw?.position ?? raw?.Position ?? '', age: raw?.age ?? raw?.Age ?? 0, location: raw?.location ?? raw?.Location ?? raw?.province ?? raw?.Province ?? 'Zambia', province: raw?.province ?? raw?.Province ?? raw?.location ?? raw?.Location ?? '', isVerified: raw?.isVerified ?? raw?.IsVerified ?? false })

const normalizeTalent = (raw: any): Talent => ({
  id: String(raw?.id ?? raw?.Id ?? ''),
  fullName: raw?.fullName ?? raw?.FullName ?? '',
  position: raw?.position ?? raw?.Position ?? '',
  age: raw?.age ?? raw?.Age ?? 0,
  location: raw?.location ?? raw?.Location ?? raw?.province ?? raw?.Province ?? 'Zambia',
  province: raw?.province ?? raw?.Province ?? raw?.location ?? raw?.Location ?? '',
  isVerified: raw?.isVerified ?? raw?.IsVerified ?? false
})
const normalizeRequest = (r: any): ContactRequest => { const rawStatus = r?.status ?? r?.Status ?? 'Pending'; const status = rawStatus.charAt(0).toUpperCase() + rawStatus.slice(1).toLowerCase(); return { id: r?.id ?? r?.Id ?? 0, talentId: r?.talentId ?? r?.TalentId, scoutEmail: r?.scoutEmail ?? r?.ScoutEmail ?? '', scoutName: r?.scoutName ?? r?.ScoutName ?? '', scoutPhone: r?.scoutPhone ?? r?.ScoutPhone ?? '', talentEmail: r?.talentEmail ?? r?.TalentEmail ?? undefined, talentName: r?.talentName ?? r?.TalentName ?? '', status, message: r?.message ?? r?.Message ?? '', createdAt: r?.createdAt ?? r?.CreatedAt ?? '', scoutIsVerified: r?.scoutIsVerified ?? r?.ScoutIsVerified ?? false } };
const normalizeTrial = (t: any): TrialInvite => { const s = (t?.status ?? t?.Status ?? 'Pending'); return { id: t?.id ?? t?.Id ?? 0, talentId: t?.talentId ?? t?.TalentId, scoutEmail: t?.scoutEmail ?? t?.ScoutEmail ?? '', scoutName: t?.scoutName ?? t?.ScoutName ?? '', talentEmail: t?.talentEmail ?? t?.TalentEmail ?? undefined, talentName: t?.talentName ?? t?.TalentName ?? '', trialDate: t?.trialDate ?? t?.TrialDate ?? '', trialTime: t?.trialTime ?? t?.TrialTime ?? '', location: t?.location ?? t?.Location ?? '', message: t?.message ?? t?.Message ?? '', status: s.charAt(0).toUpperCase() + s.slice(1).toLowerCase(), createdAt: t?.createdAt ?? t?.CreatedAt ?? '', scoutIsVerified: t?.scoutIsVerified ?? t?.ScoutIsVerified ?? false } };
const normalizeVideoClip = (v: any): VideoClip => ({ id: Number(v?.id ?? v?.Id ?? 0), secureUrl: v?.secureUrl ?? v?.SecureUrl ?? '', format: v?.format ?? v?.Format ?? '', durationSeconds: Number(v?.durationSeconds ?? v?.DurationSeconds ?? 0), createdAt: v?.createdAt ?? v?.CreatedAt ?? '' });
const toWhatsAppLink = (phone: string) => { if (!phone) return ''; let cleaned = phone.replace(/[^0-9+]/g, ''); if (cleaned.startsWith('+')) cleaned = cleaned.slice(1); else if (cleaned.startsWith('0')) cleaned = '260' + cleaned.slice(1); return `https://wa.me/${cleaned}` };
const copyToClipboard = async (text: string) => { try { await navigator.clipboard.writeText(text); alert(`📋 Copied: ${text}`) } catch { alert(text) } };
const readResponseBody = async (res: Response): Promise<any> => {
  const raw = await res.text();
  if (!raw) return null;
  try { return JSON.parse(raw); } catch { return raw; }
};

function ContactRequestDialog({
  talent,
  phone,
  message,
  sending,
  onPhoneChange,
  onMessageChange,
  onClose,
  onSubmit,
}: {
  talent: Talent | null;
  phone: string;
  message: string;
  sending: boolean;
  onPhoneChange: (value: string) => void;
  onMessageChange: (value: string) => void;
  onClose: () => void;
  onSubmit: (event: any) => void;
}) {
  if (!talent) return null;

  return (
    <div
      role="presentation"
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 10000,
        background: 'rgba(15, 23, 42, 0.65)', display: 'flex',
        alignItems: 'center', justifyContent: 'center', padding: 16,
      }}
    >
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="contact-request-title"
        onClick={(event) => event.stopPropagation()}
        onSubmit={onSubmit}
        style={{
          width: '100%', maxWidth: 460, background: '#fff',
          borderRadius: 18, padding: 22, boxShadow: '0 20px 50px rgba(0,0,0,.25)',
          display: 'flex', flexDirection: 'column', gap: 12,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <h2 id="contact-request-title" style={{ margin: 0, color: '#14532d' }}>📩 Contact {talent.fullName}</h2>
          <button type="button" onClick={onClose} aria-label="Close" style={{ border: 0, background: '#f1f5f9', borderRadius: 8, padding: '7px 11px', cursor: 'pointer' }}>✕</button>
        </div>
        <p style={{ margin: 0, color: '#64748b', fontSize: 13 }}>
          Send a contact request to this talent. Your WhatsApp number is optional and will only be shown to the talent if they accept.
        </p>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 700 }}>
          WhatsApp number (optional)
          <input
            type="tel"
            value={phone}
            onChange={(event) => onPhoneChange(event.target.value)}
            placeholder="e.g. 0977 123 456 or +260 977 123 456"
            style={{ width: '100%', boxSizing: 'border-box', padding: 12, border: '1px solid #cbd5e1', borderRadius: 9, font: 'inherit', fontWeight: 400 }}
          />
        </label>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 700 }}>
          Message
          <textarea
            value={message}
            onChange={(event) => onMessageChange(event.target.value)}
            rows={4}
            maxLength={1000}
            required
            style={{ width: '100%', boxSizing: 'border-box', padding: 12, border: '1px solid #cbd5e1', borderRadius: 9, font: 'inherit', fontWeight: 400, resize: 'vertical' }}
          />
        </label>
        <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
          <button type="button" onClick={onClose} disabled={sending} style={{ flex: 1, padding: 12, border: '1px solid #cbd5e1', borderRadius: 9, background: '#f8fafc', fontWeight: 700, cursor: 'pointer' }}>Cancel</button>
          <button type="submit" disabled={sending || !message.trim()} style={{ flex: 1, padding: 12, border: 0, borderRadius: 9, background: sending ? '#86a98d' : '#1a7a2e', color: '#fff', fontWeight: 700, cursor: sending ? 'wait' : 'pointer' }}>
            {sending ? 'Sending...' : 'Send Request'}
          </button>
        </div>
      </form>
    </div>
  );
}
function TrialInviteDialog({
  talent,
  date,
  time,
  location,
  message,
  minDate,
  sending,
  error,
  onDateChange,
  onTimeChange,
  onLocationChange,
  onMessageChange,
  onClose,
  onSubmit,
}: {
  talent: Talent | null;
  date: string;
  time: string;
  location: string;
  message: string;
  minDate: string;
  sending: boolean;
  error: string;
  onDateChange: (value: string) => void;
  onTimeChange: (value: string) => void;
  onLocationChange: (value: string) => void;
  onMessageChange: (value: string) => void;
  onClose: () => void;
  onSubmit: (event: any) => void;
}) {
  if (!talent) return null;

  const fieldStyle = {
    width: '100%', boxSizing: 'border-box' as const, padding: 12,
    border: '1px solid #cbd5e1', borderRadius: 9, font: 'inherit',
    fontWeight: 400, background: '#fff', color: '#0f172a',
  };
  const labelStyle = {
    display: 'flex', flexDirection: 'column' as const, gap: 6,
    fontSize: 13, fontWeight: 700, color: '#1e293b',
  };

  return (
    <div
      role="presentation"
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 10001,
        background: 'rgba(15, 23, 42, 0.68)', display: 'flex',
        alignItems: 'center', justifyContent: 'center', padding: 16,
        overflowY: 'auto',
      }}
    >
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="trial-invite-title"
        onClick={(event) => event.stopPropagation()}
        onSubmit={onSubmit}
        style={{
          width: '100%', maxWidth: 500, maxHeight: '90vh', overflowY: 'auto',
          background: '#fff', borderRadius: 18, padding: 22,
          boxShadow: '0 20px 50px rgba(0,0,0,.25)',
          display: 'flex', flexDirection: 'column', gap: 13,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <h2 id="trial-invite-title" style={{ margin: 0, color: '#1d4ed8', fontSize: 21 }}>📅 Arrange a Trial</h2>
          <button type="button" onClick={onClose} disabled={sending} aria-label="Close" style={{ border: 0, background: '#f1f5f9', borderRadius: 8, padding: '7px 11px', cursor: 'pointer' }}>✕</button>
        </div>
        <p style={{ margin: 0, color: '#475569', fontSize: 13 }}>
          You are inviting <b>{talent.fullName}</b>. Choose the trial date from the calendar and set the time and venue.
        </p>
        <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 10, padding: 11, color: '#1e40af', fontSize: 12 }}>
          A contact request must already have been accepted by this talent before the trial invitation can be sent. Trials on ZAMBEZI TALENT must be free.
        </div>
        <label style={labelStyle}>
          Trial date
          <input
            type="date"
            value={date}
            min={minDate}
            required
            onChange={(event) => onDateChange(event.target.value)}
            style={fieldStyle}
          />
        </label>
        <label style={labelStyle}>
          Trial time
          <input
            type="time"
            value={time}
            required
            onChange={(event) => onTimeChange(event.target.value)}
            style={fieldStyle}
          />
        </label>
        <label style={labelStyle}>
          Trial venue / location
          <input
            type="text"
            value={location}
            required
            maxLength={200}
            onChange={(event) => onLocationChange(event.target.value)}
            placeholder="e.g. Heroes Stadium, Lusaka"
            style={fieldStyle}
          />
        </label>
        <label style={labelStyle}>
          Message to talent (optional)
          <textarea
            value={message}
            rows={3}
            maxLength={1000}
            onChange={(event) => onMessageChange(event.target.value)}
            placeholder="Add any useful instructions for the trial..."
            style={{ ...fieldStyle, resize: 'vertical' as const }}
          />
        </label>
        {error && <div role="alert" style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', borderRadius: 9, padding: 10, fontSize: 13 }}>{error}</div>}
        <div style={{ display: 'flex', gap: 10, marginTop: 3 }}>
          <button type="button" onClick={onClose} disabled={sending} style={{ flex: 1, padding: 12, border: '1px solid #cbd5e1', borderRadius: 9, background: '#f8fafc', fontWeight: 700, cursor: 'pointer' }}>Cancel</button>
          <button type="submit" disabled={sending || !date || !time || !location.trim()} style={{ flex: 1, padding: 12, border: 0, borderRadius: 9, background: sending ? '#93c5fd' : '#2563eb', color: '#fff', fontWeight: 700, cursor: sending ? 'wait' : 'pointer' }}>
            {sending ? 'Sending invitation...' : 'Send Trial Invitation'}
          </button>
        </div>
      </form>
    </div>
  );
}

const getLocalDateString = () => {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
};

const getPhoto = (id: string) => { const saved = localStorage.getItem(`photo-${id}`); if (saved) return saved; let hash = 0; for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) % 1000; return `https://i.pravatar.cc/150?img=${(hash % 70) + 1}` };
const getVideo = (id: string) => localStorage.getItem(`video-${id}`) || ''
const getYouTubeEmbed = (url: string) => { if (!url) return ''; let id = ''; if (url.includes('youtu.be/')) id = url.split('youtu.be/')[1].split('?')[0].split('&')[0]; else if (url.includes('v=')) id = url.split('v=')[1].split('&')[0]; else if (url.includes('/shorts/')) id = url.split('/shorts/')[1].split('?')[0].split('/')[0]; else if (url.includes('/embed/')) id = url.split('/embed/')[1].split('?')[0]; else return ''; return `https://www.youtube.com/embed/${id}` };

export default function App() {
  const [user, setUser] = useState<User | null>(() => { const saved = localStorage.getItem('zambezi-user'); if (!saved) return null; try { return normalizeUser(JSON.parse(saved)) } catch { return null } })
  const [talents, setTalents] = useState<Talent[]>([])
  const [shortlist, setShortlist] = useState<string[]>([])
  const [selectedTalent, setSelectedTalent] = useState<Talent | null>(null);
  const [contactRequests, setContactRequests] = useState<ContactRequest[]>([])
  const [mySentRequests, setMySentRequests] = useState<ContactRequest[]>([])
  const [trialInvites, setTrialInvites] = useState<TrialInvite[]>([])
  const [mySentTrials, setMySentTrials] = useState<TrialInvite[]>([])

  const [allUsers, setAllUsers] = useState<User[]>([])
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [view, setView] = useState<'all' | 'shortlist'>('all')
  const [scoutSection, setScoutSection] = useState<'discover' | 'trials'>('discover')
  const [search, setSearch] = useState('')
  const [filterPos, setFilterPos] = useState('All')
  const [refreshKey, setRefreshKey] = useState(0)
  const [videoInput, setVideoInput] = useState('')
  const [uploading, setUploading] = useState(false)
  const [myClipUrls, setMyClipUrls] = useState<VideoClip[]>([])
  const [clipUrls, setClipUrls] = useState<Record<string, VideoClip[]>>({})
  const [form, setForm] = useState({ fullName: '', email: '', password: '', role: 'Talent', position: '', age: '', location: '' })
  const [contactDialogTalent, setContactDialogTalent] = useState<Talent | null>(null)
  const [contactPhone, setContactPhone] = useState('')
  const [contactMessage, setContactMessage] = useState('')
  const [sendingContact, setSendingContact] = useState(false)
  const [trialDialogTalent, setTrialDialogTalent] = useState<Talent | null>(null)
  const [trialDate, setTrialDate] = useState(getLocalDateString())
  const [trialTime, setTrialTime] = useState('10:00')
  const [trialLocation, setTrialLocation] = useState('')
  const [trialMessage, setTrialMessage] = useState('')
  const [sendingTrial, setSendingTrial] = useState(false)
  const [trialError, setTrialError] = useState('')

  useEffect(() => {
    fetch(`${API}/api/talent`)
      .then(async (res) => {
        if (!res.ok) throw new Error('Could not load public Talent profiles.');
        return res.json();
      })
      .then((data: any[]) => {
        const list = Array.isArray(data) ? data : [];
        setTalents(list.map(normalizeTalent));
      })
      .catch((error) => console.error('TALENT DISCOVERY ERROR:', error));

    if (user?.role === 'Admin') {
      const token = localStorage.getItem('zambezi-token') || '';
      fetch(`${API}/api/users`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then(async (res) => {
          if (!res.ok) throw new Error('Could not load Admin user directory.');
          return res.json();
        })
        .then((data: any[]) => {
          setAllUsers(Array.isArray(data) ? data.map(normalizeUser) : []);
        })
        .catch((error) => console.error('ADMIN USERS ERROR:', error));
    } else {
      setAllUsers([]);
    }
  }, [user, refreshKey])
  useEffect(() => {
  const token = localStorage.getItem('zambezi-token') || '';

  const authHeaders = {
    Authorization: `Bearer ${token}`,
  };

  if (user?.role === 'Scout') {
    // Load this Scout's shortlist.
    fetch(`${API}/api/shortlist/${encodeURIComponent(user.id)}`, {
      headers: authHeaders,
    })
      .then(async (res) => {
        if (!res.ok) throw new Error('Could not load shortlist.');
        return res.json();
      })
      .then((data: any[]) => {
        setShortlist(
          Array.isArray(data)
            ? data.map((x: any) =>
                String(x.talentId ?? x.TalentId ?? '')
              )
            : []
        );
      })
      .catch((error) => console.error('SHORTLIST ERROR:', error));

    // Load this Scout's contact requests.
    fetch(`${API}/api/contactrequests/for-scout`, {
      headers: authHeaders,
    })
      .then(async (res) => {
        if (!res.ok) throw new Error('Could not load contact requests.');
        return res.json();
      })
      .then((data: any[]) => {
        setMySentRequests(
          Array.isArray(data) ? data.map(normalizeRequest) : []
        );
      })
      .catch((error) => console.error('CONTACT REQUEST ERROR:', error));

    // Load this Scout's trial invitations.
    fetch(
      `${API}/api/trialinvites/for-scout`,
      {
        headers: authHeaders,
      }
    )
      .then(async (res) => {
        if (!res.ok) throw new Error('Could not load trial invitations.');
        return res.json();
      })
      .then((data: any[]) => {
        setMySentTrials(
          Array.isArray(data) ? data.map(normalizeTrial) : []
        );
      })
      .catch((error) => console.error('TRIAL INVITE ERROR:', error));
  }

  if (user?.role === 'Talent') {
    // Load contact requests addressed to this Talent.
    fetch(`${API}/api/contactrequests/for-talent`, {
      headers: authHeaders,
    })
      .then(async (res) => {
        if (!res.ok) throw new Error('Could not load contact requests.');
        return res.json();
      })
      .then((data: any[]) => {
        setContactRequests(
          Array.isArray(data) ? data.map(normalizeRequest) : []
        );
      })
      .catch((error) => console.error('CONTACT REQUEST ERROR:', error));

    // Load trial invitations addressed to this Talent.
    fetch(
      `${API}/api/trialinvites/for-talent`,
      {
        headers: authHeaders,
      }
    )
      .then(async (res) => {
        if (!res.ok) throw new Error('Could not load trial invitations.');
        return res.json();
      })
      .then((data: any[]) => {
        setTrialInvites(
          Array.isArray(data) ? data.map(normalizeTrial) : []
        );
      })
      .catch((error) => console.error('TRIAL INVITE ERROR:', error));
  }

}, [user, refreshKey]);

  // Load this Talent's saved clips from the API (Cloudinary URLs backed by Neon).
  useEffect(() => {
    if (!user) {
      setMyClipUrls([]);
      setVideoInput('');
      return;
    }

    setVideoInput(getVideo(user.id));

    if (user.role !== 'Talent') {
      setMyClipUrls([]);
      return;
    }

    let cancelled = false;
    const token = localStorage.getItem('zambezi-token') || '';

    fetch(`${API}/api/Videos/talent/${encodeURIComponent(user.id)}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (res) => {
        if (!res.ok) throw new Error(`Could not load your videos (${res.status}).`);
        return res.json();
      })
      .then((data: any[]) => {
        if (!cancelled) setMyClipUrls(Array.isArray(data) ? data.map(normalizeVideoClip) : []);
      })
      .catch((error) => console.error('MY VIDEO LOAD ERROR:', error));

    return () => { cancelled = true; };
  }, [user, refreshKey]);

  // Public Talent clips are loaded from the same API for Scout discovery and profiles.
  useEffect(() => {
    let cancelled = false;

    if (!talents.length) {
      setClipUrls({});
      return;
    }

    Promise.all(talents.map(async (talent) => {
      try {
        const res = await fetch(`${API}/api/Videos/talent/${encodeURIComponent(talent.id)}`);
        if (!res.ok) throw new Error(`Video request failed (${res.status}).`);
        const data = await res.json();
        return [talent.id, Array.isArray(data) ? data.map(normalizeVideoClip) : []] as const;
      } catch (error) {
        console.error(`VIDEO LOAD ERROR FOR TALENT ${talent.id}:`, error);
        return [talent.id, []] as const;
      }
    })).then((entries) => {
      if (!cancelled) setClipUrls(Object.fromEntries(entries));
    });

    return () => { cancelled = true; };
  }, [talents, refreshKey]);

  const handleAuth = async (e: any) => {
    e.preventDefault();
    const registering = mode === 'register';
    const url = registering ? `${API}/api/auth/register` : `${API}/api/auth/login`;
    const body = registering
      ? {
          fullName: form.fullName.trim(),
          email: form.email.trim(),
          password: form.password,
          role: form.role === 'Scout' ? 'Scout' : 'Talent',
          position: form.position.trim(),
          age: Number(form.age) || 0,
          location: form.location.trim(),
          province: form.location.trim(),
        }
      : { email: form.email.trim(), password: form.password };

    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await readResponseBody(res);
      const payload = data && typeof data === 'object' ? data : {};

      if (!res.ok) {
        const message = typeof data === 'string' ? data : payload.message || payload.title || 'Unable to authenticate. Please check your details.';
        alert(message);
        return;
      }

      if (registering) {
        setMode('login');
        setForm(previous => ({ ...previous, password: '' }));
        alert('Registration successful. Please log in using your new account.');
        return;
      }

      const token = payload.token || payload.Token;
      const loggedUser = normalizeUser(payload.user || payload.User || payload);
      if (!token || !loggedUser.id || !loggedUser.email || !loggedUser.role) {
        alert('The server returned an incomplete login response. Please try again or contact support.');
        return;
      }

      localStorage.setItem('zambezi-token', token);
      localStorage.setItem('zambezi-user', JSON.stringify(loggedUser));
      setUser(loggedUser);
      setRefreshKey(key => key + 1);
    } catch (error) {
      console.error('Authentication request failed:', error);
      alert('Could not reach ZAMBEZI TALENT. Check your internet connection and try again.');
    }
  };
  const handleLogout = () => {
    localStorage.removeItem('zambezi-user');
    localStorage.removeItem('zambezi-token');
    setUser(null);
    setShortlist([]);
    setContactRequests([]);
    setMySentRequests([]);
    setTrialInvites([]);
    setMySentTrials([]);
  };

  const getAuthToken = () => localStorage.getItem('zambezi-token') || '';

  const handleUnauthorized = (status: number) => {
    if (status === 401) {
      alert('Your login session has expired. Please log in again.');
      handleLogout();
      return true;
    }
    if (status === 403) {
      alert('You are not authorised to perform this action.');
      return true;
    }
    return false;
  };

  const toggleShortlist = async (talentId: string) => {
    if (!user || user.role !== 'Scout') return;
    const token = getAuthToken();
    if (!token) {
      alert('Your login session has expired. Please log in again.');
      handleLogout();
      return;
    }

    const wasShortlisted = shortlist.includes(talentId);
    try {
      const res = await fetch(`${API}/api/shortlist`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ talentId: Number(talentId) }),
      });

      if (!res.ok) {
        if (!handleUnauthorized(res.status)) {
          const data = await readResponseBody(res);
          const message = typeof data === 'string' ? data : data?.message || data?.title || `Request failed (${res.status}).`;
          alert(`Could not update shortlist: ${message}`);
        }
        return;
      }

      const data = await readResponseBody(res);
      const serverState = data && typeof data === 'object' ? (data.shortlisted ?? data.Shortlisted) : undefined;
      setShortlist(previous => {
        const shouldBeShortlisted = typeof serverState === 'boolean' ? serverState : !wasShortlisted;
        if (shouldBeShortlisted) return previous.includes(talentId) ? previous : [...previous, talentId];
        return previous.filter(id => id !== talentId);
      });
    } catch (error) {
      console.error('Shortlist update failed:', error);
      alert('Could not reach the server. Please try again.');
    }
  };
  const sendContactRequest = (talent: Talent) => {
    if (!user) return;
    if (user.role !== 'Scout') {
      alert('Only Scout accounts can send contact requests to talents.');
      return;
    }
    if (!user.email) {
      alert('Please logout and login again so your account details can be refreshed.');
      return;
    }

    setContactPhone('');
    setContactMessage(`Hi ${talent.fullName}, I am a scout and I liked your profile.`);
    setContactDialogTalent(talent);
  };

  const submitContactRequest = async (event: any) => {
  event.preventDefault();

  if (!user || !contactDialogTalent || sendingContact) return;

  const token = getAuthToken();

  if (!token) {
    alert('Your login session has expired. Please log in again.');
    handleLogout();
    return;
  }

  setSendingContact(true);

  try {
    const res = await fetch(`${API}/api/contactrequests`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        talentId: Number(contactDialogTalent.id),
        scoutPhone: contactPhone.trim(),
        message: contactMessage.trim()
      })
    });

    const data = await readResponseBody(res);

    if (!res.ok) {
      if (handleUnauthorized(res.status)) return;
      const message =
        typeof data === 'string'
          ? data
          : data?.message || data?.title || `Request failed (${res.status}).`;

      alert(`Could not send contact request: ${message}`);
      return;
    }

    alert('Contact request sent! The talent can now accept or decline it.');

    setContactDialogTalent(null);
    setContactPhone('');
    setContactMessage('');

    setRefreshKey(key => key + 1);

  } catch (error) {
    console.error('Contact request failed:', error);

    alert('Could not reach the server. Please check your connection and try again.');

  } finally {
    setSendingContact(false);
  }
};
  const respondRequest = async (id: number, status: string) => {
    const token = getAuthToken();
    if (!token) {
      alert('Your login session has expired. Please log in again.');
      handleLogout();
      return;
    }
    try {
      const res = await fetch(`${API}/api/contactrequests/${id}/respond`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(status),
      });
      if (!res.ok) {
        if (!handleUnauthorized(res.status)) {
          const data = await readResponseBody(res);
          const message = typeof data === 'string' ? data : data?.message || data?.title || `Request failed (${res.status}).`;
          alert(`Could not update contact request: ${message}`);
        }
        return;
      }
      setRefreshKey(key => key + 1);
    } catch (error) {
      console.error('Contact request response failed:', error);
      alert('Could not reach the server. Please try again.');
    }
  };
  const getRequestForTalent = (talentId: string) => {
  const matches = mySentRequests.filter(
    r => String(r.talentId ?? '') === String(talentId)
  );

  if (!matches.length) return undefined;

  const pending = matches.find(r => r.status === 'Pending');
  if (pending) return pending;

  return matches[matches.length - 1];
};

const toggleVerify = async (id: string, isVerified: boolean) => {
    const token = getAuthToken();
    if (!token) {
      alert('Your login session has expired. Please log in again.');
      handleLogout();
      return;
    }
    const endpoint = isVerified ? 'unverify' : 'verify';
    try {
      const res = await fetch(`${API}/api/users/${id}/${endpoint}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        if (!handleUnauthorized(res.status)) {
          const data = await readResponseBody(res);
          const message = typeof data === 'string' ? data : data?.message || data?.title || `Request failed (${res.status}).`;
          alert(`Could not update Scout verification: ${message}`);
        }
        return;
      }
      setRefreshKey(key => key + 1);
      alert(isVerified ? '⚠️ Scout unverified' : '✅ Scout verified!');
    } catch (error) {
      console.error('Scout verification failed:', error);
      alert('Could not reach the server. Please try again.');
    }
  };

  const sendTrialInvite = (talent: Talent) => {
    if (!user || user.role !== 'Scout') {
      alert('Only Scout accounts can send trial invitations.');
      return;
    }
    if (!user.email) {
      alert('Please logout and login again so your account details can be refreshed.');
      return;
    }
    setTrialDate(getLocalDateString());
    setTrialTime('10:00');
    setTrialLocation('');
    setTrialMessage(`Hi ${talent.fullName}, you are invited for a trial. Please bring your boots and identification.`);
    setTrialError('');
    setTrialDialogTalent(talent);
  };

  const submitTrialInvite = async (event: any) => {
    event.preventDefault();
    if (!user || !trialDialogTalent || sendingTrial) return;

    const minDate = getLocalDateString();
    if (!trialDate || trialDate < minDate) {
      setTrialError('Please choose today or a future date for the trial.');
      return;
    }
    if (!trialTime || !trialLocation.trim()) {
      setTrialError('Please enter the trial time and venue.');
      return;
    }

    const token = getAuthToken();
    if (!token) {
      setTrialError('Your login session has expired. Please log in again.');
      handleLogout();
      return;
    }

    setSendingTrial(true);
    setTrialError('');
    try {
      const res = await fetch(`${API}/api/trialinvites`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          talentId: Number(trialDialogTalent.id),
          trialDate,
          trialTime,
          location: trialLocation.trim(),
          message: trialMessage.trim(),
        }),
      });
      const data = await readResponseBody(res);
      if (!res.ok) {
        if (handleUnauthorized(res.status)) {
          setTrialDialogTalent(null);
          return;
        }
        const detail = typeof data === 'string' ? data : data?.message || data?.title || `Request failed (${res.status}).`;
        setTrialError(`Could not send trial invitation: ${detail}`);
        return;
      }

      alert('📅 Trial invitation sent successfully! The talent can now accept or decline it.');
      setTrialDialogTalent(null);
      setTrialError('');
      setRefreshKey((key) => key + 1);
    } catch (error) {
      console.error('Trial invitation failed:', error);
      setTrialError('Could not reach the server. Check your connection and try again.');
    } finally {
      setSendingTrial(false);
    }
  };
  const respondTrial = async (id: number, status: string) => {
    if (status === 'Accepted') {
      const ok = confirm('🛡️ SAFETY CHECK:\n\n• Never send money for a trial\n• Never send MoMo / Airtel Money to a scout\n• Real trials are FREE\n• Meet in public, bring a parent/guardian\n\nDo you still want to ACCEPT this trial?');
      if (!ok) return;
    }

    const token = getAuthToken();
    if (!token) {
      alert('Your login session has expired. Please log in again.');
      handleLogout();
      return;
    }

    try {
      const res = await fetch(`${API}/api/trialinvites/${id}/respond`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(status),
      });
      if (!res.ok) {
        if (!handleUnauthorized(res.status)) {
          const data = await readResponseBody(res);
          const message = typeof data === 'string' ? data : data?.message || data?.title || `Request failed (${res.status}).`;
          alert(`Could not update trial invitation: ${message}`);
        }
        return;
      }
      setRefreshKey(key => key + 1);
    } catch (error) {
      console.error('Trial response failed:', error);
      alert('Could not reach the server. Please try again.');
    }
  };
  const getTrialForTalent = (talentId: string) => {
  const matches = mySentTrials.filter(
    t => String(t.talentId ?? '') === String(talentId)
  );
  if (!matches.length) return undefined;
  return matches.find(t => t.status === 'Pending') || matches[matches.length - 1];
};const handlePhotoUpload = (e: any) => { const file = e.target.files[0]; if (!file || !user) return; const reader = new FileReader(); reader.onload = () => { localStorage.setItem(`photo-${user.id}`, reader.result as string); setRefreshKey(k => k + 1); alert('✅ Photo saved!') }; reader.readAsDataURL(file) };
  const handleSaveVideo = () => { if (!user) return; if (!videoInput.includes('youtube.com') && !videoInput.includes('youtu.be')) { alert('Please paste a valid YouTube link'); return }; localStorage.setItem(`video-${user.id}`, videoInput); setRefreshKey(k => k + 1); alert('✅ Highlights saved!') };
  const handleClipUpload = (e: any) => {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';

    if (!file || !user) return;
    if (user.role !== 'Talent') { alert('Only Talent accounts can upload videos.'); return; }
    if (!file.type.startsWith('video/')) { alert('Please pick a video file.'); return; }
    if (myClipUrls.length >= 5) { alert('❌ You already have 5 clips.'); return; }
    if (uploading) return;

    const tempUrl = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';

    video.onerror = () => {
      URL.revokeObjectURL(tempUrl);
      alert('Could not read this video file. Please choose another video.');
    };

    video.onloadedmetadata = async () => {
      URL.revokeObjectURL(tempUrl);
      const duration = video.duration;

      if (!Number.isFinite(duration) || duration <= 0) {
        alert('Could not determine the video duration. Please choose another file.');
        return;
      }
      if (duration > 100) {
        alert(`❌ Video is ${Math.round(duration)}s — max is 100 seconds.`);
        return;
      }

      const token = getAuthToken();
      if (!token) {
        alert('Your login session has expired. Please log in again.');
        handleLogout();
        return;
      }

      setUploading(true);
      try {
        const formData = new FormData();
        formData.append('file', file);

        const res = await fetch(`${API}/api/Videos/upload`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: formData,
        });
        const data = await readResponseBody(res);

        if (!res.ok) {
          if (!handleUnauthorized(res.status)) {
            const detail = typeof data === 'string' ? data : data?.message || data?.title || `Upload failed (${res.status}).`;
            alert(`Could not upload video: ${detail}`);
          }
          return;
        }

        const uploadedClip = normalizeVideoClip(data);
        if (!uploadedClip.id || !uploadedClip.secureUrl) {
          alert('The server accepted the upload but returned incomplete video details. Refresh your profile to check the clip.');
          setRefreshKey(key => key + 1);
          return;
        }

        setMyClipUrls(previous => [...previous, uploadedClip]);
        setRefreshKey(key => key + 1);
        alert(`✅ Clip uploaded successfully! (${Math.min(myClipUrls.length + 1, 5)}/5)`);
      } catch (error) {
        console.error('VIDEO UPLOAD ERROR:', error);
        alert('Could not reach the server or complete the video upload. Please try again.');
      } finally {
        setUploading(false);
      }
    };

    video.src = tempUrl;
  };

  const handleDeleteClip = async (clipId: number, index: number) => {
    if (!user || user.role !== 'Talent') return;
    if (!confirm(`Delete Clip ${index + 1}? This will permanently remove it from your highlights.`)) return;

    const token = getAuthToken();
    if (!token) {
      alert('Your login session has expired. Please log in again.');
      handleLogout();
      return;
    }

    try {
      const res = await fetch(`${API}/api/Videos/${clipId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await readResponseBody(res);

      if (!res.ok) {
        if (!handleUnauthorized(res.status)) {
          const detail = typeof data === 'string' ? data : data?.message || data?.title || `Delete failed (${res.status}).`;
          alert(`Could not delete video: ${detail}`);
        }
        return;
      }

      setMyClipUrls(previous => previous.filter(clip => clip.id !== clipId));
      setRefreshKey(key => key + 1);
    } catch (error) {
      console.error('VIDEO DELETE ERROR:', error);
      alert('Could not reach the server. Please try again.');
    }
  }

  if (!user) return (<div className="app-container"><div className="auth-box"><h1>Zambezi <span>Talent</span> <span className="ball">⚽</span></h1><p style={{color:'#aaa'}}>Find Zambia's Next Star</p><form onSubmit={handleAuth}>{mode === 'register' && <><input placeholder="Full Name" value={form.fullName} onChange={e => setForm({...form, fullName: e.target.value})} /><select value={form.role} onChange={e => setForm({...form, role: e.target.value})}><option>Talent</option><option>Scout</option></select><input placeholder="Position (e.g Striker)" value={form.position} onChange={e => setForm({...form, position: e.target.value})} /><input placeholder="Age" value={form.age} onChange={e => setForm({...form, age: e.target.value})} /><input placeholder="Location (e.g Lusaka)" value={form.location} onChange={e => setForm({...form, location: e.target.value})} /></>}<input placeholder="Email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} /><input type="password" placeholder="Password" value={form.password} onChange={e => setForm({...form, password: e.target.value})} /><button className="btn btn-primary" type="submit">{mode === 'login' ? 'Login' : 'Register'}</button></form><button className="btn btn-secondary" style={{marginTop:10}} onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>{mode === 'login' ? 'Need account? Register' : 'Have account? Login'}</button></div></div>)

  const filtered = talents.filter(t => (view === 'shortlist' ? shortlist.includes(t.id) : true) && t.fullName.toLowerCase().includes(search.toLowerCase()) && (filterPos === 'All' || t.position === filterPos))
  const pendingRequests = contactRequests.filter(r => r.status === 'Pending')
  const pendingTrials = trialInvites.filter(t => t.status === 'Pending')

   // --- TALENT PROFILE PAGE ---
  if (selectedTalent) {
    const t: Talent = selectedTalent;
    const isShort = shortlist.includes(t.id);
    const clips = clipUrls[t.id] || [];
    const embed = getYouTubeEmbed(getVideo(t.id));
    const req = getRequestForTalent(t.id);
    const trial = getTrialForTalent(t.id);
    const isVerifiedTalent = !!t.isVerified;

    const labelStyle = {
      color: '#6B7280',
      fontWeight: 500,
      margin: '12px 0',
    };

    const valueStyle = {
      color: '#1F2937',
      fontWeight: 600,
    };

    const contactButtonStyle = {
      flex: 1,
      padding: '10px',
      borderRadius: 9,
      fontWeight: 700,
      fontSize: 13,
      cursor: 'pointer',
      textAlign: 'center' as const,
    };

    return (
      <div className="app-container">
        <button
          className="btn btn-secondary"
          onClick={() => setSelectedTalent(null)}
        >
          ← Back to Talents
        </button>

        <div
          style={{
            background: '#FFFFFF',
            color: '#1F2937',
            padding: 24,
            borderRadius: 18,
            marginTop: 16,
            boxShadow: '0 8px 24px rgba(0,0,0,0.16)',
            border: '1px solid #E5E7EB',
          }}
        >
          <div style={{ textAlign: 'center' }}>
            <img
              className="avatar-img"
              src={getPhoto(t.id)}
              alt={t.fullName}
              style={{
                width: 120,
                height: 120,
                borderRadius: '50%',
                objectFit: 'cover',
                border: '3px solid #FFFFFF',
                boxShadow: '0 3px 12px rgba(0,0,0,0.16)',
              }}
            />

            <h1
              style={{
                margin: '14px 0 6px',
                color: '#111827',
                fontWeight: 800,
                fontSize: 25,
              }}
            >
              {t.fullName} {isVerifiedTalent ? '✅' : ''}
            </h1>

            <p
              style={{
                color: '#4B5563',
                margin: 0,
                fontWeight: 500,
              }}
            >
              {t.position} • {t.age} yrs • 📍 {t.location}
            </p>

            <p
              style={{
                color: '#6B7280',
                fontSize: 13,
                marginTop: 8,
              }}
            >
              {t.province ? `Province: ${t.province}` : ''}
            </p>
          </div>

          <hr
            style={{
              border: 0,
              borderTop: '1px solid #E5E7EB',
              margin: '22px 0',
            }}
          />

          <p style={labelStyle}>
            Position:{' '}
            <span style={valueStyle}>{t.position}</span>
          </p>

          <p style={labelStyle}>
            Age:{' '}
            <span style={valueStyle}>{t.age}</span>
          </p>

          <p style={labelStyle}>
            Location:{' '}
            <span style={valueStyle}>{t.location}</span>
          </p>

          <p style={labelStyle}>
            Province:{' '}
            <span style={valueStyle}>{t.province || 'N/A'}</span>
          </p>

          <h3
            style={{
              color: '#111827',
              fontWeight: 800,
              fontSize: 20,
              marginTop: 24,
              marginBottom: 14,
            }}
          >
            🎥 Highlights
          </h3>

          {clips.length ? (
            clips.map((clip) => (
              <video
                key={clip.id}
                style={{
                  width: '100%',
                  height: 220,
                  borderRadius: 12,
                  background: '#000000',
                  marginBottom: 12,
                }}
                src={clip.secureUrl}
                controls
                playsInline
              />
            ))
          ) : embed ? (
            <iframe
              style={{
                width: '100%',
                height: 220,
                borderRadius: 12,
                border: 'none',
              }}
              src={embed}
              allowFullScreen
              title={t.fullName}
            />
          ) : (
            <p style={{ color: '#6B7280', fontSize: 14 }}>
              🎥 No highlights yet
            </p>
          )}

          {user.role === 'Scout' && (
            <>
              <button
                className={`btn ${isShort ? 'btn-shortlisted' : 'btn-shortlist'}`}
                onClick={() => toggleShortlist(t.id)}
                style={{
                  width: '100%',
                  marginTop: 16,
                  borderRadius: 10,
                  fontWeight: 700,
                }}
              >
                {isShort
                  ? '⭐ Shortlisted - Tap to Remove'
                  : '☆ Add to Shortlist'}
              </button>

              {(!req || req.status === 'Declined') && (
                <button
                  className="btn btn-primary"
                  style={{
                    marginTop: 10,
                    width: '100%',
                    borderRadius: 10,
                    fontWeight: 700,
                  }}
                  onClick={() => sendContactRequest(t)}
                >
                  📩 {req?.status === 'Declined'
                    ? 'Request Contact Again'
                    : 'Request to Contact'}
                </button>
              )}

              {req && req.status === 'Pending' && (
                <button
                  className="btn btn-secondary"
                  style={{
                    marginTop: 10,
                    width: '100%',
                    borderRadius: 10,
                    opacity: 0.85,
                  }}
                  disabled
                >
                  ⏳ Requested — Waiting
                </button>
              )}

              {req && req.status === 'Accepted' && (
                <div style={{ marginTop: 16 }}>
                  <div
                    style={{
                      background: '#DCFCE7',
                      color: '#166534',
                      padding: 16,
                      borderRadius: 12,
                      textAlign: 'center',
                      marginBottom: 12,
                      border: '1px solid #BBF7D0',
                    }}
                  >
                    <b
                      style={{
                        color: '#166534',
                        fontSize: 14,
                        fontWeight: 800,
                      }}
                    >
                      ✅ Accepted — Contact {t.fullName}
                    </b>

                    <div
                      style={{
                        fontSize: 13,
                        color: '#166534',
                        margin: '8px 0 12px',
                        fontWeight: 600,
                        overflowWrap: 'anywhere',
                      }}
                    >
                      {req.talentEmail || 'Email unavailable'}
                    </div>

                    {req.talentEmail && (
                      <div
                        style={{
                          display: 'flex',
                          gap: 8,
                          marginTop: 8,
                        }}
                      >
                        <a
                          href={`mailto:${req.talentEmail}`}
                          style={{
                            ...contactButtonStyle,
                            background: '#166534',
                            color: '#FFFFFF',
                            border: '1px solid #166534',
                            textDecoration: 'none',
                          }}
                        >
                          📧 Email
                        </a>

                        <button
                          onClick={() => copyToClipboard(req.talentEmail!)}
                          style={{
                            ...contactButtonStyle,
                            background: '#1F2937',
                            color: '#FFFFFF',
                            border: '1px solid #1F2937',
                          }}
                        >
                          📋 Copy
                        </button>
                      </div>
                    )}
                  </div>

                  {!trial && (
                    <button
                      onClick={() => sendTrialInvite(t)}
                      style={{
                        width: '100%',
                        background: '#2563EB',
                        color: '#FFFFFF',
                        border: 'none',
                        padding: 12,
                        borderRadius: 10,
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      📅 Send Trial Invite
                    </button>
                  )}

                  {trial && trial.status === 'Pending' && (
                    <div
                      style={{
                        marginTop: 10,
                        background: '#FEF3C7',
                        color: '#78350F',
                        padding: 12,
                        borderRadius: 10,
                        fontSize: 13,
                      }}
                    >
                      <b>⏳ Trial Pending</b>
                      <div>📅 {trial.trialDate} at {trial.trialTime}</div>
                      <div>📍 {trial.location}</div>
                    </div>
                  )}

                  {trial && trial.status === 'Accepted' && (
                    <div
                      style={{
                        marginTop: 10,
                        background: '#DCFCE7',
                        color: '#166534',
                        padding: 12,
                        borderRadius: 10,
                        fontSize: 13,
                        fontWeight: 700,
                        border: '1px solid #BBF7D0',
                      }}
                    >
                      ✅ Trial Accepted!
                      <div>📅 {trial.trialDate} at {trial.trialTime}</div>
                      <div>📍 {trial.location}</div>
                    </div>
                  )}

                  {trial && trial.status === 'Declined' && (
                    <div
                      style={{
                        marginTop: 10,
                        background: '#FEE2E2',
                        color: '#991B1B',
                        padding: 12,
                        borderRadius: 10,
                        fontSize: 13,
                      }}
                    >
                      ❌ Trial Declined —{' '}
                      <button
                        onClick={() => sendTrialInvite(t)}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: '#1D4ED8',
                          fontWeight: 700,
                          cursor: 'pointer',
                          textDecoration: 'underline',
                        }}
                      >
                        Send Another?
                      </button>
                    </div>
                  )}
                </div>
              )}

              {req && req.status === 'Declined' && (
                <p
                  style={{
                    textAlign: 'center',
                    background: '#FEE2E2',
                    color: '#991B1B',
                    padding: 12,
                    borderRadius: 10,
                    marginTop: 12,
                  }}
                >
                  ❌ Declined by Talent
                </p>
              )}
            </>
          )}
        </div>

        <ContactRequestDialog
          talent={contactDialogTalent}
          phone={contactPhone}
          message={contactMessage}
          sending={sendingContact}
          onPhoneChange={setContactPhone}
          onMessageChange={setContactMessage}
          onClose={() => setContactDialogTalent(null)}
          onSubmit={submitContactRequest}
        />

        <TrialInviteDialog
          talent={trialDialogTalent}
          date={trialDate}
          time={trialTime}
          location={trialLocation}
          message={trialMessage}
          minDate={getLocalDateString()}
          sending={sendingTrial}
          error={trialError}
          onDateChange={setTrialDate}
          onTimeChange={setTrialTime}
          onLocationChange={setTrialLocation}
          onMessageChange={setTrialMessage}
          onClose={() => {
            if (!sendingTrial) {
              setTrialDialogTalent(null);
              setTrialError('');
            }
          }}
          onSubmit={submitTrialInvite}
        />
      </div>
    );
  }

  return (
    <div className="app-container">
      <div className="app-header"><h1>Zambezi <span>Talent</span> <span className="ball">⚽</span></h1><button className="btn btn-logout" onClick={handleLogout}>Logout</button></div>

      {user.role === 'Admin' && (
  <div
    style={{
      background: '#FFFFFF',
      color: '#1F2937',
      padding: 20,
      borderRadius: 16,
      marginBottom: 16,
      boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
      border: '1px solid #E5E7EB',
    }}
  >
    <h2
      style={{
        margin: '0 0 6px',
        color: '#111827',
        fontSize: 25,
        fontWeight: 800,
      }}
    >
      👑 Admin Dashboard
    </h2>

    <p
      style={{
        margin: '0 0 16px',
        color: '#4B5563',
        fontSize: 14,
      }}
    >
      Verify scouts so talents can trust them. Unverified scouts show ⚠️ warning.
    </p>

    <div
      style={{
        display: 'flex',
        gap: 10,
        marginBottom: 16,
      }}
    >
      <div
        style={{
          flex: 1,
          background: '#DBEAFE',
          color: '#1E40AF',
          padding: 14,
          borderRadius: 12,
          textAlign: 'center',
        }}
      >
        <b style={{ fontSize: 25, fontWeight: 800 }}>
          {allUsers.filter(u => u.role === 'Scout').length}
        </b>
        <div style={{ fontSize: 13, fontWeight: 700, marginTop: 4 }}>
          Scouts
        </div>
      </div>

      <div
        style={{
          flex: 1,
          background: '#DCFCE7',
          color: '#166534',
          padding: 14,
          borderRadius: 12,
          textAlign: 'center',
        }}
      >
        <b style={{ fontSize: 25, fontWeight: 800 }}>
          {allUsers.filter(u => u.role === 'Talent').length}
        </b>
        <div style={{ fontSize: 13, fontWeight: 700, marginTop: 4 }}>
          Talents
        </div>
      </div>

      <div
        style={{
          flex: 1,
          background: '#FEF3C7',
          color: '#92400E',
          padding: 14,
          borderRadius: 12,
          textAlign: 'center',
        }}
      >
        <b style={{ fontSize: 25, fontWeight: 800 }}>
          {allUsers.filter(u => u.role === 'Scout' && u.isVerified).length}
        </b>
        <div style={{ fontSize: 13, fontWeight: 700, marginTop: 4 }}>
          Verified
        </div>
      </div>
    </div>

    <h3
      style={{
        margin: '16px 0 12px',
        color: '#111827',
        fontSize: 19,
        fontWeight: 800,
      }}
    >
      🔎 Scouts — Verify / Unverify
    </h3>

    {allUsers.filter(u => u.role === 'Scout').length === 0 && (
      <p style={{ color: '#6B7280', fontSize: 13 }}>
        No scouts yet.
      </p>
    )}

    {allUsers.filter(u => u.role === 'Scout').map(s => (
      <div
        key={s.id}
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          border: '1px solid #E5E7EB',
          borderRadius: 12,
          padding: 12,
          marginBottom: 10,
          background: '#FFFFFF',
          boxShadow: '0 2px 6px rgba(0,0,0,0.06)',
        }}
      >
        <div style={{ minWidth: 0, flex: 1 }}>
          <b style={{ color: '#111827', fontSize: 14 }}>
            {s.fullName}{' '}
            {s.isVerified ? (
              <span
                style={{
                  background: '#DCFCE7',
                  color: '#166534',
                  fontSize: 11,
                  padding: '3px 7px',
                  borderRadius: 10,
                }}
              >
                ✅ Verified
              </span>
            ) : (
              <span
                style={{
                  background: '#FEF3C7',
                  color: '#92400E',
                  fontSize: 11,
                  padding: '3px 7px',
                  borderRadius: 10,
                }}
              >
                ⚠️ Unverified
              </span>
            )}
          </b>

          <div
            style={{
              fontSize: 12,
              color: '#374151',
              marginTop: 5,
              overflowWrap: 'anywhere',
            }}
          >
            {s.email} • {s.province || s.location || 'Zambia'}
          </div>
        </div>

        <button
          onClick={() => toggleVerify(s.id, !!s.isVerified)}
          style={{
            background: s.isVerified ? '#E5E7EB' : '#166534',
            color: s.isVerified ? '#111827' : '#FFFFFF',
            border: 'none',
            padding: '10px 14px',
            borderRadius: 10,
            fontWeight: 700,
            fontSize: 12,
            cursor: 'pointer',
            whiteSpace: 'nowrap',
            minWidth: 105,
            flexShrink: 0,
            textAlign: 'center',
          }}
        >
          {s.isVerified ? '❌ Unverify' : '✅ Verify'}
        </button>
      </div>
    ))}

    <h3
      style={{
        margin: '20px 0 10px',
        color: '#111827',
        fontSize: 19,
        fontWeight: 800,
      }}
    >
      ⚽ All Users ({allUsers.length})
    </h3>

    {allUsers.map(u => (
      <div
        key={u.id}
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 10,
          fontSize: 13,
          color: '#374151',
          borderBottom: '1px solid #E5E7EB',
          padding: '10px 0',
        }}
      >
        <span style={{ overflowWrap: 'anywhere' }}>
          <b style={{ color: '#111827' }}>{u.fullName}</b> — {u.email}
        </span>

        <span style={{ whiteSpace: 'nowrap', fontWeight: 600 }}>
          {u.role} {u.role === 'Scout' && (u.isVerified ? '✅' : '⚠️')}
        </span>
      </div>
    ))}
  </div>
)}
      <div className={`profile-card ${user.role === 'Scout' ? 'scout' : 'talent'}`}><div style={{textAlign:'center'}}><img className="avatar-img" src={getPhoto(user.id)} alt={user.fullName} /><label style={{display:'block', marginTop:8, background:'rgba(255,255,255,0.25)', padding:'6px 10px', borderRadius:20, fontSize:12, cursor:'pointer', fontWeight:700}}>📷 Change Photo<input type="file" accept="image/*" onChange={handlePhotoUpload} style={{display:'none'}} /></label></div><div className="profile-info"><h2>{user.fullName} {user.role === 'Scout' && (user.isVerified ? <span style={{background:'#dcfce7', color:'#166534', fontSize:12, padding:'2px 8px', borderRadius:10}}>✅ Verified Scout</span> : <span style={{background:'#fef3c7', color:'#92400e', fontSize:12, padding:'2px 8px', borderRadius:10}}>⚠️ Unverified</span>)}</h2><p>{user.email} • {user.location || user.province || 'Zambia'}</p><span className="badge">{user.role === 'Scout' ? `🔎 Scout • ${shortlist.length} Shortlisted` : user.role === 'Admin' ? '👑 Admin' : `⚽ ${user.position || 'Talent'} • ${user.age || ''} yrs`}</span></div></div>

      {user.role === 'Talent' && (
  <TalentProfileForm
    onSaved={(profile) => {
      const updatedUser = normalizeUser({
        ...user,
        ...profile,
        location: profile.province ?? profile.Province ?? user.province ?? user.location,
      })

      localStorage.setItem('zambezi-user', JSON.stringify(updatedUser))
      setUser(updatedUser)
      setRefreshKey(k => k + 1)
    }}
  />
)}

      {user.role === 'Talent' && (
        <div style={{background:'#FFF8E7', padding:16, borderRadius:16, marginBottom:16, boxShadow:'0 4px 12px rgba(0,0,0,0.08)', border:'1px solid #FDE68A'}}>
          <h3 style={{margin:'0 0 4px'}}>📩 Contact Requests {pendingRequests.length > 0 && <span style={{background:'#e11d48', color:'white', fontSize:12, padding:'2px 8px', borderRadius:10}}>{pendingRequests.length} new</span>}</h3>
          <div style={{background:'#fef2f2', border:'1px solid #fecaca', padding:'10px', borderRadius:10, fontSize:12, marginBottom:10}}>🛡️ <b>SAFETY:</b> Zambezi Talent will NEVER ask you to pay for a trial. If a scout asks for money, Decline + Report. Real scouts are <b>✅ Verified</b>.</div>
          <p style={{margin:'0 0 12px', color:'#666', fontSize:13}}>Accept only if you trust them. Never send money for a trial.</p>
          {contactRequests.length === 0 && <p style={{color:'#999', fontSize:13, margin:0}}>No requests yet.</p>}
          {contactRequests.map(r => (<div key={r.id} style={{border:'1px solid #FDE68A', borderRadius:12, padding:12, marginBottom:8, background: r.status === 'Pending' ? '#fff7ed' : 'white'}}><div style={{display:'flex', justifyContent:'space-between'}}><div><b>{r.scoutName} {r.scoutIsVerified ? <span style={{background:'#dcfce7', color:'#166534', fontSize:11, padding:'2px 6px', borderRadius:10}}>✅ Verified Scout</span> : <span style={{background:'#fef3c7', color:'#92400e', fontSize:11, padding:'2px 6px', borderRadius:10}}>⚠️ Unverified - Be Careful</span>}</b><div style={{fontSize:12, color:'#666'}}>{r.scoutEmail}{r.scoutPhone ? ` • 📱 ${r.scoutPhone}` : ''}</div><div style={{fontSize:12, color:'#666', marginTop:4}}>{r.message}</div></div><span style={{fontSize:11, fontWeight:700, padding:'3px 8px', borderRadius:10, background: r.status === 'Accepted' ? '#dcfce7' : r.status === 'Declined' ? '#fee2e2' : '#fef3c7'}}>{r.status}</span></div>{r.status === 'Pending' && (<div style={{display:'flex', gap:8, marginTop:10}}><button onClick={() => respondRequest(r.id, 'Accepted')} style={{flex:1, background:'#1a7a2e', color:'white', border:'none', padding:'10px', borderRadius:10, fontWeight:700, cursor:'pointer'}}>✅ Accept</button><button onClick={() => respondRequest(r.id, 'Declined')} style={{flex:1, background:'#e5e7eb', border:'none', padding:'10px', borderRadius:10, fontWeight:700, cursor:'pointer'}}>❌ Decline</button></div>)}{r.status === 'Accepted' && (<div style={{marginTop:12, background:'#f0fdf4', border:'1px solid #bbf7d0', borderRadius:10, padding:12}}><b style={{fontSize:13}}>✅ You accepted — Contact {r.scoutName}:</b><div style={{display:'flex', gap:8, marginTop:8, flexWrap:'wrap'}}><a href={`mailto:${r.scoutEmail}?subject=Zambezi Talent - ${user.fullName}&body=Hi ${r.scoutName}, I accepted your contact request on Zambezi Talent.`} style={{flex:1, textAlign:'center', background:'#1a7a2e', color:'white', padding:'10px', borderRadius:10, fontWeight:700, fontSize:13, textDecoration:'none'}}>📧 Email Scout</a>{r.scoutPhone && <a href={toWhatsAppLink(r.scoutPhone)} target="_blank" rel="noreferrer" style={{flex:1, textAlign:'center', background:'#25D366', color:'white', padding:'10px', borderRadius:10, fontWeight:700, fontSize:13, textDecoration:'none'}}>📱 WhatsApp</a>}<button onClick={() => copyToClipboard(r.scoutEmail)} style={{flex:1, background:'white', border:'1px solid #ddd', padding:'10px', borderRadius:10, fontWeight:700, fontSize:13, cursor:'pointer'}}>📋 Copy Email</button></div><p style={{fontSize:11, color:'#666', margin:'8px 0 0'}}>Only contact on official numbers. Never send money for trials.</p></div>)}</div>))}
        </div>
      )}

      {user.role === 'Talent' && (
        <div style={{background:'#FFF8E7', padding:16, borderRadius:16, marginBottom:16, boxShadow:'0 4px 12px rgba(0,0,0,0.08)', border:'1px solid #FDE68A'}}>
          <h3 style={{margin:'0 0 4px'}}>📅 Trial Invites {pendingTrials.length > 0 && <span style={{background:'#2563eb', color:'white', fontSize:12, padding:'2px 8px', borderRadius:10}}>{pendingTrials.length} new</span>}</h3>
          <div style={{background:'#fef2f2', border:'1px solid #fecaca', padding:'10px', borderRadius:10, fontSize:12, marginBottom:10}}>🚨 <b>NEVER SEND MONEY.</b> No trial costs money. If they ask for transport / kit / registration fee, it's a SCAM. Decline immediately.</div>
          <p style={{margin:'0 0 12px', color:'#666', fontSize:13}}>Scouts can only invite you after you accepted their contact.</p>
          {trialInvites.length === 0 && <p style={{color:'#999', fontSize:13, margin:0}}>No trial invites yet.</p>}
          {trialInvites.map(t => (
            <div key={t.id} style={{border:'1px solid #FDE68A', borderRadius:12, padding:12, marginBottom:8, background: t.status === 'Pending' ? '#eff6ff' : 'white'}}>
              <div style={{display:'flex', justifyContent:'space-between'}}><div><b>📅 {t.trialDate} at {t.trialTime}</b><div style={{fontSize:13}}>📍 {t.location}</div><div style={{fontSize:12, color:'#666', marginTop:4}}>From: {t.scoutName} {t.scoutIsVerified ? '✅ Verified' : '⚠️ Unverified'} ({t.scoutEmail})</div><div style={{fontSize:12, color:'#666'}}>{t.message}</div></div><span style={{fontSize:11, fontWeight:700, padding:'3px 8px', borderRadius:10, height:'fit-content', background: t.status === 'Accepted' ? '#dcfce7' : t.status === 'Declined' ? '#fee2e2' : '#fef3c7'}}>{t.status}</span></div>
              {t.status === 'Pending' && (<div style={{display:'flex', gap:8, marginTop:10}}><button onClick={() => respondTrial(t.id, 'Accepted')} style={{flex:1, background:'#2563eb', color:'white', border:'none', padding:'10px', borderRadius:10, fontWeight:700, cursor:'pointer'}}>✅ Accept Trial</button><button onClick={() => respondTrial(t.id, 'Declined')} style={{flex:1, background:'#e5e7eb', border:'none', padding:'10px', borderRadius:10, fontWeight:700, cursor:'pointer'}}>❌ Decline</button></div>)}
              {t.status === 'Accepted' && <div style={{marginTop:10, background:'#dcfce7', padding:10, borderRadius:10, fontSize:13, fontWeight:700}}>✅ You accepted this trial — See you at {t.location} on {t.trialDate} at {t.trialTime}</div>}
            </div>
          ))}
        </div>
      )}

      {user.role === 'Talent' && (<div style={{background:'#FFF8E7', padding:16, borderRadius:16, marginBottom:16, boxShadow:'0 4px 12px rgba(0,0,0,0.08)', border:'1px solid #FDE68A'}}><h3 style={{margin:'0 0 8px'}}>🎥 My Highlights</h3><p style={{margin:'0 0 10px', color:'#666', fontSize:13}}>Upload real clips (max 100s each, up to 5)</p><label style={{display:'block', background: myClipUrls.length >= 5 ? '#999' : '#1a7a2e', color:'white', textAlign:'center', padding:'12px', borderRadius:10, fontWeight:700, cursor:'pointer'}}>{uploading ? '⏳ Saving...' : myClipUrls.length >= 5 ? '✅ You have 5/5 clips' : `📹 Upload Clip (${myClipUrls.length}/5)`}<input type="file" accept="video/*" onChange={handleClipUpload} style={{display:'none'}} disabled={uploading || myClipUrls.length >= 5} /></label>{myClipUrls.map((clip, i) => (<div key={clip.id} style={{position:'relative', marginTop:12}}><video style={{width:'100%', height:220, borderRadius:12, background:'black'}} src={clip.secureUrl} controls playsInline /><button onClick={() => handleDeleteClip(clip.id, i)} style={{position:'absolute', top:8, right:8, background:'red', color:'white', border:'none', borderRadius:20, padding:'6px 10px', cursor:'pointer', fontSize:12}}>🗑️ Delete Clip {i+1}</button></div>))}<p style={{margin:'16px 0 10px', color:'#666', fontSize:13}}>Or paste a YouTube link</p><div style={{display:'flex', gap:8}}><input style={{flex:1, padding:'10px 12px', borderRadius:10, border:'1px solid #FDE68A', background:'white'}} placeholder="https://youtube.com/watch?v=..." value={videoInput} onChange={e => setVideoInput(e.target.value)} /><button className="btn btn-primary" onClick={handleSaveVideo} style={{margin:0}}>Save Link</button></div>{myClipUrls.length === 0 && getVideo(user.id) && getYouTubeEmbed(getVideo(user.id)) && (<iframe style={{width:'100%', height:220, borderRadius:12, marginTop:12, border:'none'}} src={getYouTubeEmbed(getVideo(user.id))} allowFullScreen title="Highlights"></iframe>)}</div>)}

      {user.role === 'Scout' && (
        <div className="tabs zt-scout-tabs">
          <button className={`btn btn-filter ${scoutSection === 'discover' && view === 'all' ? 'active' : 'inactive'}`} onClick={() => { setScoutSection('discover'); setView('all'); }}>⚽ All Talents</button>
          <button className={`btn btn-filter ${scoutSection === 'discover' && view === 'shortlist' ? 'active' : 'inactive'}`} onClick={() => { setScoutSection('discover'); setView('shortlist'); }}>⭐ My Shortlist ({shortlist.length})</button>
          <button className={`btn btn-filter ${scoutSection === 'trials' ? 'active' : 'inactive'}`} onClick={() => setScoutSection('trials')}>📅 My Trials {mySentTrials.filter(t => t.status === 'Pending').length > 0 ? `(${mySentTrials.filter(t => t.status === 'Pending').length} pending)` : ''}</button>
        </div>
      )}

      {user.role === 'Scout' && scoutSection === 'trials' ? (
        <ScoutTrialDashboard invites={mySentTrials} onRefresh={() => setRefreshKey(key => key + 1)} />
      ) : (
        <>
          <div className="search-row"><input placeholder="🔍 Search player..." value={search} onChange={e => setSearch(e.target.value)} /><select value={filterPos} onChange={e => setFilterPos(e.target.value)}><option>All</option><option>Striker</option><option>Midfielder</option><option>Defender</option><option>Goalkeeper</option><option>Winger</option></select></div>
          <h3 style={{margin:'0 0 14px'}}>Discover Talents ({filtered.length})</h3>
          <div className="talent-grid">
            {filtered.map(t => { const isShort = shortlist.includes(t.id); const clips = clipUrls[t.id] || []; const embed = getYouTubeEmbed(getVideo(t.id)); const req = getRequestForTalent(t.id); const trial = getTrialForTalent(t.id); return (
              <div key={t.id} className={`talent-card ${isShort ? 'shortlisted' : ''}`} onClick={() => setSelectedTalent(t)} style={{ cursor: 'pointer', background: '#FFF8E7', border: '1px solid #FDE68A' }}>
                <img className="avatar-small-img" src={getPhoto(t.id)} alt={t.fullName} /><h3>{t.fullName}</h3><p>{t.position}</p><div className="meta">📍 {t.location} • {t.age} yrs</div>
                {clips.length ? clips.map((clip) => (<video key={clip.id} style={{width:'100%', height:160, borderRadius:10, margin:'10px 0', background:'black'}} src={clip.secureUrl} controls playsInline />)) : embed ? <iframe style={{width:'100%', height:160, borderRadius:10, margin:'10px 0', border:'none'}} src={embed} allowFullScreen title={t.fullName}></iframe> : <p style={{fontSize:12, color:'#999', margin:'10px 0'}}>🎥 No highlights yet</p>}
                {user.role === 'Scout' && (<>
                  <button className={`btn ${isShort ? 'btn-shortlisted' : 'btn-shortlist'}`} onClick={(e) => { e.stopPropagation(); toggleShortlist(t.id); }}>{isShort ? '⭐ Shortlisted - Tap to Remove' : '☆ Add to Shortlist'}</button>
                  {(!req || req.status === 'Declined') && (
  <button
    className="btn btn-primary"
    style={{ marginTop: 8 }}
    onClick={(e) => {
      e.stopPropagation();
      sendContactRequest(t);
    }}
  >
    📩 {req?.status === 'Declined' ? 'Request Contact Again' : 'Request to Contact'}
  </button>
)}
                  {req && req.status === 'Pending' && <button className="btn btn-secondary" style={{marginTop:8, opacity:0.7}} disabled>⏳ Requested — Waiting</button>}
                  {req && req.status === 'Accepted' && (<div style={{marginTop:8, background:'#dcfce7', padding:'12px', borderRadius:10, textAlign:'center'}} onClick={(e) => e.stopPropagation()}><b style={{fontSize:13}}>✅ Accepted — Contact {t.fullName}</b><div style={{fontSize:12, color:'#333', margin:'4px 0 8px'}}>{req.talentEmail || 'Email unavailable'}</div>{req.talentEmail && (<div style={{display:'flex', gap:6}}><a href={`mailto:${req.talentEmail}?subject=Zambezi Talent - Trial / Interest&body=Hi ${t.fullName}, I saw your profile on Zambezi Talent and would like to talk.`} style={{flex:1, background:'#1a7a2e', color:'white', padding:'9px', borderRadius:8, fontWeight:700, fontSize:12, textDecoration:'none', textAlign:'center'}}>📧 Email</a><button onClick={() => copyToClipboard(req.talentEmail!)} style={{flex:1, background:'white', border:'1px solid #ddd', padding:'9px', borderRadius:8, fontWeight:700, fontSize:12, cursor:'pointer'}}>📋 Copy</button></div>)}
                    {!trial && <button onClick={() => sendTrialInvite(t)} style={{width:'100%', marginTop:8, background:'#2563eb', color:'white', border:'none', padding:'10px', borderRadius:8, fontWeight:700, cursor:'pointer'}}>📅 Send Trial Invite</button>}
                    {trial && trial.status === 'Pending' && <div style={{marginTop:8, background:'#fef3c7', padding:10, borderRadius:8, fontSize:12}}><b>⏳ Trial Pending</b><div>📅 {trial.trialDate} at {trial.trialTime}</div><div>📍 {trial.location}</div></div>}
                    {trial && trial.status === 'Accepted' && <div style={{marginTop:8, background:'#dcfce7', padding:10, borderRadius:8, fontSize:12, fontWeight:700}}>✅ Trial Accepted!<div>📅 {trial.trialDate} at {trial.trialTime}</div><div>📍 {trial.location}</div></div>}
                    {trial && trial.status === 'Declined' && <div style={{marginTop:8, background:'#fee2e2', padding:10, borderRadius:8, fontSize:12}}>❌ Trial Declined — <button onClick={() => sendTrialInvite(t)} style={{background:'none', border:'none', color:'#2563eb', fontWeight:700, cursor:'pointer', textDecoration:'underline'}}>Send Another?</button></div>}
                  </div>)}
                  {req && req.status === 'Declined' && <div style={{marginTop:8, background:'#fee2e2', padding:'10px', borderRadius:10, fontSize:13, textAlign:'center'}}>❌ Declined by Talent</div>}
                </>)}
              </div>)})}
          </div>
          {filtered.length === 0 && <p style={{textAlign:'center', color:'#aaa', marginTop:30}}>No players found.</p>}
        </>
      )}
      <ContactRequestDialog
        talent={contactDialogTalent}
        phone={contactPhone}
        message={contactMessage}
        sending={sendingContact}
        onPhoneChange={setContactPhone}
        onMessageChange={setContactMessage}
        onClose={() => setContactDialogTalent(null)}
        onSubmit={submitContactRequest}
      />
      <TrialInviteDialog
        talent={trialDialogTalent}
        date={trialDate}
        time={trialTime}
        location={trialLocation}
        message={trialMessage}
        minDate={getLocalDateString()}
        sending={sendingTrial}
        error={trialError}
        onDateChange={setTrialDate}
        onTimeChange={setTrialTime}
        onLocationChange={setTrialLocation}
        onMessageChange={setTrialMessage}
        onClose={() => { if (!sendingTrial) { setTrialDialogTalent(null); setTrialError(''); } }}
        onSubmit={submitTrialInvite}
      />
    </div>
  )
}