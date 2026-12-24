import mockAsyncStorage from "@react-native-async-storage/async-storage/jest";

// Keep the v3 in-memory mock, but expose jest.fn methods so existing tests can
// still call mockResolvedValue / mockImplementation / mockClear.
const asyncStorage = {
	...mockAsyncStorage,
	getItem: jest.fn(mockAsyncStorage.getItem.bind(mockAsyncStorage)),
	setItem: jest.fn(mockAsyncStorage.setItem.bind(mockAsyncStorage)),
	removeItem: jest.fn(mockAsyncStorage.removeItem.bind(mockAsyncStorage)),
	getMany: jest.fn(mockAsyncStorage.getMany.bind(mockAsyncStorage)),
	setMany: jest.fn(mockAsyncStorage.setMany.bind(mockAsyncStorage)),
	removeMany: jest.fn(mockAsyncStorage.removeMany.bind(mockAsyncStorage)),
	getAllKeys: jest.fn(mockAsyncStorage.getAllKeys.bind(mockAsyncStorage)),
	clear: jest.fn(mockAsyncStorage.clear.bind(mockAsyncStorage)),
};

export default asyncStorage;
