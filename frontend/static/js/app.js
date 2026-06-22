// 应用初始化

$(function () {
  // 加载仪表盘
  loadDashboard();

  // Tab 切换时懒加载
  $('button[data-bs-toggle="tab"]').on('shown.bs.tab', function (e) {
    const target = $(e.target).data('bs-target');
    if (target === '#dashboard') loadDashboard();
    else if (target === '#users') loadUsers();
    else if (target === '#equipment') loadEquipment();
    else if (target === '#consumables') loadConsumables();
    else if (target === '#repair') loadRepairOrders();
    else if (target === '#requisitions') loadRequisitions();
  });
});
