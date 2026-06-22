// API 工具函数

/**
 * 显示提示消息
 * @param {string} msg - 消息内容
 * @param {string} type - 消息类型 (success/danger/warning)
 */
function showAlert(msg, type = 'success') {
  const box = $('#alertBox');
  box.removeClass('alert-success alert-danger alert-warning').addClass('alert-' + type);
  $('#alertMsg').text(msg);
  box.show();
  setTimeout(() => box.fadeOut(), 3000);
}

/**
 * 统一 API 请求封装
 * @param {string} url - 请求地址
 * @param {string} method - 请求方法
 * @param {object|null} body - 请求体
 * @returns {Promise} 请求结果
 */
function api(url, method = 'GET', body = null) {
  const opts = { method, headers: { 'Content-Type': 'application/json' } };
  if (body) opts.body = JSON.stringify(body);
  return fetch(url, opts)
    .then(r => r.json())
    .then(d => {
      if (d.code >= 400) throw new Error(d.msg);
      return d;
    });
}
