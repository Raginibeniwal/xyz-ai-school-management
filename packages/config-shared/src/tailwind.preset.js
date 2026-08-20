// Shared Tailwind preset — extend from each portal's tailwind.config.js
// via `presets: [require('@xyz-ai/config-shared/src/tailwind.preset.js')]`
export default {
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f5f7ff',
          500: '#4f46e5',
          900: '#1e1b4b',
        },
      },
    },
  },
};
