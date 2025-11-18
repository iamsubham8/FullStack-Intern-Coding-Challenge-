import React, { useEffect, useMemo, useState } from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Routes, Route, Navigate, Link, useNavigate } from 'react-router-dom'
import './index.css'
import App from './App.jsx'

const API_BASE = 'http://localhost:4000/api'

function Field({ label, children }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <label style={{ display: 'block', marginBottom: 6 }}>{label}</label>
      {children}
    </div>
  )
}

function Navbar() {
  const navigate = useNavigate()
  const token = localStorage.getItem('token')
  const role = localStorage.getItem('role')
  return (
    <div style={{ display: 'flex', gap: 12, padding: 16, borderBottom: '1px solid #ddd' }}>
      <Link to="/">Home</Link>
      {!token && <Link to="/login">Login</Link>}
      {!token && <Link to="/signup">Signup</Link>}
      {token && <Link to="/stores">Stores</Link>}
      {token && role === 'ADMIN' && <Link to="/admin">Admin</Link>}
      {token && role === 'OWNER' && <Link to="/owner">Owner</Link>}
      {token && (
        <button onClick={() => { localStorage.clear(); navigate('/login') }}>Logout</button>
      )}
      {token && <span style={{ marginLeft: 'auto' }}>Role: {role}</span>}
    </div>
  )
}

function Login() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  async function onSubmit(e) {
    e.preventDefault()
    setError('')
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Login failed')
      localStorage.setItem('token', data.token)
      localStorage.setItem('role', data.role)
      localStorage.setItem('name', data.name)
      navigate('/stores')
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div style={{ padding: 24 }}>
      <Navbar />
      <h2>Login</h2>
      {error && <p style={{ color: 'red' }}>{error}</p>}
      <form onSubmit={onSubmit} style={{ maxWidth: 420 }}>
        <Field label="Email">
          <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required style={{ width: '100%' }} />
        </Field>
        <Field label="Password">
          <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" required style={{ width: '100%' }} />
        </Field>
        <button type="submit">Login</button>
      </form>
    </div>
  )
}

function Signup() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [address, setAddress] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  function validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  }
  function validatePassword(password) {
    return /^(?=.*[A-Z])(?=.*[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]).{8,16}$/.test(password)
  }

  async function onSubmit(e) {
    e.preventDefault()
    setError('')
    setSuccess('')
    if (name.length < 20 || name.length > 60) { setError('Name must be 20-60 chars'); return }
    if (address.length > 400) { setError('Address max 400 chars'); return }
    if (!validateEmail(email)) { setError('Invalid email'); return }
    if (!validatePassword(password)) { setError('Password 8-16, one uppercase and one special char'); return }

    try {
      const res = await fetch(`${API_BASE}/auth/signup`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, address, password })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Signup failed')
      setSuccess('Account created. Please log in.')
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div style={{ padding: 24 }}>
      <Navbar />
      <h2>Signup</h2>
      {error && <p style={{ color: 'red' }}>{error}</p>}
      {success && <p style={{ color: 'green' }}>{success}</p>}
      <form onSubmit={onSubmit} style={{ maxWidth: 520 }}>
        <Field label="Name">
          <input value={name} onChange={(e) => setName(e.target.value)} type="text" required style={{ width: '100%' }} />
        </Field>
        <Field label="Email">
          <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required style={{ width: '100%' }} />
        </Field>
        <Field label="Address">
          <textarea value={address} onChange={(e) => setAddress(e.target.value)} rows={3} style={{ width: '100%' }} />
        </Field>
        <Field label="Password">
          <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" required style={{ width: '100%' }} />
        </Field>
        <button type="submit">Create Account</button>
      </form>
    </div>
  )
}

function Stores() {
  const [q, setQ] = useState('')
  const [addr, setAddr] = useState('')
  const [sort, setSort] = useState('name')
  const [order, setOrder] = useState('asc')
  const [rows, setRows] = useState([])
  const [error, setError] = useState('')

  async function load() {
    setError('')
    try {
      const res = await fetch(`${API_BASE}/stores?${new URLSearchParams({ q, address: addr, sort, order })}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token') || ''}` },
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Fetch failed')
      setRows(data)
    } catch (err) {
      setError(err.message)
    }
  }

  useEffect(() => { load() }, [sort, order])

  async function rate(id, stars) {
    try {
      const res = await fetch(`${API_BASE}/stores/${id}/rate`, {
        method: 'POST', headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token') || ''}`
        }, body: JSON.stringify({ stars })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Rating failed')
      // Refresh list
      await load()
    } catch (err) {
      alert(err.message)
    }
  }

  return (
    <div style={{ padding: 24 }}>
      <Navbar />
      <h2>Stores</h2>
      {error && <p style={{ color: 'red' }}>{error}</p>}
      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        <input placeholder="Search name" value={q} onChange={(e) => setQ(e.target.value)} />
        <input placeholder="Search address" value={addr} onChange={(e) => setAddr(e.target.value)} />
        <select value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="name">Name</option>
          <option value="address">Address</option>
        </select>
        <select value={order} onChange={(e) => setOrder(e.target.value)}>
          <option value="asc">Asc</option>
          <option value="desc">Desc</option>
        </select>
        <button onClick={load}>Apply</button>
      </div>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            <th style={{ borderBottom: '1px solid #ccc', textAlign: 'left' }}>Store Name</th>
            <th style={{ borderBottom: '1px solid #ccc', textAlign: 'left' }}>Address</th>
            <th style={{ borderBottom: '1px solid #ccc' }}>Overall Rating</th>
            <th style={{ borderBottom: '1px solid #ccc' }}>Your Rating</th>
            <th style={{ borderBottom: '1px solid #ccc' }}>Action</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td style={{ padding: 8 }}>{r.name}</td>
              <td style={{ padding: 8 }}>{r.address}</td>
              <td style={{ textAlign: 'center' }}>{r.averageRating} ({r.ratingsCount})</td>
              <td style={{ textAlign: 'center' }}>{r.userRating ?? '-'}</td>
              <td style={{ textAlign: 'center' }}>
                <select defaultValue={r.userRating || 5} onChange={(e) => rate(r.id, Number(e.target.value))}>
                  {[1,2,3,4,5].map(n => <option key={n} value={n}>{n}</option>)}
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Admin() {
  const [metrics, setMetrics] = useState(null)
  const [users, setUsers] = useState([])
  const [stores, setStores] = useState([])
  const [filter, setFilter] = useState({ name: '', email: '', address: '', role: '' })
  const [newUser, setNewUser] = useState({ name: '', email: '', address: '', password: '', role: 'USER' })
  const [newStore, setNewStore] = useState({ name: '', email: '', address: '', ownerId: '' })
  const [error, setError] = useState('')

  const token = localStorage.getItem('token') || ''

  async function loadAll() {
    setError('')
    try {
      const mRes = await fetch(`${API_BASE}/admin/dashboard`, { headers: { Authorization: `Bearer ${token}` } })
      const uRes = await fetch(`${API_BASE}/admin/users?${new URLSearchParams(filter)}`, { headers: { Authorization: `Bearer ${token}` } })
      const sRes = await fetch(`${API_BASE}/admin/stores`, { headers: { Authorization: `Bearer ${token}` } })
      const [m, u, s] = await Promise.all([mRes.json(), uRes.json(), sRes.json()])
      setMetrics(m)
      setUsers(u)
      setStores(s)
    } catch (err) { setError(err.message) }
  }
  useEffect(() => { loadAll() }, [filter])

  async function createUser(e) {
    e.preventDefault()
    setError('')
    try {
      const res = await fetch(`${API_BASE}/admin/users`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(newUser) })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Create user failed')
      setNewUser({ name: '', email: '', address: '', password: '', role: 'USER' })
      await loadAll()
    } catch (err) { setError(err.message) }
  }

  async function createStore(e) {
    e.preventDefault()
    setError('')
    try {
      const payload = { ...newStore, ownerId: newStore.ownerId ? Number(newStore.ownerId) : undefined }
      const res = await fetch(`${API_BASE}/admin/stores`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(payload) })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Create store failed')
      setNewStore({ name: '', email: '', address: '', ownerId: '' })
      await loadAll()
    } catch (err) { setError(err.message) }
  }

  return (
    <div style={{ padding: 24 }}>
      <Navbar />
      <h2>Admin Dashboard</h2>
      {error && <p style={{ color: 'red' }}>{error}</p>}
      {metrics && (
        <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>
          <div>Users: {metrics.totalUsers}</div>
          <div>Stores: {metrics.totalStores}</div>
          <div>Ratings: {metrics.totalRatings}</div>
        </div>
      )}

      <h3>Create User</h3>
      <form onSubmit={createUser} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 24 }}>
        <input placeholder="Name" value={newUser.name} onChange={e => setNewUser(v => ({ ...v, name: e.target.value }))} />
        <input placeholder="Email" value={newUser.email} onChange={e => setNewUser(v => ({ ...v, email: e.target.value }))} />
        <input placeholder="Address" value={newUser.address} onChange={e => setNewUser(v => ({ ...v, address: e.target.value }))} />
        <input placeholder="Password" type="password" value={newUser.password} onChange={e => setNewUser(v => ({ ...v, password: e.target.value }))} />
        <select value={newUser.role} onChange={e => setNewUser(v => ({ ...v, role: e.target.value }))}>
          <option value="USER">USER</option>
          <option value="ADMIN">ADMIN</option>
          <option value="OWNER">OWNER</option>
        </select>
        <button type="submit">Add User</button>
      </form>

      <h3>Create Store</h3>
      <form onSubmit={createStore} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 24 }}>
        <input placeholder="Store Name" value={newStore.name} onChange={e => setNewStore(v => ({ ...v, name: e.target.value }))} />
        <input placeholder="Email" value={newStore.email} onChange={e => setNewStore(v => ({ ...v, email: e.target.value }))} />
        <input placeholder="Address" value={newStore.address} onChange={e => setNewStore(v => ({ ...v, address: e.target.value }))} />
        <input placeholder="Owner ID (optional)" value={newStore.ownerId} onChange={e => setNewStore(v => ({ ...v, ownerId: e.target.value }))} />
        <button type="submit">Add Store</button>
      </form>

      <h3>Filter Users</h3>
      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        <input placeholder="Name" value={filter.name} onChange={e => setFilter(v => ({ ...v, name: e.target.value }))} />
        <input placeholder="Email" value={filter.email} onChange={e => setFilter(v => ({ ...v, email: e.target.value }))} />
        <input placeholder="Address" value={filter.address} onChange={e => setFilter(v => ({ ...v, address: e.target.value }))} />
        <select value={filter.role} onChange={e => setFilter(v => ({ ...v, role: e.target.value }))}>
          <option value="">All</option>
          <option value="USER">USER</option>
          <option value="ADMIN">ADMIN</option>
          <option value="OWNER">OWNER</option>
        </select>
      </div>

      <h3>Users</h3>
      <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 24 }}>
        <thead>
          <tr>
            <th>Name</th><th>Email</th><th>Address</th><th>Role</th>
          </tr>
        </thead>
        <tbody>
          {users.map(u => (
            <tr key={u.id}>
              <td>{u.name}</td><td>{u.email}</td><td>{u.address}</td><td>{u.role}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3>Stores</h3>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            <th>Name</th><th>Email</th><th>Address</th><th>Rating</th>
          </tr>
        </thead>
        <tbody>
          {stores.map(s => (
            <tr key={s.id}>
              <td>{s.name}</td><td>{s.email || '-'}</td><td>{s.address}</td><td>{s.rating}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Owner() {
  const [data, setData] = useState({ average: 0, raters: [] })
  const token = localStorage.getItem('token') || ''
  const [error, setError] = useState('')

  async function load() {
    setError('')
    try {
      const res = await fetch(`${API_BASE}/owner/ratings`, { headers: { Authorization: `Bearer ${token}` } })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Fetch failed')
      setData(json)
    } catch (err) { setError(err.message) }
  }
  useEffect(() => { load() }, [])

  return (
    <div style={{ padding: 24 }}>
      <Navbar />
      <h2>Owner Dashboard</h2>
      {error && <p style={{ color: 'red' }}>{error}</p>}
      <div style={{ marginBottom: 12 }}>Average Rating: {data.average}</div>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            <th>Store</th><th>User</th><th>Email</th><th>Stars</th>
          </tr>
        </thead>
        <tbody>
          {data.raters.map(r => (
            <tr key={`${r.storeId}-${r.userEmail}`}>
              <td>{r.storeName}</td><td>{r.userName}</td><td>{r.userEmail}</td><td>{r.stars}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<div><Navbar /><App /></div>} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/stores" element={<Stores />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/owner" element={<Owner />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>,
)
