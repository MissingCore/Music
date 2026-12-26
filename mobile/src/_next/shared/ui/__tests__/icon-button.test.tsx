// SPDX-License-Identifier: AGPL-3.0-only

import { render, screen, userEvent } from "@testing-library/react-native";

import { IconButton } from "../button/icon-button";

jest.mock("../_primitives/icon", () => ({ Icon: () => null }));
jest.mock("../_primitives/blur", () => ({ useBlurStyle: () => ({}) }));

test("keeps its accessible name and blocks presses when disabled", async () => {
  const onPress = jest.fn();
  const user = userEvent.setup();
  const props = {
    icon: "star",
    "aria-label": "Add to favorites",
    onPress,
  } as const;
  const { rerender } = await render(<IconButton {...props} />);

  await user.press(
    screen.getByRole("button", { name: "Add to favorites", disabled: false }),
  );
  expect(onPress).toHaveBeenCalledTimes(1);

  await rerender(<IconButton {...props} disabled />);
  await user.press(
    screen.getByRole("button", { name: "Add to favorites", disabled: true }),
  );
  expect(onPress).toHaveBeenCalledTimes(1);
});
