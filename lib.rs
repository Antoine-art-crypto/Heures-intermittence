// Heures intermittence — logiciel pour ordinateur.
// L'interface est l'appli web (dossier « appli »). Ce programme ajoute :
// enregistrement automatique dans un dossier choisi (Documents/Heures intermittence par défaut), ouverture des liens
// dans le navigateur, mise à jour automatique signée.
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_fs::init())
        // dossier choisi hors du dossier personnel (clé USB, autre disque) : autorisation conservée
        .plugin(tauri_plugin_persisted_scope::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .run(tauri::generate_context!())
        .expect("erreur au lancement de Heures intermittence");
}
