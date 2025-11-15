import React from 'react';
import { Card, CardProps } from '@mui/material';
import { styled } from '@mui/material/styles';

const StyledGlassCard = styled(Card)(({ theme }) => ({
  background: 'rgba(255, 255, 255, 0.95)',
  backdropFilter: 'blur(20px)',
  border: '1px solid rgba(238, 246, 251, 0.5)',
  borderRadius: 16,
  overflow: 'hidden',
  transition: 'all 0.3s ease',
  '&:hover': {
    transform: 'translateY(-2px)',
    boxShadow: '0 12px 40px rgba(0, 0, 0, 0.1)',
  },
}));

interface GlassCardProps extends CardProps {
  children: React.ReactNode;
  hover?: boolean;
}

const GlassCard: React.FC<GlassCardProps> = ({ 
  children, 
  hover = true, 
  ...props 
}) => {
  return (
    <StyledGlassCard
      {...props}
      sx={{
        ...props.sx,
        '&:hover': hover ? {
          transform: 'translateY(-2px)',
          boxShadow: '0 12px 40px rgba(0, 0, 0, 0.1)',
        } : {},
      }}
    >
      {children}
    </StyledGlassCard>
  );
};

export default GlassCard;