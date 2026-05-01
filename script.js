const STORAGE_KEY = "todos";
const FOCUS_LIMIT = 5;

/** @type {{ id: string; title: string; isCompleted: boolean; createdAt: string }[]} */
let todos = [];
/** @type {string | null} */
let highlightId = null;

function isValidTodo(t) {
  return (
    t &&
    typeof t.id === "string" &&
    typeof t.title === "string" &&
    typeof t.isCompleted === "boolean" &&
    typeof t.createdAt === "string"
  );
}

function loadTodos() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return data.filter(isValidTodo);
  } catch {
    return [];
  }
}

function saveTodos(next) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
}

function getFocusTodos(all) {
  return [...all]
    .filter((t) => !t.isCompleted)
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
    .slice(0, FOCUS_LIMIT);
}

function render() {
  const listEl = document.getElementById("todo-list");
  if (!listEl) return;

  listEl.innerHTML = "";
  const focus = getFocusTodos(todos);

  if (focus.length === 0) {
    const empty = document.createElement("li");
    empty.className = "todo-empty";
    empty.setAttribute("role", "status");
    empty.textContent = "오늘 집중할 할 일이 없습니다.";
    listEl.appendChild(empty);
    highlightId = null;
    return;
  }

  for (const todo of focus) {
    const li = document.createElement("li");
    li.className = "todo-item";
    li.dataset.id = todo.id;
    if (todo.id === highlightId) {
      li.classList.add("is-entering");
    }

    const row = document.createElement("label");
    row.className = "todo-row";
    row.htmlFor = `todo-check-${todo.id}`;

    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.className = "todo-checkbox";
    cb.id = `todo-check-${todo.id}`;
    cb.checked = todo.isCompleted;
    cb.setAttribute("aria-describedby", `todo-title-${todo.id}`);

    const span = document.createElement("span");
    span.className = "todo-title";
    span.id = `todo-title-${todo.id}`;
    span.textContent = todo.title;

    row.append(cb, span);

    const del = document.createElement("button");
    del.type = "button";
    del.className = "todo-delete";
    const shortTitle =
      todo.title.length > 40 ? `${todo.title.slice(0, 40)}…` : todo.title;
    del.setAttribute(
      "aria-label",
      `할 일 삭제: ${shortTitle}`,
    );
    del.textContent = "삭제";

    li.append(row, del);
    listEl.appendChild(li);
  }

  highlightId = null;
}

function toggleTodo(id) {
  todos = todos.map((t) =>
    t.id === id ? { ...t, isCompleted: !t.isCompleted } : t,
  );
  saveTodos(todos);
  render();
}

function deleteTodoById(id) {
  todos = todos.filter((t) => t.id !== id);
  saveTodos(todos);
  render();
}

function removeTodoWithFade(li, id) {
  if (li.classList.contains("is-removing")) return;
  li.classList.add("is-removing");

  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    li.removeEventListener("transitionend", onTransitionEnd);
    deleteTodoById(id);
  };

  function onTransitionEnd(e) {
    if (e.propertyName !== "opacity") return;
    finish();
  }

  li.addEventListener("transitionend", onTransitionEnd);
  window.setTimeout(finish, 320);
}

function init() {
  todos = loadTodos();

  const form = document.getElementById("todo-form");
  const input = document.getElementById("todo-input");
  const listEl = document.getElementById("todo-list");

  form?.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!(input instanceof HTMLInputElement)) return;
    const title = input.value.trim();
    if (!title) return;

    const todo = {
      id: crypto.randomUUID(),
      title,
      isCompleted: false,
      createdAt: new Date().toISOString(),
    };
    todos.push(todo);
    saveTodos(todos);
    highlightId = todo.id;
    input.value = "";
    render();
    input.focus();
  });

  listEl?.addEventListener("change", (e) => {
    const target = e.target;
    if (!(target instanceof HTMLInputElement)) return;
    if (target.type !== "checkbox") return;
    const li = target.closest(".todo-item");
    const id = li?.dataset?.id;
    if (!id) return;
    toggleTodo(id);
  });

  listEl?.addEventListener("click", (e) => {
    const btn = e.target;
    if (!(btn instanceof HTMLButtonElement)) return;
    if (!btn.classList.contains("todo-delete")) return;
    const li = btn.closest(".todo-item");
    const id = li?.dataset?.id;
    if (!li || !id) return;
    e.preventDefault();
    removeTodoWithFade(li, id);
  });

  render();
}

init();
