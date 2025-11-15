import React, { useState, useEffect } from 'react';
import {
  Box,
  Stack,
  Typography,
  useTheme,
  useMediaQuery,
  Drawer,
  IconButton,
  Fab,
  Zoom,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import MenuIcon from '@mui/icons-material/Menu';
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp';

const LayoutContainer = styled(Box)(({ theme }) => ({
  minHeight: '100vh',
  background: `linear-gradient(180deg, ${theme.palette.background.default}, ${theme.palette.grey[50]})`,
  position: 'relative',
}));

const MainContent = styled(Box)(({ theme }) => ({
  display: 'flex',
  gap: theme.spacing(3),
  padding: theme.spacing(3),
  minHeight: 'calc(100vh - 120px)',
  [theme.breakpoints.down('md')]: {
    flexDirection: 'column',
    gap: theme.spacing(2),
    padding: theme.spacing(2),
  },
}));

const LeftPanel = styled(Box)(({ theme }) => ({
  flex: 1,
  minWidth: 0,
  transition: 'all 0.3s ease',
  [theme.breakpoints.down('md')]: {
    width: '100%',
  },
}));

const RightPanel = styled(Box, {
  // prevent custom prop from reaching the DOM
  shouldForwardProp: (prop) => prop !== 'isVisible',
})<{ isVisible: boolean }>(({ theme, isVisible }) => ({
  width: 500,
  transition: 'all 0.3s ease',
  transform: isVisible ? 'translateX(0)' : 'translateX(100%)',
  opacity: isVisible ? 1 : 0,
  [theme.breakpoints.down('md')]: {
    width: '100%',
    transform: 'none',
    opacity: 1,
    marginTop: theme.spacing(2),
  },
}));

const MobileDrawer = styled(Drawer)(({ theme }) => ({
  '& .MuiDrawer-paper': {
    width: '100%',
    background: 'rgba(255, 255, 255, 0.95)',
    backdropFilter: 'blur(20px)',
  },
}));

const Footer = styled(Box)(({ theme }) => ({
  padding: theme.spacing(2, 3),
  background: 'rgba(255, 255, 255, 0.8)',
  backdropFilter: 'blur(10px)',
  borderTop: '1px solid rgba(226, 232, 240, 0.3)',
  textAlign: 'center',
}));

const ScrollToTopFab = styled(Fab)(({ theme }) => ({
  position: 'fixed',
  bottom: theme.spacing(3),
  right: theme.spacing(3),
  background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
  color: 'white',
  '&:hover': {
    transform: 'scale(1.1)',
  },
}));

interface LayoutProps {
  header: React.ReactNode;
  leftContent: React.ReactNode;
  rightContent: React.ReactNode;
  showRightPanel: boolean;
  onMobileMenuToggle?: () => void;
}

const Layout: React.FC<LayoutProps> = ({
  header,
  leftContent,
  rightContent,
  showRightPanel,
  onMobileMenuToggle,
}) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 400);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleScrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  const handleMobileDrawerToggle = () => {
    setMobileDrawerOpen(!mobileDrawerOpen);
    onMobileMenuToggle?.();
  };

  return (
    <LayoutContainer>
      {header}

      {isMobile && (
        <Box sx={{ position: 'fixed', top: 80, left: 16, zIndex: 1200 }}>
          <IconButton
            onClick={handleMobileDrawerToggle}
            sx={{
              background: 'rgba(255, 255, 255, 0.9)',
              backdropFilter: 'blur(10px)',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
            }}
          >
            <MenuIcon />
          </IconButton>
        </Box>
      )}

      <MainContent>
        {!isMobile ? (
          <>
            <LeftPanel>{leftContent}</LeftPanel>
            <RightPanel isVisible={showRightPanel}>
              {rightContent}
            </RightPanel>
          </>
        ) : (
          <Stack spacing={2}>
            {leftContent}
            {showRightPanel && rightContent}
          </Stack>
        )}
      </MainContent>

      {isMobile && (
        <MobileDrawer
          anchor="right"
          open={mobileDrawerOpen}
          onClose={() => setMobileDrawerOpen(false)}
          ModalProps={{
            keepMounted: true,
          }}
        >
          <Box sx={{ p: 2 }}>
            {rightContent}
          </Box>
        </MobileDrawer>
      )}

      <Footer>
        <Typography variant="caption" color="text.secondary">
          Demo — No data is saved permanently. This preview uses in-memory storage only.
        </Typography>
      </Footer>

      <Zoom in={showScrollTop}>
        <ScrollToTopFab
          size="medium"
          onClick={handleScrollToTop}
          aria-label="scroll back to top"
        >
          <KeyboardArrowUpIcon />
        </ScrollToTopFab>
      </Zoom>
    </LayoutContainer>
  );
};

export default Layout;