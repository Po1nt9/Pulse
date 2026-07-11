use async_trait::async_trait;
use serde::Deserialize;

use crate::providers::{BalanceInfo, BalanceProvider, UsageData, UsageProvider};
use crate::http::{auth_headers, handle_response_status};

/// 去掉 base URL 末尾的所有连续 `/`。
pub fn normalize_base_url(url: &str) -> String {
    url.trim_end_matches('/').to_string()
}

pub struct CustomProvider {
    api_base_url: String,
}

impl CustomProvider {
    pub fn new() -> Self {
        Self {
            api_base_url: "https://api.custom.com".to_string(),
        }
    }

    pub fn with_url(api_base_url: String) -> Self {
        Self { api_base_url }
    }

    /// Pure balance computation, separated from the HTTP I/O so it can be tested
    /// in isolation. Falls back from `total_balance` to `balance`, and from
    /// `remaining` to `total - used`, when the primary field is not positive.
    fn compute_balance(data: &CustomBalanceResponse) -> BalanceInfo {
        let total = if data.total_balance > 0.0 { data.total_balance } else { data.balance };
        let used = data.used;
        let remaining = if data.remaining > 0.0 { data.remaining } else { total - used };
        let percentage = if total > 0.0 { (used / total) * 100.0 } else { 0.0 };

        BalanceInfo {
            total,
            used,
            remaining,
            currency: "USD".to_string(),
            percentage_used: percentage,
        }
    }
}

#[derive(Deserialize)]
struct CustomBalanceResponse {
    #[serde(default)]
    balance: f64,
    #[serde(default)]
    total_balance: f64,
    #[serde(default)]
    used: f64,
    #[serde(default)]
    remaining: f64,
}

#[async_trait]
impl BalanceProvider for CustomProvider {
    async fn get_balance(
        &self,
        api_key: &str,
        client: &reqwest::Client,
    ) -> crate::error::Result<BalanceInfo> {
        let url = format!("{}/user/balance", normalize_base_url(&self.api_base_url));
        let response = client
            .get(&url)
            .headers(auth_headers(api_key)?)
            .send()
            .await
            .map_err(|e| crate::error::AppError::Network(e.to_string()))?;

        let status = response.status().as_u16();
        let body = response.text().await
            .map_err(|e| crate::error::AppError::Network(e.to_string()))?;
        handle_response_status(status, &body)?;

        let data: CustomBalanceResponse = serde_json::from_str(&body)
            .map_err(|e| crate::error::AppError::Unknown(format!("Parse error: {}", e)))?;

        Ok(Self::compute_balance(&data))
    }

    fn provider_name(&self) -> &str {
        "Custom"
    }
}

#[async_trait]
impl UsageProvider for CustomProvider {
    async fn get_usage(
        &self,
        _api_key: &str,
        period: &str,
        _client: &reqwest::Client,
    ) -> crate::error::Result<UsageData> {
        Ok(UsageData {
            points: vec![],
            total_cost: 0.0,
            total_tokens_input: 0,
            total_tokens_output: 0,
            total_requests: 0,
            period: period.to_string(),
        })
    }

    fn provider_name(&self) -> &str {
        "Custom"
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn compute_balance_uses_total_balance_when_positive() {
        let data: CustomBalanceResponse =
            serde_json::from_str(r#"{"balance": 0.0, "total_balance": 100.0, "used": 30.0, "remaining": 70.0}"#).unwrap();
        let info = CustomProvider::compute_balance(&data);
        assert_eq!(info.total, 100.0);
        assert_eq!(info.used, 30.0);
        assert_eq!(info.remaining, 70.0);
        assert_eq!(info.currency, "USD");
        assert!((info.percentage_used - 30.0).abs() < 1e-9);
    }

    #[test]
    fn compute_balance_falls_back_to_balance_at_zero_total_balance() {
        // total_balance=0 (boundary) -> falls back to `balance`
        let data: CustomBalanceResponse =
            serde_json::from_str(r#"{"balance": 50.0, "total_balance": 0.0, "used": 20.0, "remaining": 0.0}"#).unwrap();
        let info = CustomProvider::compute_balance(&data);
        assert_eq!(info.total, 50.0);
        assert_eq!(info.remaining, 30.0); // remaining=0 -> falls back to total - used
        assert!((info.percentage_used - 40.0).abs() < 1e-9);
    }

    #[test]
    fn compute_balance_falls_back_to_total_minus_used_when_remaining_zero() {
        // remaining=0 (boundary) -> falls back to total - used
        let data: CustomBalanceResponse =
            serde_json::from_str(r#"{"balance": 0.0, "total_balance": 80.0, "used": 30.0, "remaining": 0.0}"#).unwrap();
        let info = CustomProvider::compute_balance(&data);
        assert_eq!(info.total, 80.0);
        assert_eq!(info.remaining, 50.0);
    }

    #[test]
    fn compute_balance_all_zero_avoids_div_by_zero() {
        let data: CustomBalanceResponse = serde_json::from_str(r#"{}"#).unwrap();
        let info = CustomProvider::compute_balance(&data);
        assert_eq!(info.total, 0.0);
        assert_eq!(info.used, 0.0);
        assert_eq!(info.remaining, 0.0);
        assert_eq!(info.percentage_used, 0.0);
    }

    #[test]
    fn balance_response_parsing_defaults() {
        let json = r#"{}"#;
        let data: CustomBalanceResponse = serde_json::from_str(json).unwrap();
        assert_eq!(data.balance, 0.0);
        assert_eq!(data.total_balance, 0.0);
        assert_eq!(data.used, 0.0);
        assert_eq!(data.remaining, 0.0);
    }

    #[test]
    fn provider_with_url() {
        let provider = CustomProvider::with_url("https://custom.example.com".to_string());
        assert_eq!(BalanceProvider::provider_name(&provider), "Custom");
    }

    #[test]
    fn provider_default_url() {
        let provider = CustomProvider::new();
        assert_eq!(BalanceProvider::provider_name(&provider), "Custom");
    }

    #[test]
    fn normalize_no_trailing_slash() {
        assert_eq!(normalize_base_url("https://x.com"), "https://x.com");
    }

    #[test]
    fn normalize_single_trailing_slash() {
        assert_eq!(normalize_base_url("https://x.com/"), "https://x.com");
    }

    #[test]
    fn normalize_multiple_trailing_slashes() {
        assert_eq!(normalize_base_url("https://x.com///"), "https://x.com");
    }

    #[test]
    fn normalize_empty() {
        assert_eq!(normalize_base_url(""), "");
    }

    #[test]
    fn normalize_internal_slash_preserved() {
        assert_eq!(
            normalize_base_url("https://api.example.com/v1/"),
            "https://api.example.com/v1"
        );
    }
}
