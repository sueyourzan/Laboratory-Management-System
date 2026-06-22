// 耗材管理模块

/**
 * 加载耗材列表
 */
function loadConsumables() {
  api('/api/consumables').then(d => {
    let rows = '';
    d.data.forEach(c => {
      const low = c.stock_quantity <= c.safety_stock ? 'table-danger' : '';
      rows += `<tr class="${low}">
        <td>${c.id}</td><td>${c.name}</td><td>${c.category || ''}</td><td>${c.unit}</td>
        <td><strong>${c.stock_quantity}</strong></td><td>${c.safety_stock}</td>
        <td>${c.location || ''}</td><td>${c.creator_name || ''}</td>
        <td>
          <button class="btn btn-sm btn-outline-warning" onclick="editCons(${c.id},'${c.name.replace(/'/g, "\\'")}','${c.category || ''}','${c.unit}','${c.stock_quantity}','${c.safety_stock}','${c.location || ''}','${(c.description || '').replace(/'/g, "\\'")}')"><i class="bi bi-pencil"></i></button>
        </td></tr>`;
    });
    $('#consTableBody').html(rows);
  }).catch(e => showAlert(e.message, 'danger'));
}

/**
 * 显示耗材新增模态框
 */
function showConsumableModal() {
  $('#consEditId').val('');
  $('#consModalTitle').text('新增耗材');
  $('#consName,#consCat,#consLoc,#consDesc').val('');
  $('#consUnit').val('个');
  $('#consStock').val('0');
  $('#consSafe').val('5');
  $('#consCreator').val('1');
  new bootstrap.Modal('#consModal').show();
}

/**
 * 编辑耗材
 */
function editCons(id, name, cat, unit, stock, safe, loc, desc) {
  $('#consEditId').val(id);
  $('#consModalTitle').text('编辑耗材');
  $('#consName').val(name);
  $('#consCat').val(cat);
  $('#consUnit').val(unit);
  $('#consStock').val(stock);
  $('#consSafe').val(safe);
  $('#consLoc').val(loc);
  $('#consDesc').val(desc);
  new bootstrap.Modal('#consModal').show();
}

/**
 * 提交耗材表单
 */
function submitCons() {
  const cid = $('#consEditId').val();
  const data = {
    name: $('#consName').val(),
    category: $('#consCat').val(),
    unit: $('#consUnit').val(),
    stock_quantity: parseInt($('#consStock').val()) || 0,
    safety_stock: parseInt($('#consSafe').val()) || 5,
    location: $('#consLoc').val(),
    description: $('#consDesc').val()
  };
  if (!cid) data.created_by = parseInt($('#consCreator').val()) || 1;
  const method = cid ? 'PUT' : 'POST';
  const url = cid ? `/api/consumables/${cid}` : '/api/consumables';
  api(url, method, data)
    .then(() => {
      bootstrap.Modal.getInstance('#consModal').hide();
      loadConsumables();
      loadDashboard();
      showAlert(cid ? '耗材更新成功' : '耗材创建成功');
    })
    .catch(e => showAlert(e.message, 'danger'));
}
