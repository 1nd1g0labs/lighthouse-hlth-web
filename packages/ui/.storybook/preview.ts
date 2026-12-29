import type { Preview } from '@storybook/react';
import '../src/styles.css';

const preview: Preview = {
  parameters: {
    actions: { argTypesRegex: '^on[A-Z].*' },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    backgrounds: {
      default: 'bone',
      values: [
        { name: 'bone',    value: '#EFE9DC' }, // Alpine page canvas
        { name: 'paper',   value: '#F7F3E8' }, // Alpine card surface
        { name: 'forest',  value: '#1F3A2E' }, // Inverted lockup / hero
        { name: 'white',   value: '#FFFFFF' }, // Modal context
      ],
    },
    docs: {
      toc: true,
    },
  },
};

export default preview;
