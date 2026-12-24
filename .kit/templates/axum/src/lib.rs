pub mod config;
pub mod error;

use axum::{
    Router,
    http::{HeaderValue, Method, header},
    routing::get,
};
use sqlx::PgPool;
use tower_http::{cors::CorsLayer, trace::TraceLayer};

use error::AppError;

#[derive(Clone)]
pub struct AppState {
    pub db: PgPool,
}

/// Dipakai `main.rs` dan test, jadi test menguji router yang sama dengan production.
pub fn app(state: AppState, cors_allowed_origins: &[String]) -> Router {
    Router::new()
        .route("/up", get(up))
        .fallback(async || AppError::NotFound)
        .layer(cors(cors_allowed_origins))
        .layer(TraceLayer::new_for_http())
        .with_state(state)
}

/// Health check Laravel Cloud: tanpa database, agar gangguan database tidak mematikan aplikasi.
async fn up() -> &'static str {
    "OK"
}

fn cors(origins: &[String]) -> CorsLayer {
    let origins: Vec<HeaderValue> = origins.iter().filter_map(|o| o.parse().ok()).collect();
    CorsLayer::new()
        .allow_origin(origins)
        .allow_methods([
            Method::GET,
            Method::POST,
            Method::PUT,
            Method::PATCH,
            Method::DELETE,
        ])
        .allow_headers([header::AUTHORIZATION, header::CONTENT_TYPE])
}
