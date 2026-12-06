// Pas de fenêtre console sous Windows
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    heures_intermittence_lib::run()
}
