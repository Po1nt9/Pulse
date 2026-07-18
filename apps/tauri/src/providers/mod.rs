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

    // Factories are the single dispatch point that routes a ProviderType to a
    // concrete adapter. A wrong match arm — or a new variant added to the enum
    // but not to one of the factories — would silently query the wrong upstream
    // API and surface incorrect balance/usage numbers. These tests pin the
    // dispatch contract for every existing variant.

    #[test]
    fn create_balance_provider_dispatches_by_type() {
        let cases = [
            (ProviderType::DeepSeek, "DeepSeek"),
            (ProviderType::OpenAi, "OpenAI"),
            (ProviderType::Anthropic, "Anthropic"),
            (ProviderType::OpenRouter, "OpenRouter"),
            (ProviderType::Custom, "Custom"),
        ];
        for (pt, expected_name) in cases {
            let provider = create_balance_provider(&pt, "https://factory.test");
            assert_eq!(
                provider.provider_name(),
                expected_name,
                "wrong BalanceProvider dispatched for {:?}",
                pt
            );
        }
    }

    #[test]
    fn create_usage_provider_dispatches_by_type() {
        let cases = [
            (ProviderType::DeepSeek, "DeepSeek"),
            (ProviderType::OpenAi, "OpenAI"),
            (ProviderType::Anthropic, "Anthropic"),
            (ProviderType::OpenRouter, "OpenRouter"),
            (ProviderType::Custom, "Custom"),
        ];
        for (pt, expected_name) in cases {
            let provider = create_usage_provider(&pt, "https://factory.test");
            assert_eq!(
                provider.provider_name(),
                expected_name,
                "wrong UsageProvider dispatched for {:?}",
                pt
            );
        }
    }

    // The two factories are independent match expressions over the same enum.
    // If they drift (one updated, the other forgotten) a single provider type
    // would route its balance query and usage query to different upstreams.
    // This test fails on any such divergence.
    #[test]
    fn balance_and_usage_factories_dispatch_consistently() {
        let types = [
            ProviderType::DeepSeek,
            ProviderType::OpenAi,
            ProviderType::Anthropic,
            ProviderType::OpenRouter,
            ProviderType::Custom,
        ];
        for pt in types {
            let balance = create_balance_provider(&pt, "https://factory.test");
            let usage = create_usage_provider(&pt, "https://factory.test");
            assert_eq!(
                balance.provider_name(),
                usage.provider_name(),
                "factory drift for {:?}: balance and usage providers disagree",
                pt
            );
        }
    }

    // Custom is the only variant that consumes api_base_url, and that URL is
    // user-entered at runtime. An empty or malformed value must not panic the
    // factory; downstream normalization handles it.
    #[test]
    fn create_balance_provider_custom_accepts_empty_url() {
        let provider = create_balance_provider(&ProviderType::Custom, "");
        assert_eq!(provider.provider_name(), "Custom");

        let usage = create_usage_provider(&ProviderType::Custom, "");
        assert_eq!(usage.provider_name(), "Custom");
    }
}
