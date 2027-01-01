import {
  extractBearerToken,
  normalizeInvitePayload,
  secureEquals,
} from "./helpers.ts";

Deno.test("normalizes invite email and display name", () => {
  const result = normalizeInvitePayload({
    email: "  Salma.Example@Example.COM ",
    display_name: "  Salma  ",
  });

  if (!result) throw new Error("Expected a valid invitation payload");
  if (result.email !== "salma.example@example.com") {
    throw new Error("Email was not normalized");
  }
  if (result.displayName !== "Salma") {
    throw new Error("Display name was not trimmed");
  }
});

Deno.test("uses email prefix when display name is missing", () => {
  const result = normalizeInvitePayload({ email: "person@example.com" });

  if (!result || result.displayName !== "person") {
    throw new Error("Expected the email prefix as the fallback display name");
  }
});

Deno.test("limits display names to 80 characters", () => {
  const result = normalizeInvitePayload({
    email: "person@example.com",
    display_name: "x".repeat(120),
  });

  if (!result || result.displayName.length !== 80) {
    throw new Error("Display name was not limited to 80 characters");
  }
});

Deno.test("rejects malformed invite payloads", () => {
  const invalidPayloads: unknown[] = [
    null,
    undefined,
    [],
    "person@example.com",
    {},
    { email: "not-an-email" },
    { email: "x".repeat(245) + "@example.com" },
    { email: 42 },
  ];

  for (const payload of invalidPayloads) {
    if (normalizeInvitePayload(payload) !== null) {
      throw new Error("An invalid payload was accepted");
    }
  }
});

Deno.test("compares bootstrap secrets exactly", () => {
  if (!secureEquals("secret-value", "secret-value")) {
    throw new Error("Equal secrets were rejected");
  }
  if (secureEquals("secret-value", "secret-value!")) {
    throw new Error("Different secrets were accepted");
  }
  if (secureEquals("short", "longer")) {
    throw new Error("Different-length secrets were accepted");
  }
  if (!secureEquals("مفتاح", "مفتاح")) {
    throw new Error("Equal Unicode secrets were rejected");
  }
});

Deno.test("extracts only a well-formed bearer token", () => {
  if (extractBearerToken("Bearer abc.def.ghi") !== "abc.def.ghi") {
    throw new Error("Could not extract a valid bearer token");
  }
  if (extractBearerToken("bearer token-value") !== "token-value") {
    throw new Error("Bearer scheme matching should be case-insensitive");
  }

  const invalidHeaders = [null, "", "Basic token-value", "Bearer", "Bearer ", "Bearer one two"];
  for (const header of invalidHeaders) {
    if (extractBearerToken(header) !== null) {
      throw new Error("An invalid authorization header was accepted");
    }
  }
});
