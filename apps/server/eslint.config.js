import rootConfig from "../../eslint.config";
import tseslint from "typescript-eslint";

export default [
  ...rootConfig,

  {
    files: ["src/**/*.ts"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "module",
    },
    plugins: {
      "@typescript-eslint": tseslint,
    },
    rules: {
      ...tseslint.configs.recommended.rules,
      "no-unused-vars": ["warn"],
    },
  },

  {
    ignores: ["dist", "node_modules", "processed"],
  },
];
