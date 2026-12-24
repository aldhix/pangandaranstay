//! Satu bentuk error untuk semua endpoint: `{ "message", "errors"? }` sesuai Kontrak API.

use std::collections::BTreeMap;

use axum::{
    Json,
    extract::{
        FromRequest, FromRequestParts,
        rejection::{JsonRejection, PathRejection, QueryRejection},
    },
    http::StatusCode,
    response::{IntoResponse, Response},
};
use serde_json::json;

pub type FieldErrors = BTreeMap<&'static str, Vec<String>>;

#[derive(Debug)]
pub enum AppError {
    BadRequest,
    Unauthenticated,
    Forbidden,
    NotFound,
    Conflict(&'static str),
    Validation(FieldErrors),
    Internal(sqlx::Error),
}

impl IntoResponse for AppError {
    fn into_response(self) -> Response {
        let (status, message) = match self {
            Self::BadRequest => (StatusCode::BAD_REQUEST, "Format data tidak valid."),
            Self::Unauthenticated => (StatusCode::UNAUTHORIZED, "Unauthenticated."),
            Self::Forbidden => (StatusCode::FORBIDDEN, "Tidak diizinkan."),
            Self::NotFound => (StatusCode::NOT_FOUND, "Data tidak ditemukan."),
            Self::Conflict(message) => (StatusCode::CONFLICT, message),
            Self::Validation(errors) => {
                let message = errors.values().flatten().next().cloned();
                let body = json!({ "message": message, "errors": errors });
                return (StatusCode::UNPROCESSABLE_ENTITY, Json(body)).into_response();
            }
            // Detail hanya ke log, tidak pernah ke pengguna.
            Self::Internal(error) => {
                tracing::error!(%error, "kesalahan database");
                (
                    StatusCode::INTERNAL_SERVER_ERROR,
                    "Terjadi kesalahan di server.",
                )
            }
        };
        (status, Json(json!({ "message": message }))).into_response()
    }
}

impl From<sqlx::Error> for AppError {
    fn from(error: sqlx::Error) -> Self {
        match error {
            sqlx::Error::RowNotFound => Self::NotFound,
            sqlx::Error::Database(ref db) if db.is_unique_violation() => {
                Self::Conflict("Data sudah ada.")
            }
            error => Self::Internal(error),
        }
    }
}

impl From<JsonRejection> for AppError {
    fn from(_: JsonRejection) -> Self {
        Self::BadRequest
    }
}

impl From<QueryRejection> for AppError {
    fn from(_: QueryRejection) -> Self {
        Self::BadRequest
    }
}

/// Id di alamat yang bukan angka = data tidak ada.
impl From<PathRejection> for AppError {
    fn from(_: PathRejection) -> Self {
        Self::NotFound
    }
}

/// Pengganti extractor bawaan axum, yang membalas error berupa teks biasa.
#[derive(FromRequest)]
#[from_request(via(axum::Json), rejection(AppError))]
pub struct AppJson<T>(pub T);

#[derive(FromRequestParts)]
#[from_request(via(axum::extract::Query), rejection(AppError))]
pub struct AppQuery<T>(pub T);

#[derive(FromRequestParts)]
#[from_request(via(axum::extract::Path), rejection(AppError))]
pub struct AppPath<T>(pub T);
