import Divider from '@mui/material/Divider';
import type { ClassicPalette } from '../../theme/classicTokens';

interface ToolbarDividerProps {
  palette: ClassicPalette;
  height?: number;
}

/** Crisp 1px vertical toolbar divider backed by Material UI `Divider`. */
export function ToolbarDivider({ palette, height = 22 }: ToolbarDividerProps) {
  return (
    <Divider
      orientation="vertical"
      aria-hidden="true"
      sx={{
        height,
        borderColor: palette.border,
        mx: '2px',
        alignSelf: 'center',
        flexShrink: 0,
      }}
    />
  );
}
