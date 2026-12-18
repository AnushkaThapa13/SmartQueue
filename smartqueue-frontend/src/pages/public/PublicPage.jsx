import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axiosInstance from '../../api/axiosInstance';
import { clearAuth, getAuthToken, isAuthenticated } from '../../utils/authStorage';

const THEME_STORAGE_KEY = 'smartqueue_theme';

const SERVICE_SLIDES = [
  {
    title: 'Hospital & Healthcare Appointments',
    category: 'Healthcare Counters',
    caption: 'Check live token progress before heading to outpatient registration or diagnostics.',
    image:
      'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=1600&q=80',
  },
  {
    title: 'College Administration & Student Services',
    category: 'Campus Admin',
    caption: 'Streamline ID requests, bonafide certificates, and registrar desk visits.',
    image:
      'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=1600&q=80',
  },
  {
    title: 'Fee Payment Counters',
    category: 'Accounts & Billing',
    caption: 'Track payment desk queues in real time without standing in crowded corridors.',
    image:
      'https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=1600&q=80',
  },
  {
    title: 'Examination-Related Services',
    category: 'Exam Cell',
    caption: 'Manage admit card verification, revaluation forms, and exam cell queries smoothly.',
    image:
      'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=1600&q=80',
  },
  {
    title: 'Canteen Services',
    category: 'Dining & Pickup',
    caption: 'See peak rush hours and order/pickup flow at a glance during breaks.',
    image:
      'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1600&q=80',
  },
  {
    title: 'Stationery Shops',
    category: 'Campus Supplies',
    caption: 'Plan quick visits for lab manuals, printouts, and academic supplies.',
    image:
      'https://images.unsplash.com/photo-1456735190827-d1262f71b8a3?auto=format&fit=crop&w=1600&q=80',
  },
  {
    title: 'General Appointment & Queue Management',
    category: 'Live Queue Board',
    caption: 'Real-time token visibility and estimated wait times across every counter.',
    image:
      'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1600&q=80',
  },
];

function decodeJwtPayload(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    return JSON.parse(atob(padded));
  } catch {
    return null;
  }
}

function getAuthenticatedUser(hasToken) {
  if (!hasToken) {
    return { isLoggedIn: false, name: 'User' };
  }

  const candidateKeys = ['smartqueue_user', 'user', 'auth_user', 'currentUser'];
  for (const key of candidateKeys) {
    const raw = localStorage.getItem(key);
    if (!raw) continue;
    try {
      const parsed = JSON.parse(raw);
      const foundName =
        parsed?.name ||
        parsed?.fullName ||
        parsed?.username ||
        parsed?.user?.name ||
        parsed?.user?.fullName;
      if (typeof foundName === 'string' && foundName.trim()) {
        return { isLoggedIn: true, name: foundName.trim() };
      }
    } catch {
      if (raw.trim() && !raw.trim().startsWith('{')) {
        return { isLoggedIn: true, name: raw.trim() };
      }
    }
  }

  const token = getAuthToken() || '';
  const payload = decodeJwtPayload(token);
  const jwtName =
    payload?.name ||
    payload?.fullName ||
    payload?.given_name ||
    payload?.username ||
    payload?.sub;

  if (typeof jwtName === 'string' && jwtName.trim() && !jwtName.includes('@')) {
    return { isLoggedIn: true, name: jwtName.trim() };
  }

  return { isLoggedIn: true, name: 'User' };
}

function extractWaitingCount(snapshot) {
  if (!snapshot || typeof snapshot !== 'object') return null;
  if (Array.isArray(snapshot.waiting)) return snapshot.waiting.length;
  if (typeof snapshot.waitingCount === 'number') return snapshot.waitingCount;
  if (typeof snapshot.queueLength === 'number') return snapshot.queueLength;
  if (typeof snapshot.peopleWaiting === 'number') return snapshot.peopleWaiting;
  return null;
}

function getCrowdMeta(waitingCount, isDark) {
  if (typeof waitingCount !== 'number' || Number.isNaN(waitingCount)) {
    return {
      level: 'Data Unavailable',
      description: 'Live queue snapshot unavailable',
      cardBg: isDark ? '#141917' : '#f8fafc',
      innerBg: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(255, 255, 255, 0.78)',
      badgeBg: isDark ? '#1f2937' : '#e2e8f0',
      badgeText: isDark ? '#cbd5e1' : '#475569',
      borderColor: isDark ? '#334155' : '#cbd5e1',
      barColor: '#94a3b8',
      progress: 0,
    };
  }

  // Yellow – Less Queue
  if (waitingCount <= 2) {
    return {
      level: 'Less Queue',
      description: 'Very few people waiting; service is quick.',
      cardBg: isDark ? '#2f260b' : '#fef9c3',
      innerBg: isDark ? 'rgba(59, 46, 10, 0.65)' : 'rgba(255, 255, 255, 0.72)',
      badgeBg: isDark ? '#a16207' : '#fef08a',
      badgeText: isDark ? '#fef9c3' : '#854d0e',
      borderColor: isDark ? '#facc15' : '#fde047',
      barColor: '#eab308',
      progress: Math.min(100, Math.max(15, waitingCount * 20)),
    };
  }

  // Pink – Moderate Queue
  if (waitingCount <= 6) {
    return {
      level: 'Moderate Queue',
      description: 'Manageable queue line in progress.',
      cardBg: isDark ? '#341224' : '#fce7f3',
      innerBg: isDark ? 'rgba(63, 21, 40, 0.65)' : 'rgba(255, 255, 255, 0.72)',
      badgeBg: isDark ? '#be185d' : '#fbcfe8',
      badgeText: isDark ? '#fce7f3' : '#9d174d',
      borderColor: isDark ? '#f472b6' : '#f9a8d4',
      barColor: '#ec4899',
      progress: Math.min(100, waitingCount * 14),
    };
  }

  // Green – High Queue
  if (waitingCount <= 12) {
    return {
      level: 'High Queue',
      description: 'More people waiting; expect some delay.',
      cardBg: isDark ? '#0f291c' : '#dcfce7',
      innerBg: isDark ? 'rgba(18, 53, 36, 0.65)' : 'rgba(255, 255, 255, 0.72)',
      badgeBg: isDark ? '#15803d' : '#bbf7d0',
      badgeText: isDark ? '#dcfce7' : '#166534',
      borderColor: isDark ? '#4ade80' : '#86efac',
      barColor: '#22c55e',
      progress: Math.min(100, waitingCount * 8),
    };
  }

  // Blue – Completely Full
  return {
    level: 'Completely Full',
    description: 'Queue is completely full; expect long waiting times.',
    cardBg: isDark ? '#0c2438' : '#e0f2fe',
    innerBg: isDark ? 'rgba(12, 45, 72, 0.65)' : 'rgba(255, 255, 255, 0.72)',
    badgeBg: isDark ? '#0369a1' : '#bae6fd',
    badgeText: isDark ? '#e0f2fe' : '#0369a1',
    borderColor: isDark ? '#38bdf8' : '#7dd3fc',
    barColor: '#0284c7',
    progress: 100,
  };
}

export default function PublicPage() {
  const navigate = useNavigate();

  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return saved === 'dark' || saved === 'light' ? saved : 'light';
  });
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const [carouselPaused, setCarouselPaused] = useState(false);

  const [services, setServices] = useState([]);
  const [selectedServiceId, setSelectedServiceId] = useState('');
  const [snapshot, setSnapshot] = useState(null);
  const [snapshotsById, setSnapshotsById] = useState({});
  const [loadingServices, setLoadingServices] = useState(true);
  const [loadingQueue, setLoadingQueue] = useState(false);
  const [error, setError] = useState('');

  const isDark = theme === 'dark';

  useEffect(() => {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    if (carouselPaused) return;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % SERVICE_SLIDES.length);
    }, 4200);
    return () => clearInterval(timer);
  }, [carouselPaused]);

  const hasToken = isAuthenticated();
  const authUser = useMemo(() => getAuthenticatedUser(hasToken), [hasToken]);

  useEffect(() => {
    let active = true;

    async function loadServices() {
      setLoadingServices(true);
      setError('');
      try {
        const { data } = await axiosInstance.get('/services');
        if (!active) return;
        const list = Array.isArray(data) ? data : [];
        setServices(list);
        if (list.length > 0) {
          setSelectedServiceId((prev) => prev || String(list[0].id));
        }
      } catch (err) {
        if (!active) return;
        const status = err?.response?.status;
        const requestUrl = err?.config?.baseURL
          ? `${String(err.config.baseURL).replace(/\/+$/, '')}/${String(err.config.url || '/services').replace(/^\/+/, '')}`
          : `${import.meta.env.VITE_API_URL || 'http://localhost:8080/api'}/services`;
        const message =
          err?.response?.data?.message ||
          err?.message ||
          'Could not load services.';
        setError(status ? `HTTP ${status} at ${requestUrl}: ${message}` : `Request failed at ${requestUrl}: ${message}`);
      } finally {
        if (active) setLoadingServices(false);
      }
    }

    loadServices();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hasToken) {
      setSnapshot(null);
      setSnapshotsById({});
      setLoadingQueue(false);
      return;
    }
    if (!selectedServiceId) return;
    let active = true;

    async function loadSnapshot() {
      setLoadingQueue(true);
      try {
        const { data } = await axiosInstance.get(`/queues/${selectedServiceId}/snapshot`);
        if (!active) return;
        setSnapshot(data);
        setSnapshotsById((prev) => ({
          ...prev,
          [String(selectedServiceId)]: data,
        }));
      } catch {
        if (!active) return;
        setSnapshot(null);
        setSnapshotsById((prev) => ({
          ...prev,
          [String(selectedServiceId)]: null,
        }));
      } finally {
        if (active) setLoadingQueue(false);
      }
    }

    loadSnapshot();
    const interval = setInterval(loadSnapshot, 10000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [selectedServiceId, hasToken]);

  useEffect(() => {
    if (!hasToken) {
      setSnapshotsById({});
      return;
    }
    if (services.length === 0) return;
    let active = true;

    async function loadAllSnapshots() {
      const entries = await Promise.all(
        services.map(async (svc) => {
          try {
            const { data } = await axiosInstance.get(`/queues/${svc.id}/snapshot`);
            return [String(svc.id), data];
          } catch {
            return [String(svc.id), null];
          }
        })
      );
      if (!active) return;
      setSnapshotsById((prev) => ({ ...prev, ...Object.fromEntries(entries) }));
    }

    loadAllSnapshots();
    const interval = setInterval(loadAllSnapshots, 10000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [services, hasToken]);

  const handleBookOrPortal = () => {
    setMenuOpen(false);
    navigate(hasToken ? '/student/services' : '/login');
  };

  const handleLogout = () => {
    clearAuth();
    setMenuOpen(false);
    navigate('/login');
  };

  const navigateToSection = (sectionId) => {
    setMenuOpen(false);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const palette = {
    pageBg: isDark ? '#0b0e0d' : '#ffffff',
    surfaceBg: isDark ? '#141917' : '#ffffff',
    subtleBg: isDark ? '#1b221f' : '#f8fafc',
    text: isDark ? '#f8fafc' : '#0f172a',
    muted: isDark ? '#94a3b8' : '#475569',
    border: isDark ? '#27312d' : '#e2e8f0',
    accent: '#4ade80',
    accentSoftBg: isDark ? 'rgba(74, 222, 128, 0.14)' : 'rgba(74, 222, 128, 0.18)',
    accentText: isDark ? '#86efac' : '#166534',
    cardShadow: isDark
      ? '0 8px 24px rgba(0, 0, 0, 0.35)'
      : '0 8px 24px rgba(15, 23, 42, 0.06)',
  };

  const currentSlide = SERVICE_SLIDES[activeSlide];

  return (
    <div
      style={{
        width: '100%',
        minHeight: '100vh',
        background: palette.pageBg,
        color: palette.text,
        fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        transition: 'background-color 0.25s ease, color 0.25s ease',
        boxSizing: 'border-box',
      }}
    >
      <style>{`
        @keyframes sqSlideFade {
          from { opacity: 0.35; transform: scale(1.015); }
          to { opacity: 1; transform: scale(1); }
        }
        .sq-slide-img {
          animation: sqSlideFade 0.65s ease;
        }
        .sq-card:hover {
          transform: translateY(-2px);
        }
      `}</style>

      {/* 1. Header / Navigation Bar */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 30,
          width: '100%',
          background: isDark ? 'rgba(11, 14, 13, 0.92)' : 'rgba(255, 255, 255, 0.92)',
          backdropFilter: 'blur(10px)',
          borderBottom: `1px solid ${palette.border}`,
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: 1680,
            margin: '0 auto',
            padding: '14px clamp(16px, 3vw, 48px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
            flexWrap: 'wrap',
            boxSizing: 'border-box',
          }}
        >
          <a
            href="#hero"
            onClick={(e) => {
              e.preventDefault();
              navigateToSection('hero');
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 10,
              textDecoration: 'none',
              color: palette.text,
            }}
          >
            <span
              style={{
                width: 11,
                height: 11,
                borderRadius: '999px',
                background: palette.accent,
                boxShadow: `0 0 0 4px ${palette.accentSoftBg}`,
              }}
            />
            <span style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.02em' }}>
              SmartQueue
            </span>
          </a>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            {hasToken ? (
              <>
                <Link
                  to="/student"
                  style={{
                    padding: '8px 14px',
                    borderRadius: 999,
                    background: '#4ade80',
                    color: '#052e16',
                    textDecoration: 'none',
                    fontSize: 13,
                    fontWeight: 700,
                  }}
                >
                  My Dashboard
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  style={{
                    padding: '8px 14px',
                    borderRadius: 999,
                    border: `1px solid ${palette.border}`,
                    background: palette.subtleBg,
                    color: palette.text,
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMenuOpen(false)}
                  style={{
                    padding: '8px 14px',
                    borderRadius: 999,
                    border: `1px solid ${palette.border}`,
                    background: palette.subtleBg,
                    color: palette.text,
                    textDecoration: 'none',
                    fontSize: 13,
                    fontWeight: 600,
                  }}
                >
                  Sign In
                </Link>
                <Link
                  to="/login"
                  onClick={() => setMenuOpen(false)}
                  style={{
                    padding: '8px 14px',
                    borderRadius: 999,
                    background: '#4ade80',
                    color: '#052e16',
                    textDecoration: 'none',
                    fontSize: 13,
                    fontWeight: 700,
                  }}
                >
                  Login / Sign Up
                </Link>
              </>
            )}

            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
              aria-label="Toggle light or dark mode"
              style={{
                padding: '8px 14px',
                borderRadius: 999,
                border: `1px solid ${palette.border}`,
                background: palette.subtleBg,
                color: palette.text,
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
            >
              {isDark ? 'Light Mode' : 'Dark Mode'}
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              aria-expanded={menuOpen}
              style={{
                width: 42,
                height: 42,
                borderRadius: 10,
                border: `1px solid ${palette.accent}`,
                background: palette.accentSoftBg,
                color: palette.accent,
                display: 'inline-flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 5,
                cursor: 'pointer',
                transition: 'transform 0.2s ease, background-color 0.2s ease',
              }}
            >
              <span
                style={{
                  width: 18,
                  height: 2.2,
                  borderRadius: 2,
                  background: '#4ade80',
                  transform: menuOpen ? 'translateY(7.2px) rotate(45deg)' : 'none',
                  transition: 'transform 0.22s ease',
                }}
              />
              <span
                style={{
                  width: 18,
                  height: 2.2,
                  borderRadius: 2,
                  background: '#4ade80',
                  opacity: menuOpen ? 0 : 1,
                  transition: 'opacity 0.18s ease',
                }}
              />
              <span
                style={{
                  width: 18,
                  height: 2.2,
                  borderRadius: 2,
                  background: '#4ade80',
                  transform: menuOpen ? 'translateY(-7.2px) rotate(-45deg)' : 'none',
                  transition: 'transform 0.22s ease',
                }}
              />
            </button>
          </div>
        </div>
      </header>

      {/* 4. Slide-Over Hamburger Navigation Drawer */}
      {menuOpen && (
        <div
          onClick={() => setMenuOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 50,
            background: 'rgba(2, 6, 23, 0.55)',
            display: 'flex',
            justifyContent: 'flex-end',
          }}
        >
          <nav
            onClick={(e) => e.stopPropagation()}
            aria-label="Public navigation menu"
            style={{
              width: 'min(340px, 88vw)',
              height: '100%',
              background: palette.surfaceBg,
              color: palette.text,
              borderLeft: `1px solid ${palette.border}`,
              padding: 24,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              boxShadow: palette.cardShadow,
              boxSizing: 'border-box',
            }}
          >
            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingBottom: 16,
                  borderBottom: `1px solid ${palette.border}`,
                }}
              >
                <span style={{ fontWeight: 700, fontSize: 17, color: palette.text }}>
                  Navigation
                </span>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  style={{
                    border: `1px solid ${palette.accent}`,
                    background: palette.accentSoftBg,
                    color: palette.accentText,
                    borderRadius: 8,
                    padding: '4px 10px',
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Close
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 18 }}>
                {[
                  { label: 'Home', target: 'hero' },
                  { label: 'About SmartQueue', target: 'about' },
                  { label: 'Available Services', target: 'services' },
                  { label: 'How It Works', target: 'how-it-works' },
                  { label: 'Queue Status', target: 'queue-status' },
                  { label: 'Contact Us', target: 'contact' },
                ].map((item) => (
                  <button
                    key={item.target}
                    type="button"
                    onClick={() => navigateToSection(item.target)}
                    style={{
                      textAlign: 'left',
                      padding: '11px 14px',
                      borderRadius: 10,
                      border: '1px solid transparent',
                      background: 'transparent',
                      color: palette.text,
                      fontSize: 15,
                      fontWeight: 500,
                      cursor: 'pointer',
                      transition: 'all 0.18s ease',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = palette.accentSoftBg;
                      e.currentTarget.style.borderColor = palette.accent;
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'transparent';
                      e.currentTarget.style.borderColor = 'transparent';
                    }}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div
              style={{
                paddingTop: 16,
                borderTop: `1px solid ${palette.border}`,
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              {hasToken ? (
                <>
                  <Link
                    to="/student"
                    onClick={() => setMenuOpen(false)}
                    style={{
                      textAlign: 'center',
                      padding: '10px 14px',
                      borderRadius: 10,
                      background: '#4ade80',
                      color: '#052e16',
                      fontWeight: 700,
                      textDecoration: 'none',
                      fontSize: 14,
                    }}
                  >
                    My Dashboard
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    style={{
                      padding: '10px 14px',
                      borderRadius: 10,
                      border: `1px solid ${palette.border}`,
                      background: palette.subtleBg,
                      color: palette.text,
                      fontWeight: 600,
                      fontSize: 14,
                      cursor: 'pointer',
                    }}
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleBookOrPortal}
                    style={{
                      padding: '10px 14px',
                      borderRadius: 10,
                      border: `1px solid ${palette.border}`,
                      background: palette.subtleBg,
                      color: palette.text,
                      fontWeight: 600,
                      fontSize: 14,
                      cursor: 'pointer',
                    }}
                  >
                    My Dashboard (Sign In Required)
                  </button>
                  <Link
                    to="/login"
                    onClick={() => setMenuOpen(false)}
                    style={{
                      textAlign: 'center',
                      padding: '10px 14px',
                      borderRadius: 10,
                      background: '#4ade80',
                      color: '#052e16',
                      fontWeight: 700,
                      textDecoration: 'none',
                      fontSize: 14,
                    }}
                  >
                    Login / Sign Up
                  </Link>
                </>
              )}
            </div>
          </nav>
        </div>
      )}

      <main
        style={{
          width: '100%',
          maxWidth: 1680,
          margin: '0 auto',
          padding: '28px clamp(16px, 3vw, 48px) 64px',
          boxSizing: 'border-box',
        }}
      >
        {/* 2. Hero Section – SmartQueue Introduction + Moving Image Carousel */}
        <section id="hero" style={{ width: '100%', display: 'grid', gap: 24 }}>
          <div
            style={{
              width: '100%',
              padding: '28px clamp(20px, 3vw, 36px)',
              borderRadius: 16,
              background: palette.subtleBg,
              border: `1px solid ${palette.border}`,
              boxShadow: palette.cardShadow,
              boxSizing: 'border-box',
            }}
          >
            <div
              style={{
                display: 'inline-block',
                padding: '4px 12px',
                borderRadius: 999,
                background: palette.accentSoftBg,
                color: palette.accentText,
                fontSize: 12,
                fontWeight: 700,
                letterSpacing: '0.03em',
                marginBottom: 12,
              }}
            >
              SMART QUEUE PLATFORM
            </div>

            <h1
              style={{
                margin: 0,
                fontSize: 'clamp(24px, 3.6vw, 40px)',
                lineHeight: 1.2,
                fontWeight: 700,
                letterSpacing: '-0.02em',
                maxWidth: 1120,
              }}
            >
              SmartQueue simplifies appointments, reduces waiting time, and provides real-time queue
              updates for everyone.
            </h1>

            {/* 3. Personalized Welcome Section */}
            <div
              style={{
                marginTop: 20,
                paddingTop: 18,
                borderTop: `1px solid ${palette.border}`,
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 16,
              }}
            >
              <div>
                <p style={{ margin: 0, fontSize: 18, fontWeight: 700, color: palette.text }}>
                  {authUser.isLoggedIn
                    ? `Hi, ${authUser.name}! Welcome to SmartQueue.`
                    : 'Hi, User! Ready to skip the waiting line?'}
                </p>
                <p style={{ margin: '4px 0 0', fontSize: 15, color: palette.muted }}>
                  {authUser.isLoggedIn
                    ? 'Book your appointment and manage your queue without unnecessary waiting.'
                    : 'Book your appointment, get your token, and track your queue in real time.'}
                </p>
              </div>

              <button
                type="button"
                onClick={handleBookOrPortal}
                style={{
                  padding: '10px 20px',
                  borderRadius: 10,
                  border: 'none',
                  background: '#4ade80',
                  color: '#052e16',
                  fontWeight: 700,
                  fontSize: 14,
                  cursor: 'pointer',
                  transition: 'transform 0.15s ease',
                }}
              >
                {hasToken ? 'My Dashboard' : 'Sign In for My Dashboard'}
              </button>
            </div>
          </div>

          {/* Automatic Moving Image Carousel */}
          <div
            onMouseEnter={() => setCarouselPaused(true)}
            onMouseLeave={() => setCarouselPaused(false)}
            style={{
              position: 'relative',
              width: '100%',
              borderRadius: 16,
              overflow: 'hidden',
              border: `1px solid ${palette.border}`,
              boxShadow: palette.cardShadow,
              background: palette.surfaceBg,
              boxSizing: 'border-box',
            }}
          >
            <img
              key={currentSlide.title}
              src={currentSlide.image}
              alt={currentSlide.title}
              className="sq-slide-img"
              style={{
                width: '100%',
                height: 'clamp(260px, 44vw, 460px)',
                objectFit: 'cover',
                display: 'block',
              }}
            />

            <div
              style={{
                position: 'absolute',
                inset: 0,
                background:
                  'linear-gradient(to top, rgba(10, 15, 13, 0.86) 0%, rgba(10, 15, 13, 0.25) 55%, rgba(10, 15, 13, 0.05) 100%)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'flex-end',
                padding: '22px clamp(20px, 3vw, 36px)',
                color: '#ffffff',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-end',
                  justifyContent: 'space-between',
                  gap: 16,
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ maxWidth: 720 }}>
                  <span
                    style={{
                      display: 'inline-block',
                      fontSize: 12,
                      fontWeight: 700,
                      padding: '3px 10px',
                      borderRadius: 999,
                      background: 'rgba(74, 222, 128, 0.25)',
                      color: '#86efac',
                      marginBottom: 8,
                    }}
                  >
                    {currentSlide.category}
                  </span>
                  <h2 style={{ margin: 0, fontSize: 'clamp(18px, 2.5vw, 26px)', fontWeight: 700 }}>
                    {currentSlide.title}
                  </h2>
                  <p style={{ margin: '6px 0 0', fontSize: 14.5, color: '#e2e8f0' }}>
                    {currentSlide.caption}
                  </p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveSlide(
                        (prev) => (prev - 1 + SERVICE_SLIDES.length) % SERVICE_SLIDES.length
                      )
                    }
                    aria-label="Previous service slide"
                    style={{
                      padding: '7px 14px',
                      borderRadius: 8,
                      border: '1px solid rgba(255,255,255,0.3)',
                      background: 'rgba(15, 23, 42, 0.65)',
                      color: '#ffffff',
                      cursor: 'pointer',
                      fontWeight: 600,
                    }}
                  >
                    Prev
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveSlide((prev) => (prev + 1) % SERVICE_SLIDES.length)}
                    aria-label="Next service slide"
                    style={{
                      padding: '7px 14px',
                      borderRadius: 8,
                      border: '1px solid rgba(255,255,255,0.3)',
                      background: 'rgba(15, 23, 42, 0.65)',
                      color: '#ffffff',
                      cursor: 'pointer',
                      fontWeight: 600,
                    }}
                  >
                    Next
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
                {SERVICE_SLIDES.map((slide, idx) => {
                  const activeDot = idx === activeSlide;
                  return (
                    <button
                      key={slide.title}
                      type="button"
                      onClick={() => setActiveSlide(idx)}
                      aria-label={`Go to slide ${idx + 1}: ${slide.title}`}
                      style={{
                        width: activeDot ? 24 : 9,
                        height: 9,
                        borderRadius: 999,
                        border: 'none',
                        padding: 0,
                        cursor: 'pointer',
                        background: activeDot ? '#4ade80' : 'rgba(255, 255, 255, 0.45)',
                        transition: 'all 0.25s ease',
                      }}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {error && (
          <div
            style={{
              marginTop: 22,
              padding: 14,
              borderRadius: 10,
              background: isDark ? '#3b1219' : '#fef2f2',
              border: `1px solid ${isDark ? '#991b1b' : '#fecaca'}`,
              color: isDark ? '#fca5a5' : '#b91c1c',
              fontSize: 14,
            }}
          >
            {error}
          </div>
        )}

        {/* 5. Available Services */}
        <section id="queue-status" style={{ width: '100%', marginTop: 36 }}>
          <h2 style={{ margin: '0 0 14px', fontSize: 22, fontWeight: 700 }}>
            Available Services
          </h2>

          <div id="services" style={{ width: '100%' }}>
            {loadingServices ? (
              <p style={{ color: palette.muted }}>Loading services...</p>
            ) : error ? (
              <div
                role="alert"
                style={{
                  width: '100%',
                  padding: 20,
                  borderRadius: 12,
                  border: `1px solid ${palette.border}`,
                  background: isDark ? '#3f1d1d' : '#fef2f2',
                  color: isDark ? '#fecaca' : '#991b1b',
                  boxSizing: 'border-box',
                }}
              >
                Could not load available services: {error}
              </div>
            ) : services.length === 0 ? (
              <div
                style={{
                  width: '100%',
                  padding: 20,
                  borderRadius: 12,
                  border: `1px solid ${palette.border}`,
                  background: palette.surfaceBg,
                  color: palette.muted,
                  boxSizing: 'border-box',
                }}
              >
                No services available right now.
              </div>
            ) : (
              <div
                style={{
                  width: '100%',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                  gap: 18,
                }}
              >
                {services.map((service, index) => {
                  const deptName =
                    service.department?.name || service.departmentName || 'Campus Service';
                  const waitingCount = hasToken
                    ? extractWaitingCount(snapshotsById[String(service.id)])
                    : null;
                  const liveCrowd = hasToken ? getCrowdMeta(waitingCount, isDark) : null;
                  const pastelCards = isDark
                    ? [
                        { background: '#2f260b', border: '#facc15' },
                        { background: '#341224', border: '#f472b6' },
                        { background: '#0f291c', border: '#4ade80' },
                        { background: '#0c2438', border: '#38bdf8' },
                      ]
                    : [
                        { background: '#fef9c3', border: '#fde047' },
                        { background: '#fce7f3', border: '#f9a8d4' },
                        { background: '#dcfce7', border: '#86efac' },
                        { background: '#e0f2fe', border: '#7dd3fc' },
                      ];
                  const cardColor = liveCrowd
                    ? { background: liveCrowd.cardBg, border: liveCrowd.borderColor }
                    : pastelCards[index % pastelCards.length];

                  return (
                    <div
                      key={service.id}
                      role="link"
                      tabIndex={0}
                      onClick={() => navigate(hasToken ? `/student/book/${service.id}` : '/login')}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          navigate(hasToken ? `/student/book/${service.id}` : '/login');
                        }
                      }}
                      className="sq-card"
                      style={{
                        border: `1px solid ${cardColor.border}`,
                        borderRadius: 16,
                        padding: 18,
                        cursor: 'pointer',
                        background: cardColor.background,
                        boxShadow: palette.cardShadow,
                        transition:
                          'transform 0.2s ease, border-color 0.2s ease, background-color 0.25s ease',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: 14,
                      }}
                    >
                      <div>
                        <p
                          style={{
                            margin: '0 0 8px',
                            fontSize: 12,
                            color: isDark ? '#cbd5e1' : '#334155',
                            fontWeight: 600,
                          }}
                        >
                          {deptName}
                        </p>

                        <h3 style={{ margin: '0 0 6px', fontSize: 18, fontWeight: 700 }}>
                          {service.name}
                        </h3>
                        {service.description && (
                          <p
                            style={{
                              margin: '0 0 12px',
                              fontSize: 13.5,
                              color: isDark ? '#cbd5e1' : '#334155',
                              lineHeight: 1.45,
                            }}
                          >
                            {service.description}
                          </p>
                        )}

                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(hasToken ? `/student/book/${service.id}` : '/login');
                        }}
                        style={{
                          width: '100%',
                          padding: '10px 14px',
                          borderRadius: 10,
                          border: `1px solid ${palette.accent}`,
                          background: isDark ? 'rgba(74, 222, 128, 0.2)' : '#ffffff',
                          color: isDark ? '#bbf7d0' : '#166534',
                          fontWeight: 700,
                          fontSize: 13.5,
                          cursor: 'pointer',
                        }}
                      >
                        {hasToken ? 'Book Appointment' : 'Sign In to Book'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </section>

        {/* How It Works, About SmartQueue & Contact Us Anchors for Menu Navigation */}
        <section
          id="how-it-works"
          style={{
            width: '100%',
            marginTop: 36,
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: 18,
          }}
        >
          <div
            id="about"
            style={{
              padding: 20,
              borderRadius: 14,
              border: `1px solid ${palette.border}`,
              background: palette.surfaceBg,
            }}
          >
            <h3 style={{ margin: '0 0 8px', fontSize: 17, fontWeight: 700 }}>About SmartQueue</h3>
            <p style={{ margin: 0, fontSize: 14, color: palette.muted, lineHeight: 1.55 }}>
              Built for campus and service counters to coordinate tokens, reduce physical crowding,
              and keep visitors informed with live queue updates.
            </p>
          </div>

          <div
            style={{
              padding: 20,
              borderRadius: 14,
              border: `1px solid ${palette.border}`,
              background: palette.surfaceBg,
            }}
          >
            <h3 style={{ margin: '0 0 8px', fontSize: 17, fontWeight: 700 }}>How It Works</h3>
            <p style={{ margin: 0, fontSize: 14, color: palette.muted, lineHeight: 1.55 }}>
              Check crowd density on a service card, sign in or open your portal to book your
              appointment, and watch live token progress until it is your turn.
            </p>
          </div>

          <div
            id="contact"
            style={{
              padding: 20,
              borderRadius: 14,
              border: `1px solid ${palette.border}`,
              background: palette.surfaceBg,
            }}
          >
            <h3 style={{ margin: '0 0 8px', fontSize: 17, fontWeight: 700 }}>Contact Us</h3>
            <p style={{ margin: 0, fontSize: 14, color: palette.muted, lineHeight: 1.55 }}>
              Need assistance with counter schedules or account access? Reach out through your campus
              service desk or sign in to view your active queue support options.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}