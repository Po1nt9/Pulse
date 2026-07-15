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

    // ── create_balance_provider ──────────────────────────────────────────
    // These factories are the single dispatch point for every balance/usage
    // command. A misrouted arm would silently send credentials to the wrong
    // provider's API, so each variant must resolve to the matching impl.

    #[test]
    fn create_balance_provider_deepseek() {
        let p = create_balance_provider(&ProviderType::DeepSeek, "");
        assert_eq!(p.provider_name(), "DeepSeek");
    }

    #[test]
    fn create_balance_provider_openai() {
        let p = create_balance_provider(&ProviderType::OpenAi, "");
        assert_eq!(p.provider_name(), "OpenAI");
    }

    #[test]
    fn create_balance_provider_anthropic() {
        let p = create_balance_provider(&ProviderType::Anthropic, "");
        assert_eq!(p.provider_name(), "Anthropic");
    }

    #[test]
    fn create_balance_provider_openrouter() {
        let p = create_balance_provider(&ProviderType::OpenRouter, "");
        assert_eq!(p.provider_name(), "OpenRouter");
    }

    #[test]
    fn create_balance_provider_custom() {
        // Custom is the only variant that consumes api_base_url; verify it
        // still resolves to the Custom provider impl rather than a default.
        let p = create_balance_provider(&ProviderType::Custom, "https://example.com/api");
        assert_eq!(p.provider_name(), "Custom");
    }

    #[test]
    fn create_balance_provider_default_variant_is_custom() {
        // ProviderType::default() is Custom — ensure the factory tolerates
        // a freshly-defaulted config (e.g. when config.json is missing fields).
        let p = create_balance_provider(&ProviderType::default(), "");
        assert_eq!(p.provider_name(), "Custom");
    }

    // ── create_usage_provider ───────────────────────────────────────────

    #[test]
    fn create_usage_provider_deepseek() {
        let p = create_usage_provider(&ProviderType::DeepSeek, "");
        assert_eq!(p.provider_name(), "DeepSeek");
    }

    #[test]
    fn create_usage_provider_openai() {
        let p = create_usage_provider(&ProviderType::OpenAi, "");
        assert_eq!(p.provider_name(), "OpenAI");
    }

    #[test]
    fn create_usage_provider_anthropic() {
        let p = create_usage_provider(&ProviderType::Anthropic, "");
        assert_eq!(p.provider_name(), "Anthropic");
    }

    #[test]
    fn create_usage_provider_openrouter() {
        let p = create_usage_provider(&ProviderType::OpenRouter, "");
        assert_eq!(p.provider_name(), "OpenRouter");
    }

    #[test]
    fn create_usage_provider_custom() {
        let p = create_usage_provider(&ProviderType::Custom, "https://example.com/api");
        assert_eq!(p.provider_name(), "Custom");
    }

    #[test]
    fn create_usage_provider_default_variant_is_custom() {
        let p = create_usage_provider(&ProviderType::default(), "");
        assert_eq!(p.provider_name(), "Custom");
    }
}
