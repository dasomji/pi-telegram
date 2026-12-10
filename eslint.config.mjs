export default [
  {
    files: ["**/*.{js,mjs,cjs}"],
    ignores: ["node_modules/**", "dist/**", ".kitchen/**"],
    rules: {
      "no-debugger": "error",
      "no-unreachable": "error",
      "no-constant-condition": ["error", { checkLoops: false }],
      "no-unused-labels": "error",
    },
  },
];
