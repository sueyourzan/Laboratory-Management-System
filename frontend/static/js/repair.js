// 报修管理模块

/**
 * 加载报修单列表
 */
function loadRepairOrders() {
  api('/api/repair-orders').then(d => {
    let rows = '';
    const sb = { '待受理': 'warning', '维修中': 'info', '已修复': 'success', '已关闭': 'secondary' };
    d.data.forEach(r => {
      // 可操作的状态流转按钮
      let nextBtn = '';
      if (r.status === '待受理') nextBtn = `<button class="btn btn-sm btn-outline-info" onclick="showStatus(${r.id},'${r.status}')">受理</button>`;
      else if (r.status === '维修中') nextBtn = `<button class="btn btn-sm btn-outline-success" onclick="showStatus(${r.id},'${r.status}')">修复</button>`;
      else if (r.status === '已修复') nextBtn = `<button class="btn btn-sm btn-outline-dark" onclick="showStatus(${r.id},'${r.status}')">关闭</button>`;

      rows += `<tr>
        <td>${r.id}</td><td>${r.equipment_name}</td><td style="max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${r.fault_description}">${r.fault_description}</td>
        <td><span class="badge bg-${sb[r.status]}">${r.status}</span></td>
        <td>${r.reporter_name}</td><td>${r.handler_name || '未分配'}</td>
        <td>${r.report_time}</td>
        <td>${nextBtn}</td></tr>`;
    });
    $('#repairTableBody').html(rows);
  }).catch(e => showAlert(e.message, 'danger'));
}

/**
 * 显示报修新增模态框
 */
function showRepairModal() {
  // 加载设备下拉
  api('/api/equipment').then(d => {
    let opts = '';
    d.data.forEach(e => { opts += `<option value="${e.id}">${e.name} [${e.status}]</option>`; });
    $('#repairEquipId').html(opts);
    $('#repairDesc').val('');
    new bootstrap.Modal('#repairModal').show();
  }).catch(e => showAlert(e.message, 'danger'));
}

/**
 * 提交报修表单
 */
function submitRepair() {
  api('/api/repair-orders', 'POST', {
    equipment_id: parseInt($('#repairEquipId').val()),
    reporter_id: parseInt($('#repairReporter').val()) || 3,
    fault_description: $('#repairDesc').val()
  }).then(() => {
    bootstrap.Modal.getInstance('#repairModal').hide();
    loadRepairOrders();
    loadEquipment();
    loadDashboard();
    showAlert('报修提交成功（触发器已将设备标记为故障）');
  }).catch(e => showAlert(e.message, 'danger'));
}

/**
 * 显示状态流转模态框
 * @param {number} orderId - 报修单ID
 * @param {string} currentStatus - 当前状态
 */
function showStatus(orderId, currentStatus) {
  $('#statusOrderId').val(orderId);
  $('#statusCurrent').text(currentStatus);
  let opts = '';
  if (currentStatus === '待受理') opts = '<option value="维修中">维修中 — 开始维修</option><option value="已关闭">已关闭 — 取消报修</option>';
  else if (currentStatus === '维修中') opts = '<option value="已修复">已修复 — 维修完成</option>';
  else if (currentStatus === '已修复') opts = '<option value="已关闭">已关闭 — 归档</option>';
  $('#statusTarget').html(opts);
  $('#statusHandler').val('');
  new bootstrap.Modal('#statusModal').show();
}

/**
 * 提交状态流转
 */
function submitStatus() {
  const orderId = $('#statusOrderId').val();
  const body = { status: $('#statusTarget').val() };
  const hid = $('#statusHandler').val();
  if (hid) body.handler_id = parseInt(hid);

  api(`/api/repair-orders/${orderId}/status`, 'PUT', body)
    .then(() => {
      bootstrap.Modal.getInstance('#statusModal').hide();
      loadRepairOrders();
      loadEquipment();
      loadDashboard();
      showAlert('状态流转成功（存储过程已更新报修单+联动设备状态）');
    }).catch(e => showAlert(e.message, 'danger'));
}
