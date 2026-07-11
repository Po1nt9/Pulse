use tauri::State;

use crate::AppState;
use crate::config::{AppConfig, ProviderConfig, write_config};
use crate::error::Result;

#[tauri::command]
pub async fn list_providers(state: State<'_, AppState>) -> Result<Vec<ProviderConfig>> {
    let config = state.config.read().await;
    Ok(config.providers.clone())
}

#[tauri::command]
pub async fn add_provider(
    state: State<'_, AppState>,
    provider: ProviderConfig,
) -> Result<ProviderConfig> {
    let mut config = state.config.write().await;
    let inserted = insert_provider(&mut config, provider)?;
    write_config(&config).await?;
    Ok(inserted)
}

#[tauri::command]
pub async fn update_provider(
    state: State<'_, AppState>,
    provider_id: String,
    updates: ProviderConfig,
) -> Result<ProviderConfig> {
    let mut config = state.config.write().await;
    let updated = replace_provider(&mut config, &provider_id, updates)?;
    write_config(&config).await?;
    Ok(updated)
}

#[tauri::command]
pub async fn delete_provider(state: State<'_, AppState>, provider_id: String) -> Result<()> {
    let mut config = state.config.write().await;
    remove_provider(&mut config, &provider_id);
    write_config(&config).await?;
    Ok(())
}

#[tauri::command]
pub async fn toggle_provider(
    state: State<'_, AppState>,
    provider_id: String,
    enabled: bool,
) -> Result<()> {
    let mut config = state.config.write().await;
    set_provider_enabled(&mut config, &provider_id, enabled)?;
    write_config(&config).await?;
    Ok(())
}

// ── Pure config mutation/validation helpers ──────────────────────────
// Separated from the Tauri command wrappers (which own the RwLock + config
// persistence) so the data-validation rules can be unit-tested in isolation.

/// Insert a provider, rejecting duplicate ids.
fn insert_provider(
    config: &mut AppConfig,
    provider: ProviderConfig,
) -> Result<ProviderConfig> {
    if config.providers.iter().any(|p| p.id == provider.id) {
        return Err(crate::error::AppError::DuplicateProvider(provider.id));
    }
    config.providers.push(provider.clone());
    Ok(provider)
}

/// Replace an existing provider (matched by id) with `updates`.
fn replace_provider(
    config: &mut AppConfig,
    provider_id: &str,
    updates: ProviderConfig,
) -> Result<ProviderConfig> {
    if let Some(index) = config.providers.iter().position(|p| p.id == provider_id) {
        config.providers[index] = updates.clone();
        Ok(updates)
    } else {
        Err(crate::error::AppError::ProviderNotFound(provider_id.to_string()))
    }
}

/// Remove a provider by id. No-op when the id is absent (mirrors `retain`).
fn remove_provider(config: &mut AppConfig, provider_id: &str) {
    config.providers.retain(|p| p.id != provider_id);
}

/// Toggle a provider's `enabled` flag, erroring if the id is unknown.
fn set_provider_enabled(
    config: &mut AppConfig,
    provider_id: &str,
    enabled: bool,
) -> Result<()> {
    if let Some(provider) = config.providers.iter_mut().find(|p| p.id == provider_id) {
        provider.enabled = enabled;
        Ok(())
    } else {
        Err(crate::error::AppError::ProviderNotFound(provider_id.to_string()))
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::config::ProviderType;
    use crate::error::AppError;

    fn make_provider(id: &str) -> ProviderConfig {
        ProviderConfig {
            id: id.to_string(),
            name: id.to_string(),
            provider_type: ProviderType::Custom,
            api_base_url: "https://api.example.com".to_string(),
            display_name: id.to_string(),
            refresh_interval_seconds: 300,
            warning_threshold_percent: 30.0,
            enabled: true,
        }
    }

    fn empty_config() -> AppConfig {
        AppConfig {
            providers: vec![],
            settings: Default::default(),
            version: "0.1.0".to_string(),
        }
    }

    // ── insert_provider ──────────────────────────────────────────────

    #[test]
    fn insert_provider_adds_when_id_unique() {
        let mut config = empty_config();
        let provider = make_provider("alpha");
        let returned = insert_provider(&mut config, provider).unwrap();
        assert_eq!(config.providers.len(), 1);
        assert_eq!(returned.id, "alpha");
        assert_eq!(config.providers[0].id, "alpha");
    }

    #[test]
    fn insert_provider_rejects_duplicate_id() {
        let mut config = empty_config();
        insert_provider(&mut config, make_provider("alpha")).unwrap();
        let err = insert_provider(&mut config, make_provider("alpha")).unwrap_err();
        assert!(matches!(err, AppError::DuplicateProvider(ref id) if id == "alpha"));
        // Original provider must be untouched (no silent overwrite/dup).
        assert_eq!(config.providers.len(), 1);
    }

    #[test]
    fn insert_provider_appends_preserving_order() {
        let mut config = empty_config();
        insert_provider(&mut config, make_provider("alpha")).unwrap();
        insert_provider(&mut config, make_provider("beta")).unwrap();
        let ids: Vec<_> = config.providers.iter().map(|p| p.id.clone()).collect();
        assert_eq!(ids, vec!["alpha", "beta"]);
    }

    #[test]
    fn insert_provider_distinct_ids_all_accepted() {
        let mut config = empty_config();
        for id in ["a", "b", "c", "d"] {
            assert!(insert_provider(&mut config, make_provider(id)).is_ok());
        }
        assert_eq!(config.providers.len(), 4);
    }

    // ── replace_provider ─────────────────────────────────────────────

    #[test]
    fn replace_provider_updates_existing() {
        let mut config = empty_config();
        insert_provider(&mut config, make_provider("alpha")).unwrap();
        let mut updates = make_provider("alpha");
        updates.display_name = "Alpha Renamed".to_string();
        updates.enabled = false;
        let returned = replace_provider(&mut config, "alpha", updates).unwrap();
        assert_eq!(returned.display_name, "Alpha Renamed");
        assert_eq!(config.providers[0].display_name, "Alpha Renamed");
        assert!(!config.providers[0].enabled);
    }

    #[test]
    fn replace_provider_returns_not_found_for_unknown_id() {
        let mut config = empty_config();
        insert_provider(&mut config, make_provider("alpha")).unwrap();
        let err = replace_provider(&mut config, "missing", make_provider("missing")).unwrap_err();
        assert!(matches!(err, AppError::ProviderNotFound(ref id) if id == "missing"));
        assert_eq!(config.providers.len(), 1); // unchanged
    }

    #[test]
    fn replace_provider_does_not_duplicate() {
        let mut config = empty_config();
        insert_provider(&mut config, make_provider("alpha")).unwrap();
        replace_provider(&mut config, "alpha", make_provider("alpha")).unwrap();
        assert_eq!(config.providers.len(), 1);
    }

    // ── set_provider_enabled ─────────────────────────────────────────

    #[test]
    fn set_provider_enabled_toggles_flag() {
        let mut config = empty_config();
        insert_provider(&mut config, make_provider("alpha")).unwrap();
        assert!(config.providers[0].enabled);

        set_provider_enabled(&mut config, "alpha", false).unwrap();
        assert!(!config.providers[0].enabled);

        set_provider_enabled(&mut config, "alpha", true).unwrap();
        assert!(config.providers[0].enabled);
    }

    #[test]
    fn set_provider_enabled_returns_not_found_for_unknown_id() {
        let mut config = empty_config();
        let err = set_provider_enabled(&mut config, "missing", true).unwrap_err();
        assert!(matches!(err, AppError::ProviderNotFound(ref id) if id == "missing"));
    }

    // ── remove_provider ──────────────────────────────────────────────

    #[test]
    fn remove_provider_removes_matching_id() {
        let mut config = empty_config();
        insert_provider(&mut config, make_provider("alpha")).unwrap();
        insert_provider(&mut config, make_provider("beta")).unwrap();
        remove_provider(&mut config, "alpha");
        assert_eq!(config.providers.len(), 1);
        assert!(config.providers.iter().all(|p| p.id != "alpha"));
    }

    #[test]
    fn remove_provider_noop_when_absent() {
        let mut config = empty_config();
        insert_provider(&mut config, make_provider("alpha")).unwrap();
        remove_provider(&mut config, "missing");
        assert_eq!(config.providers.len(), 1); // unchanged, no error
    }
}
