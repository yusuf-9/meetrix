import js from "@eslint/js";
import tseslint from "typescript-eslint";
import prettier from "eslint-config-prettier";
import globals from "globals";

export default tseslint.config(
  {
    ignores: [
      "**/dist/**",
      "**/node_modules/**",
      "**/coverage/**",
      "**/processed/**",
      "**/.turbo/**",
      "apps/server/public/**",
      "**/public/**",
      "**/src/lib/rtcstats-js/**",
      "**/src/lib/rtcstats-shared/**",
      "**/src/lib/rtcstats-features/**",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: {
      parserOptions: {
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      "no-case-declarations": "off",
      "preserve-caught-error": "off",
    },
  },
  {
    files: ["apps/load-test/**/*.js"],
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
  },
  {
    files: ["**/scripts/**/*.js"],
    rules: {
      "no-useless-assignment": "off",
      "no-dupe-else-if": "off",
    },
  },
  prettier,
);
