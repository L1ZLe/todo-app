// ── State ──

let todos = [];
let currentFilter = 'all';
let nextId = 1;

// ── Persistence ──

const STORAGE_KEY = 'hermes-todos';

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ todos, nextId }));
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    if (Array.isArray(data.todos)) todos = data.todos;
    if (typeof data.nextId === 'number' && data.nextId > nextId) nextId = data.nextId;
  } catch {
    // corrupted data — start fresh
  }
}

// ── DOM refs ──

const form = document.getElementById('todo-form');
const input = document.getElementById('todo-input');
const list = document.getElementById('todo-list');
const footer = document.getElementById('footer');
const itemsLeft = document.getElementById('items-left');
const taskCount = document.getElementById('task-count');
const filterBtns = document.querySelectorAll('.filter-btn');
const clearBtn = document.getElementById('clear-completed');

// ── Actions ──

function addTodo(text) {
  todos.push({ id: nextId++, text: text.trim(), completed: false });
  render();
}

function toggleTodo(id) {
  const todo = todos.find(t => t.id === id);
  if (todo) {
    todo.completed = !todo.completed;
    render();
  }
}

function deleteTodo(id) {
  const el = list.querySelector(`[data-id="${id}"]`);
  if (el) {
    el.classList.add('removing');
    el.addEventListener('animationend', () => {
      todos = todos.filter(t => t.id !== id);
      render();
    }, { once: true });
  } else {
    todos = todos.filter(t => t.id !== id);
    render();
  }
}

function clearCompleted() {
  todos = todos.filter(t => !t.completed);
  render();
}

function setFilter(filter) {
  currentFilter = filter;
  filterBtns.forEach(btn => {
    btn.classList.toggle('active', btn.dataset.filter === filter);
  });
  render();
}

// ── Derived ──

function getFilteredTodos() {
  if (currentFilter === 'active') return todos.filter(t => !t.completed);
  if (currentFilter === 'completed') return todos.filter(t => t.completed);
  return todos;
}

function getActiveCount() {
  return todos.filter(t => !t.completed).length;
}

// ── Render ──

function render() {
  save();
  const filtered = getFilteredTodos();
  const activeCount = getActiveCount();

  // List
  if (filtered.length === 0) {
    list.innerHTML = `<li class="empty-state">${
      currentFilter === 'all' ? 'No tasks yet. Add one above!' :
      currentFilter === 'active' ? 'No active tasks. 🎉' :
      'No completed tasks.'
    }</li>`;
  } else {
    list.innerHTML = filtered.map(todo => `
      <li class="todo-item${todo.completed ? ' completed' : ''}" data-id="${todo.id}">
        <div class="todo-checkbox${todo.completed ? ' checked' : ''}"></div>
        <span class="todo-text">${escapeHtml(todo.text)}</span>
        <button class="todo-delete" title="Delete" data-delete>✕</button>
      </li>
    `).join('');
  }

  // Footer
  const hasCompleted = todos.some(t => t.completed);
  footer.classList.toggle('hidden', todos.length === 0);
  itemsLeft.textContent = `${activeCount} ${activeCount === 1 ? 'item' : 'items'} left`;
  clearBtn.style.display = hasCompleted ? 'inline-block' : 'none';

  // Header count
  const total = todos.length;
  taskCount.textContent = total === 0 ? '0 items' : `${total} ${total === 1 ? 'item' : 'items'}`;
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ── Event delegation ──

list.addEventListener('click', e => {
  const item = e.target.closest('.todo-item');
  if (!item) return;
  const id = Number(item.dataset.id);

  if (e.target.closest('[data-delete]')) {
    deleteTodo(id);
  } else if (e.target.closest('.todo-checkbox')) {
    toggleTodo(id);
  }
});

// ── Form submit ──

form.addEventListener('submit', e => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  addTodo(text);
  input.value = '';
  input.focus();
});

// ── Filter clicks ──

filterBtns.forEach(btn => {
  btn.addEventListener('click', () => setFilter(btn.dataset.filter));
});

// ── Clear completed ──

clearBtn.addEventListener('click', clearCompleted);

// ── Initial render ──

load();
render();
