(() => {
  const TOKEN_KEY = 'pf_admin_tok';

  const loginView = document.getElementById('login-view');
  const dashView = document.getElementById('dash-view');
  const loginForm = document.getElementById('login-form');
  const loginError = document.getElementById('login-error');
  const loginBtn = loginForm.querySelector('button[type="submit"]');
  const logoutBtn = document.getElementById('logout-btn');
  const projectsTable = document.getElementById('projects-table');
  const panels = {
    list: document.getElementById('panel-list'),
    form: document.getElementById('panel-form'),
    profile: document.getElementById('panel-profile'),
    security: document.getElementById('panel-security'),
  };
  const projectForm = document.getElementById('project-form');
  const formTitle = document.getElementById('form-title');
  const formError = document.getElementById('form-error');

  function getToken() {
    return localStorage.getItem(TOKEN_KEY);
  }
  function setToken(t) {
    localStorage.setItem(TOKEN_KEY, t);
  }
  function clearToken() {
    localStorage.removeItem(TOKEN_KEY);
  }

  async function api(path, options = {}) {
    const headers = Object.assign({ 'Content-Type': 'application/json' }, options.headers || {});
    const token = getToken();
    if (token) headers.Authorization = 'Bearer ' + token;

    let res;
    try {
      res = await fetch('/api' + path, Object.assign({}, options, { headers }));
    } catch (e) {
      throw new Error('No se pudo conectar con el servidor');
    }

    let data = {};
    const text = await res.text();
    if (text) {
      try {
        data = JSON.parse(text);
      } catch (_) {
        throw new Error('Respuesta inválida del servidor (' + res.status + ')');
      }
    }

    if (!res.ok) {
      const msg = data.error || 'Error ' + res.status;
      const err = new Error(msg);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  function showLogin(msg) {
    loginView.hidden = false;
    dashView.hidden = true;
    if (msg) {
      loginError.textContent = msg;
      loginError.hidden = false;
    }
  }

  function showDash() {
    loginView.hidden = true;
    dashView.hidden = false;
    loginError.hidden = true;
    loadProjects();
  }

  async function checkAuth() {
    if (!getToken()) {
      showLogin();
      return;
    }
    try {
      await api('/auth/me');
      showDash();
    } catch (err) {
      clearToken();
      showLogin(err.status === 401 ? null : err.message);
    }
  }

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    loginError.hidden = true;
    const username = document.getElementById('login-user').value.trim();
    const password = document.getElementById('login-pass').value;

    if (!username || !password) {
      loginError.textContent = 'Completa usuario y contraseña';
      loginError.hidden = false;
      return;
    }

    loginBtn.disabled = true;
    loginBtn.textContent = 'Entrando…';

    try {
      const data = await api('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      });
      if (!data.token) throw new Error('El servidor no devolvió token');
      setToken(data.token);
      showDash();
    } catch (err) {
      clearToken();
      loginError.textContent = err.message || 'No se pudo iniciar sesión';
      loginError.hidden = false;
    } finally {
      loginBtn.disabled = false;
      loginBtn.textContent = 'Entrar';
    }
  });

  logoutBtn.addEventListener('click', () => {
    clearToken();
    showLogin();
  });

  function showPanel(name) {
    Object.keys(panels).forEach((k) => {
      panels[k].hidden = k !== name;
    });
    document.querySelectorAll('.nav-item').forEach((b) => {
      b.classList.toggle('active', b.dataset.panel === name);
    });
    if (name === 'list') loadProjects();
    if (name === 'profile') loadProfileForm();
  }

  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.panel === 'form') openNewForm();
      else showPanel(btn.dataset.panel);
    });
  });

  document.getElementById('btn-new').addEventListener('click', openNewForm);
  document.getElementById('btn-cancel').addEventListener('click', () => showPanel('list'));

  function openNewForm() {
    projectForm.reset();
    document.getElementById('f-id').value = '';
    document.getElementById('f-published').checked = true;
    document.getElementById('f-order').value = 0;
    formTitle.textContent = 'Nuevo proyecto';
    formError.hidden = true;
    showPanel('form');
  }

  function openEditForm(p) {
    document.getElementById('f-id').value = p._id;
    document.getElementById('f-title').value = p.title || '';
    document.getElementById('f-description').value = p.description || '';
    document.getElementById('f-category').value = p.category || 'otro';
    document.getElementById('f-link').value = p.link || '';
    document.getElementById('f-github').value = p.github || '';
    document.getElementById('f-demo').value = p.demo || '';
    document.getElementById('f-cover').value = p.cover || '';
    document.getElementById('f-screenshots').value = (p.screenshots || []).join('\n');
    document.getElementById('f-tags').value = (p.tags || []).join(', ');
    document.getElementById('f-featured').checked = !!p.featured;
    document.getElementById('f-published').checked = p.published !== false;
    document.getElementById('f-order').value = p.order || 0;
    formTitle.textContent = 'Editar proyecto';
    formError.hidden = true;
    showPanel('form');
  }

  async function loadProjects() {
    projectsTable.innerHTML = '<p class="muted">Cargando…</p>';
    try {
      const projects = await api('/projects/admin/all');
      if (!projects.length) {
        projectsTable.innerHTML = '<p class="muted">No hay proyectos todavía.</p>';
        return;
      }
      projectsTable.innerHTML =
        '<table><thead><tr><th>Título</th><th>Categoría</th><th>Estado</th><th>Orden</th><th></th></tr></thead><tbody>' +
        projects
          .map(function (p) {
            return (
              '<tr><td>' +
              escapeHtml(p.title) +
              (p.featured ? ' ★' : '') +
              '</td><td>' +
              escapeHtml(p.category) +
              '</td><td><span class="badge ' +
              (p.published ? 'on' : '') +
              '">' +
              (p.published ? 'Publicado' : 'Borrador') +
              '</span></td><td>' +
              (p.order || 0) +
              '</td><td class="actions">' +
              '<button type="button" class="btn btn-ghost" data-edit="' +
              p._id +
              '" style="padding:6px 12px;font-size:0.8rem">Editar</button> ' +
              '<button type="button" class="btn-danger" data-del="' +
              p._id +
              '">Eliminar</button></td></tr>'
            );
          })
          .join('') +
        '</tbody></table>';

      projectsTable.querySelectorAll('[data-edit]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var p = projects.find(function (x) {
            return x._id === btn.getAttribute('data-edit');
          });
          if (p) openEditForm(p);
        });
      });
      projectsTable.querySelectorAll('[data-del]').forEach(function (btn) {
        btn.addEventListener('click', async function () {
          if (!confirm('¿Eliminar este proyecto?')) return;
          try {
            await api('/projects/' + btn.getAttribute('data-del'), { method: 'DELETE' });
            loadProjects();
          } catch (err) {
            alert(err.message);
          }
        });
      });
    } catch (err) {
      if (err.status === 401) {
        clearToken();
        showLogin('Sesión expirada. Entrá de nuevo.');
        return;
      }
      projectsTable.innerHTML = '<p class="error">' + escapeHtml(err.message) + '</p>';
    }
  }

  projectForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    formError.hidden = true;
    var id = document.getElementById('f-id').value;
    var body = {
      title: document.getElementById('f-title').value.trim(),
      description: document.getElementById('f-description').value.trim(),
      category: document.getElementById('f-category').value,
      link: document.getElementById('f-link').value.trim(),
      github: document.getElementById('f-github').value.trim(),
      demo: document.getElementById('f-demo').value.trim(),
      cover: document.getElementById('f-cover').value.trim(),
      screenshots: document
        .getElementById('f-screenshots')
        .value.split('\n')
        .map(function (s) {
          return s.trim();
        })
        .filter(Boolean),
      tags: document
        .getElementById('f-tags')
        .value.split(',')
        .map(function (t) {
          return t.trim();
        })
        .filter(Boolean),
      featured: document.getElementById('f-featured').checked,
      published: document.getElementById('f-published').checked,
      order: Number(document.getElementById('f-order').value) || 0,
    };
    try {
      if (id) await api('/projects/' + id, { method: 'PUT', body: JSON.stringify(body) });
      else await api('/projects', { method: 'POST', body: JSON.stringify(body) });
      showPanel('list');
    } catch (err) {
      formError.textContent = err.message;
      formError.hidden = false;
    }
  });

  async function loadProfileForm() {
    try {
      var p = await api('/profile');
      document.getElementById('p-displayName').value = p.displayName || '';
      document.getElementById('p-headline').value = p.headline || '';
      document.getElementById('p-shortBio').value = p.shortBio || '';
      document.getElementById('p-longBio').value = p.longBio || '';
      document.getElementById('p-location').value = p.location || '';
      document.getElementById('p-availability').value = p.availability || 'open';
      document.getElementById('p-yearsDev').value = p.yearsDev != null ? p.yearsDev : 3;
      document.getElementById('p-yearsCommunity').value = p.yearsCommunity != null ? p.yearsCommunity : 5;
      document.getElementById('p-studiosCount').value = p.studiosCount != null ? p.studiosCount : 5;
      document.getElementById('p-email').value = p.email || '';
      document.getElementById('p-twitter').value = p.twitter || '';
      document.getElementById('p-discordId').value = p.discordId || '';
      document.getElementById('p-github').value = p.github || '';
      document.getElementById('p-website').value = p.website || '';
      document.getElementById('p-avatar').value = p.avatar || '';
      document.getElementById('p-skills').value = (p.skills || []).join(', ');
      document.getElementById('p-experience').value = JSON.stringify(p.experience || [], null, 2);
    } catch (err) {
      document.getElementById('profile-error').textContent = err.message;
      document.getElementById('profile-error').hidden = false;
    }
  }

  document.getElementById('profile-form').addEventListener('submit', async function (e) {
    e.preventDefault();
    var errEl = document.getElementById('profile-error');
    var okEl = document.getElementById('profile-ok');
    errEl.hidden = true;
    okEl.hidden = true;
    var experience;
    try {
      experience = JSON.parse(document.getElementById('p-experience').value || '[]');
      if (!Array.isArray(experience)) throw new Error('tiene que ser un array');
    } catch (err) {
      errEl.textContent = 'Experiencia: JSON inválido';
      errEl.hidden = false;
      return;
    }
    var body = {
      displayName: document.getElementById('p-displayName').value.trim(),
      headline: document.getElementById('p-headline').value.trim(),
      shortBio: document.getElementById('p-shortBio').value.trim(),
      longBio: document.getElementById('p-longBio').value.trim(),
      location: document.getElementById('p-location').value.trim(),
      availability: document.getElementById('p-availability').value,
      yearsDev: Number(document.getElementById('p-yearsDev').value) || 0,
      yearsCommunity: Number(document.getElementById('p-yearsCommunity').value) || 0,
      studiosCount: Number(document.getElementById('p-studiosCount').value) || 0,
      email: document.getElementById('p-email').value.trim(),
      twitter: document.getElementById('p-twitter').value.trim(),
      discordId: document.getElementById('p-discordId').value.trim(),
      github: document.getElementById('p-github').value.trim(),
      website: document.getElementById('p-website').value.trim(),
      avatar: document.getElementById('p-avatar').value.trim(),
      skills: document
        .getElementById('p-skills')
        .value.split(',')
        .map(function (s) {
          return s.trim();
        })
        .filter(Boolean),
      experience: experience,
    };
    try {
      await api('/profile', { method: 'PUT', body: JSON.stringify(body) });
      okEl.hidden = false;
      setTimeout(function () {
        okEl.hidden = true;
      }, 2000);
    } catch (err) {
      errEl.textContent = err.message;
      errEl.hidden = false;
    }
  });

  document.getElementById('password-form').addEventListener('submit', async function (e) {
    e.preventDefault();
    var errEl = document.getElementById('pw-error');
    var okEl = document.getElementById('pw-ok');
    errEl.hidden = true;
    okEl.hidden = true;
    var currentPassword = document.getElementById('pw-current').value;
    var newPassword = document.getElementById('pw-new').value;
    var confirm = document.getElementById('pw-confirm').value;
    if (newPassword !== confirm) {
      errEl.textContent = 'Las contraseñas no coinciden';
      errEl.hidden = false;
      return;
    }
    try {
      await api('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword: currentPassword, newPassword: newPassword }),
      });
      okEl.hidden = false;
      e.target.reset();
    } catch (err) {
      errEl.textContent = err.message;
      errEl.hidden = false;
    }
  });

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  checkAuth();
})();
