/**
 * Claude Code Linux Support Module
 *
 * Main entry point exporting all platform detection, credential management,
 * and Linux-specific utilities.
 */

const platform = require('./platform');
const credentials = require('./credentials');

module.exports = {
  platform,
  credentials,
};
