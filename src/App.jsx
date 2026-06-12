import React, { useState, useEffect } from 'react';

const API = 'https://jsonplaceholder.typicode.com';

function App() {
  const [page, setPage] = useState('users');
  const [userId, setUserId] = useState(null);
  const [users, setUsers] = useState([]);
  const [todos, setTodos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  
  const [showForm, setShowForm] = useState(false);
  const [editTodo, setEditTodo] = useState(null);
  const [title, setTitle] = useState('');
  const [completed, setCompleted] = useState(false);
  const [titleError, setTitleError] = useState('');

  useEffect(() => {
    setLoading(true);
    fetch(`${API}/users`)
      .then(res => res.json())
      .then(data => setUsers(data))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const path = window.location.pathname;
    const match = path.match(/\/users\/(\d+)\/todos/);
    if (match) {
      setPage('todos');
      setUserId(Number(match[1]));
    }
  }, []);


  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname;
      const match = path.match(/\/users\/(\d+)\/todos/);
      if (match) {
        setPage('todos');
        setUserId(Number(match[1]));
      } else {
        setPage('users');
        setUserId(null);
        setTodos([]);
      }
    };
    
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (page === 'todos' && userId) {
      const saved = localStorage.getItem(`todos_${userId}`);
      
      if (saved) {
        setTodos(JSON.parse(saved));
        setError('');
      } else {
        setLoading(true);
        setError('');
        fetch(`${API}/users/${userId}/todos`)
          .then(res => {
            if (!res.ok) throw new Error('Помилка завантаження');
            return res.json();
          })
          .then(data => {
            setTodos(data);
            localStorage.setItem(`todos_${userId}`, JSON.stringify(data));
          })
          .catch(err => {
            setError(err.message);
            setTodos([]);
          })
          .finally(() => setLoading(false));
      }
    }
  }, [page, userId]);

  const goTo = (path) => {
    window.history.pushState({}, '', path);
    const match = path.match(/\/users\/(\d+)\/todos/);
    if (match) {
      setPage('todos');
      setUserId(Number(match[1]));
    } else {
      setPage('users');
      setUserId(null);
      setTodos([]);
    }
  };

  const openAddForm = () => {
    setEditTodo(null);
    setTitle('');
    setCompleted(false);
    setTitleError('');
    setShowForm(true);
  };

  const openEditForm = (todo) => {
    setEditTodo(todo);
    setTitle(todo.title);
    setCompleted(todo.completed);
    setTitleError('');
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditTodo(null);
    setTitle('');
    setCompleted(false);
    setTitleError('');
  };

  const saveTodo = () => {
    if (isSaving) return;
    
    if (!title.trim()) {
      setTitleError("Назва задачі обов'язкова");
      return;
    }

    setIsSaving(true);
    
    setTimeout(() => {
      try {
        let newTodos;
        
        if (editTodo) {
          newTodos = todos.map(todo =>
            todo.id === editTodo.id 
              ? { ...todo, title: title.trim(), completed } 
              : todo
          );
        } else {
          const newTodo = {
            id: Date.now(),
            userId: userId,
            title: title.trim(),
            completed: completed
          };
          newTodos = [newTodo, ...todos];
        }

        setTodos(newTodos);
        localStorage.setItem(`todos_${userId}`, JSON.stringify(newTodos));
        
        closeForm();
        alert('Дані збережено');
      } catch (err) {
        alert('Помилка збереження: ' + err.message);
      } finally {
        setIsSaving(false);
      }
    }, 1000);
  };

  // Видалити задачу
  const deleteTodo = (todoId, todoTitle) => {
    // Підтвердження видалення
    if (!window.confirm(`Ви впевнені, що хочете видалити задачу "${todoTitle}"?`)) {
      return;
    }
    
    setTimeout(() => {
      try {
        const newTodos = todos.filter(todo => todo.id !== todoId);
        setTodos(newTodos);
        localStorage.setItem(`todos_${userId}`, JSON.stringify(newTodos));
        alert('Задачу видалено');
      } catch (err) {
        alert('Помилка видалення: ' + err.message);
      }
    }, 1000);
  };

  // Сторінка користувачів
  if (page === 'users') {
    return (
      <div className="container">
        <h1>Список користувачів</h1>
        
        {loading && <div className="loading">Завантаження користувачів...</div>}
        {error && <div className="error-message">{error}</div>}
        
        <div className="users-grid">
          {users.map(user => (
            <div 
              key={user.id} 
              className="user-card"
              onClick={() => goTo(`/users/${user.id}/todos`)}
            >
              <h3>{user.name}</h3>
              <p className="company">{user.company?.name || 'Немає даних'}</p>
              <p className="email">{user.email}</p>
            </div>
          ))}
        </div>
        
        {users.length === 0 && !loading && !error && (
          <div className="no-data">Немає користувачів для відображення</div>
        )}
      </div>
    );
  }

  // Сторінка задач
  const currentUser = users.find(u => u.id === userId);
  
  return (
    <div className="container">
      <button className="back-btn" onClick={() => goTo('/')}>
        ← Назад до користувачів
      </button>

      <div className="header">
        <h2>Задачі користувача: {currentUser?.name || 'Завантаження...'}</h2>
        <button className="add-btn" onClick={openAddForm}>
          + Додати задачу
        </button>
      </div>

      {loading && <div className="loading">Завантаження задач...</div>}
      {error && <div className="error-message">{error}</div>}

      {!loading && !error && todos.length === 0 && (
        <div className="no-data">Немає задач для відображення. Додайте нову задачу!</div>
      )}

      <ul className="todos-list">
        {todos.map(todo => (
          <li key={todo.id} className={`todo-item ${todo.completed ? 'completed' : ''}`}>
            <div className="todo-content">
              <p className="todo-title">{todo.title}</p>
              <span className={`status ${todo.completed ? 'status-done' : 'status-pending'}`}>
                {todo.completed ? '✓ Виконано' : '○ В процесі'}
              </span>
            </div>
            <div className="todo-actions">
              <button 
                className="edit-btn" 
                onClick={() => openEditForm(todo)}
                disabled={isSaving}
              >
                Редагувати
              </button>
              <button 
                className="delete-btn" 
                onClick={() => deleteTodo(todo.id, todo.title)}
                disabled={isSaving}
              >
                Видалити
              </button>
            </div>
          </li>
        ))}
      </ul>

      {showForm && (
        <div className="modal-overlay" onClick={closeForm}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <h3>{editTodo ? 'Редагування задачі' : 'Нова задача'}</h3>
            
            <div className="form-group">
              <label htmlFor="todo-title">Назва задачі *</label>
              <input
                id="todo-title"
                type="text"
                value={title}
                onChange={e => { 
                  setTitle(e.target.value); 
                  if (titleError) setTitleError('');
                }}
                placeholder="Введіть назву задачі"
                disabled={isSaving}
                autoFocus
              />
              {titleError && <div className="field-error">{titleError}</div>}
            </div>
            
            <div className="form-group checkbox-group">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={completed}
                  onChange={e => setCompleted(e.target.checked)}
                  disabled={isSaving}
                />
                <span>Задача виконана</span>
              </label>
            </div>
            
            <div className="modal-buttons">
              <button 
                className="cancel-btn" 
                onClick={closeForm}
                disabled={isSaving}
              >
                Відміна
              </button>
              <button 
                className="save-btn" 
                onClick={saveTodo}
                disabled={isSaving}
              >
                {isSaving ? 'Збереження...' : 'Зберегти'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
