(function () {
  "use strict";

  var RECORDS = Array.isArray(window.DEMO_SCORES) ? window.DEMO_SCORES : [];

  var queryView = document.getElementById("queryView");
  var resultView = document.getElementById("resultView");
  var form = document.getElementById("queryForm");

  var ticketInput = document.getElementById("ticketNo");
  var nameInput = document.getElementById("name");
  var idInput = document.getElementById("idLast6");
  var captchaInput = document.getElementById("captcha");

  var captchaQuestion = document.getElementById("captchaQuestion");
  var refreshCaptchaButton = document.getElementById("refreshCaptcha");
  var fillDemoButton = document.getElementById("fillDemoButton");
  var demoList = document.getElementById("demoList");

  var formMessage = document.getElementById("formMessage");
  var submitButton = document.getElementById("submitButton");
  var buttonLabel = submitButton.querySelector(".button-label");
  var spinner = submitButton.querySelector(".spinner");

  var resultTitle = document.getElementById("resultTitle");
  var resultSubtitle = document.getElementById("resultSubtitle");
  var resultContent = document.getElementById("resultContent");
  var backButton = document.getElementById("backButton");
  var printButton = document.getElementById("printButton");

  var captchaAnswer = 0;
  var loadingTimer = null;

  function escapeHTML(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function normalizeTicket(value) {
    return String(value || "").replace(/\s+/g, "");
  }

  function normalizeName(value) {
    return String(value || "").trim().replace(/\s+/g, " ");
  }

  function normalizeId(value) {
    return String(value || "").trim().toUpperCase();
  }

  function setFieldInvalid(input, invalid) {
    input.setAttribute("aria-invalid", invalid ? "true" : "false");
  }

  function showMessage(message, type) {
    formMessage.textContent = message;
    formMessage.classList.toggle("is-info", type === "info");
    formMessage.hidden = false;
  }

  function clearMessage() {
    formMessage.textContent = "";
    formMessage.hidden = true;
    formMessage.classList.remove("is-info");
  }

  function refreshCaptcha() {
    var first = Math.floor(Math.random() * 8) + 1;
    var second = Math.floor(Math.random() * 8) + 1;
    captchaAnswer = first + second;
    captchaQuestion.textContent = first + " + " + second + " = ?";
    captchaInput.value = "";
    setFieldInvalid(captchaInput, false);
  }

  function setLoading(isLoading) {
    submitButton.disabled = isLoading;
    spinner.hidden = !isLoading;
    buttonLabel.textContent = isLoading ? "查询中..." : "立即查询";
  }

  function renderDemoList() {
    if (!RECORDS.length) {
      demoList.innerHTML = '<p class="muted-text">演示数据未加载。</p>';
      return;
    }

    demoList.innerHTML = RECORDS.map(function (record) {
      return (
        '<button type="button" class="demo-account" data-ticket="' +
        escapeHTML(record.ticketNo) +
        '">' +
        "<strong>" +
        escapeHTML(record.name) +
        " · " +
        escapeHTML(record.major.split("（")[0]) +
        "</strong>" +
        "<span>准考证号 " +
        escapeHTML(record.ticketNo) +
        "　证件后六位 " +
        escapeHTML(record.idLast6) +
        "</span>" +
        "</button>"
      );
    }).join("");
  }

  function fillDemoRecord(record) {
    if (!record) return;
    ticketInput.value = record.ticketNo;
    nameInput.value = record.name;
    idInput.value = record.idLast6;

    setFieldInvalid(ticketInput, false);
    setFieldInvalid(nameInput, false);
    setFieldInvalid(idInput, false);

    showMessage("已填入演示考生信息，请完成校验题后查询。", "info");
    captchaInput.focus();
  }

  function findRecord(ticket, name, idLast6) {
    return RECORDS.find(function (record) {
      return (
        record.ticketNo === ticket &&
        record.name === name &&
        String(record.idLast6).toUpperCase() === idLast6
      );
    });
  }

  function maskName(name) {
    var value = String(name || "");
    if (value.length <= 1) return "*";
    return value.charAt(0) + "*".repeat(Math.max(1, value.length - 1));
  }

  function maskTicket(ticket) {
    var value = String(ticket || "");
    if (value.length < 8) return value;
    var hiddenLength = value.length - 8;
    return value.slice(0, 4) + "*".repeat(hiddenLength) + value.slice(-4);
  }

  function getTotalFullScore(record) {
    return record.subjects.reduce(function (sum, subject) {
      return sum + Number(subject.fullScore || 0);
    }, 0);
  }

  function getTotalScore(record) {
    if (typeof record.total === "number") return record.total;
    return record.subjects.reduce(function (sum, subject) {
      return sum + Number(subject.score || 0);
    }, 0);
  }

  function renderResult(record) {
    var totalScore = getTotalScore(record);
    var totalFullScore = getTotalFullScore(record);

    resultSubtitle.textContent =
      record.school + " · " + record.college + " · " + record.year;

    var subjectRows = record.subjects.map(function (subject) {
      var percent = Math.max(
        0,
        Math.min(100, (Number(subject.score) / Number(subject.fullScore)) * 100)
      );

      return (
        "<tr>" +
        '<td class="code-cell" data-label="科目代码">' +
        escapeHTML(subject.code) +
        "</td>" +
        '<td class="subject-cell" data-label="考试科目">' +
        '<span class="subject-name">' +
        escapeHTML(subject.name) +
        "</span>" +
        '<span class="score-track" aria-hidden="true">' +
        '<span class="score-fill" style="width:' +
        percent.toFixed(1) +
        '%"></span>' +
        "</span>" +
        "</td>" +
        '<td class="score-cell" data-label="成绩" aria-label="' +
        escapeHTML(subject.score) +
        "分，满分" +
        escapeHTML(subject.fullScore) +
        '分">' +
        escapeHTML(subject.score) +
        "</td>" +
        '<td class="full-score-cell" data-label="满分">' +
        escapeHTML(subject.fullScore) +
        "</td>" +
        "</tr>"
      );
    }).join("");

    resultContent.innerHTML =
      '<div class="result-summary">' +
      '<div class="summary-tile primary-tile">' +
      '<span class="summary-label">总分（演示）</span>' +
      '<span class="summary-value">' +
      totalScore +
      '</span>' +
      '<span class="summary-extra">满分 ' +
      totalFullScore +
      " 分</span>" +
      "</div>" +
      '<div class="summary-tile">' +
      '<span class="summary-label">专业排名（演示）</span>' +
      '<span class="summary-value">' +
      escapeHTML(record.rank || "—") +
      '</span>' +
      '<span class="summary-extra">仅供界面展示</span>' +
      "</div>" +
      '<div class="summary-tile">' +
      '<span class="summary-label">考试科目数</span>' +
      '<span class="summary-value">' +
      record.subjects.length +
      ' 门</span>' +
      '<span class="summary-extra">以实际成绩单为准</span>' +
      "</div>" +
      "</div>" +
      '<dl class="candidate-grid">' +
      '<div class="candidate-item"><dt>姓名</dt><dd>' +
      escapeHTML(maskName(record.name)) +
      "</dd></div>" +
      '<div class="candidate-item"><dt>准考证号</dt><dd>' +
      escapeHTML(maskTicket(record.ticketNo)) +
      "</dd></div>" +
      '<div class="candidate-item"><dt>证件号</dt><dd>****' +
      escapeHTML(record.idLast6) +
      "</dd></div>" +
      '<div class="candidate-item"><dt>报考专业</dt><dd>' +
      escapeHTML(record.major) +
      "</dd></div>" +
      "</dl>" +
      '<div class="table-wrap">' +
      "<table>" +
      "<thead><tr>" +
      "<th>科目代码</th><th>考试科目</th><th>成绩</th><th>满分</th>" +
      "</tr></thead>" +
      "<tbody>" +
      subjectRows +
      "</tbody>" +
      "</table>" +
      "</div>" +
      '<p class="result-note">' +
      escapeHTML(record.note || "本结果为模拟数据。") +
      "</p>";
  }

  function handleSubmit(event) {
    event.preventDefault();
    clearMessage();

    var ticket = normalizeTicket(ticketInput.value);
    var name = normalizeName(nameInput.value);
    var idLast6 = normalizeId(idInput.value);
    var captcha = captchaInput.value.trim();

    ticketInput.value = ticket;
    nameInput.value = name;
    idInput.value = idLast6;

    var firstInvalid = null;

    var ticketValid = /^\d{15}$/.test(ticket);
    setFieldInvalid(ticketInput, !ticketValid);
    if (!ticketValid && !firstInvalid) firstInvalid = ticketInput;

    var nameValid = name.length >= 2 && name.length <= 30;
    setFieldInvalid(nameInput, !nameValid);
    if (!nameValid && !firstInvalid) firstInvalid = nameInput;

    var idValid = /^[0-9A-Z]{6}$/.test(idLast6);
    setFieldInvalid(idInput, !idValid);
    if (!idValid && !firstInvalid) firstInvalid = idInput;

    var captchaValid = /^\d+$/.test(captcha) && Number(captcha) === captchaAnswer;
    setFieldInvalid(captchaInput, !captchaValid);
    if (!captchaValid && !firstInvalid) firstInvalid = captchaInput;

    if (firstInvalid) {
      if (!ticketValid) {
        showMessage("请输入 15 位数字准考证号。");
      } else if (!nameValid) {
        showMessage("请输入 2–30 个字符的考生姓名。");
      } else if (!idValid) {
        showMessage("请输入身份证后六位（末位如为 X，请使用大写 X）。");
      } else {
        showMessage("校验题答案不正确，请重新计算。");
        refreshCaptcha();
      }
      firstInvalid.focus();
      return;
    }

    setLoading(true);

    loadingTimer = window.setTimeout(function () {
      var record = findRecord(ticket, name, idLast6);
      setLoading(false);

      if (!record) {
        showMessage("未查询到相关演示成绩，请核对准考证号、姓名及证件后六位。");
        refreshCaptcha();
        ticketInput.focus();
        return;
      }

      renderResult(record);
      queryView.hidden = true;
      resultView.hidden = false;
      window.scrollTo({ top: 0, left: 0, behavior: "auto" });
      resultView.focus({ preventScroll: true });
    }, 520);
  }

  form.addEventListener("submit", handleSubmit);

  [ticketInput, nameInput, idInput, captchaInput].forEach(function (input) {
    input.addEventListener("input", function () {
      setFieldInvalid(input, false);
      if (!formMessage.hidden && formMessage.classList.contains("is-info") === false) {
        clearMessage();
      }
    });
  });

  refreshCaptchaButton.addEventListener("click", refreshCaptcha);
  captchaQuestion.addEventListener("click", refreshCaptcha);

  fillDemoButton.addEventListener("click", function () {
    fillDemoRecord(RECORDS[0]);
  });

  demoList.addEventListener("click", function (event) {
    var button = event.target.closest(".demo-account");
    if (!button) return;

    var ticket = button.getAttribute("data-ticket");
    var record = RECORDS.find(function (item) {
      return item.ticketNo === ticket;
    });
    fillDemoRecord(record);
  });

  backButton.addEventListener("click", function () {
    resultView.hidden = true;
    queryView.hidden = false;
    refreshCaptcha();
    clearMessage();
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    ticketInput.focus({ preventScroll: true });
  });

  printButton.addEventListener("click", function () {
    window.print();
  });

  renderDemoList();
  refreshCaptcha();
})();
