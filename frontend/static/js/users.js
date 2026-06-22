// 用户管理模块

/**
 * 加载用户列表
 */
function loadUsers() {
  api('/api/users').then(d => {
    let rows = '';
    d.data.forEach(u => {
      rows += `<tr><td>${u.id}</td><td>${u.username}</td><td>${u.real_name}</td>
        <td><span class="badge bg-info">${u.role}</span></td>
        <td>${u.phone || ''}</td><td>${u.email || ''}</td><td>${u.create_time}</td></tr>`;
    });
    $('#userTableBody').html(rows);
  }).catch(e => showAlert(e.message, 'danger'));
}

/**
 * 显示用户新增模态框
 */
function showUserModal() {
  new bootstrap.Modal('#userModal').show();
}

/**
 * 提交用户表单
 */
function submitUser() {
  const form = document.getElementById('userForm');
  const data = Object.fromEntries(new FormData(form));
  api('/api/users', 'POST', data)
    .then(() => {
      bootstrap.Modal.getInstance('#userModal').hide();
      form.reset();
      loadUsers();
      showAlert('用户创建成功');
    })
    .catch(e => showAlert(e.message, 'danger'));
}
