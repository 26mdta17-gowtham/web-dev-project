document.addEventListener('DOMContentLoaded', () => {
  const tabs = document.querySelectorAll('.auth-tab');
  const panes = document.querySelectorAll('.auth-pane');

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      // Remove active from all tabs and panes
      tabs.forEach(t => t.classList.remove('active'));
      panes.forEach(p => p.classList.remove('active'));

      // Add active to clicked tab and its pane
      tab.classList.add('active');
      const target = tab.getAttribute('data-target');
      document.getElementById(`pane-${target}`).classList.add('active');
    });
  });

  function validateForm(form) {
    let isValid = true;
    const inputs = form.querySelectorAll('input');
    
    inputs.forEach(input => {
      const field = input.closest('.auth-field');
      if (!input.checkValidity()) {
        field.classList.add('has-error');
        isValid = false;
      } else {
        field.classList.remove('has-error');
      }
      
      // Add event listener to clear error on input
      input.addEventListener('input', () => {
        if (input.checkValidity()) {
          field.classList.remove('has-error');
        }
      }, { once: true });
    });
    
    return isValid;
  }

  function showFormError(form, message) {
    let error = form.querySelector('.auth-api-error');
    if (!error) {
      error = document.createElement('p');
      error.className = 'auth-api-error';
      error.setAttribute('role', 'alert');
      form.prepend(error);
    }
    error.textContent = message;
  }

  document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validateForm(e.target)) return;

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: document.getElementById('login-email').value,
          password: document.getElementById('login-password').value
        })
      });
      const data = await response.json();
      if (!response.ok) {
        showFormError(e.target, data.error || 'Could not log in.');
        return;
      }
      localStorage.setItem('solestyle_user', JSON.stringify(data.user));
      window.location.href = 'index.html';
    } catch (error) {
      showFormError(e.target, 'Could not connect to the server. Please try again.');
    }
  });

  document.getElementById('signupForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validateForm(e.target)) return;

    try {
      const response = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: document.getElementById('reg-firstname').value,
          lastName: document.getElementById('reg-lastname').value,
          email: document.getElementById('reg-email').value,
          password: document.getElementById('reg-password').value,
          shippingAddress: document.getElementById('reg-address').value
        })
      });
      const data = await response.json();
      if (!response.ok) {
        showFormError(e.target, data.error || 'Could not create account.');
        return;
      }
      localStorage.setItem('solestyle_user', JSON.stringify(data.user));
      window.location.href = 'index.html';
    } catch (error) {
      showFormError(e.target, 'Could not connect to the server. Please try again.');
    }
  });
  
  fetch('/api/auth/session')
    .then((response) => {
      if (response.ok) window.location.href = 'index.html';
      else localStorage.removeItem('solestyle_user');
    })
    .catch(() => {});
  
  // Theme Toggle Logic (copied from app.js)
  const themeToggleBtn = document.getElementById('themeToggleBtn');
  const savedTheme = localStorage.getItem('theme');
  if (savedTheme === 'light') {
    document.documentElement.classList.add('light-theme');
  }

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', () => {
      const isLight = document.documentElement.classList.toggle('light-theme');
      localStorage.setItem('theme', isLight ? 'light' : 'dark');
    });
  }
});
