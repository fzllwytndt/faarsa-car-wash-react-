// src/components/Admin/Sidebar.js
import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { List, ListItem, ListItemText, Divider, Button, Typography } from '@mui/material';
import { useAuth } from '../../context/AuthContext';

function Sidebar() {
  const menuItems = [
    { text: 'Beranda', path: '/admin/dashboard' },
    { text: 'Data Pendaftaran', path: '/admin/pendaftaran' },
    { text: 'Data Transaksi', path: '/admin/transaksi' },
    { text: 'Data Pelanggan', path: '/admin/customer' },
    { text: 'Data Laporan', path: '/admin/laporan' },
    { text: 'Data Pengguna', path: '/admin/user' },
    { text: 'Data Tipe Mobil', path: '/admin/type-mobil' },
    { text: 'Data Jenis Cucian', path: '/admin/jenis-cucian' },
    { text: 'Kritik & Saran', path: '/admin/feedback' },
  ];

  const auth = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    auth.logout();
    navigate('/login'); // Arahkan ke halaman login setelah logout
  };

  return (
    <div style={{ width: '265px', backgroundColor: '#111827', padding: '20px 14px', minHeight: '100vh', color: '#fff' }}>
      <Typography variant="h6" sx={{ fontWeight: 700, px: 1.5, pb: 1.5, color: '#fff' }}>
        Panel Admin
      </Typography>
      <List>
        {menuItems.map((item, index) => (
          <React.Fragment key={index}>
            <ListItem
              button
              component={Link}
              to={item.path}
              sx={{
                borderRadius: '10px',
                color: 'rgba(255,255,255,0.9)',
                mb: 0.4,
                '&:hover': { backgroundColor: 'rgba(255,255,255,0.1)' }
              }}
            >
              <ListItemText primary={item.text} primaryTypographyProps={{ fontSize: 14 }} />
            </ListItem>
            <Divider sx={{ borderColor: 'rgba(255,255,255,0.08)' }} />
          </React.Fragment>
        ))}
      </List>
      <Divider sx={{ borderColor: 'rgba(255,255,255,0.12)' }} />
      <Button
        variant="contained"
        color="error"
        onClick={handleLogout}
        style={{ 
          marginTop: '20px', 
          width: '100%',
          fontWeight: 'bold',
          fontSize: '15px',
          borderRadius: '12px'
        }}
      >
        🚪 Keluar
      </Button>
    </div>
  );
}

export default Sidebar;
