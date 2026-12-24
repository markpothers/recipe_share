module.exports = {
	preset: "jest-expo",
	transformIgnorePatterns: [
		// immer@11 ships a react-native ESM entry; transform it (and RTK) for Jest CJS.
		"node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@unimodules/.*|unimodules|sentry-expo|native-base|react-native-svg|react-redux|immer|@reduxjs/toolkit)",
	],
	moduleNameMapper: {
		"^immer$": "<rootDir>/node_modules/immer/dist/cjs/index.js",
	},
	collectCoverage: true,
	collectCoverageFrom: [
		"src/**/*.{js,jsx,ts,tsx}",
		"!**/coverage/**",
		"!**/node_modules/**",
		"!**/babel.config.js",
		"!**/jest.setup.js",
	],
	moduleDirectories: ["node_modules"],
	verbose: true,
	setupFiles: ["./jestSetup.js"],
	setupFilesAfterEnv: [],
	snapshotSerializers: [],
};
