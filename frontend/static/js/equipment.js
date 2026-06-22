// 设备管理模块

/**
 * 加载设备列表
 */
function loadEquipment() {
  api('/api/equipment').then(d => {
    let rows = '';
    const statusBadge = { '正常': 'success', '故障': 'danger', '维修中': 'warning', '已报废': 'dark' };
    d.data.forEach(e => {
      rows += `<tr>
        <td>${e.id}</td><td>${e.name}</td><td>${e.model || ''}</td><td>${e.serial_number || ''}</td>
        <td>${e.location || ''}</td><td><span class="badge bg-${statusBadge[e.status]}">${e.status}</span></td>
        <td>${e.purchase_date || ''}</td><td>${e.creator_name || ''}</td>
        <td>
          <button class="btn btn-sm btn-outline-warning" onclick="editEquip(${e.id},'${e.name}','${e.model || ''}','${e.serial_number || ''}','${e.location || ''}','${e.status}','${e.purchase_date || ''}','${(e.description || '').replace(/'/g, "\\'")}')"><i class="bi bi-pencil"></i></button>
          <button class="btn btn-sm btn-outline-danger" onclick="deleteEquip(${e.id})"><i class="bi bi-trash"></i></button>
        </td></tr>`;
    });
    $('#equipTableBody').html(rows);
  }).catch(e => showAlert(e.message, 'danger'));
}

/**
 * 显示设备新增模态框
 */
function showEquipModal() {
  $('#equipEditId').val('');
  $('#equipModalTitle').text('新增设备');
  $('#equipName,#equipModel,#equipSN,#equipLoc,#equipDesc').val('');
  $('#equipStatus').val('正常');
  $('#equipDate').val('');
  $('#equipCreator').val('1');
  new bootstrap.Modal('#equipModal').show();
}

/**
 * 编辑设备
 */
function editEquip(id, name, model, sn, loc, status, date, desc) {
  $('#equipEditId').val(id);
  $('#equipModalTitle').text('编辑设备');
  $('#equipName').val(name);
  $('#equipModel').val(model);
  $('#equipSN').val(sn);
  $('#equipLoc').val(loc);
  $('#equipStatus').val(status);
  $('#equipDate').val(date);
  $('#equipDesc').val(desc);
  $('#equipCreator').val('');
  new bootstrap.Modal('#equipModal').show();
}

/**
 * 提交设备表单
 */
function submitEquip() {
  const eid = $('#equipEditId').val();
  const data = {
    name: $('#equipName').val(),
    model: $('#equipModel').val(),
    serial_number: $('#equipSN').val(),
    location: $('#equipLoc').val(),
    status: $('#equipStatus').val(),
    purchase_date: $('#equipDate').val() || null,
    description: $('#equipDesc').val()
  };
  if (!eid) data.created_by = parseInt($('#equipCreator').val()) || 1;
  const method = eid ? 'PUT' : 'POST';
  const url = eid ? `/api/equipment/${eid}` : '/api/equipment';
  api(url, method, data)
    .then(() => {
      bootstrap.Modal.getInstance('#equipModal').hide();
      loadEquipment();
      showAlert(eid ? '设备更新成功' : '设备创建成功');
    })
    .catch(e => showAlert(e.message, 'danger'));
}

/**
 * 删除设备
 * @param {number} id - 设备ID
 */
function deleteEquip(id) {
  if (!confirm('确定删除此设备？')) return;
  api(`/api/equipment/${id}`, 'DELETE')
    .then(() => {
      loadEquipment();
      showAlert('设备已删除');
    })
    .catch(e => showAlert(e.message, 'danger'));
}
