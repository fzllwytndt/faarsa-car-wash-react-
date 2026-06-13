// src/components/Admin/Dashboard.js
import React from 'react';
import Sidebar from './Sidebar';
import { Typography, Paper, Grid, Button, Box } from '@mui/material';

function Dashboard() {
  const [kpi, setKpi] = React.useState({ transactions: 0, revenue: 0, average: 0, topService: '-', topServiceCount: 0 });
  const [overview, setOverview] = React.useState({ customers: 0, pendaftaran: 0, transaksi: 0, users: 0 });
  const [lastUpdated, setLastUpdated] = React.useState(null);

  const fetchKpi = React.useCallback(async () => {
    try {
      const [dailyRes, overviewRes] = await Promise.all([
        fetch('http://localhost:4000/api/kpi/daily'),
        fetch('http://localhost:4000/api/kpi/overview')
      ]);

      if (dailyRes.ok) {
        const dailyData = await dailyRes.json();
        setKpi(dailyData);
      }

      if (overviewRes.ok) {
        const overviewData = await overviewRes.json();
        setOverview(overviewData);
      }

      setLastUpdated(new Date());
    } catch (_) {}
  }, []);

  React.useEffect(() => {
    fetchKpi();

    const intervalId = setInterval(() => {
      fetchKpi();
    }, 30000);

    return () => clearInterval(intervalId);
  }, [fetchKpi]);

  const handleBackup = async () => {
    const token = localStorage.getItem('token');
    try {
      const res = await fetch('http://localhost:4000/api/admin/backup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Gagal backup');
      alert(`Backup berhasil: ${data.fileName}`);
    } catch (err) {
      alert(err.message || 'Gagal backup');
    }
  };

  const handleRestore = async () => {
    const token = localStorage.getItem('token');
    try {
      const res = await fetch('http://localhost:4000/api/admin/restore', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({})
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Gagal restore');
      alert(`Restore berhasil dari file: ${data.fileName}`);
      fetchKpi();
    } catch (err) {
      alert(err.message || 'Gagal restore');
    }
  };

  return (
    <div style={{ display: 'flex', backgroundColor: '#f4f6f8', minHeight: '100vh' }}>
      <Sidebar />
      <main style={{ flexGrow: 1, height: '100%', padding: '30px' }}>
        <Paper 
          elevation={3} 
          style={{ 
            padding: '32px', 
            borderRadius: '24px', 
            width: '100%', 
            backgroundColor: '#ffffff',
            boxShadow: '0px 4px 12px rgba(0, 0, 0, 0.1)',
            animation: 'fadeInUp 0.6s ease-out',
            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          }}
        >
          <Typography variant="h4" style={{ fontWeight: 'bold', color: '#3f51b5', marginBottom: '20px', animation: 'slideInDown 0.5s ease-out' }}>
            Dashboard Admin
          </Typography>
          <Typography variant="body1" style={{ color: '#666', animation: 'fadeIn 0.6s ease-out 0.1s both' }}>
            Selamat datang di halaman Dashboard Admin! Anda dapat mengelola data dan melihat laporan di sini.
          </Typography>
          <Typography variant="caption" sx={{ display: 'block', mt: 1, color: '#64748b' }}>
            Terakhir diperbarui: {lastUpdated ? lastUpdated.toLocaleString('id-ID') : '-'}
          </Typography>

          <Grid container spacing={2} sx={{ mt: 2 }}>
            <Grid item xs={12} md={3}>
              <Paper sx={{ 
                p: 2, 
                textAlign: 'center',
                animation: 'fadeInUp 0.5s ease-out 0.1s both',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                '&:hover': {
                  transform: 'translateY(-8px)',
                  boxShadow: '0 12px 24px rgba(0, 0, 0, 0.15)',
                }
              }}>
                <Typography variant="h6">{kpi.transactions}</Typography>
                <Typography variant="body2">Transaksi Hari Ini</Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} md={3}>
              <Paper sx={{ 
                p: 2, 
                textAlign: 'center',
                animation: 'fadeInUp 0.5s ease-out 0.2s both',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                '&:hover': {
                  transform: 'translateY(-8px)',
                  boxShadow: '0 12px 24px rgba(0, 0, 0, 0.15)',
                }
              }}>
                <Typography variant="h6">Rp {Number(kpi.revenue || 0).toLocaleString('id-ID')}</Typography>
                <Typography variant="body2">Omzet Harian</Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} md={3}>
              <Paper sx={{ 
                p: 2, 
                textAlign: 'center',
                animation: 'fadeInUp 0.5s ease-out 0.3s both',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                '&:hover': {
                  transform: 'translateY(-8px)',
                  boxShadow: '0 12px 24px rgba(0, 0, 0, 0.15)',
                }
              }}>
                <Typography variant="h6">Rp {Number(kpi.average || 0).toLocaleString('id-ID')}</Typography>
                <Typography variant="body2">Rata-rata Transaksi</Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} md={3}>
              <Paper sx={{ 
                p: 2, 
                textAlign: 'center',
                animation: 'fadeInUp 0.5s ease-out 0.4s both',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                '&:hover': {
                  transform: 'translateY(-8px)',
                  boxShadow: '0 12px 24px rgba(0, 0, 0, 0.15)',
                }
              }}>
                <Typography variant="h6">{kpi.topService}</Typography>
                <Typography variant="body2">Layanan Terlaris ({kpi.topServiceCount})</Typography>
              </Paper>
            </Grid>
          </Grid>

          <Grid container spacing={2} sx={{ mt: 0.5 }}>
            <Grid item xs={12} md={3}>
              <Paper sx={{ p: 2, textAlign: 'center' }}>
                <Typography variant="h6">{overview.customers}</Typography>
                <Typography variant="body2">Total Pelanggan</Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} md={3}>
              <Paper sx={{ p: 2, textAlign: 'center' }}>
                <Typography variant="h6">{overview.pendaftaran}</Typography>
                <Typography variant="body2">Total Pendaftaran</Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} md={3}>
              <Paper sx={{ p: 2, textAlign: 'center' }}>
                <Typography variant="h6">{overview.transaksi}</Typography>
                <Typography variant="body2">Total Transaksi</Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} md={3}>
              <Paper sx={{ p: 2, textAlign: 'center' }}>
                <Typography variant="h6">{overview.users}</Typography>
                <Typography variant="body2">Total Pengguna</Typography>
              </Paper>
            </Grid>
          </Grid>

          <Box sx={{ mt: 3, display: 'flex', gap: 2, justifyContent: 'center' }}>
            <Button variant="contained" color="success" onClick={handleBackup} sx={{
              transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
              '&:hover': {
                transform: 'translateY(-2px)',
                boxShadow: '0 12px 24px rgba(0, 0, 0, 0.2)',
              }
            }}>Backup Data</Button>
            <Button variant="contained" color="warning" onClick={handleRestore} sx={{
              transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
              '&:hover': {
                transform: 'translateY(-2px)',
                boxShadow: '0 12px 24px rgba(0, 0, 0, 0.2)',
              }
            }}>Restore Data Terakhir</Button>
          </Box>
        </Paper>
      </main>
      <style>
        {`
          @keyframes fadeInUp {
            from {
              opacity: 0;
              transform: translateY(20px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }
          @keyframes slideInDown {
            from {
              opacity: 0;
              transform: translateY(-20px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }
          @keyframes fadeIn {
            from {
              opacity: 0;
            }
            to {
              opacity: 1;
            }
          }
        `}
      </style>
    </div>
  );
}

export default Dashboard;
