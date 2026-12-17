import { createContext, useContext, useEffect, useState } from 'react'
import { BrowserRouter, Navigate, NavLink, Route, Routes, useNavigate, useParams } from 'react-router-dom'
import axios from 'axios'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { CalendarDays, ChevronRight, LogOut, Menu, MoonStar, Sparkles, UserRound, FileText, LayoutDashboard, Clock3, MapPin, LoaderCircle, AlertCircle } from 'lucide-react'
import './App.css'

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api' })
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('astrology_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})
const AuthContext = createContext(null)
const useAuth = () => useContext(AuthContext)

function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    const token = localStorage.getItem('astrology_token')
    if (!token) return setLoading(false)
    api.get('/auth/me').then(({ data }) => setUser(data.user)).catch(() => localStorage.removeItem('astrology_token')).finally(() => setLoading(false))
  }, [])
  const loginSession = (token, nextUser) => { localStorage.setItem('astrology_token', token); setUser(nextUser) }
  const logout = () => { localStorage.removeItem('astrology_token'); setUser(null) }
  return <AuthContext.Provider value={{ user, loading, loginSession, logout }}>{children}</AuthContext.Provider>
}

function Button({ children, variant = 'primary', className = '', ...props }) {
  return <button className={`btn btn-${variant} ${className}`} {...props}>{children}</button>
}
function Card({ children, className = '' }) { return <div className={`card ${className}`}>{children}</div> }
function FieldError({ children }) { return children ? <span className="field-error">{children}</span> : null }
function AuthShell({ children, title, subtitle }) {
  return <main className="auth-page"><div className="auth-orb auth-orb-one" /><div className="auth-orb auth-orb-two" /><div className="auth-brand"><MoonStar size={25} /><span>Astera</span></div><Card className="auth-card"><div className="auth-heading"><div className="auth-icon"><Sparkles size={20} /></div><h1>{title}</h1><p>{subtitle}</p></div>{children}</Card></main>
}

const registerSchema = z.object({ name: z.string().min(2, 'Name must be at least 2 characters'), email: z.string().email('Enter a valid email'), password: z.string().min(8, 'Password must be at least 8 characters') })
function Register() {
  const { loginSession, user } = useAuth(); const navigate = useNavigate(); const [serverError, setServerError] = useState('')
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(registerSchema) })
  if (user) return <Navigate to="/dashboard" replace />
  const submit = async (values) => { setServerError(''); try { const { data } = await api.post('/auth/register', values); loginSession(data.token, data.user); navigate('/dashboard') } catch (err) { setServerError(err.response?.data?.message || 'Unable to register') } }
  return <AuthShell title="Create your account" subtitle="Begin your journey through the stars"><form className="form" onSubmit={handleSubmit(submit)}>
    {serverError && <div className="alert error"><AlertCircle size={16} />{serverError}</div>}
    <label>Full name<input {...register('name')} placeholder="Aarav Sharma" /></label><FieldError>{errors.name?.message}</FieldError>
    <label>Email address<input {...register('email')} type="email" placeholder="you@example.com" /></label><FieldError>{errors.email?.message}</FieldError>
    <label>Password<input {...register('password')} type="password" placeholder="At least 8 characters" /></label><FieldError>{errors.password?.message}</FieldError>
    <Button type="submit" disabled={isSubmitting}>{isSubmitting ? <LoaderCircle className="spin" size={18} /> : null}{isSubmitting ? 'Creating account...' : 'Create account'}<ChevronRight size={17} /></Button>
  </form><p className="auth-switch">Already have an account? <NavLink to="/login">Sign in</NavLink></p></AuthShell>
}

const loginSchema = z.object({ email: z.string().email('Enter a valid email'), password: z.string().min(1, 'Password is required') })
function Login() {
  const { loginSession, user } = useAuth(); const navigate = useNavigate(); const [serverError, setServerError] = useState('')
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(loginSchema) })
  if (user) return <Navigate to="/dashboard" replace />
  const submit = async (values) => { setServerError(''); try { const { data } = await api.post('/auth/login', values); loginSession(data.token, data.user); navigate('/dashboard') } catch (err) { setServerError(err.response?.data?.message || 'Unable to sign in') } }
  return <AuthShell title="Welcome back" subtitle="Continue your cosmic journey"><form className="form" onSubmit={handleSubmit(submit)}>
    {serverError && <div className="alert error"><AlertCircle size={16} />{serverError}</div>}
    <label>Email address<input {...register('email')} type="email" placeholder="you@example.com" /></label><FieldError>{errors.email?.message}</FieldError>
    <label>Password<input {...register('password')} type="password" placeholder="Your password" /></label><FieldError>{errors.password?.message}</FieldError>
    <Button type="submit" disabled={isSubmitting}>{isSubmitting ? <LoaderCircle className="spin" size={18} /> : null}{isSubmitting ? 'Signing in...' : 'Sign in'}<ChevronRight size={17} /></Button>
  </form><p className="auth-switch">New to Astera? <NavLink to="/register">Create account</NavLink></p></AuthShell>
}

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="full-loader"><LoaderCircle className="spin" /></div>
  return user ? children : <Navigate to="/login" replace />
}

function Layout({ children }) {
  const { user, logout } = useAuth(); const [open, setOpen] = useState(false); const navigate = useNavigate()
  const nav = [['/dashboard', LayoutDashboard, 'Dashboard'], ['/birth-details', Sparkles, 'New report'], ['/reports', FileText, 'Previous reports'], ['/profile', UserRound, 'Profile']]
  return <div className="app-shell"><aside className={`sidebar ${open ? 'open' : ''}`}>
    <NavLink className="brand" to="/dashboard" onClick={() => setOpen(false)}><span className="brand-mark"><MoonStar size={20} /></span><span>Astera</span></NavLink>
    <nav>{nav.map(([to, Icon, label]) => <NavLink key={to} to={to} onClick={() => setOpen(false)} className={({ isActive }) => isActive ? 'active' : ''}><Icon size={18} /><span>{label}</span></NavLink>)}</nav>
    <button className="logout" onClick={() => { logout(); navigate('/login') }}><LogOut size={18} />Sign out</button>
  </aside>{open && <button className="overlay" aria-label="Close menu" onClick={() => setOpen(false)} />}<main className="main"><header><button className="menu-btn" onClick={() => setOpen(true)}><Menu size={22} /></button><div className="header-user"><span>{user?.name?.charAt(0)?.toUpperCase()}</span><p>{user?.name}</p></div></header><div className="content">{children}</div></main></div>
}

function Dashboard() {
  const { user } = useAuth(); const [reports, setReports] = useState([]); const [loading, setLoading] = useState(true)
  useEffect(() => { api.get('/astrology/reports').then(({ data }) => setReports(data.reports)).finally(() => setLoading(false)).catch(() => setLoading(false)) }, [])
  return <>
    <section className="welcome"><div><span className="eyebrow">YOUR COSMIC SPACE</span><h1>Good to see you, {user?.name?.split(' ')[0]}</h1><p>The universe has a new message waiting for you.</p></div><div className="zodiac-wheel"><MoonStar size={38} /></div></section>
    <div className="dashboard-grid"><Card className="generate-card"><div className="generate-icon"><Sparkles size={24} /></div><div><span className="eyebrow">NEW READING</span><h2>Generate your astrology report</h2><p>Discover planetary placements, your ascendant and birth chart insights.</p></div><NavLink className="btn btn-primary" to="/birth-details">Enter birth details<ChevronRight size={17} /></NavLink></Card><Card className="stat-card"><span className="eyebrow">REPORTS</span><strong>{loading ? '—' : reports.length}</strong><p>saved readings</p></Card></div>
    <section className="section"><div className="section-title"><h2>Recent reports</h2><NavLink to="/reports">View all</NavLink></div>{loading ? <ReportSkeleton /> : reports.length === 0 ? <EmptyState /> : <div className="report-list">{reports.slice(0, 3).map((report) => <ReportRow key={report.id} report={report} />)}</div>}</section>
  </>
}

const birthSchema = z.object({
  fullName: z.string().min(2, 'Full name is required'),
  birthDate: z.string().min(1, 'Birth date is required'),
  birthTime: z.string().min(1, 'Birth time is required'),
  birthLocation: z.string().min(2, 'Select your birth city')
})

function formatLocation(city) {
  return [city.name, city.admin1, city.country].filter(Boolean).join(', ')
}

function calculateUtcOffset(timeZone, birthDate, birthTime) {
  if (!timeZone || !birthDate || !birthTime) return null
  const [year, month, date] = birthDate.split('-').map(Number)
  const [hours, minutes] = birthTime.split(':').map(Number)
  const utcAsIfLocal = Date.UTC(year, month - 1, date, hours, minutes, 0)

  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23'
  }).formatToParts(new Date(utcAsIfLocal))
  const values = Object.fromEntries(parts.filter((part) => part.type !== 'literal').map((part) => [part.type, Number(part.value)]))
  const representedUtc = Date.UTC(values.year, values.month - 1, values.day, values.hour, values.minute, values.second)
  const offsetMinutes = (representedUtc - utcAsIfLocal) / 60000
  return offsetMinutes / 60
}

async function resolveTimezone(latitude, longitude) {
  try {
    const { data } = await axios.get('https://api.open-meteo.com/v1/forecast', {
      params: { latitude, longitude, timezone: 'auto', forecast_days: 1 }
    })
    return data.timezone || null
  } catch {
    return null
  }
}

function BirthDetails() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [serverError, setServerError] = useState('')
  const [locationQuery, setLocationQuery] = useState('')
  const [locationResults, setLocationResults] = useState([])
  const [selectedLocation, setSelectedLocation] = useState(null)
  const [locationLoading, setLocationLoading] = useState(false)
  const [locationError, setLocationError] = useState('')
  const [locationOpen, setLocationOpen] = useState(false)
  const [timezoneLoading, setTimezoneLoading] = useState(false)

  const { register, handleSubmit, setValue, watch, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(birthSchema),
    defaultValues: { fullName: user?.name || '', birthLocation: '' }
  })
  const birthDate = watch('birthDate')
  const birthTime = watch('birthTime')

  useEffect(() => {
    const query = locationQuery.trim()
    setLocationError('')
    if (query.length < 2) {
      setLocationResults([])
      setLocationLoading(false)
      return
    }
    const timer = window.setTimeout(async () => {
      setLocationLoading(true)
      try {
        const { data } = await axios.get('https://geocoding-api.open-meteo.com/v1/search', {
          params: { name: query, count: 8, language: 'en', format: 'json' }
        })
        setLocationResults(data.results || [])
      } catch {
        setLocationError('Location search is unavailable. Please try again.')
        setLocationResults([])
      } finally {
        setLocationLoading(false)
      }
    }, 350)
    return () => window.clearTimeout(timer)
  }, [locationQuery])

  useEffect(() => {
    if (!selectedLocation) return
    if (!birthDate || !birthTime) return
    setTimezoneLoading(true)
    resolveTimezone(selectedLocation.latitude, selectedLocation.longitude).then((timezoneIana) => {
      if (timezoneIana) setSelectedLocation((current) => current ? { ...current, timezoneIana } : current)
    }).finally(() => setTimezoneLoading(false))
  }, [selectedLocation?.latitude, selectedLocation?.longitude, birthDate, birthTime])

  const selectLocation = async (city) => {
    const displayName = formatLocation(city)
    setLocationQuery(displayName)
    setLocationOpen(false)
    setLocationError('')
    setTimezoneLoading(true)
    setValue('birthLocation', displayName, { shouldValidate: true })
    const timezoneIana = city.timezone || await resolveTimezone(city.latitude, city.longitude)
    setSelectedLocation({
      name: city.name,
      country: city.country,
      admin1: city.admin1,
      displayName,
      latitude: city.latitude,
      longitude: city.longitude,
      timezoneIana
    })
    setTimezoneLoading(false)
  }

  const submit = async (values) => {
    setServerError('')
    if (!selectedLocation?.latitude || !selectedLocation?.longitude) {
      setServerError('Please select a birth city from the location suggestions.')
      return
    }
    let timezoneIana = selectedLocation.timezoneIana
    if (!timezoneIana) timezoneIana = await resolveTimezone(selectedLocation.latitude, selectedLocation.longitude)
    if (!timezoneIana) {
      setServerError('Unable to determine the timezone for the selected city.')
      return
    }
    const utcOffset = calculateUtcOffset(timezoneIana, values.birthDate, values.birthTime)
    if (utcOffset === null) {
      setServerError('Unable to calculate the UTC offset for the selected birth details.')
      return
    }
    try {
      const { data } = await api.post('/astrology/generate', {
        fullName: values.fullName,
        birthDate: values.birthDate,
        birthTime: values.birthTime,
        birthLocation: selectedLocation.displayName,
        latitude: selectedLocation.latitude,
        longitude: selectedLocation.longitude,
        timezone: utcOffset,
        timezoneIana,
        utcOffset
      })
      navigate(`/report/${data.id}`)
    } catch (err) {
      setServerError(err.response?.data?.message || 'Unable to generate report')
    }
  }

  const utcOffset = selectedLocation?.timezoneIana
    ? calculateUtcOffset(selectedLocation.timezoneIana, birthDate, birthTime)
    : null

  return <><div className="page-heading"><div><span className="eyebrow">BIRTH CHART</span><h1>Enter birth details</h1><p>We will calculate the location and timezone automatically.</p></div></div><Card className="birth-card"><form className="birth-form" onSubmit={handleSubmit(submit)}>
    {serverError && <div className="alert error"><AlertCircle size={16} />{serverError}</div>}
    <div className="form-grid">
      <label className="span-2"><UserRound size={15} />Full name<input {...register('fullName')} placeholder="Aarav Sharma" /></label><FieldError>{errors.fullName?.message}</FieldError>
      <label><CalendarDays size={15} />Birth date<input type="date" {...register('birthDate')} /></label><FieldError>{errors.birthDate?.message}</FieldError>
      <label><Clock3 size={15} />Birth time<input type="time" {...register('birthTime')} /></label><FieldError>{errors.birthTime?.message}</FieldError>
      <div className="location-field span-2">
        <label><MapPin size={15} />Birth location</label>
        <div className="location-input-wrap">
          <input
            value={locationQuery}
            onChange={(event) => {
              setLocationQuery(event.target.value)
              setLocationOpen(true)
              setSelectedLocation(null)
              setValue('birthLocation', event.target.value, { shouldValidate: true })
            }}
            onFocus={() => locationQuery.length >= 2 && setLocationOpen(true)}
            placeholder="Search for a city"
            autoComplete="off"
          />
          {locationLoading && <LoaderCircle className="spin location-spinner" size={17} />}
        </div>
        {locationOpen && locationQuery.trim().length >= 2 && (
          <div className="location-menu">
            {locationLoading && <div className="location-state">Searching cities...</div>}
            {!locationLoading && locationError && <div className="location-state location-error">{locationError}</div>}
            {!locationLoading && !locationError && locationResults.length === 0 && <div className="location-state">No matching cities found</div>}
            {!locationLoading && locationResults.map((city) => (
              <button type="button" key={`${city.id}-${city.latitude}-${city.longitude}`} onClick={() => selectLocation(city)}>
                <MapPin size={15} /><span><strong>{city.name}</strong><small>{[city.admin1, city.country].filter(Boolean).join(', ')}</small></span>
              </button>
            ))}
          </div>
        )}
        {selectedLocation && (
          <div className="selected-location"><MapPin size={15} /><span><strong>{selectedLocation.name}</strong>, {selectedLocation.admin1 ? `${selectedLocation.admin1}, ` : ''}{selectedLocation.country}</span></div>
        )}
        {timezoneLoading && <div className="timezone-status"><LoaderCircle className="spin" size={14} />Determining timezone...</div>}
        {!timezoneLoading && selectedLocation?.timezoneIana && utcOffset !== null && (
          <div className="timezone-status">Timezone: {selectedLocation.timezoneIana} • UTC {utcOffset >= 0 ? '+' : ''}{utcOffset}</div>
        )}
        <FieldError>{errors.birthLocation?.message}</FieldError>
      </div>
    </div><div className="form-actions"><Button type="button" variant="secondary" onClick={() => navigate(-1)}>Cancel</Button><Button type="submit" disabled={isSubmitting || timezoneLoading}>{isSubmitting ? <LoaderCircle className="spin" size={18} /> : <Sparkles size={17} />}{isSubmitting ? 'Reading the stars...' : 'Generate report'}</Button></div>
  </form></Card></>
}

function PlanetTable({ data }) {
  if (!data) return null
  const names = ['Ascendant', 'Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu']
  return <div className="planet-grid">{names.map((name) => { const planet = data[name]; if (!planet) return null; return <Card className="planet-card" key={name}><span>{name}</span><strong>{planet.zodiac_sign_name || '—'}</strong><p>{planet.nakshatra_name ? `${planet.nakshatra_name} • Pada ${planet.nakshatra_pada || '—'}` : `House ${planet.house_number || '—'}`}</p></Card> })}</div>
}
function ReportPage() {
  const { id } = useParams(); const [report, setReport] = useState(null); const [loading, setLoading] = useState(true); const [error, setError] = useState('')
  useEffect(() => { api.get(`/astrology/reports/${id}`).then(({ data }) => setReport(data.report)).catch((err) => setError(err.response?.data?.message || 'Unable to load report')).finally(() => setLoading(false)) }, [id])
  if (loading) return <ReportSkeleton />; if (error) return <Card className="empty-state"><AlertCircle /><h2>Could not load report</h2><p>{error}</p></Card>
  const data = report.reportData?.output || report.reportData
  return <><div className="page-heading"><div><span className="eyebrow">ASTROLOGY REPORT</span><h1>Your celestial blueprint</h1><p>{report.birthLocation} • {new Date(`${report.birthDate}T${report.birthTime}`).toLocaleDateString()}</p></div></div><Card className="report-hero"><div className="large-wheel"><MoonStar size={64} /></div><div><span className="eyebrow">ASCENDANT</span><h2>{data?.Ascendant?.zodiac_sign_name || 'Your chart'}</h2><p>{data?.Ascendant?.nakshatra_name ? `Nakshatra: ${data.Ascendant.nakshatra_name}` : 'Planetary placements from the live astrology provider'}</p></div></Card><div className="section-title"><h2>Planetary placements</h2></div><PlanetTable data={data} /></>
}
function PreviousReports() {
  const [reports, setReports] = useState([]); const [loading, setLoading] = useState(true); const [error, setError] = useState('')
  useEffect(() => { api.get('/astrology/reports').then(({ data }) => setReports(data.reports)).catch((err) => setError(err.response?.data?.message || 'Unable to load reports')).finally(() => setLoading(false)) }, [])
  return <><div className="page-heading"><div><span className="eyebrow">HISTORY</span><h1>Previous reports</h1><p>Revisit the insights you have saved.</p></div></div>{loading ? <ReportSkeleton /> : error ? <Card className="empty-state"><AlertCircle /><h2>Unable to load reports</h2><p>{error}</p></Card> : reports.length === 0 ? <EmptyState /> : <div className="report-list">{reports.map((report) => <ReportRow key={report.id} report={report} />)}</div>}</>
}
function ReportRow({ report }) { return <NavLink className="report-row" to={`/report/${report.id}`}><div className="report-row-icon"><MoonStar size={20} /></div><div><strong>{report.birthLocation}</strong><p>{report.birthDate} at {report.birthTime}</p></div><span>{new Date(report.createdAt).toLocaleDateString()}</span><ChevronRight size={18} /></NavLink> }
function ReportSkeleton() { return <div className="report-list">{[1,2,3].map((n) => <div className="skeleton" key={n}><div /><span /></div>)}</div> }
function EmptyState() { return <Card className="empty-state"><div className="empty-icon"><FileText size={24} /></div><h2>No reports yet</h2><p>Generate your first chart to begin your astrological journey.</p><NavLink className="btn btn-primary" to="/birth-details">Create report<ChevronRight size={17} /></NavLink></Card> }
function Profile() { const { user } = useAuth(); return <><div className="page-heading"><div><span className="eyebrow">ACCOUNT</span><h1>Profile</h1><p>Manage your Astera account.</p></div></div><Card className="profile-card"><div className="profile-avatar">{user?.name?.charAt(0)?.toUpperCase()}</div><div><span className="eyebrow">MEMBER</span><h2>{user?.name}</h2><p>{user?.email}</p></div></Card></> }

function AppRoutes() { return <Routes><Route path="/login" element={<Login />} /><Route path="/register" element={<Register />} /><Route path="/*" element={<ProtectedRoute><Layout><Routes><Route path="/dashboard" element={<Dashboard />} /><Route path="/birth-details" element={<BirthDetails />} /><Route path="/report/:id" element={<ReportPage />} /><Route path="/reports" element={<PreviousReports />} /><Route path="/profile" element={<Profile />} /><Route path="*" element={<Navigate to="/dashboard" replace />} /></Routes></Layout></ProtectedRoute>} /></Routes> }
export default function App() { return <BrowserRouter><AuthProvider><AppRoutes /></AuthProvider></BrowserRouter> }
