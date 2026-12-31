import { fireEvent, render } from "@testing-library/react-native";

import DualOSPicker from "./dualOSPicker";
import React from "react";

describe("DualOSPicker", () => {
	const renderPicker = (onChoiceChange = jest.fn()) =>
		render(
			<DualOSPicker
				options={["Any", 2, 4]}
				selectedChoice={2}
				onChoiceChange={onChoiceChange}
				testID="serves"
				accessibilityLabel="serves picker"
			/>
		);

	test("exposes the selected value alongside the picker name", async () => {
		const { getByTestId, getByLabelText } = await renderPicker();
		const picker = getByTestId("serves picker");
		expect(getByLabelText("serves picker")).toBeTruthy();
		expect(picker.props.accessibilityValue).toEqual({ text: "2" });
	});

	test("uses string labels and keeps the original option values", async () => {
		const onChoiceChange = jest.fn();
		const { getByTestId } = await renderPicker(onChoiceChange);
		await fireEvent.press(getByTestId("serves picker"));
		const wheel = getByTestId("iosPicker");
		expect(wheel.props.items.map((item) => item.label)).toEqual(["Any", "2", "4"]);
		expect(wheel.props.items.map((item) => item.value)).toEqual(["Any", 2, 4]);
		await fireEvent(wheel, "onValueChange", 4);
		expect(onChoiceChange).toHaveBeenCalledWith(4);
	});
});
