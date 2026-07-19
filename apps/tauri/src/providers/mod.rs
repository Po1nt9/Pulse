use serde::{Deserialize, Serialize};
use async_trait::async_trait;

pub mod deepseek;
pub mod openai;
pub mod anthropic;
pub mod openrouter;
pub mod custom;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BalanceInfo {
    pub total: f64,
    pub used: f64,
    pub remaining: f64,
    pub currency: String,
    pub percentage_used: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UsagePoint {
    pub timestamp: String,
    pub cost: f64,
    pub tokens_input: u64,
    pub tokens_output: u64,
    pub requests: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UsageData {
    pub points: Vec<UsagePoint>,
    pub total_cost: f64,
    pub total_tokens_input: u64,
    pub total_tokens_output: u64,
    pub total_requests: u64,
    pub period: String,
}

#[async_trait]
pub trait BalanceProvider: Send + Sync {
    async fn get_balance(
        &self,
        api_key: &str,
        client: &reqwest::Client,
    ) -> crate::error::Result<BalanceInfo>;
    fn provider_name(&self) -> &str;
}

#[async_trait]
pub trait UsageProvider: Send + Sync {
    async fn get_usage(
        &self,
        api_key: &str,
        period: &str,
        client: &reqwest::Client,
    ) -> crate::error::Result<UsageData>;
    fn provider_name(&self) -> &str;
}

pub fn create_balance_provider(
    provider_type: &crate::config::ProviderType,
    api_base_url: &str,
) -> Box<dyn BalanceProvider> {
    match provider_type {
        crate::config::ProviderType::DeepSeek => Box::new(deepseek::DeepSeekProvider::new()),
        crate::config::ProviderType::OpenAi => Box::new(openai::OpenAiProvider::new()),
        crate::config::ProviderType::Anthropic => Box::new(anthropic::AnthropicProvider::new()),
        crate::config::ProviderType::OpenRouter => Box::new(openrouter::OpenRouterProvider::new()),
        crate::config::ProviderType::Custom => Box::new(custom::CustomProvider::with_url(api_base_url.to_string())),
    }
}

pub fn create_usage_provider(
    provider_type: &crate::config::ProviderType,
    api_base_url: &str,
) -> Box<dyn UsageProvider> {
    match provider_type {
        crate::config::ProviderType::DeepSeek => Box::new(deepseek::DeepSeekProvider::new()),
        crate::config::ProviderType::OpenAi => Box::new(openai::OpenAiProvider::new()),
        crate::config::ProviderType::Anthropic => Box::new(anthropic::AnthropicProvider::new()),
        crate::config::ProviderType::OpenRouter => Box::new(openrouter::OpenRouterProvider::new()),
        crate::config::ProviderType::Custom => Box::new(custom::CustomProvider::with_url(api_base_url.to_string())),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::config::ProviderType;

    /// Every `ProviderType` variant must map to a balance provider with the
    /// expected `provider_name()`. A regression here (e.g. adding a new variant
    /// without updating the factory) would break balance queries for that provider.
    #[test]
    fn create_balance_provider_maps_each_variant_correctly() {
        let cases = [
            (ProviderType::DeepSeek, "DeepSeek", "https://api.deepseek.com"),
            (ProviderType::OpenAi, "OpenAI", "https://api.openai.com"),
            (ProviderType::Anthropic, "Anthropic", "https://api.anthropic.com"),
            (ProviderType::OpenRouter, "OpenRouter", "https://openrouter.ai/api"),
            (ProviderType::Custom, "Custom", "https://api.custom.example.com"),
        ];

        for (variant, expected_name, url) in cases {
            let provider = create_balance_provider(&variant, url);
            assert_eq!(
                provider.provider_name(),
                expected_name,
                "balance provider name mismatch for {:?}",
                variant
            );
        }
    }

    /// Mirror check for the usage-provider factory. Kept separate from the
    /// balance factory test so a divergence between the two factories is caught.
    #[test]
    fn create_usage_provider_maps_each_variant_correctly() {
        let cases = [
            (ProviderType::DeepSeek, "DeepSeek"),
            (ProviderType::OpenAi, "OpenAI"),
            (ProviderType::Anthropic, "Anthropic"),
            (ProviderType::OpenRouter, "OpenRouter"),
            (ProviderType::Custom, "Custom"),
        ];

        for (variant, expected_name) in cases {
            let provider = create_usage_provider(&variant, "https://api.custom.example.com");
            assert_eq!(
                provider.provider_name(),
                expected_name,
                "usage provider name mismatch for {:?}",
                variant
            );
        }
    }

    /// The `Custom` variant must accept an arbitrary base URL (including empty
    /// strings and URLs with trailing slashes) without panicking at construction
    /// time — `normalize_base_url` is only applied inside `get_balance`, so a
    /// malformed URL here would surface as an HTTP error later rather than a
    /// constructor panic.
    #[test]
    fn create_balance_provider_custom_accepts_unusual_urls() {
        let urls = ["", "https://api.example.com/", "https://api.example.com///", "not-a-url"];
        for url in urls {
            let provider = create_balance_provider(&ProviderType::Custom, url);
            assert_eq!(provider.provider_name(), "Custom");
        }
    }

    /// The default `ProviderType` is `Custom` (via `#[default]`). The factory
    /// must handle the default without panicking, since config files with a
    /// missing or unrecognized `provider_type` deserialize to `Custom`.
    #[test]
    fn create_balance_provider_default_variant_is_custom() {
        let default_type = ProviderType::default();
        assert!(matches!(default_type, ProviderType::Custom));

        let provider = create_balance_provider(&default_type, "https://api.example.com");
        assert_eq!(provider.provider_name(), "Custom");
    }

    /// For non-Custom variants the `api_base_url` argument is ignored — the
    /// provider uses its own hardcoded URL. Verify the factory doesn't error
    /// when given an empty URL for a built-in variant (this is the realistic
    /// case when a config entry omits `api_base_url` for a known provider).
    #[test]
    fn create_balance_provider_builtin_variants_ignore_empty_url() {
        for variant in [
            ProviderType::DeepSeek,
            ProviderType::OpenAi,
            ProviderType::Anthropic,
            ProviderType::OpenRouter,
        ] {
            let provider = create_balance_provider(&variant, "");
            assert_ne!(provider.provider_name(), "Custom");
        }
    }
}
