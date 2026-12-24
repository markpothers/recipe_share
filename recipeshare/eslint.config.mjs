import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";
import reactNative from "eslint-plugin-react-native";
import jestDom from "eslint-plugin-jest-dom";
import testingLibrary from "eslint-plugin-testing-library";
import globals from "globals";
import tseslint from "typescript-eslint";

export default defineConfig(
	globalIgnores(["node_modules", "coverage", "android", "ios", ".expo", "eslint.config.mjs"]),
	{
		files: ["**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}"],
		extends: [js.configs.recommended, tseslint.configs.recommended],
		languageOptions: {
			ecmaVersion: "latest",
			sourceType: "module",
			globals: {
				...globals.browser,
				...globals.jest,
				...reactNative.environments["react-native"].globals,
			},
			parserOptions: {
				ecmaFeatures: {
					jsx: true,
				},
			},
		},
		plugins: {
			react,
			"react-native": reactNative,
			"react-hooks": reactHooks,
			"testing-library": testingLibrary,
			"jest-dom": jestDom,
		},
		settings: {
			react: {
				version: "detect",
			},
		},
		rules: {
			quotes: [2, "double"],
			"no-console": 1,
			"no-unused-vars": "off",
			"@typescript-eslint/no-unused-vars": ["warn", {}],
			"react-native/no-unused-styles": 2,
			"react-native/split-platform-components": 2,
			"react-native/no-single-element-style-arrays": 2,
			"react/prop-types": 0,
			// Keep the classic hooks pair; plugin v7 recommended also enables React Compiler rules.
			"react-hooks/rules-of-hooks": 1,
			"react-hooks/exhaustive-deps": 2,
			"@typescript-eslint/ban-ts-comment": "off",
			// Match prior eslint no-unused-expressions behavior for short-circuit / ternary statements.
			"@typescript-eslint/no-unused-expressions": [
				"error",
				{ allowShortCircuit: true, allowTernary: true },
			],
		},
	},
	{
		files: ["buildScripts/**/*.{js,cjs}"],
		rules: {
			"@typescript-eslint/no-require-imports": "off",
		},
	}
);
