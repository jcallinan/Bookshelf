const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// Allow Metro to bundle .wasm files (used by sql.js on web)
config.resolver.assetExts.push("wasm");

// Ensure sql.js can resolve its own worker file on web
config.resolver.sourceExts.push("mjs");

module.exports = config;
