import { test, expect } from "vitest";
import CenterValidation from "../../validations/CenterValidation";
 
// Test 1: Valid CR Number
test("CR Number - should accept exactly 7 digits", async () => {
  expect(
    await CenterValidation.validateAt("crNumber", {
      crNumber: "1234567",
    })
  ).toBe("1234567");
});
 
// Test 2: More than 7 digits
test("CR Number - should reject more than 7 digits", async () => {
  await expect(
    CenterValidation.validateAt("crNumber", {
      crNumber: "12345678",
    })
  ).rejects.toThrow("CR Number must be exactly 7 digits");
});
 
// Test 3: Less than 7 digits
test("CR Number - should reject less than 7 digits", async () => {
  await expect(
    CenterValidation.validateAt("crNumber", {
      crNumber: "123456",
    })
  ).rejects.toThrow("CR Number must be exactly 7 digits");
});
 
// Test 4: CR Number contains letters
test("CR Number - should reject letters", async () => {
  await expect(
    CenterValidation.validateAt("crNumber", {
      crNumber: "ABC1234",
    })
  ).rejects.toThrow("CR Number must contain numbers only");
});
 