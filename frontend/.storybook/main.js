/** @type {import('@storybook/react-vite').StorybookConfig} */
const config = {
  stories: ['../src/components/common/**/storybook/*.stories.@(js|jsx|ts|tsx)'],
  addons: [],
  framework: {
    name: '@storybook/react-vite',
    options: {},
  },
};

export default config;
