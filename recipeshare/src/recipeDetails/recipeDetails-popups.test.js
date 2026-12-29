import { act, fireEvent, render } from "@testing-library/react-native";
import { destroyRecipe, postMakePic } from "../fetches";
import { rootReducer, storeRecipeDetails, updateLoggedInChef } from "../redux";

import NetInfo from "@react-native-community/netinfo";
import { Provider } from "react-redux";
import React from "react";
import RecipeDetails from "./recipeDetails";
import { configureStore } from "@reduxjs/toolkit";
import { recipeDetails } from "../../__mocks__/data/recipeDetails";

jest.mock("../auxFunctions/apiCall");
jest.mock("../fetches/getAvailableFilters");
jest.mock("../fetches/getRecipeList");
jest.mock("../fetches/getRecipeDetails");
jest.mock("../fetches/destroyRecipe");
jest.mock("../fetches/postMakePic");

describe("Recipe Details popups", () => {
	let navigation, store, view;

	beforeEach(async () => {
		jest.useFakeTimers();
		fetch.resetMocks();
		NetInfo.setReturnValue(true);
		store = configureStore({ reducer: { root: rootReducer } });
		store.dispatch(
			updateLoggedInChef({
				id: 22,
				e_mail: "test@email.com",
				username: "mockUsername",
				auth_token: "mockAuthToken",
				image_url: "",
				is_admin: true,
			})
		);
		store.dispatch(storeRecipeDetails(recipeDetails[0]));
		navigation = {
			addListener: jest.fn(),
			removeListener: jest.fn(),
			navigate: jest.fn(),
			getParent: () => ({
				getState: () => ({ routes: [{ params: { title: "testRouteName" } }] }),
				setOptions: jest.fn(),
			}),
			isFocused: jest.fn().mockResolvedValue(true),
			setOptions: jest.fn(),
		};
		view = await render(
			<Provider store={store}>
				<RecipeDetails navigation={navigation} route={{ name: "All Recipes", params: { commenting: false } }} />
			</Provider>
		);
	});

	test("cancelling or saving an empty picture closes the chooser without uploading", async () => {
		await fireEvent.press(view.getByLabelText("add your own image"));
		await fireEvent.press(view.getByText("Cancel"));
		expect(view.queryByText("Take photo")).toBeNull();

		await fireEvent.press(view.getByLabelText("add your own image"));
		await fireEvent.press(view.getByText("Save & Close"));
		expect(view.queryByText("Take photo")).toBeNull();
		expect(postMakePic).not.toHaveBeenCalled();
	});

	test("deleting a recipe closes the confirmation before navigating away", async () => {
		destroyRecipe.mockResolvedValue(true);
		const [{ headerRight }] = navigation.setOptions.mock.calls.find(([options]) => options.headerRight);
		await act(async () => headerRight().props.buttonAction());
		await fireEvent.press(view.getByText("Delete recipe"));
		expect(view.getByText("Are you sure you want to delete this recipe?")).toBeTruthy();

		await fireEvent.press(view.getByTestId("yesButton"));
		expect(navigation.navigate).toHaveBeenCalledWith(
			"MyRecipeBook",
			expect.objectContaining({ screen: "My Recipes" })
		);
		expect(view.queryByText("Are you sure you want to delete this recipe?")).toBeNull();
	});
});
