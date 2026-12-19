import { test, expect } from "vitest";
import RegisterValidation from "../../validations/RegisterValidation";

// Test 1: Invalid username
test("Registration - should reject invalid username", async () => {
  await expect(
    RegisterValidation.validateAt("username", {
      username: "Nada@123",
    })
  ).rejects.toThrow(
    "Center name must contain letters, numbers, or spaces only"
  );
});

// Test 2: Invalid email
test("Registration - should reject invalid email", async () => {
  await expect(
    RegisterValidation.validateAt("email", {
      email: "nada@yahoo.com",
    })
  ).rejects.toThrow("Email must be in format @gmail.com");
});

// Test 3: Invalid phone number
test("Registration - should reject invalid phone number", async () => {
  await expect(
    RegisterValidation.validateAt("phone", {
      phone: "12345678",
    })
  ).rejects.toThrow(
    "Phone must start with 9 or 7 and be 8 digits"
  );
});

// Test 4: Invalid password
test("Registration - should reject short password", async () => {
  await expect(
    RegisterValidation.validateAt("password", {
      password: "Nada@1",
    })
  ).rejects.toThrow("Password must be at least 8 characters");
});

// Test 5: Passwords do not match
test("Registration - should reject mismatched passwords", async () => {
  await expect(
    RegisterValidation.validateAt("confirmPassword", {
      password: "Nada@123",
      confirmPassword: "Nada@456",
    })
  ).rejects.toThrow("Passwords must match");
});

// Test 6: Valid registration
test("Registration - should accept valid registration data", async () => {
  const validData = {
    username: "Nada Ali",
    email: "nada@gmail.com",
    phone: "91234567",
    password: "Nada@123",
    confirmPassword: "Nada@123",
  };

  expect(
    await RegisterValidation.validate(validData)
  ).toEqual(validData);
});