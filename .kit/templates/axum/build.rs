// Migrasi ditanam ke binary saat build; tanpa ini file migrasi baru tidak terbaca oleh cargo.
fn main() {
    println!("cargo:rerun-if-changed=migrations");
}
