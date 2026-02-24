mod error;
mod models;
mod storage;

use axum::{
    extract::{Path, Query, State},
    http::StatusCode,
    routing::{get, put},
    Json, Router,
};
use error::AppError;
use models::*;
use std::{net::SocketAddr, sync::Arc};
use tokio::{net::TcpListener, signal, sync::RwLock};
use tower_http::cors::CorsLayer;
use tower_http::trace::TraceLayer;
use tracing::info;

// ── Shared application state ──────────────────────────────────────────
type SharedState = Arc<RwLock<TaskList>>;

// ── Handlers ──────────────────────────────────────────────────────────

/// GET / — list tasks with optional filter, search, sort, pagination
async fn list_tasks(
    State(state): State<SharedState>,
    Query(query): Query<FilterQuery>,
) -> Result<Json<PaginatedResponse>, AppError> {
    let tasks = state.read().await;

    // Filter by status
    let mut filtered: Vec<Task> = match query.status.as_deref() {
        Some("completed") => tasks.iter().filter(|t| t.completed).cloned().collect(),
        Some("pending") => tasks.iter().filter(|t| !t.completed).cloned().collect(),
        _ => tasks.clone(),
    };

    // Search by title substring
    if let Some(ref search) = query.search {
        let s = search.to_lowercase();
        filtered.retain(|t| t.title.to_lowercase().contains(&s));
    }

    // Sort
    match query.sort.as_deref() {
        Some("created_at") => filtered.sort_by(|a, b| a.created_at.cmp(&b.created_at)),
        Some("due_date") => filtered.sort_by(|a, b| a.due_date.cmp(&b.due_date)),
        Some("priority") => filtered.sort_by(|a, b| {
            fn rank(p: &Priority) -> u8 {
                match p {
                    Priority::High => 0,
                    Priority::Medium => 1,
                    Priority::Low => 2,
                }
            }
            rank(&a.priority).cmp(&rank(&b.priority))
        }),
        _ => filtered.sort_by_key(|t| t.position),
    }

    // Pagination
    let total = filtered.len();
    let page = query.page.unwrap_or(1).max(1);
    let limit = query.limit.unwrap_or(50).clamp(1, 200);
    let start = ((page - 1) * limit) as usize;
    let paged: Vec<Task> = filtered.into_iter().skip(start).take(limit as usize).collect();

    Ok(Json(PaginatedResponse {
        tasks: paged,
        total,
        page,
        limit,
    }))
}

/// GET /{id} — fetch a single task
async fn get_task(
    State(state): State<SharedState>,
    Path(id): Path<String>,
) -> Result<Json<Task>, AppError> {
    let tasks = state.read().await;
    tasks
        .iter()
        .find(|t| t.id == id)
        .cloned()
        .map(Json)
        .ok_or_else(|| AppError::NotFound(format!("Task '{id}' not found")))
}

/// POST / — create a new task (returns 201 + task)
async fn add_task(
    State(state): State<SharedState>,
    Json(payload): Json<CreateTaskPayload>,
) -> Result<(StatusCode, Json<Task>), AppError> {
    let title = payload.title.trim().to_string();
    if title.is_empty() {
        return Err(AppError::BadRequest("Title cannot be empty".into()));
    }
    if title.len() > 200 {
        return Err(AppError::BadRequest(
            "Title must be 200 characters or less".into(),
        ));
    }

    let mut tasks = state.write().await;
    let position = tasks.len() as u32;
    let task = Task::new(title, payload.priority, payload.due_date, position);
    let response = task.clone();
    tasks.push(task);
    storage::save_tasks(&tasks).await?;

    Ok((StatusCode::CREATED, Json(response)))
}

/// PUT /{id} — toggle completed status
async fn toggle_task(
    State(state): State<SharedState>,
    Path(id): Path<String>,
) -> Result<Json<Task>, AppError> {
    let mut tasks = state.write().await;

    let task = tasks
        .iter_mut()
        .find(|t| t.id == id)
        .ok_or_else(|| AppError::NotFound(format!("Task '{id}' not found")))?;

    task.completed = !task.completed;
    task.updated_at = chrono::Utc::now();
    let response = task.clone();

    storage::save_tasks(&tasks).await?;
    Ok(Json(response))
}

/// PUT /{id}/edit — update task fields (title, priority, due_date)
async fn edit_task(
    State(state): State<SharedState>,
    Path(id): Path<String>,
    Json(payload): Json<EditTaskPayload>,
) -> Result<Json<Task>, AppError> {
    // Validate title if provided
    if let Some(ref t) = payload.title {
        let trimmed = t.trim();
        if trimmed.is_empty() {
            return Err(AppError::BadRequest("Title cannot be empty".into()));
        }
        if trimmed.len() > 200 {
            return Err(AppError::BadRequest(
                "Title must be 200 characters or less".into(),
            ));
        }
    }

    let mut tasks = state.write().await;

    let task = tasks
        .iter_mut()
        .find(|t| t.id == id)
        .ok_or_else(|| AppError::NotFound(format!("Task '{id}' not found")))?;

    if let Some(title) = payload.title {
        task.title = title.trim().to_string();
    }
    if let Some(priority) = payload.priority {
        task.priority = priority;
    }
    // due_date: Some("") → clear, Some("2026-03-15") → set, None → unchanged
    if let Some(due_date) = payload.due_date {
        task.due_date = if due_date.is_empty() {
            None
        } else {
            Some(due_date)
        };
    }

    task.updated_at = chrono::Utc::now();
    let response = task.clone();

    storage::save_tasks(&tasks).await?;
    Ok(Json(response))
}

/// DELETE /{id} — remove a task (returns 204)
async fn delete_task(
    State(state): State<SharedState>,
    Path(id): Path<String>,
) -> Result<StatusCode, AppError> {
    let mut tasks = state.write().await;

    let before = tasks.len();
    tasks.retain(|t| t.id != id);

    if tasks.len() == before {
        return Err(AppError::NotFound(format!("Task '{id}' not found")));
    }

    storage::save_tasks(&tasks).await?;
    Ok(StatusCode::NO_CONTENT)
}

/// PUT /reorder — update task positions for drag-and-drop
async fn reorder_tasks(
    State(state): State<SharedState>,
    Json(payload): Json<ReorderPayload>,
) -> Result<StatusCode, AppError> {
    let mut tasks = state.write().await;

    for (pos, id) in payload.task_ids.iter().enumerate() {
        if let Some(task) = tasks.iter_mut().find(|t| &t.id == id) {
            task.position = pos as u32;
        }
    }

    tasks.sort_by_key(|t| t.position);
    storage::save_tasks(&tasks).await?;
    Ok(StatusCode::OK)
}

// ── Graceful shutdown ─────────────────────────────────────────────────

async fn shutdown_signal() {
    let ctrl_c = async {
        signal::ctrl_c()
            .await
            .expect("failed to listen for Ctrl+C");
    };

    #[cfg(unix)]
    let terminate = async {
        signal::unix::signal(signal::unix::SignalKind::terminate())
            .expect("failed to listen for SIGTERM")
            .recv()
            .await;
    };

    #[cfg(not(unix))]
    let terminate = std::future::pending::<()>();

    tokio::select! {
        _ = ctrl_c => info!("Received Ctrl+C, shutting down…"),
        _ = terminate => info!("Received SIGTERM, shutting down…"),
    }
}

// ── Main ──────────────────────────────────────────────────────────────

#[tokio::main]
async fn main() {
    // Initialize structured logging
    tracing_subscriber::fmt()
        .with_target(false)
        .compact()
        .init();

    // Configurable port via env var
    let port: u16 = std::env::var("PORT")
        .ok()
        .and_then(|p| p.parse().ok())
        .unwrap_or(3001);

    // Load tasks from disk
    let tasks = storage::load_tasks().await.unwrap_or_else(|e| {
        tracing::error!("Failed to load tasks.json: {e}");
        Vec::new()
    });
    info!("Loaded {} tasks from disk", tasks.len());

    let state: SharedState = Arc::new(RwLock::new(tasks));

    let app = Router::new()
        .route("/", get(list_tasks).post(add_task))
        .route("/reorder", put(reorder_tasks))
        .route(
            "/{id}",
            get(get_task).put(toggle_task).delete(delete_task),
        )
        .route("/{id}/edit", put(edit_task))
        .layer(CorsLayer::permissive())
        .layer(TraceLayer::new_for_http())
        .with_state(state);

    let addr = SocketAddr::from(([0, 0, 0, 0], port));
    info!("🚀 Backend running → http://0.0.0.0:{port}");

    let listener = TcpListener::bind(addr).await.unwrap();
    axum::serve(listener, app)
        .with_graceful_shutdown(shutdown_signal())
        .await
        .unwrap();

    info!("Server stopped gracefully.");
}
