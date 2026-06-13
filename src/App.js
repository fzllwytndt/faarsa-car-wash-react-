// src/App.js
import React, { Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useNavigate, useLocation } from 'react-router-dom';
const Home = React.lazy(() => import('./components/Home'));
const About = React.lazy(() => import('./components/About'));
const Registration = React.lazy(() => import('./components/Registration'));
const Feedback = React.lazy(() => import('./components/Feedback'));
const Login = React.lazy(() => import('./components/Login'));
const Dashboard = React.lazy(() => import('./components/Admin/Dashboard'));
const TablePendaftaran = React.lazy(() => import('./components/Admin/TablePendaftaran'));
const TableTransaksi = React.lazy(() => import('./components/Admin/TableTransaksi'));
const TableCustomer = React.lazy(() => import('./components/Admin/TableCustomer'));
const TableLaporan = React.lazy(() => import('./components/Admin/TableLaporan'));
const TableUser = React.lazy(() => import('./components/Admin/TableUser'));
const TableTypeMobil = React.lazy(() => import('./components/Admin/TableTypeMobil'));
const TableJenisCucian = React.lazy(() => import('./components/Admin/TableJenisCucian'));
const TableFeedback = React.lazy(() => import('./components/Admin/TableFeedback'));
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider, useAuth } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import { Container, AppBar, Toolbar, Typography, Button, Box, CircularProgress } from '@mui/material';
import 'bootstrap/dist/css/bootstrap.min.css';

function NavBar() {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Auto logout ketika keluar dari area admin
  React.useEffect(() => {
    if (isAuthenticated && !location.pathname.startsWith('/admin') && !location.pathname.startsWith('/login')) {
      logout();
    }
  }, [location.pathname, isAuthenticated, logout]);

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        background: 'rgba(17, 24, 39, 0.92)',
        backdropFilter: 'blur(8px)',
        borderBottom: '1px solid rgba(255,255,255,0.08)',
        animation: 'slideDown 0.5s ease-out',
        '@keyframes slideDown': {
          from: {
            opacity: 0,
            transform: 'translateY(-10px)',
          },
          to: {
            opacity: 1,
            transform: 'translateY(0)',
          },
        },
      }}
    >
      <Toolbar sx={{ minHeight: 68 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, flexGrow: 1 }}>
          <Box
            sx={{
              width: 30,
              height: 30,
              borderRadius: '8px',
              background: 'linear-gradient(135deg,#FF6F00,#FF9800)',
              transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
              '&:hover': {
                transform: 'scale(1.1) rotate(5deg)',
              }
            }}
          />
          <Typography variant="h6" component="div" sx={{ fontWeight: 700, letterSpacing: 0.4, transition: 'all 0.3s ease-out' }}>
            FAARSA Car Wash
          </Typography>
        </Box>
        <Button color="inherit" component={Link} to="/" sx={{ 
          borderRadius: '999px', 
          px: 2,
          transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          '&:hover': {
            backgroundColor: 'rgba(255, 111, 0, 0.15)',
            transform: 'translateY(-2px)',
          }
        }}>Beranda</Button>
        <Button color="inherit" component={Link} to="/about" sx={{ 
          borderRadius: '999px', 
          px: 2,
          transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          '&:hover': {
            backgroundColor: 'rgba(255, 111, 0, 0.15)',
            transform: 'translateY(-2px)',
          }
        }}>Tentang Kami</Button>
        <Button color="inherit" component={Link} to="/registration" sx={{ 
          borderRadius: '999px', 
          px: 2,
          transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          '&:hover': {
            backgroundColor: 'rgba(255, 111, 0, 0.15)',
            transform: 'translateY(-2px)',
          }
        }}>Pendaftaran</Button>
        <Button color="inherit" component={Link} to="/feedback" sx={{ 
          borderRadius: '999px', 
          px: 2,
          transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          '&:hover': {
            backgroundColor: 'rgba(255, 111, 0, 0.15)',
            transform: 'translateY(-2px)',
          }
        }}>Kritik & Saran</Button>
        {!isAuthenticated ? (
          <Button
            component={Link}
            to="/login"
            variant="contained"
            sx={{ 
              ml: 1.5, 
              borderRadius: '999px', 
              px: 2.5, 
              bgcolor: '#FF6F00',
              transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
              '&:hover': { 
                bgcolor: '#e55f00',
                transform: 'translateY(-2px)',
                boxShadow: '0 12px 24px rgba(255, 111, 0, 0.35)',
              }
            }}
          >
            Masuk Admin
          </Button>
        ) : (
          <>
            <Button color="inherit" component={Link} to="/admin/dashboard" sx={{ 
              borderRadius: '999px', 
              px: 2,
              transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
              '&:hover': {
                backgroundColor: 'rgba(255, 111, 0, 0.15)',
                transform: 'translateY(-2px)',
              }
            }}>
              Admin {user?.name ? `(${user.name})` : ''}
            </Button>
            <Button
              color="inherit"
              onClick={handleLogout}
              sx={{
                ml: 1,
                border: '1px solid rgba(255,255,255,0.35)',
                borderRadius: '999px',
                px: 2.5,
                '&:hover': { backgroundColor: 'rgba(255,255,255,0.12)' }
              }}
            >
              Keluar
            </Button>
          </>
        )}
      </Toolbar>
    </AppBar>
  );
}

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <Suspense
      fallback={
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '40vh' }}>
          <CircularProgress />
        </Box>
      }
    >
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<Box className="page-shell page-shell-home"><Home /></Box>} />
        <Route path="/about" element={<Container className="page-shell"><About /></Container>} />
        <Route path="/registration" element={<Container className="page-shell"><Registration /></Container>} />
        <Route path="/feedback" element={<Container className="page-shell"><Feedback /></Container>} />
        <Route path="/login" element={<Container className="page-shell"><Login /></Container>} />

        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute>
              <Container className="page-shell"><Dashboard /></Container>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/pendaftaran"
          element={
            <ProtectedRoute>
              <Container className="page-shell"><TablePendaftaran /></Container>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/transaksi"
          element={
            <ProtectedRoute>
              <Container className="page-shell"><TableTransaksi /></Container>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/customer"
          element={
            <ProtectedRoute>
              <Container className="page-shell"><TableCustomer /></Container>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/laporan"
          element={
            <ProtectedRoute>
              <Container className="page-shell"><TableLaporan /></Container>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/user"
          element={
            <ProtectedRoute>
              <Container className="page-shell"><TableUser /></Container>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/type-mobil"
          element={
            <ProtectedRoute>
              <Container className="page-shell"><TableTypeMobil /></Container>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/jenis-cucian"
          element={
            <ProtectedRoute>
              <Container className="page-shell"><TableJenisCucian /></Container>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/feedback"
          element={
            <ProtectedRoute>
              <Container className="page-shell"><TableFeedback /></Container>
            </ProtectedRoute>
          }
        />
      </Routes>
    </Suspense>
  );
}

function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <Router>
        <NavBar />

        <Box sx={{ width: '100%', margin: 0, padding: 0 }}>
          <AnimatedRoutes />
        </Box>
      </Router>
      </NotificationProvider>
    </AuthProvider>
  );
}

export default App;
