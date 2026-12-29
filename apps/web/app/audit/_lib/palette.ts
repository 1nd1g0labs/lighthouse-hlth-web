import { colors } from '@1nd1g0labs/lighthouse-hlth-ui';

export const PALETTE = {
  forest: colors.forest.DEFAULT,
  moss: colors.moss.DEFAULT,
  aspen: colors.aspen.DEFAULT,
  glacier: colors.glacier.DEFAULT,
  ember: colors.ember.DEFAULT,
  bone: colors.bone,
  paper: colors.paper,
  slate: colors.slate,
  stone: colors.stone,
  line: colors.line,
} as const;

export type PaletteKey = keyof typeof PALETTE;
