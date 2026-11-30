import { getSupportedThinkingLevels, type Model } from "@earendil-works/pi-ai";
import type { ExtensionAPI, ProviderConfig, ProviderModelConfig } from "@earendil-works/pi-coding-agent";
import { describe, expect, it } from "vitest";
import extension, { DEFAULT_MODEL_ID, getMorseModels, MORSE_BASE_URL, MORSE_PROVIDER_ID } from "../index.ts";

function load() {
	const calls: { id: string; config: ProviderConfig }[] = [];
	const pi = {
		registerProvider: (id: string, config: ProviderConfig) => calls.push({ id, config }),
	} as unknown as ExtensionAPI;
	extension(pi);
	return calls;
}

function chat(model: ProviderModelConfig) {
	if (model.type !== undefined && model.type !== "chat") throw new Error(`${model.id} is not a chat model`);
	return model;
}

describe("pi-morse-provider", () => {
	it("registers one OpenAI-compatible provider", () => {
		const calls = load();
		expect(calls).toHaveLength(1);
		const { id, config } = calls[0];
		expect(id).toBe(MORSE_PROVIDER_ID);
		expect(config.name).toBe("Morse");
		expect(config.baseUrl).toBe("https://inference.trymorse.ai/v1");
		expect(config.apiKey).toBe("$MORSE_API_KEY");
		expect(config.api).toBe("openai-completions");
		expect(config.models?.length).toBeGreaterThan(0);
	});

	it("includes the default model", () => {
		expect(MORSE_BASE_URL).toBe("https://inference.trymorse.ai/v1");
		const model = chat(getMorseModels().find((m) => m.id === DEFAULT_MODEL_ID)!);
		expect(model.contextWindow).toBe(1048576);
		expect(model.reasoning).toBe(true);
		expect(model.input).toEqual(["text", "image"]);
		expect(model.cost.input).toBeCloseTo(0.3);
		expect(model.cost.output).toBeCloseTo(1.2);
	});

	it("gives every model complete metadata and unique ids", () => {
		const models = getMorseModels().map(chat);
		expect(new Set(models.map((m) => m.id)).size).toBe(models.length);
		for (const m of models) {
			expect(m.id).toMatch(/^[a-z0-9-]+\/[a-z0-9.-]+$/);
			expect(m.name.length).toBeGreaterThan(0);
			expect(m.contextWindow).toBeGreaterThan(0);
			expect(m.maxTokens).toBeGreaterThan(0);
			expect(m.maxTokens).toBeLessThanOrEqual(m.contextWindow);
			expect(m.cost.input).toBeGreaterThan(0);
			expect(m.cost.output).toBeGreaterThan(0);
			expect(m.compat).toMatchObject({
				supportsStore: false,
				supportsDeveloperRole: false,
				maxTokensField: "max_tokens",
				supportsReasoningEffort: m.reasoning,
			});
		}
	});

	it("exposes only the reasoning levels each model takes", () => {
		for (const m of getMorseModels().map(chat)) {
			const levels = getSupportedThinkingLevels({ ...m, api: "openai-completions", provider: "morse", baseUrl: MORSE_BASE_URL } as Model<"openai-completions">);
			if (!m.reasoning) {
				expect(levels).toEqual(["off"]);
				continue;
			}
			expect(levels.length).toBeGreaterThan(0);
			for (const level of levels) {
				const mapped = m.thinkingLevelMap?.[level];
				expect(typeof mapped === "string" || (mapped === undefined && level !== "xhigh" && level !== "max")).toBe(true);
			}
		}
	});
});
