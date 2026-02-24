use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

// ── Priority ──────────────────────────────────────────────────────────

#[derive(Serialize, Deserialize, Debug, Clone, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum Priority {
    Low,
    Medium,
    High,
}

// ── Task ──────────────────────────────────────────────────────────────

fn default_now() -> DateTime<Utc> {
    Utc::now()
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct Task {
    pub id: String,
    pub title: String,
    pub completed: bool,
    pub priority: Priority,

    #[serde(default)]
    pub due_date: Option<String>,

    #[serde(default = "default_now")]
    pub created_at: DateTime<Utc>,

    #[serde(default = "default_now")]
    pub updated_at: DateTime<Utc>,

    #[serde(default)]
    pub position: u32,
}

impl Task {
    pub fn new(
        title: String,
        priority: Priority,
        due_date: Option<String>,
        position: u32,
    ) -> Self {
        let now = Utc::now();
        Self {
            id: Uuid::new_v4().to_string(),
            title,
            completed: false,
            priority,
            due_date,
            created_at: now,
            updated_at: now,
            position,
        }
    }
}

pub type TaskList = Vec<Task>;

// ── Payloads ──────────────────────────────────────────────────────────

#[derive(Deserialize, Debug)]
pub struct CreateTaskPayload {
    pub title: String,
    pub priority: Priority,
    #[serde(default)]
    pub due_date: Option<String>,
}

#[derive(Deserialize, Debug)]
pub struct EditTaskPayload {
    pub title: Option<String>,
    pub priority: Option<Priority>,
    #[serde(default)]
    pub due_date: Option<String>,
}

#[derive(Deserialize, Debug)]
pub struct ReorderPayload {
    pub task_ids: Vec<String>,
}

// ── Query ─────────────────────────────────────────────────────────────

#[derive(Deserialize, Debug)]
pub struct FilterQuery {
    pub status: Option<String>,
    pub sort: Option<String>,
    pub search: Option<String>,
    pub page: Option<u64>,
    pub limit: Option<u64>,
}

// ── Response ──────────────────────────────────────────────────────────

#[derive(Serialize, Debug)]
pub struct PaginatedResponse {
    pub tasks: Vec<Task>,
    pub total: usize,
    pub page: u64,
    pub limit: u64,
}

// ── Tests ─────────────────────────────────────────────────────────────

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn task_new_sets_defaults() {
        let t = Task::new("Test".into(), Priority::High, None, 0);
        assert!(!t.completed);
        assert_eq!(t.position, 0);
        assert!(t.due_date.is_none());
        assert!(!t.id.is_empty());
    }

    #[test]
    fn task_serialization_roundtrip() {
        let t = Task::new("Hello".into(), Priority::Medium, Some("2026-03-15".into()), 5);
        let json = serde_json::to_string(&t).unwrap();
        let parsed: Task = serde_json::from_str(&json).unwrap();
        assert_eq!(parsed.title, "Hello");
        assert_eq!(parsed.priority, Priority::Medium);
        assert_eq!(parsed.due_date, Some("2026-03-15".into()));
        assert_eq!(parsed.position, 5);
    }

    #[test]
    fn deserializes_legacy_task_missing_new_fields() {
        let json = r#"{"id":"abc","title":"Old","completed":false,"priority":"low"}"#;
        let t: Task = serde_json::from_str(json).unwrap();
        assert_eq!(t.title, "Old");
        assert!(t.due_date.is_none());
        assert_eq!(t.position, 0);
    }
}
