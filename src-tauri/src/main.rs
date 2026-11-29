// Pas de console supplémentaire sur Windows en version publiée.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    capsule_lib::run()
}
