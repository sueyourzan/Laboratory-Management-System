// 仪表盘模块

/**
 * 加载仪表盘数据
 */
function loadDashboard() {
  api('/api/dashboard').then(d => {
    const data = d.data;

    // 状态卡片
    const statusColor = { '正常': 'success', '故障': 'danger', '维修中': 'warning', '已报废': 'secondary' };
    let cards = '';
    data.equipment_stats.forEach(s => {
      cards += `<div class="col-md-3 mb-2"><div class="card border-${statusColor[s.status]} border-2">
        <div class="card-body text-center py-3"><h2 class="text-${statusColor[s.status]} mb-0">${s.cnt}</h2>
        <small class="text-muted">${s.status}</small></div></div></div>`;
    });
    $('#statusCards').html(cards);

    // 低库存告警
    let rows = '';
    if (data.low_stock.length === 0) {
      rows = '<tr><td colspan="6" class="text-success text-center">✓ 所有耗材库存充足</td></tr>';
    } else {
      data.low_stock.forEach(c => {
        rows += `<tr class="table-danger">
          <td>${c.name}</td><td>${c.category || ''}</td>
          <td><strong>${c.stock_quantity}</strong></td><td>${c.safety_stock}</td>
          <td><span class="badge bg-danger">缺 ${c.shortage} ${c.unit}</span></td>
          <td>${c.location || ''}</td></tr>`;
      });
    }
    $('#lowStockTable tbody').html(rows);
  }).catch(e => showAlert(e.message, 'danger'));
}
