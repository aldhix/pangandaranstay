//! Satu-satunya tempat membaca env. Kode lain memakai `Config`.

use std::{env, error::Error, net::IpAddr};

pub struct Config {
    pub host: IpAddr,
    pub port: u16,
    pub database_url: String,
    pub cors_allowed_origins: Vec<String>,
}

impl Config {
    /// `.env` hanya ada di komputer lokal; di server nilainya dari dashboard.
    pub fn from_env() -> Result<Self, Box<dyn Error>> {
        dotenvy::dotenv().ok();
        Ok(Self {
            // "::" = IPv4 + IPv6, wajib untuk Laravel Cloud.
            host: optional("HOST").unwrap_or("::".into()).parse()?,
            port: optional("PORT").unwrap_or("3000".into()).parse()?,
            database_url: optional("DATABASE_URL").ok_or("DATABASE_URL belum diisi")?,
            cors_allowed_origins: optional("CORS_ALLOWED_ORIGINS")
                .unwrap_or_default()
                .split(',')
                .map(|origin| origin.trim().to_owned())
                .filter(|origin| !origin.is_empty())
                .collect(),
        })
    }
}

fn optional(name: &str) -> Option<String> {
    env::var(name).ok().filter(|value| !value.is_empty())
}
