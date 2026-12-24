import { createTheme, type Theme } from '@mui/material/styles';
import { ptBR } from '@mui/x-date-pickers/locales';
import '@mui/x-date-pickers/themeAugmentation';
import { getClassicPalette } from './classicTokens';

/**
 * Builds the global Material UI theme from Saldo's Classic Ledger tokens
 * (Classic Light & Calm Matte Graphite Dark).
 *
 * All Desktop & Mobile components inherit the exact same palette, crisp 3px radius,
 * zero elevation overlays (`backgroundImage: 'none'`), and calm focus/hover states.
 */
export function createClassicMuiTheme(mode: 'light' | 'dark'): Theme {
  const p = getClassicPalette(mode);

  return createTheme({
    palette: {
      mode,
      primary: {
        main: p.accentBg,
        dark: p.hoverAccentBg,
        light: p.accentFg,
        contrastText: p.accentInk,
      },
      secondary: {
        main: p.blue,
        contrastText: p.accentInk,
      },
      error: {
        main: p.dangerBg,
        light: p.red,
        contrastText: p.dangerInk,
      },
      success: {
        main: p.green,
      },
      warning: {
        main: p.amber,
      },
      info: {
        main: p.blue,
      },
      background: {
        default: p.bg,
        paper: p.bg,
      },
      text: {
        primary: p.ink,
        secondary: p.muted,
      },
      divider: p.border,
      action: {
        hover: p.hoverSurface,
        selected: p.blueBg,
      },
    },
    shape: {
      borderRadius: 3,
    },
    typography: {
      fontFamily: "'Inter Variable', sans-serif",
      button: {
        textTransform: 'none',
        fontWeight: 600,
      },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: {
            backgroundColor: p.bg,
            color: p.ink,
          },
        },
      },
      MuiPaper: {
        defaultProps: {
          elevation: 0,
        },
        styleOverrides: {
          root: {
            // Prevent MUI dark mode from washing out matte graphite surfaces with white overlays.
            backgroundImage: 'none',
            backgroundColor: p.bg,
            color: p.ink,
          },
        },
      },
      MuiButton: {
        defaultProps: {
          disableElevation: true,
          size: 'small',
        },
        styleOverrides: {
          root: {
            borderRadius: 3,
            textTransform: 'none',
            fontWeight: 600,
            letterSpacing: 0,
            lineHeight: 1.25,
            minWidth: 0,
            transition:
              'background-color 115ms ease, border-color 115ms ease, color 115ms ease, box-shadow 115ms ease',
            variants: [
              {
                props: { variant: 'contained', color: 'primary' },
                style: {
                  backgroundColor: p.accentBg,
                  color: p.accentInk,
                  border: `1px solid ${p.accentBg}`,
                  '&:hover': {
                    backgroundColor: p.hoverAccentBg,
                    borderColor: p.hoverAccentBg,
                  },
                },
              },
              {
                props: { variant: 'contained', color: 'error' },
                style: {
                  backgroundColor: p.dangerBg,
                  color: p.dangerInk,
                  border: `1px solid ${p.dangerBg}`,
                  '&:hover': {
                    backgroundColor: p.dangerBg,
                    filter: 'brightness(0.92)',
                  },
                },
              },
            ],
          },
          outlined: {
            backgroundColor: p.bg,
            color: p.ink,
            borderColor: p.border,
            '&:hover': {
              backgroundColor: p.hoverSurface,
              borderColor: p.hoverBorder,
            },
          },
          text: {
            color: p.muted,
            '&:hover': {
              backgroundColor: p.hoverSurface,
              color: p.ink,
            },
          },
        },
      },
      MuiIconButton: {
        defaultProps: {
          size: 'small',
        },
        styleOverrides: {
          root: {
            borderRadius: 3,
            color: p.muted,
            '&:hover': {
              backgroundColor: p.hoverSurface,
              color: p.ink,
            },
          },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: 3,
            backgroundColor: p.bg,
            color: p.ink,
            fontSize: 13,
            '& .MuiOutlinedInput-notchedOutline': {
              borderColor: p.border,
              transition: 'border-color 120ms ease',
            },
            '&:hover .MuiOutlinedInput-notchedOutline': {
              borderColor: p.hoverBorder,
            },
            '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
              borderColor: p.focusRing,
              borderWidth: '1.5px',
            },
            '&.Mui-focused': {
              boxShadow: `0 0 0 2px ${p.focusRingSoft}`,
            },
          },
          input: {
            padding: '7px 10px',
            minWidth: 0,
          },
        },
      },
      MuiToggleButtonGroup: {
        styleOverrides: {
          root: {
            borderRadius: 3,
            backgroundColor: p.bg,
          },
          grouped: {
            borderColor: p.border,
            '&:not(:first-of-type)': {
              borderLeftColor: p.border,
            },
          },
        },
      },
      MuiToggleButton: {
        styleOverrides: {
          root: {
            textTransform: 'none',
            fontWeight: 600,
            fontSize: 12,
            color: p.ink,
            borderColor: p.border,
            padding: '5px 10px',
            minWidth: 0,
            '&:hover': {
              backgroundColor: p.hoverSurface,
            },
            '&.Mui-selected': {
              backgroundColor: p.accentBg,
              color: p.accentInk,
              borderColor: p.accentBg,
              '&:hover': {
                backgroundColor: p.hoverAccentBg,
              },
            },
          },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: {
            borderRadius: 2,
            height: 'auto',
            fontSize: 10,
            fontWeight: 700,
            letterSpacing: '0.02em',
            lineHeight: 1.2,
          },
          label: {
            padding: '2px 6px',
          },
        },
      },
      MuiSwitch: {
        styleOverrides: {
          root: {
            width: 44,
            height: 24,
            padding: 0,
          },
          switchBase: {
            padding: 3,
            '&.Mui-checked': {
              transform: 'translateX(20px)',
              color: p.accentInk,
              '& + .MuiSwitch-track': {
                backgroundColor: p.accentBg,
                opacity: 1,
                border: 'none',
              },
            },
          },
          thumb: {
            width: 18,
            height: 18,
            boxShadow: '0 1px 2px rgba(0,0,0,0.28)',
            backgroundColor: p.dark ? '#A4AEBE' : '#FFFFFF',
          },
          track: {
            borderRadius: 12,
            backgroundColor: p.border,
            opacity: 1,
          },
        },
      },
      MuiDialog: {
        styleOverrides: {
          paper: {
            backgroundColor: p.bg,
            backgroundImage: 'none',
            border: `1px solid ${p.border}`,
            borderRadius: 4,
            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.36)',
          },
        },
      },
      MuiDrawer: {
        styleOverrides: {
          paper: {
            backgroundColor: p.bg,
            backgroundImage: 'none',
            color: p.ink,
          },
        },
      },
      MuiMenu: {
        styleOverrides: {
          paper: {
            backgroundColor: p.bg,
            backgroundImage: 'none',
            border: `1px solid ${p.border}`,
            borderRadius: 4,
            boxShadow: '0 12px 28px rgba(0, 0, 0, 0.28)',
            marginTop: 4,
          },
          list: {
            paddingTop: 0,
            paddingBottom: 0,
          },
        },
      },
      MuiMenuItem: {
        styleOverrides: {
          root: {
            fontSize: 12.5,
            minHeight: 34,
            padding: '6px 10px',
            color: p.ink,
            '&:hover': {
              backgroundColor: p.hoverRow,
            },
            '&.Mui-selected': {
              backgroundColor: p.blueBg,
              fontWeight: 600,
              '&:hover': {
                backgroundColor: p.hoverRow,
              },
            },
          },
        },
      },
      MuiListSubheader: {
        styleOverrides: {
          root: {
            backgroundColor: p.head,
            color: p.muted,
            fontSize: 10,
            fontWeight: 700,
            letterSpacing: '0.04em',
            lineHeight: '26px',
            borderBottom: `1px solid ${p.grid}`,
          },
        },
      },
      MuiLinearProgress: {
        styleOverrides: {
          root: {
            borderRadius: 2,
            backgroundColor: p.grid,
          },
          bar: {
            borderRadius: 2,
          },
        },
      },
      MuiDivider: {
        styleOverrides: {
          root: {
            borderColor: p.border,
          },
        },
      },
      MuiPickerPopper: {
        styleOverrides: {
          root: {
            // Always layer DatePicker / MonthPicker poppers above MUI Dialogs & SwipeableDrawers.
            zIndex: 1450,
          },
          paper: {
            backgroundColor: p.bg,
            backgroundImage: 'none',
            border: `1px solid ${p.border}`,
            borderRadius: 4,
            boxShadow: '0 14px 34px rgba(0, 0, 0, 0.34)',
          },
        },
      },
      MuiPickersOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: 3,
            backgroundColor: p.bg,
            color: p.ink,
            fontSize: 13,
            '& .MuiPickersOutlinedInput-notchedOutline': {
              borderColor: p.border,
            },
            '&:hover .MuiPickersOutlinedInput-notchedOutline': {
              borderColor: p.hoverBorder,
            },
            '&.Mui-focused .MuiPickersOutlinedInput-notchedOutline': {
              borderColor: p.focusRing,
              borderWidth: '1.5px',
            },
            '&.Mui-focused': {
              boxShadow: `0 0 0 2px ${p.focusRingSoft}`,
            },
          },
        },
      },
      MuiPickerDay: {
        styleOverrides: {
          root: {
            borderRadius: 3,
            fontSize: 12,
            fontWeight: 500,
            color: p.ink,
            '&:hover': {
              backgroundColor: p.hoverRow,
            },
            '&.Mui-selected': {
              backgroundColor: p.accentBg,
              color: p.accentInk,
              fontWeight: 700,
              '&:hover': {
                backgroundColor: p.hoverAccentBg,
              },
              '&:focus': {
                backgroundColor: p.accentBg,
              },
            },
          },
          today: {
            borderColor: `${p.accentFg} !important`,
          },
        },
      },
      MuiMonthCalendar: {
        styleOverrides: {
          button: {
            borderRadius: 3,
            fontSize: 12.5,
            fontWeight: 600,
            color: p.ink,
            '&:hover': {
              backgroundColor: p.hoverRow,
            },
            '&.Mui-selected': {
              backgroundColor: p.accentBg,
              color: p.accentInk,
              '&:hover': {
                backgroundColor: p.hoverAccentBg,
              },
            },
          },
        },
      },
      MuiYearCalendar: {
        styleOverrides: {
          button: {
            borderRadius: 3,
            fontSize: 12.5,
            fontWeight: 600,
            color: p.ink,
            '&:hover': {
              backgroundColor: p.hoverRow,
            },
            '&.Mui-selected': {
              backgroundColor: p.accentBg,
              color: p.accentInk,
              '&:hover': {
                backgroundColor: p.hoverAccentBg,
              },
            },
          },
        },
      },
    },
  }, ptBR);
}
