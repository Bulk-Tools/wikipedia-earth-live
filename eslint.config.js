import globals from "globals";

// App scripts are classic browser scripts sharing globals across files
// (app.js defines esc/color/language/openArticle/MUSIC/S/toast/setSound/
// ambient; modes.js defines WMModes). Declare them so no-undef still
// catches real typos in every asset file.
const appGlobals = {
  esc: "readonly", color: "readonly", language: "readonly",
  openArticle: "readonly", MUSIC: "readonly", S: "readonly",
  toast: "readonly", setSound: "readonly", ambient: "readonly",
  WMModes: "readonly", globeVisible: "readonly",
  startGlobe: "readonly", nav: "readonly", RING_LIFE_MS: "readonly",
  enqueue: "readonly", savePrefs: "readonly"
};

export default [
  {
    files: ["assets/**/*.js"],
    languageOptions: {
      ecmaVersion: "latest", sourceType: "script",
      globals: { ...globals.browser, ...appGlobals }
    },
    rules: { "no-undef": "error", "no-unreachable": "error", "no-dupe-keys": "error" }
  },
  {
    files: ["scripts/**/*.js", "tests/**/*.js", "eslint.config.js"],
    languageOptions: {
      ecmaVersion: "latest", sourceType: "module",
      globals: { ...globals.node }
    },
    rules: { "no-undef": "error", "no-unreachable": "error", "no-dupe-keys": "error" }
  },
  {
    files: ["sw.js"],
    languageOptions: {
      ecmaVersion: "latest", sourceType: "script",
      globals: { ...globals.serviceworker }
    },
    rules: { "no-undef": "error", "no-unreachable": "error", "no-dupe-keys": "error" }
  }
];
