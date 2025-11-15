import React from 'react';
import { Button, ButtonProps } from '@mui/material';
import { styled } from '@mui/material/styles';

const StyledGradientButton = styled(Button)(({ theme }) => ({
  background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
  color: 'white',
  fontWeight: 600,
  borderRadius: 25,
  padding: theme.spacing(1, 3),
  boxShadow: '0 4px 15px rgba(6, 182, 212, 0.3)',
  transition: 'all 0.3s ease',
  border: 'none',
  '&:hover': {
    background: `linear-gradient(135deg, ${theme.palette.primary.dark}, ${theme.palette.secondary.dark})`,
    transform: 'translateY(-2px)',
    boxShadow: '0 8px 25px rgba(6, 182, 212, 0.4)',
  },
  '&:active': {
    transform: 'translateY(0)',
  },
  '&:disabled': {
    background: theme.palette.grey[300],
    color: theme.palette.grey[500],
    transform: 'none',
    boxShadow: 'none',
  },
}));

interface GradientButtonProps extends Omit<ButtonProps, 'color' | 'variant'> {
  children: React.ReactNode;
}

const GradientButton: React.FC<GradientButtonProps> = ({ children, ...props }) => {
  return (
    <StyledGradientButton {...props}>
      {children}
    </StyledGradientButton>
  );
};

export default GradientButton;