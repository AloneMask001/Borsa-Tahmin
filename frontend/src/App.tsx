import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import { Home, LineChart, Newspaper, Settings } from 'lucide-react';
import Dashboard from './pages/Dashboard';
import NewsFeed from './pages/NewsFeed';
import AnalysisView from './pages/AnalysisView';

function Navbar() {
  const location = useLocation();

  const navItems = [
    { path: '/', name: 'Dashboard', icon: Home },
    { path: '/news', name: 'News & TV', icon: Newspaper },
    { path: '/analysis', name: 'Analysis', icon: LineChart },
  ];

  return (
    <nav className="glass" style={{
      position: 'sticky',
      top: '1rem',
      zIndex: 50,
      margin: '1rem 0 2rem 0',
      padding: '0.75rem 1.5rem',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <div style={{
          width: '36px', height: '36px', borderRadius: '50%',
          background: 'linear-gradient(135deg, var(--accent-primary), var(--success))',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontWeight: 'bold', fontSize: '1.2rem', color: 'white'
        }}>
          B
        </div>
        <h1 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0, letterSpacing: '-0.5px' }}>
          Borsa<span className="text-muted">AI</span>
        </h1>
      </div>

      <div style={{ display: 'flex', gap: '1.5rem' }}>
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;
          return (
            <Link key={item.path} to={item.path} style={{
              display: 'flex', alignItems: 'center', gap: '0.5rem',
              color: isActive ? 'white' : 'var(--text-secondary)',
              fontWeight: isActive ? 600 : 500,
              padding: '0.5rem 0.75rem',
              borderRadius: '8px',
              background: isActive ? 'rgba(255,255,255,0.1)' : 'transparent',
              transition: 'all 0.2s',
              textDecoration: 'none'
            }}>
              <Icon size={18} />
              <span className="nav-label">
                {item.name}
              </span>
            </Link>
          );
        })}
      </div>

      <div>
        <button style={{
          background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)',
          color: 'var(--text-primary)', padding: '0.5rem', borderRadius: '50%',
          cursor: 'pointer', transition: 'all 0.2s'
        }}>
          <Settings size={20} />
        </button>
      </div>
    </nav>
  );
}

function App() {
  return (
    <Router>
      <div className="container">
        <Navbar />
        <main style={{ minHeight: 'calc(100vh - 120px)', paddingBottom: '3rem' }}>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/news" element={<NewsFeed />} />
            <Route path="/analysis/:symbol" element={<AnalysisView />} />
            {/* Fallback route */}
            <Route path="*" element={
              <div className="glass-card" style={{ textAlign: 'center', padding: '4rem' }}>
                <h2 style={{ fontSize: '2rem' }}>🚧 Under Construction</h2>
                <p className="text-muted">This page is still being built.</p>
              </div>
            } />
          </Routes>
        </main>
      </div>
    </Router>
  )
}

export default App
