import React from 'react';
import { Box, BoxProps } from '@mui/material';
import { styled } from '@mui/material/styles';

const AnimatedContainer = styled(Box)(({ theme }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  transition: 'all 0.3s ease',
  '&:hover': {
    transform: 'scale(1.1) rotate(5deg)',
  },
  '&.pulse': {
    animation: 'pulse 2s infinite',
  },
  '&.bounce': {
    animation: 'bounce 1s infinite',
  },
  '@keyframes pulse': {
    '0%': {
      transform: 'scale(1)',
      opacity: 1,
    },
    '50%': {
      transform: 'scale(1.05)',
      opacity: 0.8,
    },
    '100%': {
      transform: 'scale(1)',
      opacity: 1,
    },
  },
  '@keyframes bounce': {
    '0%, 20%, 53%, 80%, 100%': {
      transform: 'translate3d(0,0,0)',
    },
    '40%, 43%': {
      transform: 'translate3d(0, -8px, 0)',
    },
    '70%': {
      transform: 'translate3d(0, -4px, 0)',
    },
    '90%': {
      transform: 'translate3d(0, -2px, 0)',
    },
  },
}));

interface AnimatedIconProps extends BoxProps {
  children: React.ReactNode;
  animation?: 'pulse' | 'bounce' | 'none';
  hover?: boolean;
}

const AnimatedIcon: React.FC<AnimatedIconProps> = ({
  children,
  animation = 'none',
  hover = true,
  className,
  ...props
}) => {
  return (
    <AnimatedContainer
      className={`${animation !== 'none' ? animation : ''} ${className || ''}`}
      sx={{
        ...props.sx,
        '&:hover': hover ? {
          transform: 'scale(1.1) rotate(5deg)',
        } : {},
      }}
      {...props}
    >
      {children}
    </AnimatedContainer>
  );
};

export default AnimatedIcon;