import test from "node:test";
import assert from "node:assert/strict";
import { drawElements, foodColourKeys, foodFormKeys, type FoodElement } from "./food-art.ts";
import { cleanPlate, type RawPlate } from "./checks.ts";

const pathPattern = /^[MmLlHhVvCcSsQqTtAaZz0-9\s,.\-eE]+$/;
const colourPattern = /^(#[0-9a-fA-F]{6}|none)$/;
const element = (patch: Partial<FoodElement> = {}): FoodElement =>
  ({ component_id: "food", form: "noodles", x: 200, y: 200, size: 1, rotation: 0, main: "noodle_yellow", accent: "golden_fried", ...patch });

test("every authored form draws valid shapes that stay on the plate", () => {
  for (const form of foodFormKeys) {
    for (const [x, y, size] of [[200, 200, 2.4], [40, 360, 2.4], [400, 0, 0.4], [200, 250, 1.75]]) {
      const shapes = drawElements([element({ form, x, y, size, rotation: 37 })]);
      assert.ok(shapes.length >= 3, `${form} drew ${shapes.length} shapes`);
      for (const shape of shapes) {
        assert.match(shape.d, pathPattern, form);
        assert.ok(shape.d.length <= 3000, `${form} path is ${shape.d.length} characters`);
        assert.match(shape.fill, colourPattern);
        assert.match(shape.stroke, colourPattern);
        const numbers = shape.d.match(/-?\d+(\.\d+)?/g)!.map(Number);
        for (let i = 0; i + 1 < numbers.length; i += 2) {
          assert.ok(Math.hypot(numbers[i] - 200, numbers[i + 1] - 200) <= 172, `${form} at (${x},${y}) leaves the plate`);
        }
      }
    }
  }
});

test("drawings are deterministic, and unknown forms or colours are skipped", () => {
  assert.deepEqual(drawElements([element()]), drawElements([element()]));
  assert.deepEqual(drawElements([{ ...element(), form: "pizza" as never }]), []);
  assert.deepEqual(drawElements([{ ...element(), main: "neon" as never }]), []);
  assert.ok(foodColourKeys.length >= 20);
});

test("a plate of elements from both seats passes the existing composition checks", () => {
  const mealA = "My dad fried fish in coconut and tomato sauce on Sundays.";
  const mealB = "My mum made Maggi noodles with peas and carrots after school.";
  const raw: RawPlate = {
    status: "ok", review_reason: "",
    components: [
      { id: "fried-fish", label: "fried fish", source_slot: "A", evidence_quote: "fried fish" },
      { id: "maggi", label: "Maggi noodles", source_slot: "B", evidence_quote: "Maggi noodles" },
    ],
    origins: [{ slot: "A", summary: "a" }, { slot: "B", summary: "b" }],
    combination_explanation: "Two parents cooking.",
    elements: [
      { component_id: "fried-fish", form: "fish", x: 130, y: 200, size: 1.1, rotation: 10, main: "golden_fried", accent: "toast_brown" },
      { component_id: "maggi", form: "noodles", x: 270, y: 200, size: 1.1, rotation: 0, main: "noodle_yellow", accent: "golden_fried" },
    ],
    collection_search_terms: ["fish", "noodles"],
    name: "sunday fish maggi",
  };
  const plate = cleanPlate(raw, mealA, mealB);
  assert.equal(plate.status, "ok", plate.review_reason);
  assert.equal(plate.name, "Sunday Fish Maggi", "Claude's name comes through, title-cased");
  assert.ok(plate.shapes.some((shape) => shape.component_id === "fried-fish"));
  assert.ok(plate.shapes.some((shape) => shape.component_id === "maggi"));
});


test("a full layered dish (sauce, noodles, fish pieces, garnish) stays within the shape and path limits", () => {
  const dish = drawElements([
    element({ component_id: "sauce", form: "curry", x: 200, y: 225, size: 1.9, main: "tomato_red", accent: "coconut" }),
    element({ component_id: "maggi", form: "noodles", x: 200, y: 192, size: 2, main: "masala_orange", accent: "curry_orange" }),
    element({ component_id: "fish", form: "pieces", x: 200, y: 200, size: 1.6, main: "golden_fried", accent: "dark_crust" }),
    element({ component_id: "peas", form: "peas", x: 200, y: 205, size: 1.9, main: "pea_green", accent: "herb_dark_green" }),
    element({ component_id: "herbs", form: "herbs", x: 200, y: 200, size: 1.6, main: "leaf_green", accent: "herb_dark_green" }),
  ]);
  assert.ok(dish.length >= 8 && dish.length <= 120, `${dish.length} shapes`);
  for (const shape of dish) assert.ok(shape.d.length <= 3000);
  // Drawn back to front: the sauce's shapes come before the noodles', the garnish last.
  const firstOf = (id: string) => dish.findIndex((shape) => shape.component_id === id);
  assert.ok(firstOf("sauce") < firstOf("maggi") && firstOf("maggi") < firstOf("fish") && firstOf("fish") < firstOf("herbs"));
});
