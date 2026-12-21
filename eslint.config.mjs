import coreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

const eslintConfig = [
  {
    ignores: ["inspiration/**", ".next/**", "out/**", "node_modules/**", "public/courses/**"],
  },
  ...coreWebVitals,
  ...nextTypescript,
];

export default eslintConfig;
