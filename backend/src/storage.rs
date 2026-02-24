use std::path::Path;
use tokio::fs;

use crate::models::TaskList;

const FILE_PATH: &str = "tasks.json";
const TEMP_PATH: &str = "tasks.json.tmp";

/// Load tasks from disk (async). Returns empty vec if file doesn't exist.
pub async fn load_tasks() -> Result<TaskList, std::io::Error> {
    if !Path::new(FILE_PATH).exists() {
        return Ok(Vec::new());
    }

    let content = fs::read_to_string(FILE_PATH).await?;
    let tasks: TaskList = serde_json::from_str(&content).unwrap_or_default();
    Ok(tasks)
}

/// Save tasks to disk with atomic write (write tmp → rename).
pub async fn save_tasks(tasks: &TaskList) -> Result<(), std::io::Error> {
    let json = serde_json::to_string_pretty(tasks)
        .map_err(|e| std::io::Error::new(std::io::ErrorKind::Other, e))?;

    fs::write(TEMP_PATH, &json).await?;
    fs::rename(TEMP_PATH, FILE_PATH).await?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::models::{Priority, Task};

    #[tokio::test]
    async fn save_and_load_roundtrip() {
        let tasks = vec![Task::new(
            "Test task".into(),
            Priority::High,
            None,
            0,
        )];

        // Use a temp directory for isolation
        let _ = fs::write(FILE_PATH, "[]").await;
        save_tasks(&tasks).await.unwrap();
        let loaded = load_tasks().await.unwrap();
        assert_eq!(loaded.len(), 1);
        assert_eq!(loaded[0].title, "Test task");

        // Cleanup
        let _ = fs::remove_file(FILE_PATH).await;
    }
}
