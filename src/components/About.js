// src/components/About.js
import React from 'react';
import { Container, Typography, Box, Divider } from '@mui/material';
import { styled } from '@mui/system';

const AboutContainer = styled(Container)({
  padding: '56px 28px',
  backgroundColor: '#ffffff',
  borderRadius: '20px',
  boxShadow: '0 16px 36px rgba(17,24,39,0.1)',
  border: '1px solid rgba(17,24,39,0.08)',
  textAlign: 'center',
  animation: 'fadeInUp 0.6s ease-out',
  '@keyframes fadeInUp': {
    from: {
      opacity: 0,
      transform: 'translateY(20px)',
    },
    to: {
      opacity: 1,
      transform: 'translateY(0)',
    },
  },
  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
  '&:hover': {
    boxShadow: '0 24px 48px rgba(17,24,39,0.15)',
    transform: 'translateY(-4px)',
  },
});

const Title = styled(Typography)({
  fontSize: '2.2rem',
  fontWeight: 'bold',
  color: '#111827',
  marginBottom: '20px',
  animation: 'slideInDown 0.5s ease-out',
  '@keyframes slideInDown': {
    from: {
      opacity: 0,
      transform: 'translateY(-20px)',
    },
    to: {
      opacity: 1,
      transform: 'translateY(0)',
    },
  },
});

const Content = styled(Typography)({
  fontSize: '1.1rem',
  color: '#4b5563',
  lineHeight: '1.7',
  maxWidth: '700px',
  margin: 'auto',
  animation: 'fadeIn 0.7s ease-out 0.2s both',
  '@keyframes fadeIn': {
    from: { opacity: 0 },
    to: { opacity: 1 },
  },
});

function About() {
  return (
    <AboutContainer maxWidth="md">
      <Title variant="h4">Tentang FAARSA</Title>
      <Divider style={{ margin: '18px auto 24px', backgroundColor: '#FF6F00', height: '3px', maxWidth: 160 }} />
      <Content variant="body1">
        Kami menjamin kebersihan, kecepatan, keterjangkauan, dan kepuasan Anda. FAARSA Car Wash
        selalu memberikan layanan terbaik untuk setiap kendaraan pelanggan. Dengan peralatan
        modern dan staf yang profesional, kami siap menjaga kendaraan Anda tetap bersih dan terawat.
      </Content>
    </AboutContainer>
  );
}

export default About;
