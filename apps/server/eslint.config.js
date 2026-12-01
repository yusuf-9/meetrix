import rootConfig from "../../eslint.config.js";
import globals from "globals";

export default [
  ...rootConfig,

  {
    languageOptions: {
      globals: globals.node,
      parserOptions: {
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },

  {
    files: ["src/**/*.ts"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "module",
    },
    rules: {
      "@typescript-eslint/no-unused-vars": "warn",
    },
  },

  {
    ignores: ["dist/**", "node_modules/**", "processed/**"],
  },
];
