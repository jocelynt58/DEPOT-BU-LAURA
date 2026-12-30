/*! Depot Bu Laura — Mascots Module v2 (Si Buntel & Oyen)
 *  Features: (1) Status-reactive mascots, (2) Daily message, (3) 3x-tap Easter egg.
 *  Preserves official Depot Bu Laura logo untouched.
 */
(function (global) {
  "use strict";

  var BASE = "./assets/mascots/";

  var ASSETS = {
    buntel:        BASE + "si-buntel-256.webp",
    buntelCooking: BASE + "si-buntel-cooking-256.webp",
    oyen:          BASE + "oyen-256.webp",
    oyenHappy:     BASE + "oyen-happy-256.webp"
  };

  // 0 = Minggu, 1 = Senin, ..., 6 = Sabtu
  var DAILY_NOTES = [
    { day: "Minggu (Libur)", who: "oyen",          badge: "Info Oyen",      msg: "Minggu libur dulu rek, tapi Senin jam 07.00 WIB siap lagi!" },
    { day: "Senin",          who: "oyen",          badge: "Oyen · Senin",   msg: "Senin berat, makan siang jangan telat. Santai dulu gak sih!" },
    { day: "Selasa",         who: "buntel",        badge: "Si Buntel",      msg: "Butuh makan siang rapi? Gampang rek, nggak usah dibikin mumet!" },
    { day: "Rabu",           who: "oyen",          badge: "Oyen · Rabu",    msg: "Niat Oyen mulia, hasilnya aja drama — mending pesan langsung di web!" },
    { day: "Kamis",          who: "buntelCooking", badge: "Pengingat Besok",msg: "Besok Jumat Berkat! Booking sekarang biar kebagian porsi." },
    { day: "Jumat",          who: "buntel",        badge: "Jumat Berkat",   msg: "Hari berbagi! Min. 30 porsi gratis ongkir semua jarak." },
    { day: "Sabtu",          who: "oyenHappy",     badge: "Sabtu Ceria",    msg: "Buka sampai 16.00 WIB ya! Min. 3 porsi ≤ 5 km gratis ongkir." }
  ];

  var STATUS_MAP = {
    pending: {
      imgs: ["oyen"],
      title: "Menunggu Konfirmasi",
      desc: "Pesananmu sudah masuk rapi. Oyen lagi mantau santai, tunggu sebentar ya!"
    },
    cooking: {
      imgs: ["buntelCooking"],
      title: "Sedang Dimasak",
      desc: "Si Buntel lagi siaga di dapur! Dibungkus daun pisang segar sebentar lagi."
    },
    ready: {
      imgs: ["buntel", "oyenHappy"],
      title: "Siap Diantar / Diambil",
      desc: "Pesanan sudah beres dan wangi! Si Buntel & Oyen siap kirim."
    },
    done: {
      imgs: ["buntel", "oyenHappy"],
      title: "Pesanan Selesai",
      desc: "Terima kasih sudah pesan di Depot Bu Laura. Selamat makan!"
    },
    empty: {
      imgs: ["oyen"],
      title: "Belum Ada Pesanan",
      desc: "Santai dulu gak sih — yuk pilih Menu Makan Siang atau Jumat Berkat!"
    }
  };

  var EGG_QUOTES = [
    "Heh, jangan ditekan terus, nanti gajiku dipotong lagi!",
    "Niat Oyen mulia, hasilnya aja drama!",
    "Bukan aku yang ambil kerupuknya... serius.",
    "Pesan lewat web aja biar nggak salah nama ya!"
  ];

  function normalizeStatus(raw) {
    var s = String(raw || "").toLowerCase().trim();
    if (!s || s === "empty" || s === "kosong") return "empty";
    if (s.indexOf("selesai") >= 0 || s.indexOf("done") >= 0 || s.indexOf("complete") >= 0) return "done";
    if (s.indexOf("siap") >= 0 || s.indexOf("antar") >= 0 || s.indexOf("kirim") >= 0 || s.indexOf("ready") >= 0 || s.indexOf("deliver") >= 0) return "ready";
    if (s.indexOf("masak") >= 0 || s.indexOf("proses") >= 0 || s.indexOf("cook") >= 0 || s.indexOf("process") >= 0) return "cooking";
    return "pending";
  }

  function showBubble(anchorEl, text) {
    var old = anchorEl.querySelector(".dbl-m-bubble");
    if (old) old.remove();
    var b = document.createElement("div");
    b.className = "dbl-m-bubble";
    b.textContent = text;
    if (getComputedStyle(anchorEl).position === "static") {
      anchorEl.style.position = "relative";
    }
    anchorEl.appendChild(b);
    setTimeout(function () { if (b.parentNode) b.remove(); }, 2800);
  }

  function attachEasterEgg(target, options) {
    var el = typeof target === "string" ? document.querySelector(target) : target;
    if (!el || el.getAttribute("data-dbl-egg-bound") === "1") return;
    el.setAttribute("data-dbl-egg-bound", "1");

    var needed = (options && options.taps) || 3;
    var quotes = (options && options.quotes) || EGG_QUOTES;
    var count = 0;
    var qIdx = 0;
    var resetTimer = null;

    el.addEventListener("click", function () {
      count += 1;
      clearTimeout(resetTimer);
      resetTimer = setTimeout(function () { count = 0; }, 1800);

      var img = el.tagName === "IMG" ? el : el.querySelector("img");
      if (img) {
        img.classList.remove("dbl-m-bounce");
        void img.offsetWidth;
        img.classList.add("dbl-m-bounce");
      }
      if (count >= needed) {
        count = 0;
        var host = el.tagName === "IMG" ? (el.parentElement || el) : el;
        showBubble(host, quotes[qIdx % quotes.length]);
        qIdx += 1;
      }
    });
  }

  function renderDailyNote(target, overrideDayIndex) {
    var el = typeof target === "string" ? document.querySelector(target) : target;
    if (!el) return;
    var dayIdx = typeof overrideDayIndex === "number" ? overrideDayIndex : new Date().getDay();
    var note = DAILY_NOTES[dayIdx] || DAILY_NOTES[1];

    el.className = "dbl-m-daily";
    el.innerHTML =
      '<div class="dbl-m-daily-img" data-dbl-egg="1">' +
        '<img src="' + ASSETS[note.who] + '" alt="' + note.badge + '" loading="lazy">' +
      '</div>' +
      '<div class="dbl-m-daily-text">' +
        '<span class="dbl-m-daily-badge">' + note.badge + '</span>' +
        '<span class="dbl-m-daily-msg">' + note.msg + '</span>' +
      '</div>';

    attachEasterEgg(el.querySelector(".dbl-m-daily-img"));
  }

  function renderOrderStatus(target, rawStatus) {
    var el = typeof target === "string" ? document.querySelector(target) : target;
    if (!el) return;
    var key = normalizeStatus(rawStatus);
    var cfg = STATUS_MAP[key];

    var imgsHtml = cfg.imgs.map(function (k) {
      return '<img src="' + ASSETS[k] + '" alt="Maskot Depot Bu Laura" loading="lazy">';
    }).join("");

    el.className = "dbl-m-status";
    el.innerHTML =
      '<div class="dbl-m-status-pair" data-dbl-egg="1">' + imgsHtml + '</div>' +
      '<div class="dbl-m-status-title">' + cfg.title + '</div>' +
      '<div class="dbl-m-status-desc">' + cfg.desc + '</div>';

    attachEasterEgg(el.querySelector(".dbl-m-status-pair"));
  }

  function init() {
    var dailies = document.querySelectorAll("[data-dbl-daily]");
    for (var i = 0; i < dailies.length; i++) {
      renderDailyNote(dailies[i]);
    }
    var statuses = document.querySelectorAll("[data-dbl-status]");
    for (var j = 0; j < statuses.length; j++) {
      renderOrderStatus(statuses[j], statuses[j].getAttribute("data-dbl-status"));
    }
    var eggs = document.querySelectorAll("[data-dbl-egg]");
    for (var k = 0; k < eggs.length; k++) {
      attachEasterEgg(eggs[k]);
    }
  }

  global.DBLMascots = {
    setBasePath: function (p) {
      BASE = p;
      ASSETS.buntel = p + "si-buntel-256.webp";
      ASSETS.buntelCooking = p + "si-buntel-cooking-256.webp";
      ASSETS.oyen = p + "oyen-256.webp";
      ASSETS.oyenHappy = p + "oyen-happy-256.webp";
    },
    renderDailyNote: renderDailyNote,
    renderOrderStatus: renderOrderStatus,
    attachEasterEgg: attachEasterEgg,
    init: init
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(window);
