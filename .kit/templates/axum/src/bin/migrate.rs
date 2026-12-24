//! Menjalankan migrasi. Lokal: `scripts/run.sh api migrate`. Laravel Cloud: deploy command `migrate`.

use std::error::Error;

use api::config::Config;
use sqlx::PgPool;

#[tokio::main]
async fn main() -> Result<(), Box<dyn Error>> {
    let db = PgPool::connect(&Config::from_env()?.database_url).await?;
    sqlx::migrate!().run(&db).await?;
    println!("Migrasi selesai.");
    Ok(())
}
