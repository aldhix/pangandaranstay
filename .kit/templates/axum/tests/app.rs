use api::{AppState, app};
use axum::{
    body::Body,
    http::{Request, StatusCode, header},
};
use http_body_util::BodyExt;
use serde_json::{Value, json};
use sqlx::PgPool;
use tower::ServiceExt;

// Tiap test mendapat database kosong sendiri yang sudah dimigrasi (`sqlx::test`).
#[sqlx::test]
async fn up_menjawab_200(db: PgPool) {
    let request = Request::get("/up").body(Body::empty()).unwrap();
    let response = app(AppState { db }, &[]).oneshot(request).await.unwrap();
    assert_eq!(response.status(), StatusCode::OK);
}

#[sqlx::test]
async fn alamat_tidak_dikenal_menjawab_404_json(db: PgPool) {
    let request = Request::get("/tidak-ada").body(Body::empty()).unwrap();
    let response = app(AppState { db }, &[]).oneshot(request).await.unwrap();
    assert_eq!(response.status(), StatusCode::NOT_FOUND);
    let bytes = response.into_body().collect().await.unwrap().to_bytes();
    let body: Value = serde_json::from_slice(&bytes).unwrap();
    assert_eq!(body, json!({ "message": "Data tidak ditemukan." }));
}

#[sqlx::test]
async fn cors_hanya_untuk_alamat_terdaftar(db: PgPool) {
    let router = app(AppState { db }, &["https://web.test".to_owned()]);
    for (origin, allowed) in [("https://web.test", true), ("https://lain.test", false)] {
        let request = Request::get("/up")
            .header(header::ORIGIN, origin)
            .body(Body::empty())
            .unwrap();
        let response = router.clone().oneshot(request).await.unwrap();
        let header = response.headers().get(header::ACCESS_CONTROL_ALLOW_ORIGIN);
        assert_eq!(header.is_some(), allowed, "{origin}");
    }
}
