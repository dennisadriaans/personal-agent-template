import { describe, expect, it, afterEach } from "vitest";
import { resolveModel } from "./model";

afterEach(() => {
  delete process.env.MOCK_AI;
});

describe("resolveModel", () => {
  it("resolves google:gemini-3.1-flash-lite to the Google provider", () => {
    const { provider, model } = resolveModel("google:gemini-3.1-flash-lite");
    expect(provider).toBe("google");
    expect(model.modelId).toBe("gemini-3.1-flash-lite");
    expect(model.provider).toContain("google");
  });

  it("keeps colons in the model id intact", () => {
    const { model } = resolveModel("google:gemini-3.1-flash-lite:latest");
    expect(model.modelId).toBe("gemini-3.1-flash-lite:latest");
  });

  it("resolves an explicit anthropic spec", () => {
    const { provider, model } = resolveModel("anthropic:claude-sonnet-4.6");
    expect(provider).toBe("anthropic");
    expect(model.modelId).toBe("claude-sonnet-4.6");
  });

  it("treats a bare model id as anthropic", () => {
    const { provider, model } = resolveModel("claude-sonnet-4.6");
    expect(provider).toBe("anthropic");
    expect(model.modelId).toBe("claude-sonnet-4.6");
  });

  it("throws when a google spec omits the model id", () => {
    expect(() => resolveModel("google:")).toThrow(/missing a Google model id/);
  });

  it("returns mock provider when MOCK_AI=true", () => {
    process.env.MOCK_AI = "true";
    const { provider, model } = resolveModel();
    expect(provider).toBe("mock");
    expect(model.modelId).toBe("mock");
  });
});
