// src/components/Login.js
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Container, TextField, Button, Typography, Box, Paper } from '@mui/material';
import { styled } from '@mui/system';

const LoginContainer = styled(Paper)({
  padding: '36px 30px',
  borderRadius: '20px',
  boxShadow: '0 16px 36px rgba(17,24,39,0.12)',
  border: '1px solid rgba(17,24,39,0.08)',
  maxWidth: '420px',
  margin: 'auto',
  animation: 'scaleIn 0.5s ease-out',
  '@keyframes scaleIn': {
    from: {
      opacity: 0,
      transform: 'scale(0.95)',
    },
    to: {
      opacity: 1,
      transform: 'scale(1)',
    },
  },
  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
  '&:hover': {
    boxShadow: '0 24px 48px rgba(17,24,39,0.15)',
  },
});

const Title = styled(Typography)({
  fontSize: '1.8rem',
  fontWeight: 'bold',
  textAlign: 'center',
  marginBottom: '18px',
  color: '#111827',
  animation: 'fadeIn 0.6s ease-out',
  '@keyframes fadeIn': {
    from: { opacity: 0 },
    to: { opacity: 1 },
  },
});

const StyledButton = styled(Button)({
  marginTop: '8px',
  padding: '12px 0',
  backgroundColor: '#FF6F00',
  borderRadius: '999px',
  fontWeight: 'bold',
  fontSize: '1rem',
  color: '#fff',
  boxShadow: '0 10px 24px rgba(255,111,0,0.28)',
  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
  '&:hover': {
    backgroundColor: '#FF8F00',
    transform: 'translateY(-2px)',
    boxShadow: '0 16px 32px rgba(255,111,0,0.35)',
  },
  '&:active': {
    transform: 'translateY(0)',
  },
});

function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();
  const auth = useAuth();

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    const ok = await auth.login(username, password);
    if (ok) {
      navigate('/admin/dashboard');
    } else {
      alert('Username atau password salah');
    }
    setIsSubmitting(false);
  };

  return (
    <Container maxWidth="sm" sx={{ mt: 8, display: 'flex', justifyContent: 'center' }}>
      <LoginContainer elevation={3}>
        <Title variant="h4">Masuk Admin</Title>
        <Typography sx={{ textAlign: 'center', color: '#6b7280', mb: 2 }}>
          Masuk untuk mengelola operasional FAARSA Car Wash.
        </Typography>
        <form onSubmit={handleLogin}>
          <TextField
            label="Nama Pengguna"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            fullWidth
            sx={{ mb: 2 }}
          />
          <TextField
            label="Kata Sandi"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            fullWidth
            sx={{ mb: 2 }}
          />
          <StyledButton type="submit" variant="contained" fullWidth disabled={isSubmitting}>
            {isSubmitting ? 'Memproses...' : 'Masuk'}
          </StyledButton>
        </form>
      </LoginContainer>
    </Container>
  );
}

export default Login;
