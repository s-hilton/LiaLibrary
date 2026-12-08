// Extends app.json. EXPO_BASE_URL is set only by the GitHub Pages build, where the
// site is served from https://<user>.github.io/<repo>/ instead of the domain root.
module.exports = ({ config }) => ({
  ...config,
  experiments: {
    ...config.experiments,
    baseUrl: process.env.EXPO_BASE_URL || '',
  },
});
