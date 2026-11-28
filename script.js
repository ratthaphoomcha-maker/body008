/* ==========================================================================
   Body Scent — script.js (shared by all pages)
   Each feature runs only when its elements exist on the current page.

   product.html : #filter-bar, #product-list
   order.html   : #orderForm, #customerName, #contact, #items, #total, #note
   admin.html   : #ordersTable tbody
   ========================================================================== */

(function () {
  "use strict";

  /* ------------------------------------------------------------------------
     Config
     ------------------------------------------------------------------------ */
  var PRODUCTS_URL = "products.json";
  var ORDER_PAGE = "order.html";
  var THANKYOU_PAGE = "thankyou.html";

  var ORDER_ENDPOINT =
    "https://script.google.com/macros/s/AKfycbyk4c2TbDlY5EBksHCaK-HuT0x6toaroqNo8uWk60EEXiIrrM_THLfPGtcSoL5TQ_8W/exec";

  var ORDERS_CSV_URL =
    "https://docs.google.com/spreadsheets/d/e/2PACX-1vTNwSh1Rhpi1k6VUi2gVC7xhO4S0CcQan1TfH9qzkcNv8JqOkrm3GxeSu3m0TjPJi9B3pFcpDOS5aXN/pub?gid=0&single=true&output=csv";

  var MOODS = [
    { key: "all", label: "ทั้งหมด" },
    { key: "fresh", label: "Fresh" },
    { key: "sweet", label: "Sweet" },
    { key: "confident", label: "Confident" },
    { key: "romance", label: "Romance" }
  ];

  var TYPE_LABELS = {
    spray: "สเปรย์",
    rollon: "โรลออน"
  };

  /* ------------------------------------------------------------------------
     Helpers
     ------------------------------------------------------------------------ */
  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // Append a child to a container; wrap in <li> when the container is a list
  function appendTo(container, node) {
    if (container.tagName === "UL" || container.tagName === "OL") {
      var li = el("li");
      li.appendChild(node);
      container.appendChild(li);
    } else {
      container.appendChild(node);
    }
  }

  function getParam(name) {
    return new URLSearchParams(window.location.search).get(name);
  }

  /* ========================================================================
     1. product.html — product cards + mood filter
     ======================================================================== */
  function isValidMood(value) {
    return MOODS.some(function (m) {
      return m.key === value;
    });
  }

  function getMoodFromUrl() {
    var value = getParam("mood");
    value = value ? value.trim().toLowerCase() : "";
    return isValidMood(value) ? value : "all";
  }

  function setMoodInUrl(mood) {
    var url = new URL(window.location.href);
    if (mood === "all") {
      url.searchParams.delete("mood");
    } else {
      url.searchParams.set("mood", mood);
    }
    window.history.replaceState(null, "", url);
  }

  function formatPrice(price) {
    return Number(price).toLocaleString("th-TH") + " บาท";
  }

  // Full item name sent to the order page, e.g. "น้ำหอมฉีดตัว Fresh เล็ก 30ml"
  function getItemLabel(product) {
    return product.size ? product.name + " " + product.size : product.name;
  }

  function buildOrderUrl(product) {
    return (
      ORDER_PAGE +
      "?item=" + encodeURIComponent(getItemLabel(product)) +
      "&price=" + encodeURIComponent(product.price)
    );
  }

  function initProductPage() {
    var list = document.getElementById("product-list");
    if (!list) return;

    var filterBar = document.getElementById("filter-bar");
    var products = [];
    var activeMood = getMoodFromUrl();

    function createCard(product) {
      var card = el("article", "product-card");
      card.setAttribute("data-mood", product.mood);

      var media = el("div", "product-card__media");
      var img = el("img");
      img.src = product.image;
      img.alt = product.name;
      img.loading = "lazy";
      media.appendChild(img);

      var name = el("h3", "product-card__name", product.name);

      var foot = el("div", "product-card__foot");
      var sizeText = product.size || TYPE_LABELS[product.type] || "";
      foot.appendChild(el("span", "product-card__size", sizeText));
      foot.appendChild(el("span", "product-card__price", formatPrice(product.price)));

      var actions = el("div", "product-card__actions");
      var buy = el("a", "btn btn--block", "สั่งซื้อ");
      buy.href = buildOrderUrl(product);
      buy.setAttribute("aria-label", "สั่งซื้อ " + getItemLabel(product));
      actions.appendChild(buy);

      card.appendChild(media);
      card.appendChild(name);
      card.appendChild(foot);
      card.appendChild(actions);
      return card;
    }

    function renderProducts() {
      list.textContent = "";

      var visible = products.filter(function (p) {
        return activeMood === "all" || p.mood === activeMood;
      });

      if (visible.length === 0) {
        appendTo(list, el("p", "text-muted", "ยังไม่มีสินค้าในหมวดนี้"));
        return;
      }

      visible.forEach(function (p) {
        appendTo(list, createCard(p));
      });
    }

    function updateFilterState() {
      if (!filterBar) return;
      var buttons = filterBar.querySelectorAll("button");
      Array.prototype.forEach.call(buttons, function (btn) {
        var isActive = btn.getAttribute("data-mood") === activeMood;
        btn.classList.toggle("is-active", isActive);
        btn.setAttribute("aria-pressed", String(isActive));
      });
    }

    function setMood(mood) {
      activeMood = mood;
      setMoodInUrl(mood);
      updateFilterState();
      renderProducts();
    }

    function renderFilter() {
      if (!filterBar) return;
      filterBar.textContent = "";

      MOODS.forEach(function (m) {
        var btn = el("button");
        btn.type = "button";
        btn.setAttribute("data-mood", m.key);

        if (m.key !== "all") {
          var dot = el("span", "mood-dot");
          dot.setAttribute("data-mood", m.key);
          dot.setAttribute("aria-hidden", "true");
          btn.appendChild(dot);
        }
        btn.appendChild(document.createTextNode(m.label));

        btn.addEventListener("click", function () {
          setMood(m.key);
        });

        appendTo(filterBar, btn);
      });

      updateFilterState();
    }

    function showError() {
      list.textContent = "";
      appendTo(
        list,
        el("p", "text-muted", "โหลดข้อมูลสินค้าไม่สำเร็จ กรุณารีเฟรชหน้านี้อีกครั้ง")
      );
    }

    renderFilter();

    fetch(PRODUCTS_URL)
      .then(function (response) {
        if (!response.ok) throw new Error("HTTP " + response.status);
        return response.json();
      })
      .then(function (data) {
        products = Array.isArray(data) ? data : [];
        renderProducts();
      })
      .catch(function (error) {
        console.error("Could not load " + PRODUCTS_URL, error);
        showError();
      });
  }

  /* ========================================================================
     2. order.html — prefill from URL, submit to Apps Script
     ======================================================================== */
  function initOrderPage() {
    var form = document.getElementById("orderForm");
    if (!form) return;

    var itemsField = document.getElementById("items");
    var totalField = document.getElementById("total");

    /* --- Prefill from ?item=...&price=... ------------------------------- */
    var item = getParam("item");
    var price = getParam("price");

    if (itemsField && item) {
      itemsField.value = item.trim();
    }

    if (totalField && price) {
      // Keep digits and decimal point only, so the field always holds a clean number
      var cleanPrice = price.replace(/[^\d.]/g, "");
      if (cleanPrice) totalField.value = cleanPrice;
    }

    /* --- Submit --------------------------------------------------------- */
    var submitButton = form.querySelector('[type="submit"]');
    var isSubmitting = false;

    function setSubmitting(state) {
      isSubmitting = state;
      if (submitButton) submitButton.disabled = state;
    }

    function fieldValue(id) {
      var field = document.getElementById(id);
      return field ? field.value.trim() : "";
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (isSubmitting) return;

      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }

      var payload = {
        customerName: fieldValue("customerName"),
        contact: fieldValue("contact"),
        items: fieldValue("items"),
        total: fieldValue("total"),
        note: fieldValue("note")
      };

      setSubmitting(true);

      fetch(ORDER_ENDPOINT, {
        method: 'POST',
        body: JSON.stringify(payload)
      })
      .then(() => { window.location.href = THANKYOU_PAGE; })
      .catch(error => {
        console.error(error);
        alert('เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง');
        setSubmitting(false);
      });
    });
  }

  /* ========================================================================
     3. admin.html — orders table from published Google Sheet (CSV)
     ======================================================================== */

  // Minimal CSV parser: quoted fields, escaped quotes (""), commas and
  // line breaks inside quotes, CRLF / LF / CR line endings, UTF-8 BOM.
  function parseCSV(text) {
    if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);

    var rows = [];
    var row = [];
    var field = "";
    var inQuotes = false;

    for (var i = 0; i < text.length; i++) {
      var c = text[i];

      if (inQuotes) {
        if (c === '"') {
          if (text[i + 1] === '"') {
            field += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          field += c;
        }
      } else if (c === '"') {
        inQuotes = true;
      } else if (c === ",") {
        row.push(field);
        field = "";
      } else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        row.push(field);
        rows.push(row);
        row = [];
        field = "";
      } else {
        field += c;
      }
    }

    if (field !== "" || row.length > 0) {
      row.push(field);
      rows.push(row);
    }

    return rows;
  }

  function isEmptyRow(row) {
    return row.every(function (cell) {
      return cell.trim() === "";
    });
  }

  function formatTotalCell(value) {
    var v = value.trim();
    return /^\d+(\.\d+)?$/.test(v) ? Number(v).toLocaleString("th-TH") : value;
  }

  function initAdminPage() {
    var tbody = document.querySelector("#ordersTable tbody");
    if (!tbody) return;

    var COLUMN_COUNT = 6; // วันเวลา, ชื่อลูกค้า, เบอร์โทร/Line, รายการสินค้า, จำนวนเงินรวม, หมายเหตุ

    function showMessage(text) {
      tbody.textContent = "";
      var tr = el("tr");
      var td = el("td", "text-muted", text);
      td.colSpan = COLUMN_COUNT;
      tr.appendChild(td);
      tbody.appendChild(tr);
    }

    function renderRows(rows) {
      tbody.textContent = "";

      rows.forEach(function (row) {
        var tr = el("tr");
        for (var i = 0; i < COLUMN_COUNT; i++) {
          var value = row[i] !== undefined ? row[i] : "";
          if (i === 4) value = formatTotalCell(value);
          tr.appendChild(el("td", "", value)); // textContent: customer input is never parsed as HTML
        }
        tbody.appendChild(tr);
      });
    }

    showMessage("กำลังโหลดรายการสั่งซื้อ...");

    fetch(ORDERS_CSV_URL, { cache: "no-store" })
      .then(function (response) {
        if (!response.ok) throw new Error("HTTP " + response.status);
        return response.text();
      })
      .then(function (text) {
        var rows = parseCSV(text).filter(function (row) {
          return !isEmptyRow(row);
        });

        // First row is the header when its first cell has no digits (a date always does)
        if (rows.length > 0 && !/\d/.test(rows[0][0])) {
          rows.shift();
        }

        if (rows.length === 0) {
          showMessage("ยังไม่มีรายการสั่งซื้อ");
          return;
        }

        // The sheet appends new orders at the bottom, so reverse for newest first
        rows.reverse();
        renderRows(rows);
      })
      .catch(function (error) {
        console.error("Could not load orders", error);
        showMessage("โหลดรายการสั่งซื้อไม่สำเร็จ กรุณารีเฟรชหน้านี้อีกครั้ง");
      });
  }

  /* ------------------------------------------------------------------------
     Init
     ------------------------------------------------------------------------ */
  function init() {
    initProductPage();
    initOrderPage();
    initAdminPage();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
