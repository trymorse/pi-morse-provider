/**
 * Morse Provider Extension
 *
 * Registers Morse (https://trymorse.ai/inference) as a pi model provider.
 * Morse is a private, OpenAI-compatible inference API for open-weight models,
 * that keeps no prompt and no response.
 *
 * Setup:
 *   1. Create an API key at https://console.trymorse.ai
 *   2. export MORSE_API_KEY=your-key
 *      or add to ~/.pi/agent/auth.json:
 *      { "morse": { "type": "api_key", "key": "your-key" } }
 *   3. Use /model to pick a Morse model, or start pi with
 *      --model morse/deepseek/deepseek-v4.1-flash
 *
 * The model list in models.ts is generated from the public
 * GET https://inference.trymorse.ai/v1/models by `npm run update-models`.
 */

import type { ExtensionAPI, ProviderModelConfig } from "@earendil-works/pi-coding-agent";
import { MORSE_MODELS } from "./models.ts";

export const MORSE_PROVIDER_ID = "morse";
export const MORSE_BASE_URL = (process.env.MORSE_BASE_URL || "https://inference.trymorse.ai/v1").replace(/\/+$/, "");
export const DEFAULT_MODEL_ID = "deepseek/deepseek-v4.1-flash";

// Morse forwards only the standard Chat Completions parameters, so pi's
// optional extras (store, developer role, prompt cache keys) stay off.
function withCompat(model: ProviderModelConfig): ProviderModelConfig {
	if (model.type !== undefined && model.type !== "chat") return model;
	return {
		...model,
		compat: {
			supportsStore: false,
			supportsDeveloperRole: false,
			supportsReasoningEffort: model.reasoning,
			supportsUsageInStreaming: true,
			maxTokensField: "max_tokens",
			thinkingFormat: "openai",
			promptCacheKeyMode: "disabled",
			supportsLongCacheRetention: false,
		},
	};
}

export function getMorseModels(): ProviderModelConfig[] {
	return MORSE_MODELS.map(withCompat);
}

export default function (pi: ExtensionAPI) {
	pi.registerProvider(MORSE_PROVIDER_ID, {
		name: "Morse",
		baseUrl: MORSE_BASE_URL,
		apiKey: "$MORSE_API_KEY",
		api: "openai-completions",
		models: getMorseModels(),
	});
}
