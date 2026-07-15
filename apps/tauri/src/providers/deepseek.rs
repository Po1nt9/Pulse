use async_trait::async_trait;
use serde::Deserialize;

use crate::providers::{BalanceInfo, BalanceProvider, UsageData, UsageProvider};
use crate::http::{auth_headers, handle_response_status};

pub struct DeepSeekProvider;

impl DeepSeekProvider {
    pub fn new() -> Self {
        Self
    }
}

#[derive(Deserialize)]
struct DeepSeekBalanceResponse {
    balance_infos: Vec<BalanceInfoItem>,
    #[serde(default)]
    #[allow(dead_code)]
    is_available: bool,
}

#[derive(Deserialize)]
struct BalanceInfoItem {
    currency: String,
    total_balance: String,
    granted_balance: String,
    topped_up_balance: String,
}

/// Parse a DeepSeek balance response into `BalanceInfo`.
///
/// DeepSeek's `total_balance` is the *remaining* balance, so:
///   used      = granted + topped_up - remaining
///   total     = granted + topped_up
///   percent   = used / total * 100  (0 when total == 0 to avoid div-by-zero)
///
/// Extracted as a pure function so the error paths (missing entry, non-numeric
/// strings) and edge cases (over-usage, zero grant) are directly testable
/// without spinning up an HTTP server.
fn parse_balance_response(data: &DeepSeekBalanceResponse) -> crate::error::Result<BalanceInfo> {
    let info = data.balance_infos.first()
        .ok_or_else(|| crate::error::AppError::Unknown("No balance info".to_string()))?;

    let total: f64 = info.total_balance.parse()
        .map_err(|_| crate::error::AppError::Unknown("Invalid total_balance format".to_string()))?;
    let granted: f64 = info.granted_balance.parse()
        .map_err(|_| crate::error::AppError::Unknown("Invalid granted_balance format".to_string()))?;
    let topped_up: f64 = info.topped_up_balance.parse()
        .map_err(|_| crate::error::AppError::Unknown("Invalid topped_up_balance format".to_string()))?;

    // DeepSeek: total_balance is remaining balance
    // used = granted + topped_up - total_balance (remaining)
    let used = granted + topped_up - total;
    let percentage = if (granted + topped_up) > 0.0 {
        (used / (granted + topped_up)) * 100.0
    } else {
        0.0
    };

    Ok(BalanceInfo {
        total: granted + topped_up,
        used,
        remaining: total,
        currency: info.currency.clone(),
        percentage_used: percentage,
    })
}

#[async_trait]
impl BalanceProvider for DeepSeekProvider {
    async fn get_balance(
        &self,
        api_key: &str,
        client: &reqwest::Client,
    ) -> crate::error::Result<BalanceInfo> {
        let response = client
            .get("https://api.deepseek.com/user/balance")
            .headers(auth_headers(api_key)?)
            .send()
            .await
            .map_err(|e| crate::error::AppError::Network(e.to_string()))?;

        let status = response.status().as_u16();
        let body = response.text().await
            .map_err(|e| crate::error::AppError::Network(e.to_string()))?;
        handle_response_status(status, &body)?;

        let data: DeepSeekBalanceResponse = serde_json::from_str(&body)
            .map_err(|e| crate::error::AppError::Unknown(format!("Parse error: {}", e)))?;

        parse_balance_response(&data)
    }

    fn provider_name(&self) -> &str {
        "DeepSeek"
    }
}

#[async_trait]
impl UsageProvider for DeepSeekProvider {
    async fn get_usage(
        &self,
        _api_key: &str,
        _period: &str,
        _client: &reqwest::Client,
    ) -> crate::error::Result<UsageData> {
        // DeepSeek usage API requires platform token — return empty for now
        // Will be implemented with platform token support in future
        Ok(UsageData {
            points: vec![],
            total_cost: 0.0,
            total_tokens_input: 0,
            total_tokens_output: 0,
            total_requests: 0,
            period: _period.to_string(),
        })
    }

    fn provider_name(&self) -> &str {
        "DeepSeek"
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn balance_response_parsing_valid() {
        let json = r#"{
            "balance_infos": [
                {
                    "currency": "CNY",
                    "total_balance": "100.50",
                    "granted_balance": "200.00",
                    "topped_up_balance": "50.00"
                }
            ],
            "is_available": true
        }"#;

        let response: DeepSeekBalanceResponse = serde_json::from_str(json).unwrap();
        assert_eq!(response.balance_infos.len(), 1);
        assert_eq!(response.balance_infos[0].currency, "CNY");
        assert_eq!(response.balance_infos[0].total_balance, "100.50");
        assert_eq!(response.balance_infos[0].granted_balance, "200.00");
        assert_eq!(response.balance_infos[0].topped_up_balance, "50.00");
    }

    #[test]
    fn balance_response_parsing_empty_balance_infos() {
        let json = r#"{
            "balance_infos": [],
            "is_available": true
        }"#;
        let response: DeepSeekBalanceResponse = serde_json::from_str(json).unwrap();
        assert!(response.balance_infos.is_empty());
    }

    #[test]
    fn balance_response_parsing_missing_is_available_defaults() {
        let json = r#"{
            "balance_infos": [
                {
                    "currency": "USD",
                    "total_balance": "10.00",
                    "granted_balance": "0.00",
                    "topped_up_balance": "10.00"
                }
            ]
        }"#;
        let response: DeepSeekBalanceResponse = serde_json::from_str(json).unwrap();
        assert!(!response.is_available); // serde(default)
    }

    #[test]
    fn balance_info_calculation() {
        // granted=200, topped_up=50, total=100 (remaining)
        // used = 200 + 50 - 100 = 150
        // percentage = 150 / 250 * 100 = 60%
        let total: f64 = "100.0".parse().unwrap();
        let granted: f64 = "200.0".parse().unwrap();
        let topped_up: f64 = "50.0".parse().unwrap();
        let used = granted + topped_up - total;
        let percentage = used / (granted + topped_up) * 100.0;
        
        assert_eq!(used, 150.0);
        assert_eq!(percentage, 60.0);
    }

    #[test]
    fn balance_info_calculation_zero_granted() {
        let total: f64 = "0.0".parse().unwrap();
        let granted: f64 = "0.0".parse().unwrap();
        let topped_up: f64 = "0.0".parse().unwrap();
        let used = granted + topped_up - total;
        let percentage = if (granted + topped_up) > 0.0 {
            (used / (granted + topped_up)) * 100.0
        } else {
            0.0
        };
        
        assert_eq!(used, 0.0);
        assert_eq!(percentage, 0.0);
    }

    #[test]
    fn balance_info_calculation_full_usage() {
        // granted=100, topped_up=0, total=0 (remaining)
        // used = 100, percentage = 100%
        let total: f64 = "0.0".parse().unwrap();
        let granted: f64 = "100.0".parse().unwrap();
        let topped_up: f64 = "0.0".parse().unwrap();
        let used = granted + topped_up - total;
        let percentage = (used / (granted + topped_up)) * 100.0;

        assert_eq!(used, 100.0);
        assert_eq!(percentage, 100.0);
    }

    // ── parse_balance_response: exercise the production parsing function ──
    // The tests above duplicate the formula in the test body, so they would
    // pass even if `get_balance` wired the fields incorrectly. The tests
    // below call the actual production code path and pin down its error
    // messages, which previously had zero coverage.

    fn resp_with(info: BalanceInfoItem) -> DeepSeekBalanceResponse {
        DeepSeekBalanceResponse { balance_infos: vec![info], is_available: true }
    }

    fn item(currency: &str, total: &str, granted: &str, topped_up: &str) -> BalanceInfoItem {
        BalanceInfoItem {
            currency: currency.to_string(),
            total_balance: total.to_string(),
            granted_balance: granted.to_string(),
            topped_up_balance: topped_up.to_string(),
        }
    }

    #[test]
    fn parse_balance_response_happy_path() {
        // granted=200, topped_up=50, remaining(total_balance)=100.50
        // used = 200+50-100.50 = 149.5, total = 250, percent = 59.8%
        let data = resp_with(item("CNY", "100.50", "200.00", "50.00"));
        let result = parse_balance_response(&data).unwrap();
        assert_eq!(result.total, 250.0);
        assert_eq!(result.used, 149.5);
        assert_eq!(result.remaining, 100.50);
        assert_eq!(result.currency, "CNY");
        assert!((result.percentage_used - 59.8).abs() < 1e-9);
    }

    #[test]
    fn parse_balance_response_empty_balance_infos() {
        let data = DeepSeekBalanceResponse { balance_infos: vec![], is_available: true };
        let result = parse_balance_response(&data);
        assert!(result.is_err());
        let err = result.unwrap_err().to_string();
        assert!(err.contains("No balance info"), "unexpected error: {err}");
    }

    #[test]
    fn parse_balance_response_invalid_total_balance() {
        let data = resp_with(item("CNY", "not-a-number", "200.00", "50.00"));
        let result = parse_balance_response(&data);
        assert!(result.is_err());
        let err = result.unwrap_err().to_string();
        assert!(err.contains("Invalid total_balance format"), "unexpected error: {err}");
    }

    #[test]
    fn parse_balance_response_invalid_granted_balance() {
        let data = resp_with(item("CNY", "100.00", "abc", "50.00"));
        let result = parse_balance_response(&data);
        assert!(result.is_err());
        let err = result.unwrap_err().to_string();
        assert!(err.contains("Invalid granted_balance format"), "unexpected error: {err}");
    }

    #[test]
    fn parse_balance_response_invalid_topped_up_balance() {
        // total/granted parse fine; only topped_up is malformed — verifies the
        // error is reported against the right field, not whichever fails first.
        let data = resp_with(item("CNY", "100.00", "200.00", ""));
        let result = parse_balance_response(&data);
        assert!(result.is_err());
        let err = result.unwrap_err().to_string();
        assert!(err.contains("Invalid topped_up_balance format"), "unexpected error: {err}");
    }

    #[test]
    fn parse_balance_response_zero_grant_avoids_div_by_zero() {
        // granted=0, topped_up=0, remaining=0 → total=0, used=0
        // The percentage guard must return 0 rather than NaN.
        let data = resp_with(item("CNY", "0", "0", "0"));
        let result = parse_balance_response(&data).unwrap();
        assert_eq!(result.total, 0.0);
        assert_eq!(result.used, 0.0);
        assert_eq!(result.remaining, 0.0);
        assert!(!result.percentage_used.is_nan(), "percentage must not be NaN");
        assert_eq!(result.percentage_used, 0.0);
    }

    #[test]
    fn parse_balance_response_over_usage_yields_higher_than_100_percent() {
        // granted=100, topped_up=0, remaining=10 → used=90, percent=90%
        // granted=100, topped_up=0, remaining=-50 → used=150, percent=150%
        // DeepSeek can report a remaining balance lower than expected when
        // refunds/adjustments happen; the calc must surface >100% rather than
        // clamp, so the UI can flag the anomaly.
        let data = resp_with(item("CNY", "-50.00", "100.00", "0.00"));
        let result = parse_balance_response(&data).unwrap();
        assert_eq!(result.used, 150.0);
        assert!((result.percentage_used - 150.0).abs() < 1e-9);
    }

    #[test]
    fn parse_balance_response_full_usage_is_100_percent() {
        // granted=100, topped_up=0, remaining=0 → used=100, percent=100%
        let data = resp_with(item("CNY", "0.00", "100.00", "0.00"));
        let result = parse_balance_response(&data).unwrap();
        assert_eq!(result.used, 100.0);
        assert!((result.percentage_used - 100.0).abs() < 1e-9);
    }

    #[test]
    fn parse_balance_response_currency_propagated() {
        // Regression guard: currency comes from the response, not hardcoded
        // (unlike OpenAI/Anthropic which always emit "USD").
        let data = resp_with(item("JPY", "10", "20", "5"));
        let result = parse_balance_response(&data).unwrap();
        assert_eq!(result.currency, "JPY");
    }

    #[test]
    fn parse_balance_response_uses_first_entry_only() {
        // DeepSeek returns balance_infos as a list but we only consume the
        // first element; ensure a second (potentially malformed) entry does
        // not influence the result.
        let data = DeepSeekBalanceResponse {
            balance_infos: vec![
                item("CNY", "10.00", "20.00", "5.00"),
                item("BAD", "garbage", "garbage", "garbage"),
            ],
            is_available: true,
        };
        let result = parse_balance_response(&data).unwrap();
        assert_eq!(result.currency, "CNY");
        assert_eq!(result.remaining, 10.0);
    }
}
