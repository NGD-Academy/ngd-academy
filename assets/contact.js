document.addEventListener('DOMContentLoaded', function () {
  var form = document.getElementById('contactForm');
  var status = document.getElementById('formStatus');
  var official = document.getElementById('officialContactForm');
  var config = window.NGD_CONFIG || {};
  if (official && config.contactForm) {
    official.href = config.contactForm;
    official.hidden = false;
  }
  function messageData() {
    var data = new FormData(form);
    return {
      name: data.get('name'),
      email: data.get('email'),
      category: data.get('category'),
      subject: data.get('subject'),
      message: data.get('message')
    };
  }
  function messageBody(data) {
    return 'الاسم: ' + data.name + '\nالبريد الإلكتروني: ' + data.email + '\nنوع الرسالة: ' + data.category + '\n\n' + data.message;
  }
  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var data = messageData();
    var subject = '[' + data.category + '] ' + data.subject;
    window.location.href = 'mailto:' + (config.academyEmail || 'ngd.academy@gmail.com') + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(messageBody(data));
    status.textContent = 'تم تجهيز الرسالة في تطبيق البريد. راجعها ثم اضغط إرسال.';
  });
  document.getElementById('copyMessage').addEventListener('click', async function () {
    if (!form.reportValidity()) return;
    var data = messageData();
    var text = 'الموضوع: [' + data.category + '] ' + data.subject + '\n' + messageBody(data);
    try {
      await navigator.clipboard.writeText(text);
      status.textContent = 'تم نسخ الرسالة. يمكنك لصقها في البريد أو أي وسيلة تواصل.';
    } catch (_) {
      status.textContent = 'تعذر النسخ التلقائي من هذا المتصفح. يمكنك تحديد الرسالة ونسخها يدويًا.';
    }
  });
});
