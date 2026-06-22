// 耗材领用模块

/**
 * 加载领用记录列表
 */
function loadRequisitions() {
  api('/api/requisitions').then(d => {
    let rows = '';
    d.data.forEach(r => {
      let action = '';
      if (r.status === '已领用') action = `<button class="btn btn-sm btn-outline-success" onclick="returnReq(${r.id})">归还</button>`;
      rows += `<tr>
        <td>${r.id}</td><td>${r.consumable_name}</td><td>${r.user_name}</td>
        <td>${r.quantity} ${r.unit}</td><td>${r.purpose || ''}</td>
        <td><span class="badge bg-${r.status === '已领用' ? 'primary' : 'secondary'}">${r.status}</span></td>
        <td>${r.requisition_time}</td><td>${action}</td></tr>`;
    });
    $('#reqTableBody').html(rows);
  }).catch(e => showAlert(e.message, 'danger'));
}

/**
 * 显示领用模态框
 */
function showRequisitionModal() {
  api('/api/consumables').then(d => {
    let opts = '';
    d.data.forEach(c => { opts += `<option value="${c.id}">${c.name} (库存: ${c.stock_quantity} ${c.unit})</option>`; });
    $('#reqConsId').html(opts);
    $('#reqQty').val('1');
    $('#reqPurpose').val('');
    $('#reqUserId').val('3');
    new bootstrap.Modal('#reqModal').show();
  }).catch(e => showAlert(e.message, 'danger'));
}

/**
 * 提交领用表单
 */
function submitReq() {
  api('/api/requisitions', 'POST', {
    consumable_id: parseInt($('#reqConsId').val()),
    user_id: parseInt($('#reqUserId').val()) || 3,
    quantity: parseInt($('#reqQty').val()) || 1,
    purpose: $('#reqPurpose').val()
  }).then(() => {
    bootstrap.Modal.getInstance('#reqModal').hide();
    loadRequisitions();
    loadConsumables();
    loadDashboard();
    showAlert('领用成功（触发器已自动扣减库存）');
  }).catch(e => showAlert(e.message, 'danger'));
}

/**
 * 归还耗材
 * @param {number} id - 领用记录ID
 */
function returnReq(id) {
  if (!confirm('确认归还此耗材？')) return;
  api(`/api/requisitions/${id}/return`, 'PUT')
    .then(() => {
      loadRequisitions();
      loadConsumables();
      loadDashboard();
      showAlert('归还成功（库存已恢复）');
    })
    .catch(e => showAlert(e.message, 'danger'));
}
